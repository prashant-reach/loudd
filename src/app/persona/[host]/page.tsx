"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { OptionsResponse } from "@/lib/options-types";

interface Answers {
  dinnerPartyOpinions: string;
  contrarianRule: string;
  canTalkHours: string;
  wouldNeverDo: string;
  decisionsWithNumbers: string;
  mistakeOnCamera: string;
  moneyGrowingUp: string;
  shiftMoment: string;
  phrasesISay: string;
  analogyReach: string;
  annoyingTake: string;
  hinglishRatio: "none" | "light" | "heavy";
  hinglishTrigger: string;
  happyToHost: string;
  neverAssignMe: string;
  rightToHost: string;
  flagshipSeries: string;
  questionLikeAnswering: string;
  contrarianIndiaPov: string;
}

const initial: Answers = {
  dinnerPartyOpinions: "",
  contrarianRule: "",
  canTalkHours: "",
  wouldNeverDo: "",
  decisionsWithNumbers: "",
  mistakeOnCamera: "",
  moneyGrowingUp: "",
  shiftMoment: "",
  phrasesISay: "",
  analogyReach: "",
  annoyingTake: "",
  hinglishRatio: "light",
  hinglishTrigger: "",
  happyToHost: "",
  neverAssignMe: "",
  rightToHost: "",
  flagshipSeries: "",
  questionLikeAnswering: "",
  contrarianIndiaPov: "",
};

const SECTIONS: Array<{ title: string; fields: Array<{ key: keyof Answers; label: string; required?: boolean; rows?: number; type?: "select" }> }> = [
  {
    title: "Money positions you'd defend",
    fields: [
      { key: "dinnerPartyOpinions", label: "3 finance opinions you'd defend at a dinner party (where most people would disagree)", required: true, rows: 3 },
      { key: "contrarianRule", label: "One mainstream finance 'rule' you think is wrong, and why", rows: 2 },
      { key: "canTalkHours", label: "A topic you could talk about for an hour without notes", rows: 2 },
      { key: "wouldNeverDo", label: "A topic you'd refuse to do a video on, and why", rows: 2 },
    ],
  },
  {
    title: "Lived experience (the anchor pool)",
    fields: [
      { key: "decisionsWithNumbers", label: "3 financial decisions you've made — with the actual numbers", required: true, rows: 4 },
      { key: "mistakeOnCamera", label: "One financial mistake you'd put on camera (with the cost)", required: true, rows: 3 },
      { key: "moneyGrowingUp", label: "Your relationship with money growing up (3–4 sentences)", rows: 3 },
      { key: "shiftMoment", label: "A specific moment when your view on money shifted", rows: 2 },
    ],
  },
  {
    title: "Texture and voice",
    fields: [
      { key: "phrasesISay", label: "3 phrases you say a lot in normal conversation", required: true, rows: 2 },
      { key: "analogyReach", label: "An analogy you naturally reach for when explaining things", rows: 2 },
      { key: "annoyingTake", label: "A finance take that *genuinely* annoys you when you hear it", rows: 2 },
      { key: "hinglishRatio", label: "How much do you mix in a second language (e.g. Hinglish)?", type: "select" },
      { key: "hinglishTrigger", label: "When do you switch languages? (emotion / family / specific words)", rows: 2 },
    ],
  },
  {
    title: "Range and red lines",
    fields: [
      { key: "happyToHost", label: "A topic outside your lived experience that you'd happily host the explainer on", rows: 2 },
      { key: "neverAssignMe", label: "A topic the system should NEVER assign to you", rows: 2 },
      { key: "rightToHost", label: "A topic you'd love to host but worry you don't have the right to", rows: 2 },
    ],
  },
  {
    title: "Signature angles",
    fields: [
      { key: "flagshipSeries", label: "If you were doing one ongoing series on this channel, what would it be?", rows: 2 },
      { key: "questionLikeAnswering", label: "A question you get asked a lot that you actually enjoy answering", rows: 2 },
      { key: "contrarianIndiaPov", label: "A contrarian POV you hold about this channel's niche specifically", rows: 2 },
    ],
  },
];

export default function PersonaPage() {
  const params = useParams<{ host: string }>();
  const host = params.host;
  const [hostName, setHostName] = useState<string | null | undefined>(undefined); // undefined = loading, null = unknown
  useEffect(() => {
    fetch("/api/options")
      .then((r) => r.json())
      .then((o: OptionsResponse) => setHostName(o.hosts.find((h) => h.slug === host)?.name ?? null))
      .catch(() => setHostName(null));
  }, [host]);
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>(initial);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof Answers>(key: K, value: Answers[K]) {
    setAnswers((a) => ({ ...a, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const resp = await fetch("/api/persona", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ host, answers }),
      });
      const data = (await resp.json()) as { ok?: boolean; error?: string; message?: string };
      if (!resp.ok || !data.ok) throw new Error(data.message ?? data.error ?? `HTTP ${resp.status}`);
      setSavedAt(new Date());
      setTimeout(() => router.push(`/bibles/hosts/${host}`), 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  if (hostName === undefined) {
    return <div className="text-ink-soft">Loading…</div>;
  }
  if (hostName === null) {
    return <div className="text-ink-soft">Unknown host: {host}</div>;
  }

  return (
    <form onSubmit={submit} className="max-w-2xl mx-auto space-y-8">
      <header>
        <Link href={`/bibles/hosts/${host}`} className="text-sm text-ink-mute hover:text-ink">
          ← {hostName}&apos;s bible
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight mt-2 mb-1">Persona questionnaire — {hostName}</h1>
        <p className="text-ink-soft text-sm">
          Fill once. Saves directly into your host bible under a &ldquo;Refined from questionnaire&rdquo; section.
          The Scriptwriter uses these answers to match your voice and lived experience.
        </p>
      </header>

      {SECTIONS.map((sec, i) => (
        <section key={i} className="space-y-3 border-l-2 border-ink-mute/20 pl-4">
          <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute">{sec.title}</h2>
          {sec.fields.map((f) => (
            <div key={f.key as string}>
              <label className="block text-sm text-ink-soft mb-1">{f.label}{f.required && <span className="text-red-700"> *</span>}</label>
              {f.type === "select" ? (
                <select
                  value={answers[f.key] as string}
                  onChange={(e) => set(f.key, e.target.value as Answers[typeof f.key])}
                  className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm"
                >
                  <option value="none">None — I stay in English</option>
                  <option value="light">Light — Hindi for warmth/emotion</option>
                  <option value="heavy">Heavy — natural switch</option>
                </select>
              ) : (
                <textarea
                  value={answers[f.key] as string}
                  onChange={(e) => set(f.key, e.target.value as Answers[typeof f.key])}
                  rows={f.rows ?? 2}
                  required={f.required}
                  className="w-full border border-ink-mute/30 rounded p-2 text-sm bg-paper-warm focus:outline-none focus:border-ink"
                />
              )}
            </div>
          ))}
        </section>
      ))}

      {error && <div className="border border-red-300 bg-red-50 text-red-800 rounded p-3 text-sm font-mono">{error}</div>}
      {savedAt && <p className="text-sm text-emerald-700">Saved at {savedAt.toLocaleTimeString()}. Redirecting…</p>}

      <button
        type="submit"
        disabled={saving}
        className="bg-ink text-paper font-medium px-6 py-3 rounded disabled:bg-ink-mute/40 hover:bg-ink-soft"
      >
        {saving ? "Saving…" : "Save to bible"}
      </button>
    </form>
  );
}
