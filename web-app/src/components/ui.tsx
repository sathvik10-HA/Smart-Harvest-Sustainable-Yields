'use client';

/**
 * Presentational primitives shared by every screen.
 *
 * These exist so pages describe *what* a panel contains and never re-derive
 * the card chrome, meter geometry or stat-card typography a second time.
 */

import Link from "next/link";
import type { ReactNode } from "react";

import { Icon } from "./Icon";
import { useApp } from "./AppProvider";

/* ── Card ──────────────────────────────────────────────────────────── */

export function Card({
  title,
  icon,
  meta,
  actions,
  children,
  className = "",
  bodyClassName = "card-body",
}: {
  title?: ReactNode;
  icon?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          <h2 className="card-title">
            {icon && <Icon name={icon} size={15} />}
            {title}
          </h2>
          <div className="flex items-center gap-2">
            {meta && <span className="card-meta">{meta}</span>}
            {actions}
          </div>
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/* ── Meter ─────────────────────────────────────────────────────────── */

export type Tone = "good" | "warn" | "bad" | "info" | "primary";

const TONE_VAR: Record<Tone, string> = {
  good: "var(--good)",
  warn: "var(--warn)",
  bad: "var(--bad)",
  info: "var(--info)",
  primary: "var(--primary)",
};

export function Meter({
  label,
  value,
  percent,
  tone = "good",
}: {
  label: string;
  value: ReactNode;
  /** Fill amount, 0–100. */
  percent: number;
  tone?: Tone;
}) {
  const width = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-ink-soft">{label}</span>
        <span
          className="font-mono text-[13px] font-semibold tabular-nums"
          style={{ color: TONE_VAR[tone] }}
        >
          {value}
        </span>
      </div>
      <div className="meter mt-2">
        <span style={{ width: `${width}%`, background: TONE_VAR[tone] }} />
      </div>
    </div>
  );
}

/* ── Stat card ─────────────────────────────────────────────────────── */

export function StatCard({
  icon,
  label,
  value,
  sub,
  tone = "primary",
}: {
  icon: string;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="card px-4 py-5 text-center transition-transform duration-200 hover:-translate-y-0.5">
      <div
        className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-[10px]"
        style={{ background: `color-mix(in srgb, ${TONE_VAR[tone]} 14%, transparent)`, color: TONE_VAR[tone] }}
      >
        <Icon name={icon} size={17} />
      </div>
      <div className="tl">{label}</div>
      <div className="mt-1 font-display text-[19px] font-semibold leading-tight text-ink tabular-nums">
        {value}
      </div>
      {sub && <div className="mt-1 text-[11.5px] text-muted">{sub}</div>}
    </div>
  );
}

/* ── Page header ───────────────────────────────────────────────────── */

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-[26px] font-semibold leading-tight tracking-tight text-ink">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-[13px] text-muted">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/* ── Segmented control ─────────────────────────────────────────────── */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="seg" role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          data-active={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* ── States ────────────────────────────────────────────────────────── */

export function EmptyState({
  icon = "satellite",
  title,
  body,
  action,
}: {
  icon?: string;
  title: string;
  body: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl bg-inset text-muted">
        <Icon name={icon} size={20} />
      </div>
      <h3 className="font-display text-[15px] font-semibold text-ink">{title}</h3>
      <p className="max-w-[46ch] text-[12.5px] leading-relaxed text-muted">{body}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-[var(--bad)]/30 bg-bad-tint px-3.5 py-3 text-[12.5px] leading-relaxed text-bad">
      <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

/* ── Key / value row ─────────────────────────────────────────────── */

export function KeyValue({
  label,
  value,
  mono = true,
}: {
  label: ReactNode;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-2 last:border-0">
      <span className="text-[12.5px] text-muted">{label}</span>
      <span
        className={`text-right text-[13px] font-semibold text-ink ${mono ? "font-mono tabular-nums" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}

/* ── Tinted callout ──────────────────────────────────────────────── */

export function ToneBlock({
  tone = "info",
  icon,
  title,
  children,
}: {
  tone?: Tone;
  icon?: string;
  title?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      className="rounded-xl border px-3.5 py-3"
      style={{ borderColor: `color-mix(in srgb, ${TONE_VAR[tone]} 34%, transparent)`, background: `color-mix(in srgb, ${TONE_VAR[tone]} 10%, var(--surface))` }}
    >
      {title && (
        <p className="flex items-center gap-2 font-display text-[13.5px] font-semibold text-ink">
          {icon && <Icon name={icon} size={14} />}
          {title}
        </p>
      )}
      {children && (
        <div className={`${title ? "mt-1 " : ""}text-[12px] leading-relaxed text-ink-soft`}>
          {children}
        </div>
      )}
    </div>
  );
}

/* ── Link affordances ──────────────────────────────────────────────── */

export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.1em] text-primary transition-colors hover:text-primary-hover"
    >
      {children}
      <Icon name="arrowRight" size={13} />
    </Link>
  );
}

/* ── Toaster ───────────────────────────────────────────────────────── */

const TOAST_ICON: Record<string, string> = {
  info: "info",
  good: "checkCircle",
  warn: "alert",
  bad: "alert",
};

const TOAST_TONE: Record<string, Tone> = {
  info: "info",
  good: "good",
  warn: "warn",
  bad: "bad",
};

export function Toaster() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;
  return (
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[min(92vw,340px)] flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div key={t.id} className="toast pointer-events-auto">
          <span style={{ color: TONE_VAR[TOAST_TONE[t.tone]] }}>
            <Icon name={TOAST_ICON[t.tone]} size={16} />
          </span>
          <span className="flex-1">{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-faint transition-colors hover:text-ink"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
