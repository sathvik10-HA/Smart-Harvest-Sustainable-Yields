'use client';

/**
 * Alerts.
 *
 * Two stores feed this screen and they are deliberately not merged:
 * `GET /notifications` is account-wide, while `GET /farms/{id}/alerts` is
 * scoped to the selected parcel. They also disagree on how a read flag is
 * spelled — `read` on notifications, `isRead` on farm alerts — which
 * `lib/normalize.ts#isRead` hides.
 *
 * Marking as read issues a real PATCH; the row updates optimistically and
 * reverts if the call fails, so the badge count never lies.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import {
  Card,
  EmptyState,
  ErrorNote,
  PageHeader,
  Segmented,
  Skeleton,
  StatCard,
} from "@/components/ui";
import {
  alertIdOf,
  farmNameOf,
  isRead,
  notifIdOf,
  severityTone,
} from "@/lib/normalize";
import type { AppNotification, FarmAlert } from "@/lib/types";

type Filter = "all" | "unread";
type Scope = "both" | "account" | "field";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "ALL" },
  { value: "unread", label: "UNREAD" },
];

const SCOPES: { value: Scope; label: string }[] = [
  { value: "both", label: "BOTH" },
  { value: "account", label: "ACCOUNT" },
  { value: "field", label: "FIELD" },
];

function stamp(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export default function AlertsPage() {
  const { api, settings, farm, ready, toast } = useApp();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [alerts, setAlerts] = useState<FarmAlert[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [scope, setScope] = useState<Scope>("both");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const farmId = settings.selectedFarmId;

  const load = useCallback(async () => {
    if (!ready) return;
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.notifications(),
      farmId ? api.farmAlerts(farmId) : Promise.resolve([] as FarmAlert[]),
    ]);
    const [n, a] = results;
    setNotifications(n.status === "fulfilled" ? n.value : []);
    setAlerts(a.status === "fulfilled" ? a.value : []);
    const failed = results.find((r) => r.status === "rejected");
    if (failed && failed.status === "rejected") {
      setError(failed.reason instanceof Error ? failed.reason.message : "Could not read the alert stores.");
    }
    setLoading(false);
  }, [api, farmId, ready]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markNotification(item: AppNotification) {
    const id = notifIdOf(item);
    setBusyId(id);
    const previous = notifications;
    setNotifications((list) => list.map((n) => (notifIdOf(n) === id ? { ...n, read: true } : n)));
    try {
      await api.markNotificationRead(id);
    } catch (caught) {
      setNotifications(previous);
      toast(caught instanceof Error ? caught.message : "Could not mark that notice as read.", "bad");
    } finally {
      setBusyId(null);
    }
  }

  async function markAlert(item: FarmAlert) {
    const id = alertIdOf(item);
    setBusyId(id);
    const previous = alerts;
    setAlerts((list) => list.map((a) => (alertIdOf(a) === id ? { ...a, isRead: true } : a)));
    try {
      await api.markFarmAlertRead(farmId, id);
    } catch (caught) {
      setAlerts(previous);
      toast(caught instanceof Error ? caught.message : "Could not acknowledge that alert.", "bad");
    } finally {
      setBusyId(null);
    }
  }

  const showAccount = scope !== "field";
  const showField = scope !== "account";
  const onlyUnread = filter === "unread";

  const visibleNotifications = useMemo(
    () => notifications.filter((n) => !onlyUnread || !isRead(n)),
    [notifications, onlyUnread],
  );
  const visibleAlerts = useMemo(
    () => alerts.filter((a) => !onlyUnread || !isRead(a)),
    [alerts, onlyUnread],
  );

  const unreadCount =
    notifications.filter((n) => !isRead(n)).length + alerts.filter((a) => !isRead(a)).length;
  const critical = alerts.filter((a) => severityTone(a.severity) === "bad").length;

  return (
    <>
      <PageHeader
        title="Alerts & Notices"
        subtitle={farm ? `Account-wide notices plus anything raised on ${farmNameOf(farm)}` : "Account-wide notices and field incidents"}
      >
        <Segmented value={filter} options={FILTERS} onChange={setFilter} />
        <Segmented value={scope} options={SCOPES} onChange={setScope} />
        <button type="button" className="btn btn-ghost" onClick={() => void load()} disabled={loading}>
          <Icon name="refresh" size={15} className={loading ? "spin" : undefined} />
          Reload
        </button>
      </PageHeader>

      {error && (
        <div className="mb-5">
          <ErrorNote message={error} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <StatCard icon="bell" label="Total Notices" value={notifications.length} sub="Against your account" tone="info" />
        <StatCard icon="alert" label="Field Alerts" value={alerts.length} sub={farm ? farmNameOf(farm) : "No field selected"} tone="warn" />
        <StatCard icon="clock" label="Awaiting Action" value={unreadCount} sub={unreadCount ? "Unread across both stores" : "Everything read"} tone={unreadCount ? "bad" : "good"} />
        <StatCard icon="shield" label="High Severity" value={critical} sub="Field alerts rated severe" tone={critical ? "bad" : "good"} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {showAccount && (
          <Card
            title="Account Notices"
            icon="bell"
            meta={`${visibleNotifications.length} shown`}
            bodyClassName="p-0"
          >
            {loading && notifications.length === 0 ? (
              <div className="space-y-3 p-4">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : visibleNotifications.length === 0 ? (
              <EmptyState
                icon="bell"
                title="Nothing to show"
                body={onlyUnread ? "Every notice has been read." : "No notices exist for this account."}
              />
            ) : (
              <ul>
                {visibleNotifications.map((item) => {
                  const tone = severityTone(item.severity);
                  const read = isRead(item);
                  const id = notifIdOf(item);
                  return (
                    <li key={id} className="alert-row" data-read={read}>
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
                        style={{
                          background: `color-mix(in srgb, var(--${tone}) 12%, transparent)`,
                          color: `var(--${tone})`,
                        }}
                      >
                        <Icon name={tone === "bad" || tone === "warn" ? "alert" : "info"} size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-ink">{item.title ?? "Notice"}</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{item.message}</p>
                        <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-faint">
                          {item.type ?? "system"} · {stamp(item.createdAt)}
                        </p>
                      </div>
                      {!read && (
                        <button
                          type="button"
                          className="btn btn-ghost !px-2.5 !py-1.5 !text-[11.5px]"
                          onClick={() => void markNotification(item)}
                          disabled={busyId === id}
                        >
                          <Icon name="check" size={13} />
                          Mark read
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}

        {showField && (
          <Card
            title="Field Alerts"
            icon="alert"
            meta={farm ? farmNameOf(farm) : "No field selected"}
            bodyClassName="p-0"
          >
            {!farmId ? (
              <EmptyState icon="pin" title="No field selected" body="Pick a parcel in the top bar to read its alert log." />
            ) : loading && alerts.length === 0 ? (
              <div className="space-y-3 p-4">
                <Skeleton className="h-14 w-full" />
              </div>
            ) : visibleAlerts.length === 0 ? (
              <EmptyState
                icon="shield"
                title="Field is clear"
                body={
                  onlyUnread
                    ? "No unread alerts on this parcel."
                    : "Nothing has been raised against this field. Alerts appear when a threshold is crossed."
                }
              />
            ) : (
              <ul>
                {visibleAlerts.map((item) => {
                  const tone = severityTone(item.severity);
                  const read = isRead(item);
                  const id = alertIdOf(item);
                  return (
                    <li key={id} className="alert-row" data-read={read}>
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
                        style={{
                          background: `color-mix(in srgb, var(--${tone}) 12%, transparent)`,
                          color: `var(--${tone})`,
                        }}
                      >
                        <Icon name={tone === "good" ? "checkCircle" : "alert"} size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-ink">{item.title ?? "Alert"}</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{item.message}</p>
                        <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-faint">
                          {item.severity ?? "info"} · {stamp(item.createdAt)}
                        </p>
                      </div>
                      {!read && (
                        <button
                          type="button"
                          className="btn btn-ghost !px-2.5 !py-1.5 !text-[11.5px]"
                          onClick={() => void markAlert(item)}
                          disabled={busyId === id}
                        >
                          <Icon name="check" size={13} />
                          Acknowledge
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
