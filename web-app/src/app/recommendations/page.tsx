'use client';

/**
 * AI Recommendations.
 *
 * Two halves that answer different questions. The top half is the rule
 * engine's structured output — irrigation, fertilizer, disease, weather and
 * hygiene advice generated from the field's real NDVI, weather and scan history.
 * The bottom half is the Gemini chatbot, which is free-form and answers in the
 * interface language.
 *
 * The engine and the chatbot can disagree: the engine is deterministic, the
 * chatbot is a language model grounded in a context snapshot. Both are shown
 * with their provenance rather than merged into one authoritative answer.
 */

import { useEffect, useRef, useState } from "react";

import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";
import {
  createRecognition,
  recognitionSupported,
  speak,
  speechLocaleFor,
  stopSpeaking,
  synthesisSupported,
  type VoiceRecognition,
} from "@/lib/voice";
import {
  Card,
  EmptyState,
  ErrorNote,
  PageHeader,
  Skeleton,
  ToneBlock,
} from "@/components/ui";
import { farmNameOf, recommendationsOf } from "@/lib/normalize";
import type { Recommendation } from "@/lib/types";

const SECTION_ICON: Record<string, string> = {
  Irrigation: "droplet",
  Fertilizer: "flask",
  Disease: "bug",
  Weather: "cloud",
  "Field hygiene": "shield",
};

const SUGGESTIONS = [
  "When should I irrigate this week?",
  "Is my nitrogen level adequate for this stage?",
  "What do the latest NDVI values mean for yield?",
];

interface Turn {
  role: "user" | "assistant";
  text: string;
}

