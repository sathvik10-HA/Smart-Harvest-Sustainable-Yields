/**
 * Voice helpers for the farm advisor (speech-to-text + text-to-speech) using
 * the browser Web Speech APIs. Kept out of the page component so the transcript
 * UI stays readable and the feature-detection lives in one place.
 *
 * Support note: SpeechRecognition is behind a vendor prefix in most browsers and
 * has no DOM TypeScript types, so the recognizer is intentionally loosely typed.
 * Callers must feature-detect via `recognitionSupported()` before showing a mic.
 */

import type { Lang } from "./i18n";

/** Map our locale codes to BCP-47 tags Web Speech understands. */
const SPEECH_LOCALES: Partial<Record<Lang, string>> = {
  en: "en-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  ta: "ta-IN",
  te: "te-IN",
  ml: "ml-IN",
  bn: "bn-IN",
  mr: "mr-IN",
  gu: "gu-IN",
  pa: "pa-IN",
  or: "or-IN",
  as: "as-IN",
  ur: "ur-IN",
  ne: "ne-NP",
  mai: "hi-IN",
  doi: "hi-IN",
  kok: "hi-IN",
  sd: "sd-PK",
  ks: "ur-IN",
  mni: "bn-IN",
  brx: "hi-IN",
  sat: "hi-IN",
  sa: "sa-IN",
};

export function speechLocaleFor(lang: Lang): string {
  return SPEECH_LOCALES[lang] ?? "en-IN";
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function recognitionCtor(): any | null {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

export function recognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

export function synthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export interface VoiceRecognition {
  start: () => void;
  stop: () => void;
}

/**
 * Create a one-shot recognizer. `onResult` fires with the latest transcript;
 * `onEnd` fires whether it succeeded, was stopped, or errored, so callers can
 * always reset their "listening" flag.
 */
export function createRecognition(
  locale: string,
  onResult: (text: string) => void,
  onEnd: () => void,
): VoiceRecognition | null {
  const Ctor = recognitionCtor();
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = locale;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  rec.onresult = (event: any) => {
    const transcript = event?.results?.[0]?.[0]?.transcript;
    if (transcript) onResult(String(transcript).trim());
  };
  rec.onerror = () => onEnd();
  rec.onend = () => onEnd();
  return {
    start: () => {
      try {
        rec.start();
      } catch {
        /* Already started — ignore. */
      }
    },
    stop: () => {
      try {
        rec.stop();
      } catch {
        /* Ignore. */
      }
    },
  };
}

/** Speak `text` aloud, cancelling anything already queued. */
export function speak(text: string, locale: string): void {
  if (!synthesisSupported() || !text) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 1;
  // Prefer a voice matching the target locale when the OS exposes one.
  const voice = synth.getVoices().find((v) => v.lang?.toLowerCase() === locale.toLowerCase());
  if (voice) utterance.voice = voice;
  synth.speak(utterance);
}

export function stopSpeaking(): void {
  if (synthesisSupported()) window.speechSynthesis.cancel();
}
