"use client";

import { useEffect, useRef, useState } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
}

function uuid(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

const STARTER_PROMPTS = [
  "What IPs do we have, and which is currently flagship?",
  "Suggest three post ideas for each host this week.",
  "Compare the voice rules of our hosts.",
  "What does our anti-AI-tells bible say about hedge adverbs?",
];

export default function ManagerChatPage() {
  const [history, setHistory] = useState<Message[]>([]);
  const [threadId, setThreadId] = useState<string>("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setThreadId(uuid());
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [history, loading]);

  async function send(userMessage: string) {
    if (!userMessage.trim() || loading) return;
    setError(null);
    setInput("");
    const newHistory: Message[] = [...history, { role: "user", content: userMessage }];
    setHistory(newHistory);
    setLoading(true);
    try {
      const resp = await fetch("/api/manager", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ threadId, history, userMessage }),
      });
      if (!resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { message?: string; error?: string };
        throw new Error(data.message ?? data.error ?? `HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { reply: string; history: Message[] };
      setHistory(data.history);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      // roll back: remove the user message that failed
      setHistory(history);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col h-[calc(100vh-220px)]">
      <header className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Manager Chat</h1>
        <p className="text-ink-soft text-sm">
          Talk to the orchestrator. It reads the bible at runtime, knows the IPs/hosts/formats, and can answer questions or suggest content directions.
        </p>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto border border-ink-mute/20 rounded-lg p-5 bg-paper space-y-4">
        {history.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-ink-mute">Try a starter:</p>
            <div className="flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  className="text-left text-sm border border-ink-mute/30 rounded px-3 py-2 hover:bg-paper-warm transition"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        {history.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-ink text-paper"
                  : "bg-paper-warm border border-ink-mute/15"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-paper-warm border border-ink-mute/15 rounded-lg px-4 py-3 text-sm text-ink-mute italic">
              Manager is thinking…
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-3 border border-red-300 bg-red-50 text-red-800 rounded px-3 py-2 text-xs font-mono">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask the manager something…"
          disabled={loading}
          className="flex-1 border border-ink-mute/30 rounded px-4 py-2.5 bg-paper-warm focus:outline-none focus:border-ink"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-ink text-paper font-medium px-5 rounded disabled:bg-ink-mute/40"
        >
          Send
        </button>
      </form>
    </div>
  );
}