export default function RecommendationsPage() {
  const { api, settings, farm, lang, ready, t } = useApp();
  const [rec, setRec] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const recRef = useRef<VoiceRecognition | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const farmId = settings.selectedFarmId;

  useEffect(() => {
    if (!ready || !farmId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .recommendations(farmId)
      .then((data) => {
        if (!cancelled) setRec(data);
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Recommendation engine unavailable.");
          setRec(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api, farmId, ready]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [turns]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || asking) return;
    setAsking(true);
    setAskError(null);
    setDraft("");
    const before = turns;
    setTurns([...before, { role: "user", text }]);
    try {
      // Replay the whole transcript with role tags so the backend can separate
      // conversation history from the new message and answer in context.
      const history = before.map((turn) => ({ role: turn.role, content: turn.text }));
      const reply = await api.askChatbot(text, { farmId, history, language: lang });
      const answer = reply.reply ?? reply.response ?? reply.answer ?? "No response returned.";
      setTurns((prev) => [...prev, { role: "assistant", text: answer }]);
      if (autoSpeak) speak(answer, speechLocaleFor(lang));
    } catch (caught) {
      /* Roll the transcript back so a failed turn is not left half-sent. */
      setTurns(before);
      setDraft(text);
      setAskError(caught instanceof Error ? caught.message : "The advisor did not respond.");
    } finally {
      setAsking(false);
    }
  }

  const rows = recommendationsOf(rec);

  // Toggle the microphone. Speech is dropped into the draft box so the farmer
  // can review/correct before sending rather than firing blind.
  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = createRecognition(
      speechLocaleFor(lang),
      (heard) => setDraft((current) => (current ? `${current} ${heard}` : heard)),
      () => setListening(false),
    );
    if (!rec) return;
    recRef.current = rec;
    stopSpeaking();
    setListening(true);
    rec.start();
  }

  // Stop any playback / capture when leaving the page.
  useEffect(
    () => () => {
      recRef.current?.stop();
      stopSpeaking();
    },
    [],
  );

  return (
    <>
      <PageHeader
        title="AI Advisory Engine"
        subtitle={
          farm
            ? `Decision support for ${farmNameOf(farm)} · satellite, weather and vision-model inputs`
            : "Decision support driven by satellite, weather and vision-model inputs"
        }
      >
        <span className="pill">
          <Icon name="sparkles" size={12} />
          {rows.length} guidance tracks
        </span>
      </PageHeader>

      {error && (
        <div className="mb-5">
          <ErrorNote message={error} />
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <Card title="Generated Recommendations" icon="chart" meta={rec?.createdAt ? new Date(rec.createdAt).toLocaleString("en-IN") : "—"} bodyClassName="card-body space-y-3.5">
            {loading ? (
              <>
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </>
            ) : rows.length === 0 ? (
              <EmptyState
                icon="sparkles"
                title="No advice generated yet"
                body="The engine writes recommendations once a field has NDVI, weather or scan inputs to reason over. Run a satellite analysis first."
              />
            ) : (
              rows.map((row) => (
                <article key={row.label} className="rec-block">
                  <header className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-tint text-primary">
                      <Icon name={SECTION_ICON[row.label] ?? "info"} size={14} />
                    </span>
                    <h3 className="font-display text-[13px] font-semibold uppercase tracking-[0.07em] text-ink-soft">
                      {row.label}
                    </h3>
                  </header>
                  <p className="mt-2 text-[13px] leading-relaxed text-ink">{row.text}</p>
                </article>
              ))
            )}

            {rec?.disclaimer && (
              <p className="border-t border-line pt-3 text-[11.5px] leading-relaxed text-faint">
                {rec.disclaimer}
              </p>
            )}
          </Card>

          {rec?.harvestWindow && (
            <Card title="Harvest Window" icon="calendar" bodyClassName="card-body">
              <ToneBlock tone="info" icon="clock" title={rec.harvestWindow}>
                Derived from the crop calendar stored against this field.
              </ToneBlock>
            </Card>
          )}
        </div>

        <Card
          title="Ask Your Farm Advisor"
          icon="chat"
          meta={lang.toUpperCase()}
          bodyClassName="card-body flex min-h-[420px] flex-col gap-3"
        >
          <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto pr-1">
            {turns.length === 0 ? (
              <div className="space-y-2">
                <p className="text-[12.5px] leading-relaxed text-muted">
                  Grounded in this field's live weather, soil, scan history and NDVI. Try one of:
                </p>
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    className="chip"
                    onClick={() => void ask(suggestion)}
                  >
                    <Icon name="sparkles" size={12} />
                    {suggestion}
                  </button>
                ))}
              </div>
            ) : (
              turns.map((turn, index) => (
                <div key={index} className={turn.role === "user" ? "bubble-user" : "bubble-bot"}>
                  {turn.role === "assistant" && (
                    <span className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-primary">
                      <Icon name="leaf" size={11} /> Advisor
                      {synthesisSupported() && (
                        <button
                          type="button"
                          className="ml-1 inline-flex items-center gap-1 rounded-full border border-line px-1.5 py-0.5 text-[10px] normal-case tracking-normal text-muted hover:text-primary"
                          onClick={() => speak(turn.text, speechLocaleFor(lang))}
                          title={t("chat.speak")}
                          aria-label={t("chat.speak")}
                        >
                          <Icon name="speaker" size={11} />
                          {t("chat.speak")}
                        </button>
                      )}
                    </span>
                  )}
                  <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed">{turn.text}</p>
                </div>
              ))
            )}
            {asking && (
              <div className="bubble-bot">
                <span className="flex items-center gap-2 text-[12px] text-muted">
                  <Icon name="refresh" size={13} className="spin" />
                  Consulting field data…
                </span>
              </div>
            )}
          </div>

          {askError && <ErrorNote message={askError} />}

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void ask(draft);
            }}
          >
            {recognitionSupported() && (
              <button
                type="button"
                className="btn btn-ghost shrink-0"
                onClick={toggleMic}
                data-listening={listening}
                aria-pressed={listening}
                title={listening ? t("chat.micStop") : t("chat.mic")}
              >
                <Icon name={listening ? "stop" : "mic"} size={16} />
              </button>
            )}
            <input
              className="field flex-1"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={listening ? "Listening…" : "Ask about irrigation, nutrients, pests…"}
              aria-label="Question for the farm advisor"
              disabled={asking}
            />
            <button type="submit" className="btn btn-primary" disabled={asking || !draft.trim()}>
              <Icon name="arrowRight" size={15} />
              Ask
            </button>
          </form>
          {synthesisSupported() && (
            <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted">
              <input
                type="checkbox"
                className="accent-[rgb(20,83,45)]"
                checked={autoSpeak}
                onChange={(event) => setAutoSpeak(event.target.checked)}
              />
              Read every answer aloud
            </label>
          )}
          <p className="text-[11px] leading-relaxed text-faint">
            Answers arrive in {lang === "en" ? "English" : lang.toUpperCase()} because the interface language is
            sent with the request.
          </p>
        </Card>
      </div>
    </>
  );
}
