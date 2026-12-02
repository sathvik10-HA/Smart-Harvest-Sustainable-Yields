'use client';

/**
 * Left navigation rail.
 *
 * Mirrors the adopted shell: brand block, a single high-emphasis primary
 * destination, grouped secondary links, and an operator identity pinned to
 * the bottom. Labels run through `t()` where the ported dictionary has a
 * complete key for all 13 locales; the rest stay English rather than showing a
 * half-translated interface.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon } from "./Icon";
import { useApp } from "./AppProvider";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  /** Only translate when every locale carries the key. */
  i18nKey?: string;
}

const GROUPS: { heading: string; items: NavItem[] }[] = [
  {
    heading: "FIELD",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: "grid", i18nKey: "nav.dashboard" },
      { href: "/field-map", label: "Field Map", icon: "map" },
      { href: "/disease", label: "Disease Scanner", icon: "camera", i18nKey: "nav.scanner" },
      { href: "/sensors", label: "Live Sensors", icon: "pulse" },
      { href: "/weather", label: "Weather Forecast", icon: "cloud", i18nKey: "nav.weather" },
    ],
  },
  {
    heading: "ANALYTICS",
    items: [
      { href: "/recommendations", label: "AI Recommendations", icon: "sparkles" },
      { href: "/season", label: "Season & Yield", icon: "trending", i18nKey: "nav.season" },
      { href: "/alerts", label: "Alerts", icon: "alert" },
      { href: "/digest", label: "Daily Digest", icon: "calendar" },
    ],
  },
  {
    heading: "SYSTEM",
    items: [{ href: "/settings", label: "Settings", icon: "settings" }],
  },
];

/** Exact-match for the root route, prefix-match for everything below it. */
function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t, farm } = useApp();

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="px-5 pb-5 pt-5">
        <Link href="/" className="flex items-center gap-2.5" onClick={onNavigate}>
          <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-primary text-primary-ink shadow-[0_8px_18px_-10px_rgba(20,83,45,.9)]">
            <Icon name="leaf" size={18} strokeWidth={1.9} />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-[15px] font-bold tracking-tight text-ink">
              SmartHarvest
            </span>
            <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-good">
              <span className="live-dot" />
              <span className="font-mono uppercase tracking-[0.06em]">Live Sat-Link</span>
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="btn btn-primary mb-5 w-full"
          aria-current={isActive(pathname, "/") ? "page" : undefined}
        >
          <Icon name="target" size={15} />
          Field Diagnostics
        </Link>

        {GROUPS.map((group) => (
          <div key={group.heading} className="mb-5">
            <div className="tl mb-1.5 px-3">{group.heading}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    data-active={active}
                    aria-current={active ? "page" : undefined}
                    className="navlink"
                  >
                    <Icon name={item.icon} size={15} />
                    {item.i18nKey ? t(item.i18nKey) : item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-inset text-muted">
            <Icon name="user" size={15} />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[12.5px] font-semibold text-ink">
              Farmer Profile
            </span>
            <span className="block truncate font-mono text-[10.5px] text-muted">
              {farm ? `${farmIdLabel(farm)}` : "Agronomist ID #892"}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

function farmIdLabel(farm: { id?: string; farmId?: string }): string {
  const id = farm.id ?? farm.farmId ?? "";
  return id ? `Field ${id.slice(0, 8)}` : "Agronomist ID #892";
}
