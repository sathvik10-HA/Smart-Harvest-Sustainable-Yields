'use client';

/**
 * Persistent chrome around every page: fixed sidebar on desktop, slide-over
 * drawer on small screens, sticky top bar, and the toast layer.
 *
 * Pages render into `children` below, so route changes never remount the shell
 * or drop the field selection.
 */

import { useEffect, useState, type ReactNode } from "react";

import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { Toaster } from "./ui";
import { Icon } from "./Icon";
import { useApp } from "./AppProvider";

export function Shell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const { ready, online, settings, farmsError } = useApp();

  /* Close the drawer on Escape, and lock body scroll while it is open. */
  useEffect(() => {
    if (!navOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setNavOpen(false);
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [navOpen]);

  return (
    <div className="flex min-h-screen">
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-screen w-[236px] shrink-0 border-r border-line lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setNavOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[270px] border-r border-line shadow-[var(--shadow-pop)]">
            <Sidebar onNavigate={() => setNavOpen(false)} />
            <button
              type="button"
              onClick={() => setNavOpen(false)}
              aria-label="Close navigation"
              className="icon-btn absolute right-3 top-4"
            >
              <Icon name="close" size={15} />
            </button>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenNav={() => setNavOpen(true)} />

        {/* Offline banner — the whole product depends on the FastAPI service. */}
        {ready && !online && (
          <div className="flex items-center gap-2.5 border-b border-[var(--warn)]/30 bg-warn-tint px-4 py-2.5 text-[12.5px] text-warn lg:px-6">
            <Icon name="alert" size={14} />
            <span className="font-semibold">Backend offline.</span>
            <span className="text-ink-soft">
              Nothing at {settings.apiBaseUrl}
              {farmsError ? ` — ${farmsError}` : ""}. Start it with
              <code className="mx-1.5 rounded bg-surface px-1.5 py-0.5 font-mono text-[11px]">
                uvicorn app.main:app --port 8000
              </code>
              or change the URL in Settings.
            </span>
          </div>
        )}

        <main className="flex-1 px-4 py-6 lg:px-7">{children}</main>

        <footer className="border-t border-line px-4 py-4 text-center lg:px-7">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint">
            Smart Harvest · Sentinel-2 multispectral · 10 m per pixel
          </p>
        </footer>
      </div>

      <Toaster />
    </div>
  );
}
