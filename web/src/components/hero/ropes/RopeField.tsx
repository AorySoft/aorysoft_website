"use client";

import { useEffect, useRef } from "react";
import { ROPE_LAYOUT, createRope, pointAt, stepRope, touchRope, type Point, type Rope } from "./ropePhysics";

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };

const SEGMENTS = 48;
const SPARKS_PER_TOUCH = 16;
const MAX_SPARKS = 160;
const GRAVITY = 900;

/**
 * Full-bleed canvas of taut ropes behind the hero. Swipe the pointer across a
 * rope and it twangs, flashes cyan → white at the contact point and throws sparks.
 * Decorative only (aria-hidden, pointer-events: none); listens on window so the
 * hero's links stay clickable. Reduced motion: static lines, no physics.
 */
export default function RopeField({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ropes: Rope[] = [];
    const sparks: Spark[] = [];
    let width = 0;
    let height = 0;

    const layout = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ropes = ROPE_LAYOUT.map(([ax, ay, bx, by]) =>
        createRope({ x: ax * width, y: ay * height }, { x: bx * width, y: by * height }),
      );
      draw(performance.now() / 1000);
    };

    const drawRope = (rope: Rope, t: number, index: number) => {
      ctx.beginPath();
      for (let s = 0; s <= SEGMENTS; s++) {
        const p = pointAt(rope, s / SEGMENTS);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(168, 179, 194, 0.13)";
      ctx.shadowBlur = 0;
      ctx.stroke();

      if (rope.flash > 0) {
        // Hot spot at the contact point, fading out along the rope.
        const f = rope.flash;
        const spread = 0.08 + 0.35 * (1 - f);
        const g = ctx.createLinearGradient(rope.a.x, rope.a.y, rope.b.x, rope.b.y);
        const h = rope.hitT;
        g.addColorStop(0, "rgba(6,182,212,0)");
        g.addColorStop(clamp01(h - spread), "rgba(6,182,212,0)");
        g.addColorStop(clamp01(h - spread * 0.3), `rgba(37,99,235,${0.7 * f})`);
        g.addColorStop(clamp01(h), `rgba(240,253,255,${f})`);
        g.addColorStop(clamp01(h + spread * 0.3), `rgba(6,182,212,${0.8 * f})`);
        g.addColorStop(clamp01(h + spread), "rgba(6,182,212,0)");
        g.addColorStop(1, "rgba(6,182,212,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1 + 1.5 * f;
        ctx.shadowColor = "rgba(6,182,212,0.9)";
        ctx.shadowBlur = 14 * f;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      if (!still) {
        // A faint glint travelling along each rope, offset per rope.
        const u = ((t * 0.06 + index * 0.23) % 1.2) - 0.1;
        if (u > 0 && u < 1) {
          const p = pointAt(rope, u);
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 26);
          glow.addColorStop(0, "rgba(6,182,212,0.35)");
          glow.addColorStop(1, "rgba(6,182,212,0)");
          ctx.fillStyle = glow;
          ctx.fillRect(p.x - 26, p.y - 26, 52, 52);
        }
      }
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      ropes.forEach((rope, i) => drawRope(rope, t, i));
      ctx.lineCap = "round";
      for (const s of sparks) {
        const k = s.life / s.max;
        ctx.strokeStyle = k > 0.6 ? `rgba(255,255,255,${k})` : `rgba(6,182,212,${k})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.018, s.y - s.vy * 0.018);
        ctx.stroke();
      }
    };

    const spawnSparks = (at: Point, rope: Rope) => {
      for (let i = 0; i < SPARKS_PER_TOUCH && sparks.length < MAX_SPARKS; i++) {
        // Fan out mostly along the rope's normal, both sides.
        const side = i % 2 ? 1 : -1;
        const angle = Math.atan2(rope.ny * side, rope.nx * side) + (Math.random() - 0.5) * 1.8;
        const speed = 180 + Math.random() * 420;
        const max = 0.35 + Math.random() * 0.45;
        sparks.push({ x: at.x, y: at.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: max, max });
      }
    };

    let last: Point | null = null;
    let lastTime = 0;
    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const p = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const now = event.timeStamp / 1000;
      const inside = p.x >= 0 && p.y >= 0 && p.x <= rect.width && p.y <= rect.height;
      if (last && inside) {
        const dt = Math.max(now - lastTime, 1 / 240);
        for (const rope of ropes) {
          const hit = touchRope(rope, last, p, dt);
          if (hit) spawnSparks(hit, rope);
        }
        wake();
      }
      last = inside ? p : null;
      lastTime = now;
    };
    const onLeave = () => {
      last = null;
    };

    let frame = 0;
    let prev = 0;
    let running = false;
    const tick = (ms: number) => {
      const t = ms / 1000;
      const dt = prev ? t - prev : 1 / 60;
      prev = t;
      ropes.forEach((rope) => stepRope(rope, dt));
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= 0.96;
        s.vy = s.vy * 0.96 + GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }
      draw(t);
      frame = running ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (running && !frame) {
        prev = 0;
        frame = requestAnimationFrame(tick);
      }
    };

    // Animate only while the hero is visible and the tab is in front.
    let onScreen = true;
    const sync = () => {
      running = !still && onScreen && !document.hidden;
      if (running) wake();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    const intersection = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(layout);

    layout();
    resize.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    if (!still) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    sync();

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none block h-full w-full ${className}`} />;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
