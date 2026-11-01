'use client';

/**
 * Top command bar: active-field switcher, route-aware context tabs, and the
 * live weather / notification / locale / theme controls.
 *
 * The mock this shell was built from ends in a "Deploy Drone" action. There is
 * no drone or mission endpoint on the backend, so that high-emphasis slot
 * carries "Sync Fields", which does exist and does the equivalent job of
 * pulling fresh field state.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Icon } from "./Icon";
import { useApp } from "./AppProvider";
import { LANGUAGES, type Lang } from "@/lib/translations";
import {
  farmIdOf,
  farmNameOf,
  isRead,
  notifIdOf,
  severityTone,
  weatherIconKey,
} from "@/lib/normalize";
import type { AppNotification, WeatherReport } from "@/lib/types";

const CONTEXT_TABS = [
  { href: "/field-map", label: "Field View" },
  { href: "/sensors", label: "Live Sensors" },
  { href: "/recommendations", label: "Irrigation" },
  { href: "/alerts", label: "Alerts" },
];

const SEVERITY_COLOR: Record<string, string> = {
  bad: "var(--bad)",
  warn: "var(--warn)",
  good: "var(--good)",
  info: "var(--info)",
};

export function Topbar({ onOpenNav }: { onOpenNav: () => void }) {
  const {
    api,
    settings,
    update,
    farms,
    toast,
    theme,
    toggleTheme,
    online,
    farmsLoading,
    reloadFarms,
  } = useApp();
  const pathname = usePathname();
  const [weather, setWeather] = useState<WeatherReport | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setWeather(null);
    void api
      .weather(settings.lat, settings.lon)
      .then((data) => {
        if (!cancelled) setWeather(data);
      })
      .catch(() => {
        /* the pill degrades to a dash; the Weather page surfaces the error */
      });
    return () => {
      cancelled = true;
    };
  }, [api, settings.lat, settings.lon]);

  useEffect(() => {
    void api
      .notifications()
      .then(setNotifications)
      .catch(() => setNotifications([]));
  }, [api]);

  useEffect(() => {
    if (!panelOpen) return;
    function onDocClick(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) setPanelOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [panelOpen]);

  const current = weather?.current;
  const unread = notifications.filter((n) => !isRead(n)).length;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="flex h-[58px] items-center gap-3 px-4 lg:px-6">
        <button
          type="button"
          onClick={onOpenNav}
          aria-label="Open navigation"
          className="icon-btn lg:hidden"
        >
          <Icon name="layers" size={16} />
        </button>

        {/* Active field switcher */}
        <label className="relative flex min-w-0 items-center gap-2">
          <span className="text-primary">
            <Icon name="pin" size={15} />
          </span>
          <span className="sr-only">Active field</span>
          <select
            value={settings.selectedFarmId}
            onChange={(event) => update({ selectedFarmId: event.target.value })}
            className="max-w-[240px] cursor-pointer truncate appearance-none rounded-lg border border-transparent bg-transparent py-1.5 pl-0 pr-6 font-display text-[14px] font-semibold text-ink transition-colors hover:border-line hover:bg-sunken focus:border-primary focus:outline-none"
          >
            {farms.length === 0 && <option value="">No fields registered</option>}
            {farms.map((item) => (
              <option key={farmIdOf(item)} value={farmIdOf(item)}>
                {farmNameOf(item)}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-1 text-muted">
            <Icon name="chevronDown" size={13} />
          </span>
        </label>

        <span className="hidden text-line-strong md:inline">/</span>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Field context">
          {CONTEXT_TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              data-active={pathname === tab.href}
              className="tablink"
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="pill hidden sm:inline-flex" title="Current conditions at the active field">
            <span className="text-warn">
              <Icon name={weatherIconKey(current?.icon, current?.condition)} size={13} />
            </span>
            {current?.temperature !== undefined
              ? `${Math.round(current.temperature)}°C`
              : "—"}
            {current?.condition ? (
              <span className="text-muted">{current.condition}</span>
            ) : null}
          </span>

          <button
            type="button"
            className="btn btn-primary hidden sm:inline-flex"
            disabled={farmsLoading}
            onClick={async () => {
              const ok = await reloadFarms();
              toast(
                ok ? "Field registry synced." : "Backend unreachable — showing cached state.",
                ok ? "good" : "warn",
              );
            }}
          >
            <Icon name="satellite" size={15} className={farmsLoading ? "spin" : undefined} />
            {farmsLoading ? "Syncing…" : "Sync Fields"}
          </button>

          <div className="relative" ref={panelRef}>
            <button
              type="button"
              className="icon-btn relative"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
              aria-expanded={panelOpen}
              onClick={() => setPanelOpen((open) => !open)}
            >
              <Icon name="bell" size={16} />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-bad px-1 font-mono text-[9px] font-bold text-white">
                  {unread}
                </span>
              )}
            </button>

            {panelOpen && (
              <div
                className="card absolute right-0 top-[42px] z-40 w-[min(90vw,320px)] overflow-hidden"
                style={{ boxShadow: "var(--shadow-pop)" }}
              >
                <div className="card-head">
                  <h2 className="card-title">
                    <Icon name="bell" size={14} /> Alerts
                  </h2>
                  <span className="card-meta">{notifications.length}</span>
                </div>
                <div className="max-h-[320px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-[12.5px] text-muted">
                      {online ? "No alerts for this account." : "Connect the backend to load alerts."}
                    </p>
                  ) : (
                    notifications.map((item, index) => {
                      const tone = severityTone(item.severity);
                      return (
                        <div
                          key={notifIdOf(item) ?? index}
                          className="flex gap-2.5 border-b border-line px-4 py-3 last:border-0"
                        >
                          <span className="mt-0.5 shrink-0" style={{ color: SEVERITY_COLOR[tone] }}>
                            <Icon name={tone === "good" || tone === "info" ? "info" : "alert"} size={14} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[12.5px] font-semibold text-ink">
                              {item.title ?? "Alert"}
                            </p>
                            <p className="mt-0.5 text-[12px] leading-relaxed text-muted">
                              {item.message}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                {notifications.length > 0 && (
                  <div className="card-head border-t border-b-0">
                    <span className="card-meta">{unread} unread</span>
                    <Link
                      href="/alerts"
                      onClick={() => setPanelOpen(false)}
                      className="font-mono text-[11px] uppercase tracking-[0.1em] text-primary hover:text-primary-hover"
                    >
                      Manage
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          <label className="relative hidden items-center lg:flex">
            <span className="sr-only">Interface language</span>
            <span className="pointer-events-none absolute left-2.5 text-muted">
              <Icon name="globe" size={13} />
            </span>
            <select
              value={settings.lang}
              onChange={(event) => update({ lang: event.target.value as Lang })}
              title={`Coverage for ${LANGUAGES.find((l) => l.code === settings.lang)?.label}: ${LANGUAGES.find((l) => l.code === settings.lang)?.coverage}% — untranslated labels stay in English`}
              className="cursor-pointer appearance-none rounded-lg border border-line bg-transparent py-1.5 pl-7 pr-6 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-soft transition-colors hover:bg-sunken focus:border-primary focus:outline-none"
            >
              {LANGUAGES.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.code} · {language.coverage}%
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-1.5 text-muted">
              <Icon name="chevronDown" size={12} />
            </span>
          </label>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
