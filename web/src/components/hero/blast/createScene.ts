import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Scene,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createBlastState, explodeAmount, stepBlast } from "./blastState";
import { sampleMarkGradient } from "./markSlices";
import { applyQuake, resetQuake } from "./quakeDom";
import { MARK_WORLD_HEIGHT, buildShards } from "./shards";

export type BlastInput = { holding: boolean };

export type BlastSceneOptions = {
  /** Element the canvas fills (the square art box, overhung by CANVAS_OVERHANG). */
  host: HTMLElement;
  /** Read every frame; the caller flips `holding` from its pointer/key handlers. */
  input: BlastInput;
  /** DOM elements that shake with the mark. */
  quakeTargets: HTMLElement[];
  /** Fires after the first frame is on screen. */
  onReady?: () => void;
  /** Fires instead of onReady when the GPU could not compile a shader (the caller keeps the SVG). */
  onFail?: () => void;
};

type ProgramInfo = { diagnostics?: { runnable: boolean } };

/** True when three.js reported a shader that failed to compile or link. */
export function hasBrokenProgram(programs: readonly ProgramInfo[] | null | undefined): boolean {
  return (programs ?? []).some((program) => program.diagnostics?.runnable === false);
}

/** The SVG art box is 600 × 600; the A spans 304 px of it, centred at y = 246.8 (HeroSculpture's MARK_TRANSFORM). */
const BOX = 600;
const MARK_BOX_HEIGHT = 304;
const MARK_BOX_CENTER_Y = 246.8;
/** Canvas size relative to the art box (30% overhang per side) so shards can fly past it. */
export const CANVAS_OVERHANG = 1.6;
const FOV = 42;
/** World units a shard travels at full blast. */
const FLIGHT = 5.5;

export function createBlastScene({ host, input, quakeTargets, onReady, onFail }: BlastSceneOptions) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  scene.environment = envMap;

  // Frame the camera so the 3D A lands exactly where the SVG A was drawn.
  const boxWorld = MARK_WORLD_HEIGHT * (BOX / MARK_BOX_HEIGHT);
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.z = (boxWorld * CANVAS_OVERHANG) / 2 / Math.tan((FOV * Math.PI) / 360);
  const mark = new Group();
  mark.position.y = ((BOX / 2 - MARK_BOX_CENTER_Y) / BOX) * boxWorld;
  scene.add(mark);

  scene.add(new AmbientLight(0x1e2836, 1.2));
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 6);
  const cyan = new PointLight(0x06b6d4, 40, 0, 2);
  const deep = new PointLight(0x2563eb, 40, 0, 2);
  scene.add(key, cyan, deep);

  // One material per gradient band: the shards keep the logo's blue → cyan fill.
  // Standard (not Physical): the clearcoat shader ran the D3D11 compiler out of
  // memory on low-RAM Windows laptops. Lower roughness keeps most of the gloss.
  const materials = new Map<string, MeshStandardMaterial>();
  const materialFor = (t: number) => {
    const hex = sampleMarkGradient(t);
    let material = materials.get(hex);
    if (!material) {
      material = new MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.08,
        metalness: 0.7,
        roughness: 0.12,
        envMapIntensity: 1.25,
        side: DoubleSide,
      });
      materials.set(hex, material);
    }
    return material;
  };
  const edgeMaterial = new LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.35 });

  const pieces = buildShards().map((shard) => {
    const mesh = new Mesh(shard.geometry, materialFor(shard.gradientT));
    const edges = new LineSegments(new EdgesGeometry(shard.geometry, 20), edgeMaterial);
    mesh.add(edges);
    mesh.position.copy(shard.home);
    mark.add(mesh);
    return { shard, mesh, edges };
  });

  const pointer = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  const onMove = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  resize();

  let state = createBlastState(1);
  let frame = 0;
  let last = performance.now();
  const start = last;
  let domActive = false;
  let readySent = false;

  const tick = (now: number) => {
    const dt = (now - last) / 1000;
    last = now;
    const t = (now - start) / 1000;
    state = stepBlast(state, dt, input.holding);
    const k = explodeAmount(state);

    tilt.x += (pointer.x - tilt.x) * 0.06;
    tilt.y += (pointer.y - tilt.y) * 0.06;
    mark.rotation.y = 0.32 * Math.sin(t * 0.35) * (1 - k) + tilt.x * 0.3;
    mark.rotation.x = 0.06 * Math.sin(t * 0.27) + tilt.y * 0.18;

    const shake = 0.03 * state.quake * (1 - state.burst);
    for (const { shard, mesh } of pieces) {
      const p = Math.max(0, k - shard.delay) / (1 - shard.delay);
      const d = FLIGHT * p;
      mesh.position.set(
        shard.home.x + shard.dir.x * d + Math.sin(66 * t + 20 * shard.delay) * shake,
        shard.home.y + shard.dir.y * d + Math.cos(85 * t + 7 * shard.delay) * shake,
        shard.home.z + shard.dir.z * d,
      );
      const spin = shard.spinSpeed * p * Math.PI;
      mesh.rotation.set(shard.spinAxis.x * spin, shard.spinAxis.y * spin, shard.spinAxis.z * spin);
    }
    edgeMaterial.opacity = 0.35 + 0.45 * state.quake;

    cyan.position.set(4 * Math.sin(0.6 * t), 2 * Math.cos(0.4 * t), 3 * Math.cos(0.5 * t) + 3);
    deep.position.set(4 * Math.cos(0.5 * t), 2 * Math.sin(0.7 * t), 3 * Math.sin(0.3 * t) + 1);

    renderer.render(scene, camera);
    domActive = applyQuake(quakeTargets, state, t, domActive);
    if (!readySent) {
      readySent = true;
      if (hasBrokenProgram(renderer.info.programs as ProgramInfo[] | null)) {
        frame = 0;
        onFail?.();
        return;
      }
      onReady?.();
    }
    frame = requestAnimationFrame(tick);
  };

  // Run only while the hero is on screen and the tab is visible.
  let onScreen = true;
  const sync = () => {
    const run = onScreen && !document.hidden;
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (domActive) resetQuake(quakeTargets);
      domActive = false;
    }
  };
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  });
  intersection.observe(host);
  document.addEventListener("visibilitychange", sync);
  sync();

  return {
    dispose() {
      cancelAnimationFrame(frame);
      frame = 0;
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
      resetQuake(quakeTargets);
      pieces.forEach(({ shard, edges }) => {
        shard.geometry.dispose();
        edges.geometry.dispose();
      });
      materials.forEach((material) => material.dispose());
      edgeMaterial.dispose();
      envMap.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export type BlastScene = ReturnType<typeof createBlastScene>;
