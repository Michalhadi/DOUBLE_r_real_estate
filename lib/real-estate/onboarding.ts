"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { EMPTY_FORM, QUAL_QUESTIONS, type DraftForm } from "./projects-data";

export interface Onboarding {
  step: number;
  furthest: number;
  completed: boolean;
  account: { company: string; name: string; email: string; phone: string; password: string };
  modules: { rep: boolean; whatsapp: boolean; voice: boolean; list: boolean; calendar: boolean; media: boolean };
  plan: "Starter" | "Growth" | "Scale";
  sources: { meta: boolean; google: boolean; website: boolean; sheet: string; crm: string; test: "idle" | "waiting" | "ok" };
  project: DraftForm;
  qual: Record<string, boolean>;
  whatsapp: { connected: boolean; consent: boolean; template: "draft" | "submitted" | "approved" };
  calendar: { connected: boolean; length: string; place: string };
  team: string[];
}

export const DEFAULT_ONBOARDING: Onboarding = {
  step: 1, furthest: 1, completed: false,
  account: { company: "", name: "", email: "", phone: "", password: "" },
  modules: { rep: true, whatsapp: true, voice: true, list: true, calendar: true, media: true },
  plan: "Growth",
  sources: { meta: true, google: false, website: true, sheet: "", crm: "None", test: "idle" },
  project: EMPTY_FORM,
  qual: Object.fromEntries(QUAL_QUESTIONS.map((q) => [q.id, q.on])),
  whatsapp: { connected: false, consent: false, template: "draft" },
  calendar: { connected: false, length: "45", place: "" },
  team: [],
};

const KEY = "re-onboarding-v1";
const EVENT = "re-onboarding-change";

const read = () => { try { return window.localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb); window.addEventListener(EVENT, cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVENT, cb); };
}

function parse(raw: string): Onboarding {
  if (!raw) return DEFAULT_ONBOARDING;
  try {
    const t = JSON.parse(raw) as Partial<Onboarding>;
    return {
      ...DEFAULT_ONBOARDING, ...t,
      account: { ...DEFAULT_ONBOARDING.account, ...t.account }, modules: { ...DEFAULT_ONBOARDING.modules, ...t.modules },
      sources: { ...DEFAULT_ONBOARDING.sources, ...t.sources }, project: { ...EMPTY_FORM, ...t.project },
      qual: { ...DEFAULT_ONBOARDING.qual, ...t.qual }, whatsapp: { ...DEFAULT_ONBOARDING.whatsapp, ...t.whatsapp },
      calendar: { ...DEFAULT_ONBOARDING.calendar, ...t.calendar },
    };
  } catch { return DEFAULT_ONBOARDING; }
}

export function useOnboarding(): [Onboarding, (fn: (s: Onboarding) => Onboarding) => void, boolean] {
  const raw = useSyncExternalStore(subscribe, read, () => null as unknown as string);
  const hydrated = raw !== null;
  const state = useMemo(() => parse(raw ?? ""), [raw]);
  const set = useCallback((fn: (s: Onboarding) => Onboarding) => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(fn(parse(read()))));
      window.dispatchEvent(new Event(EVENT));
    } catch { /* ignore */ }
  }, []);
  return [state, set, hydrated];
}

export function resetOnboarding() {
  try { window.localStorage.removeItem(KEY); window.dispatchEvent(new Event(EVENT)); } catch { /* ignore */ }
}
