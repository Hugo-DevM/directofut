"use client";

import { useEffect, useRef, useState } from "react";
import { MatchEngine } from "./engine";
import { renderFrame } from "./camera";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Conecta la simulación (engine.ts) y la cámara (camera.ts) a un <canvas>.
 * No guarda posiciones en React: solo llama a onGoal cuando el balón entra.
 */
export function useMatchCanvas(onGoal: () => void) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [engine] = useState(() => new MatchEngine(onGoal));

  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const seenRef = useRef(true);

  const paint = () => {
    const canvas = canvasRef.current;
    if (canvas) renderFrame(canvas, engine);
  };

  const loop = (now: number) => {
    rafRef.current = 0;
    if (!seenRef.current || prefersReducedMotion()) {
      lastRef.current = 0;
      return;
    }
    const dt = lastRef.current ? Math.min(0.05, (now - lastRef.current) / 1000) : 0.016;
    lastRef.current = now;
    engine.play(dt);
    paint();
    rafRef.current = requestAnimationFrame(loop);
  };

  const wake = () => {
    if (!rafRef.current && !prefersReducedMotion()) {
      rafRef.current = requestAnimationFrame(loop);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    engine.warmUp();
    paint();
    wake();

    let io: IntersectionObserver | null = null;
    if (window.IntersectionObserver) {
      io = new IntersectionObserver((entries) => {
        seenRef.current = entries[entries.length - 1].isIntersecting;
        if (seenRef.current) wake();
      });
      io.observe(canvas);
    }

    let ro: ResizeObserver | null = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => paint());
      ro.observe(canvas);
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => paint());
    }

    return () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      io?.disconnect();
      ro?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    engine.move((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  };

  const handlePointerLeave = () => {
    engine.leave();
  };

  const shoot = () => {
    if (prefersReducedMotion()) {
      onGoal();
      return;
    }
    engine.strike();
    wake();
  };

  return { canvasRef, handlePointerMove, handlePointerLeave, shoot };
}
