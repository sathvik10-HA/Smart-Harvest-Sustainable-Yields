'use client';

/**
 * NDVI time-series plot.
 *
 * Drawn on a canvas rather than pulled in as a charting dependency: it is the
 * only chart the product needs, and a hand-rolled renderer keeps the min/max
 * observation band, theme coupling and axis ticks under direct control without
 * adding a chart library to the bundle.
 */

import { useEffect, useRef } from "react";

import { useApp } from "./AppProvider";
import { timeseriesMean } from "@/lib/normalize";
import type { NdviTimeseriesPoint } from "@/lib/types";

const HEIGHT = 230;
const PAD = { top: 18, right: 18, bottom: 34, left: 46 };

function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function TimeseriesChart({ data }: { data: NdviTimeseriesPoint[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useApp();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length < 2) return;

    function draw() {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = HEIGHT;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const plotW = width - PAD.left - PAD.right;
      const plotH = height - PAD.top - PAD.bottom;

      const means = data.map(timeseriesMean);
      const mins = data.map((p) => p.min_ndvi ?? p.mean_ndvi ?? 0);
      const maxs = data.map((p) => p.max_ndvi ?? p.mean_ndvi ?? 0);
      const pool = [...means, ...mins, ...maxs];
      const yMin = Math.max(-0.2, Math.min(...pool) - 0.05);
      const yMax = Math.min(1, Math.max(...pool) + 0.05);

      const x = (index: number) => PAD.left + (index / (data.length - 1)) * plotW;
      const y = (value: number) => PAD.top + plotH - ((value - yMin) / (yMax - yMin)) * plotH;

      const grid = cssVar("--line", "rgba(0,0,0,.08)");
      const axis = cssVar("--muted", "#888");
      const line = cssVar("--good", "#15803d");

      // Horizontal grid + NDVI axis labels
      ctx.strokeStyle = grid;
      ctx.lineWidth = 1;
      ctx.fillStyle = axis;
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "right";
      for (let tick = 0; tick <= 4; tick += 1) {
        const value = yMin + (tick / 4) * (yMax - yMin);
        const py = y(value);
        ctx.beginPath();
        ctx.moveTo(PAD.left, py);
        ctx.lineTo(width - PAD.right, py);
        ctx.stroke();
        ctx.fillText(value.toFixed(2), PAD.left - 8, py + 3);
      }

      // Min–max observation band
      ctx.beginPath();
      maxs.forEach((value, index) => {
        const px = x(index);
        index === 0 ? ctx.moveTo(px, y(value)) : ctx.lineTo(px, y(value));
      });
      for (let index = data.length - 1; index >= 0; index -= 1) {
        ctx.lineTo(x(index), y(mins[index]));
      }
      ctx.closePath();
      // Alpha compositing rather than color-mix(): canvas fillStyle does not
      // resolve color-mix() consistently across browsers.
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = line;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Mean NDVI trace
      ctx.beginPath();
      ctx.strokeStyle = line;
      ctx.lineWidth = 2.25;
      ctx.lineJoin = "round";
      means.forEach((value, index) => {
        const px = x(index);
        index === 0 ? ctx.moveTo(px, y(value)) : ctx.lineTo(px, y(value));
      });
      ctx.stroke();

      // Observation markers
      means.forEach((value, index) => {
        ctx.beginPath();
        ctx.arc(x(index), y(value), 3.2, 0, Math.PI * 2);
        ctx.fillStyle = line;
        ctx.fill();
      });

      // Date axis — capped at six labels so they never collide
      ctx.fillStyle = axis;
      ctx.textAlign = "center";
      const step = Math.max(1, Math.floor(data.length / 6));
      for (let index = 0; index < data.length; index += step) {
        const stamp = new Date(data[index].date).toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
        });
        ctx.fillText(stamp, x(index), height - PAD.bottom + 18);
      }
    }

    draw();
    const observer = new ResizeObserver(draw);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    return () => observer.disconnect();
    // `theme` re-runs the draw so canvas colours follow the active palette.
  }, [data, theme]);

  if (data.length < 2) return null;

  return (
    <div className="relative w-full">
      <canvas ref={canvasRef} style={{ width: "100%", height: HEIGHT }} role="img"
        aria-label={`NDVI trend across ${data.length} satellite observations`} />
    </div>
  );
}
