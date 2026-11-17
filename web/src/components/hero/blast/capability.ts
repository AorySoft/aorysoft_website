/**
 * Whether this visitor gets the WebGL hold-to-blast mark. Everyone else keeps
 * the SVG sculpture: reduced motion, touch/coarse pointers, Save-Data, or no WebGL2.
 */
export function canUseBlast(win: Window): boolean {
  if (typeof win.matchMedia !== "function") return false;
  if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (!win.matchMedia("(hover: hover) and (pointer: fine)").matches) return false;

  const connection = (win.navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return false;

  try {
    const gl = win.document.createElement("canvas").getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // free the probe context
    return true;
  } catch {
    return false;
  }
}

/** Selectors a press on which must keep its normal behaviour (links, buttons, fields). */
export const NO_BLAST_SELECTOR = "a, button, input, textarea, select, label, summary, [data-no-blast]";

/** Buttons that arm the blast when held (pointer, Space or Enter), e.g. the hero's "hold to blast" cue. */
export const BLAST_TRIGGER_SELECTOR = "[data-blast-trigger]";
