'use client';

/**
 * Leaf Disease Scanner.
 *
 * Posts the photo straight to `POST /api/v1/disease/analyze` as multipart. The
 * backend runs the vision classifier, stores the image, and returns a full
 * diagnosis with organic and chemical treatment tracks.
 *
 * The crop hint matters: the analyzer routes grass-family crops (rice,
 * sugarcane, cotton, wheat) through a specialised morphological path instead of
 * the row-crop classifier, so leaving it on the wrong crop changes the answer.
 */

import { useCallback, useEffect, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import {
  Card,
  EmptyState,
  ErrorNote,
  KeyValue,
  Meter,
  PageHeader,
  StatCard,
  ToneBlock,
} from "@/components/ui";
import {
  confidencePctOf,
  diagnosisTitleOf,
  farmCropOf,
  severityTone,
} from "@/lib/normalize";
import type { Diagnosis } from "@/lib/types";

/** Mirrors the hints the backend classifier actually branches on. */
const CROP_OPTIONS = [
  "Tomato",
  "Potato",
  "Corn (Maize)",
  "Rice (Paddy)",
  "Sugarcane",
  "Cotton",
  "Wheat",
  "Apple",
];

export default function DiseaseScannerPage() {
  const { api, settings, farm, toast, ready } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [crop, setCrop] = useState("");
  const [result, setResult] = useState<Diagnosis | null>(null);
  const [history, setHistory] = useState<Diagnosis[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (farm) setCrop(farmCropOf(farm) === "—" ? "" : farmCropOf(farm));
  }, [farm]);

  /* Release the object URL whenever a new preview replaces it. */
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const loadHistory = useCallback(async () => {
    if (!ready) return;
    try {
      setHistory(await api.diseaseHistory(settings.selectedFarmId || undefined));
    } catch {
      setHistory([]);
    }
  }, [api, ready, settings.selectedFarmId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  function pick(next: File | null) {
    if (!next) return;
    if (!next.type.startsWith("image/")) {
      toast("Only image files can be analysed.", "warn");
      return;
    }
    setFile(next);
    setResult(null);
    setError(null);
  }

  async function analyze() {
    if (!file) {
      toast("Attach a leaf photo first.", "warn");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const diagnosis = await api.analyzeLeaf(file, {
        cropType: crop.trim() || undefined,
        farmId: settings.selectedFarmId || undefined,
      });
      setResult(diagnosis);
      toast(`Scan complete: ${diagnosisTitleOf(diagnosis)}`, "good");
      void loadHistory();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The vision model did not respond.");
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  const confidence = result ? confidencePctOf(result) : null;
  const healthy = result?.is_healthy === true;
  const tone = result ? (healthy ? "good" : severityTone(result.severity)) : "info";
  const treatment = result
    ? {
        organic: result.organic_treatment ?? result.organicTreatment ?? "",
        chemical: result.chemical_treatment ?? result.chemicalTreatment ?? "",
      }
    : null;

  return (
    <>
      <PageHeader
        title="Leaf Disease Scanner"
        subtitle="Convolutional vision model over Sentinel-grounded agronomy · PlantVillage-class taxonomy"
      >
        <span className="pill">
          <Icon name="bug" size={12} />
          {history.length} scan{history.length === 1 ? "" : "s"} on record
        </span>
      </PageHeader>

      {error && (
        <div className="mb-5">
          <ErrorNote message={error} />
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <Card title="Capture" icon="camera" meta={file ? file.name : "No file"} bodyClassName="card-body space-y-3.5">
          {/* A label is the drop target, so clicking it opens the picker natively
              and the hidden input stays a sibling rather than nested content. */}
          <label
            className="dropzone"
            htmlFor="leaf-upload"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              pick(event.dataTransfer.files?.[0] ?? null);
            }}
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- local object URL, not an optimisable asset
              <img src={preview} alt="Selected leaf sample" className="h-[190px] w-full object-cover" />
            ) : (
              <span className="flex h-[190px] flex-col items-center justify-center gap-2 text-muted">
                <Icon name="upload" size={22} />
                <span className="font-display text-[13.5px] font-semibold text-ink">Drop a leaf photo</span>
                <span className="text-[11.5px]">or click to browse · JPG / PNG</span>
              </span>
            )}
          </label>
          <input
            id="leaf-upload"
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => pick(event.target.files?.[0] ?? null)}
          />

          <label className="block">
            <span className="tl mb-1.5 block">Crop hint</span>
            <input
              className="field"
              list="crop-options"
              value={crop}
              onChange={(event) => setCrop(event.target.value)}
              placeholder="Let the model decide"
            />
            <datalist id="crop-options">
              {CROP_OPTIONS.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </label>

          <div className="flex gap-2.5">
            <button type="button" className="btn btn-primary flex-1" onClick={analyze} disabled={busy || !file}>
              <Icon name={busy ? "refresh" : "sparkles"} size={15} className={busy ? "spin" : undefined} />
              {busy ? "Classifying…" : "Analyze leaf"}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setFile(null);
                setResult(null);
              }}
              disabled={!file && !result}
            >
              <Icon name="close" size={14} />
              Clear
            </button>
          </div>

          <p className="text-[11.5px] leading-relaxed text-faint">
            Shoot a single leaf in daylight, filling the frame. The classifier reads lesion colour and
            texture, so blurred or shadowed samples lose confidence.
          </p>
        </Card>

        <div className="space-y-5">
          <Card
            title="Diagnosis"
            icon="flask"
            meta={result ? new Date(result.createdAt ?? Date.now()).toLocaleString("en-IN") : "Awaiting scan"}
          >
            {!result ? (
              <EmptyState
                icon="camera"
                title="No diagnosis yet"
                body="Attach a leaf photograph and run the classifier. Results include severity, symptoms and both treatment tracks."
              />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="tl mb-1">Identified</div>
                    <h3 className="font-display text-[22px] font-semibold leading-tight text-ink">
                      {diagnosisTitleOf(result)}
                    </h3>
                    {result.scientific_name ? (
                      <p className="mt-0.5 text-[12px] italic text-muted">{result.scientific_name}</p>
                    ) : null}
                  </div>
                  <span className={`status-chip status-chip-${tone}`}>
                    <Icon name={healthy ? "checkCircle" : "alert"} size={13} />
                    {healthy ? "Healthy tissue" : `${result.severity ?? "Unrated"} severity`}
                  </span>
                </div>

                {confidence !== null && (
                  <Meter
                    label="Model confidence"
                    value={`${confidence.toFixed(1)}%`}
                    percent={confidence}
                    tone={confidence > 75 ? "good" : confidence > 50 ? "warn" : "bad"}
                  />
                )}

                {result.symptoms && (
                  <ToneBlock tone={tone} icon="info" title="Observed symptoms">
                    {result.symptoms}
                  </ToneBlock>
                )}

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-line p-3.5">
                    <div className="tl mb-1.5 flex items-center gap-1.5 text-good">
                      <Icon name="leaf" size={12} /> Organic track
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-ink-soft">
                      {treatment?.organic || "No organic regimen recorded for this class."}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line p-3.5">
                    <div className="tl mb-1.5 flex items-center gap-1.5 text-warn">
                      <Icon name="flask" size={12} /> Chemical track
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-ink-soft">
                      {treatment?.chemical || "No chemical regimen recorded for this class."}
                    </p>
                  </div>
                </div>

                {result.preventive_actions && result.preventive_actions.length > 0 && (
                  <div>
                    <div className="tl mb-2">Preventive actions</div>
                    <ul className="space-y-1.5">
                      {result.preventive_actions.map((action, index) => (
                        <li key={index} className="flex gap-2.5 text-[12.5px] leading-relaxed text-ink-soft">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          {action}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.top_predictions && result.top_predictions.length > 0 && (
                  <div>
                    <div className="tl mb-2">Runner-up classes</div>
                    {result.top_predictions.slice(0, 3).map((p, index) => (
                      <KeyValue
                        key={`${p.disease}-${index}`}
                        label={p.disease ?? "Unknown"}
                        value={`${(((p.confidence ?? 0) <= 1 ? (p.confidence ?? 0) * 100 : p.confidence ?? 0)).toFixed(1)}%`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card title="Scan History" icon="history" meta={`${history.length} archived`} bodyClassName="p-0">
            {history.length === 0 ? (
              <p className="px-4 py-6 text-center text-[12.5px] text-muted">
                {ready ? "No scans stored for this field yet." : "Connect the backend to read history."}
              </p>
            ) : (
              <ul>
                {[...history]
                  .reverse()
                  .slice(0, 8)
                  .map((item, index) => {
                    const itemTone = item.is_healthy ? "good" : severityTone(item.severity);
                    return (
                      <li key={item.analysisId ?? index} className="listrow">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
                          style={{
                            background: `color-mix(in srgb, var(--${itemTone}) 12%, transparent)`,
                            color: `var(--${itemTone})`,
                          }}
                        >
                          <Icon name={item.is_healthy ? "sprout" : "bug"} size={15} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-ink">
                            {diagnosisTitleOf(item)}
                          </span>
                          <span className="mt-0.5 block truncate text-[11.5px] text-muted">
                            {item.crop ?? "Unknown crop"} · {item.severity ?? "—"} severity
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-muted">
                          {confidencePctOf(item).toFixed(0)}%
                        </span>
                        <span className="hidden shrink-0 font-mono text-[11px] text-faint sm:block">
                          {item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN") : "—"}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {result && (
        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <StatCard icon="sparkles" label="Confidence" value={`${(confidence ?? 0).toFixed(1)}%`} sub="Top class" tone={tone === "bad" ? "bad" : "good"} />
          <StatCard icon="shield" label="Verdict" value={healthy ? "Healthy" : (result.severity ?? "—")} sub={healthy ? "No action needed" : "Treatment advised"} tone={tone} />
          <StatCard icon="leaf" label="Crop" value={result.crop ?? crop ?? "—"} sub="Hint supplied" tone="info" />
          <StatCard icon="clock" label="Scanned" value={result.createdAt ? new Date(result.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—"} sub="Recorded to your account" />
        </div>
      )}
    </>
  );
}
