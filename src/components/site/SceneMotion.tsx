"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SceneRoute } from "@/content/scenes";
import styles from "./PageScene.module.css";

const pauseKey = "portfolio-motion-paused";

export function SceneMotion({ route }: { route: SceneRoute }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [controls, setControls] = useState<HTMLElement | null>(null);
  const [paused, setPaused] = useState(() => {
    try {
      return typeof window !== "undefined" && sessionStorage.getItem(pauseKey) === "true";
    } catch {
      return false;
    }
  });
  const draw = useRef<((seconds: number) => void) | null>(null);
  const elapsed = useRef(0);

  useEffect(() => {
    const layer = canvas.current;
    const image = layer?.parentElement?.querySelector("img");
    if (!layer || !image) return;

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let release: (() => void) | undefined;
    let cancelled = false;

    function stop() {
      cancelled = true;
      release?.();
      release = undefined;
      draw.current = null;
      setControls(null);
    }

    const start = async () => {
      if (!motion.matches || connection?.saveData) return;
      cancelled = false;
      try {
        const [{ createLandscape }] = await Promise.all([import("./landscape"), image.decode()]);
        if (cancelled || draw.current) return;
        const renderer = createLandscape(layer, image, route);
        if (!renderer) return;
        release = renderer.dispose;
        draw.current = renderer.draw;
        renderer.draw(elapsed.current);
        setControls(document.getElementById("scene-motion-controls"));
      } catch {
        // The original image remains visible if decoding or GPU setup fails.
        stop();
      }
    };

    const update = () => motion.matches ? void start() : stop();
    const lost = (event: Event) => {
      event.preventDefault();
      stop();
    };
    void start();
    motion.addEventListener("change", update);
    layer.addEventListener("webglcontextlost", lost);
    layer.addEventListener("webglcontextrestored", start);
    return () => {
      cancelled = true;
      release?.();
      draw.current = null;
      motion.removeEventListener("change", update);
      layer.removeEventListener("webglcontextlost", lost);
      layer.removeEventListener("webglcontextrestored", start);
    };
  }, [route]);

  useEffect(() => {
    if (!controls || paused) return;
    let frame = 0;
    let last = performance.now();
    let nextDraw = last;
    const tick = (now: number) => {
      const delta = now - last;
      if (now >= nextDraw) {
        elapsed.current += Math.min(delta, 100) / 1000;
        draw.current?.(elapsed.current);
        last = now;
        nextDraw = Math.max(now, nextDraw + 1000 / 24);
      }
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      nextDraw = last;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", update);
    };
  }, [controls, paused]);

  function toggle() {
    setPaused(!paused);
    try {
      sessionStorage.setItem(pauseKey, String(!paused));
    } catch {
      // Pause still works for the current page.
    }
  }

  const label = paused ? "Play background motion" : "Pause background motion";
  return (
    <>
      <canvas ref={canvas} className={styles.motion} style={{ opacity: controls ? 1 : 0 }} />
      {controls && createPortal(
        <button type="button" className="icon-link cursor-pointer" onClick={toggle} aria-label={label} title={label}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d={paused ? "M9.5 7.5v9l7-4.5z" : "M9 8h2v8H9zM13 8h2v8h-2z"} />
          </svg>
        </button>,
        controls,
      )}
    </>
  );
}
