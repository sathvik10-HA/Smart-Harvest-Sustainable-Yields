'use client';

/**
 * Single-series sparkline.
 *
 * Shares its rendering approach with `TimeseriesChart` — canvas, DPR-aware,
 * colours pulled from the active theme — but takes one series and no axes,
 * which is all the sensor strips need. Kept separate rather than as another
 * mode of the NDVI chart so neither component grows conditional branches for
 * the other's data shape.
 */

import { useEffect, useRef } from "react";

import { useApp } from "./AppProvider";

const HEIGHT = 84;

export interface SparkPoint {
  label: string;
  value: number;
}

export type SparkTone = "good" | "warn" | "bad" | "info" | "primary";

/**
 * Canvas `fillStyle` does not resolve `var(--x)`, so the token is read off the
 * root element first and handed to the context as a concrete colour.
 */
function resolveTone(tone: SparkTone): string {
  if (typeof window === "undefined") return "#15803d";
  return getComputedStyle(document.documentElement).getPropertyValue(`--${tone}`).trim() || "#15803d";
}

export function Sparkline({
  points,
  tone = "good",
  unit = "",
}: {
  points: SparkPoint[];
  tone?: SparkTone;
  unit?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useApp();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || points.length < 2) return;

    function draw() {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      canvas.width = width * dpr;
      canvas.height = HEIGHT * dpr;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, HEIGHT);

      const values = points.map((p) => p.value);
      const lo = Math.min(...values);
      const hi = Math.max(...values);
      // Flat series still needs a span, or every point lands on y = 0.
      const span = hi - lo || 1;
      const pad = 8;
      const colour = resolveTone(tone);
      const x = (index: number) => (index / (points.length - 1)) * width;
      const y = (value: number) => pad + (HEIGHT - pad * 2) * (1 - (value - lo) / span);

      ctx.beginPath();
      ctx.moveTo(0, HEIGHT);
      points.forEach((point, index) => ctx.lineTo(x(index), y(point.value)));
      ctx.lineTo(width, HEIGHT);
      ctx.closePath();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = colour;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      points.forEach((point, index) => {
        index === 0 ? ctx.moveTo(x(index), y(point.value)) : ctx.lineTo(x(index), y(point.value));
      });
      ctx.stroke();

      const lastIndex = points.length - 1;
      ctx.beginPath();
      ctx.arc(x(lastIndex), y(points[lastIndex].value), 3.4, 0, Math.PI * 2);
      ctx.fillStyle = colour;
      ctx.fill();
    }

    draw();
    const observer = new ResizeObserver(draw);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    return () => observer.disconnect();
    // `theme` re-reads the tone's resolved colour when the palette flips.
  }, [points, tone, theme]);

  if (points.length < 2) return null;

  const first = points[0]!;
  const last = points[points.length - 1]!;
  const delta = last.value - first.value;

  return (
    <div>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: HEIGHT }}
        role="img"
        aria-label={`Trend across ${points.length} readings, currently ${last.value}${unit}`}
      />
      <div className="mt-1 flex items-baseline justify-between font-mono text-[10.5px] text-faint">
        <span>{first.label}</span>
        <span className={delta >= 0 ? "text-good" : "text-bad"}>
          {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}
          {unit} over {points.length} readings
        </span>
        <span>{last.label}</span>
      </div>
    </div>
  );
}
