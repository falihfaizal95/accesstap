"use client";

import type { FieldKey, Lang, Profile, SessionView, Visit } from "./types";

// ---------------- Local identity ----------------
// The phone keeps only its card token. The station code links a phone to a kiosk screen
// (same browser for the split-screen demo, or typed in for two separate devices).

const TOKEN_KEY = "accesstap.token";
const STATION_KEY = "accesstap.station";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}
export function setToken(t: string | null) {
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event("accesstap-identity"));
}

export function getStation(): string {
  let s = localStorage.getItem(STATION_KEY);
  if (!s) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    s = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => chars[b % chars.length]).join("");
    localStorage.setItem(STATION_KEY, s);
  }
  return s;
}
export function setStation(s: string) {
  localStorage.setItem(STATION_KEY, s.toUpperCase());
  window.dispatchEvent(new Event("accesstap-identity"));
}

// ---------------- API ----------------

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  createProfile: () => req<Profile>("/profile", { method: "POST" }),
  getProfile: (t: string) => req<Profile>(`/profile/${t}`),
  updateProfile: (t: string, patch: Partial<Profile>) =>
    req<Profile>(`/profile/${t}`, { method: "PUT", body: JSON.stringify(patch) }),
  resetProfile: (t: string) => req<Profile>("/reset", { method: "POST", body: JSON.stringify({ token: t }) }),
  setStationKiosk: (station: string, kioskId: string) =>
    req(`/station/${station}`, { method: "POST", body: JSON.stringify({ kioskId }) }),
  tap: (station: string, token: string, via: "phone" | "card") =>
    req<SessionView>("/tap", { method: "POST", body: JSON.stringify({ station, token, via }) }),
  session: (station: string) => req<{ view: SessionView | null }>(`/session/${station}`),
  approve: (station: string, token: string, decision: "once" | "always" | "deny", fields: FieldKey[]) =>
    req<SessionView>(`/session/${station}/approve`, {
      method: "POST",
      body: JSON.stringify({ token, decision, fields }),
    }),
  complete: (station: string, summary: string) =>
    req<Visit>(`/session/${station}/complete`, { method: "POST", body: JSON.stringify({ summary }) }),
  cancel: (station: string) => req(`/session/${station}`, { method: "DELETE" }),
  visits: (t: string) => req<Visit[]>(`/visits/${t}`),
};

// ---------------- Feedback: voice, sound, haptics ----------------

export function speak(text: string, opts: { rate?: number; lang?: Lang } = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = opts.rate ?? 1;
  u.lang = opts.lang === "es" ? "es-US" : "en-US";
  const voice = synth.getVoices().find((v) => v.lang.startsWith(u.lang.slice(0, 2)) && v.localService);
  if (voice) u.voice = voice;
  synth.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

let audioCtx: AudioContext | null = null;
/** Short confirmation chime made with Web Audio (no sound files needed). */
export function chime(kind: "ok" | "tap" | "alert" = "ok") {
  try {
    audioCtx ??= new AudioContext();
    const ctx = audioCtx;
    const notes = kind === "ok" ? [660, 880] : kind === "tap" ? [520] : [440, 330];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t0 = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.25);
    });
  } catch {
    /* audio not available */
  }
}

export function buzz(pattern: number | number[] = 30) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
}

// ---------------- Formatting ----------------

export const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const lastDigits = (s: string, n = 4) => s.replace(/[^A-Za-z0-9]/g, "").slice(-n);
export const mask = (s: string, n = 4) => `•••• ${lastDigits(s, n)}`;

export function formatDob(iso: string, lang: Lang = "en") {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(lang === "es" ? "es-US" : "en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function timeAgo(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return "Just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
