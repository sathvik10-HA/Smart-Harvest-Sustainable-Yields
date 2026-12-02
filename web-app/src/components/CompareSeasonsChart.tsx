'use client';

/**
 * Two-season NDVI comparison plot (this year vs last year).
 *
 * Same hand-rolled canvas approach as TimeseriesChart — the product only needs
 * this and the single-series trend, so no chart library enters the bundle.
 * Series are keyed by calendar month so the two windows line up regardless of
 * where the season started; missing months simply break that series' line.
 */

import { useEffect, useRef } from "react";

import { useApp } from "./AppProvider";

const HEIGHT = 250;
const PAD = { top: 18, right: 18, bottom: 34, left: 46 };

export interface CompareSeries {
  label: string;
  /** Month key "01".."12" → NDVI value; null gaps are skipped. */
  values: (number | null)[];
}

function cssVar(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function CompareSeasonsChart({
  months,
  series,
}: {
  /** X-axis labels, one per point of every series. */
  months: string[];
  series: CompareSeries[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useApp();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || months.length < 2) return;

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

      const pool = series.flatMap((s) => s.values.filter((v): v is number => v != null));
      if (pool.length < 2) return;
      const yMin = Math.max(0, Math.min(...pool) - 0.08);
      const yMax = Math.min(1, Math.max(...pool) + 0.08);

      const x = (index: number) => PAD.left + (index / (months.length - 1)) * plotW;
      const y = (value: number) => PAD.top + plotH - ((value - yMin) / (yMax - yMin)) * plotH;

      // Grid + NDVI axis
      ctx.strokeStyle = cssVar("--line", "rgba(0,0,0,.08)");
      ctx.lineWidth = 1;
      ctx.fillStyle = cssVar("--muted", "#888");
      ctx.font = "10px ui-monospace, monospace";
      ctx.textAlign = "right";
      for (let tick = 0; tick <= 4; tick += 1) {
        const value = yMin + (tick / 4) * (yMax - yMin);
        ctx.beginPath();
        ctx.moveTo(PAD.left, y(value));
        ctx.lineTo(width - PAD.right, y(value));
        ctx.stroke();
        ctx.fillText(value.toFixed(2), PAD.left - 8, y(value) + 3);
      }

      // One trace per season; this-year style first slot stays strongest
      const colors = [cssVar("--good", "#15803d"), cssVar("--info", "#2563eb")];
      series.forEach((s, si) => {
        ctx.beginPath();
        ctx.strokeStyle = colors[si % colors.length];
        ctx.lineWidth = si === 0 ? 2.4 : 1.8;
        ctx.setLineDash(si === 0 ? [] : [6, 4]);
        let started = false;
        s.values.forEach((value, index) => {
          if (value == null) {
            started = false;
            return;
          }
          if (!started) {
            ctx.moveTo(x(index), y(value));
            started = true;
          } else {
            ctx.lineTo(x(index), y(value));
          }
        });
        ctx.stroke();
        ctx.setLineDash([]);

        s.values.forEach((value, index) => {
          if (value == null) return;
          ctx.beginPath();
          ctx.arc(x(index), y(value), 3, 0, Math.PI * 2);
          ctx.fillStyle = colors[si % colors.length];
          ctx.fill();
        });
      });

      // Month axis
      ctx.fillStyle = cssVar("--muted", "#888");
      ctx.textAlign = "center";
      const step = Math.max(1, Math.floor(months.length / 8));
      for (let index = 0; index < months.length; index += step) {
        ctx.fillText(months[index], x(index), height - PAD.bottom + 18);
      }
    }

    draw();
    const observer = new ResizeObserver(draw);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    return () => observer.disconnect();
  }, [months, series, theme]);

  if (months.length < 2) return null;

  const colors = ["var(--good)", "var(--info)"];
  return (
    <div className="relative w-full">
      <div className="mb-2 flex gap-4">
        {series.map((s, i) => (
          <span key={s.label} className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
            <span className="inline-block h-[3px] w-5 rounded-full" style={{ background: colors[i % colors.length] }} />
            {s.label}
          </span>
        ))}
      </div>
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: HEIGHT }}
        role="img"
        aria-label={`Season comparison across ${months.length} months`}
      />
    </div>
  );
}
