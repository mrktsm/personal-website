import { useEffect, useRef } from "react";
import { createFlutedGlass, LOOK } from "./flutedGlass";

// A full-screen, slowly flowing colour field behind fluted glass. It twists
// around the cursor, and clicks send a ripple through the glass. Colours and
// strengths live in LOOK in flutedGlass.ts.

const MAX_PIXELS = 2_600_000;
const MAX_PIXEL_RATIO = 1.5;

export default function FlutedGlassBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
    });
    // Without WebGL the plain paper colour stays as the background.
    if (!canvas || !gl) return;

    let glass: ReturnType<typeof createFlutedGlass>;
    try {
      glass = createFlutedGlass(gl);
    } catch (error) {
      console.error("FlutedGlassBackground: WebGL setup failed", error);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
      // Capped so the flow doesn't leap ahead after the tab was in the background.
      glass.advance(last ? Math.min(0.05, (now - last) / 1000) : 0);
      last = now;
      glass.draw();
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (reducedMotion.matches) glass.draw();
      else frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = Math.min(
        window.devicePixelRatio,
        MAX_PIXEL_RATIO,
        Math.sqrt(MAX_PIXELS / Math.max(1, width * height)),
      );
      glass.resize(width, height, ratio);
      // Resizing clears the canvas, so repaint before the browser shows it.
      glass.draw();
    };

    const onPointerMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      glass.moveCursor(e.clientX - box.left, e.clientY - box.top);
    };
    const onPointerDown = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      glass.addRipple(e.clientX - box.left, e.clientY - box.top);
    };
    const onPointerEnd = (e: PointerEvent) => {
      // A finger is gone once lifted; a mouse is still there after a click.
      if (e.type !== "pointerup" || e.pointerType === "touch") {
        glass.releaseCursor();
      }
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frame);
    };
    const onContextRestored = () => {
      glass.setup();
      resize();
      run();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    run();

    const root = document.documentElement;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    root.addEventListener("pointerleave", onPointerEnd);
    reducedMotion.addEventListener("change", run);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      root.removeEventListener("pointerleave", onPointerEnd);
      reducedMotion.removeEventListener("change", run);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
    };
  }, []);

  return (
    <div
      className="shader-background"
      style={{ background: LOOK.paper }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
