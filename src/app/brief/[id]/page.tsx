import { HostTag } from "@/components/host-tag";
import { loadChannel } from "@/config/channel";
import { notFound } from "next/navigation";

import { loadBundle } from "@/lib/bundles";
import { getPostForScript } from "@/lib/persistence/posts";
import { BriefActions } from "./brief-actions";

// Public-ish page — accessible without login. This is what gets shared with the editor.
export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const bundle = await loadBundle(id);
  if (!bundle) notFound();
  const post = await getPostForScript(id).catch(() => null);
  const postState = post
    ? {
        status: post.status,
        videoAssetUrl: post.videoAssetUrl,
        cutApprovedAt: post.cutApprovedAt ? post.cutApprovedAt.toISOString() : null,
        scheduledFor: post.scheduledFor ? post.scheduledFor.toISOString() : null,
        publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
      }
    : null;

  const { input, script, editorBrief, caption } = bundle;

  return (
    <article className="max-w-3xl mx-auto">
      <header className="mb-10">
        <p className="text-xs text-ink-mute font-mono uppercase tracking-wider mb-2">
          Brief · {id}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight mb-2">{input.topic}</h1>
        <p className="text-ink-soft">
          <HostTag slug={input.host} />
          {" · "}
          <code className="font-mono text-sm">{input.ipSlug}</code>
          {" · "}
          <code className="font-mono text-sm">{input.formatSlug}</code>
          {" · "}
          <span className="capitalize">{input.mode} mode</span>
          {" · "}
          ~{script.word_count_estimate} words
        </p>
      </header>

      <Section title="Cover frame">
        <div className="bg-paper-warm border border-ink-mute/15 rounded-lg p-4 font-mono">
          <p className="text-xl font-medium">&ldquo;{script.cover_text}&rdquo;</p>
          <p className="text-xs text-ink-mute mt-3">
            Face position: <strong>{script.cover_face_position}</strong> · Audio:{" "}
            <strong>{script.audio_strategy}</strong>
          </p>
        </div>
      </Section>

      {/* Beats. Skip beat[0] if it duplicates the hook (common), beat[last] if it duplicates the settle line. */}
      <Section title="Script (time-coded)">
        {(() => {
          const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
          const beats = script.beats;
          const firstDup = beats[0] && script.hook && norm(beats[0].line) === norm(script.hook);
          const lastIdx = beats.length - 1;
          const lastDup = beats[lastIdx] && script.settle_line && norm(beats[lastIdx].line) === norm(script.settle_line);
          const display = beats.filter((_, i) => !(firstDup && i === 0) && !(lastDup && i === lastIdx));
          return (
            <>
              {/* Hook always shown as the first beat with a 'HOOK' label */}
              <ol className="space-y-3">
                <li className="flex gap-4">
                  <span className="shrink-0 font-mono text-xs text-amber-700 pt-1 w-20">0–1.7s · HOOK</span>
                  <span className="flex-1 italic">{script.hook}</span>
                </li>
                {display.map((b, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="shrink-0 font-mono text-xs text-ink-mute pt-1 w-20">{b.time}</span>
                    <span className="flex-1">
                      <HostTag slug={b.speaker} className="font-medium" suffix=":" />{" "}
                      {b.line}
                    </span>
                  </li>
                ))}
                {/* Settle always shown as the closing line with a 'SETTLE' label */}
                <li className="flex gap-4">
                  <span className="shrink-0 font-mono text-xs text-emerald-700 pt-1 w-20">SETTLE</span>
                  <span className="flex-1 italic">{script.settle_line}</span>
                </li>
              </ol>
            </>
          );
        })()}
      </Section>

      <Section title="On-screen text">
        <ul className="space-y-2">
          {script.on_screen_text_beats.map((t, i) => (
            <li key={i} className="flex gap-4 items-baseline">
              <span className="shrink-0 font-mono text-xs text-ink-mute w-20">{t.time}</span>
              <span className="text-xs uppercase tracking-wider text-ink-mute w-24">{t.style}</span>
              <span className="font-medium">&ldquo;{t.text}&rdquo;</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Save beat (this is what the viewer screenshots)">
        <p className="bg-amber-50 border-l-2 border-amber-400 pl-4 py-2">
          <span className="font-mono text-xs text-amber-800 mr-2">[{script.save_beat.time}]</span>
          {script.save_beat.what}
        </p>
      </Section>

      <BriefActions id={id} initialPostState={postState} />

      <hr className="my-10 border-ink-mute/20" />

      <Section title="Shot list">
        <ol className="space-y-3">
          {editorBrief.shot_list.map((s, i) => (
            <li key={i} className="flex gap-4">
              <span className="shrink-0 font-mono text-xs text-ink-mute pt-1 w-20">{s.time}</span>
              <span className="flex-1">
                <p className="font-medium">{s.shot}</p>
                <p className="text-sm text-ink-soft mt-0.5">{s.notes}</p>
              </span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="B-roll">
        {editorBrief.b_roll.length === 0 ? (
          <p className="text-ink-soft italic">None (format prohibits B-roll — the screen/host is the content)</p>
        ) : (
          <ul className="list-disc pl-6 space-y-1">
            {editorBrief.b_roll.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Subtitles">
        <p>{editorBrief.subtitle_style}</p>
      </Section>

      <Section title="Music">
        <p>{editorBrief.music_vibe}</p>
      </Section>

      <Section title="Cuts / pacing">
        <p>{editorBrief.cuts}</p>
      </Section>

      {editorBrief.redactions.length > 0 && (
        <Section title="Redactions (mandatory)">
          <ul className="list-disc pl-6 space-y-1 text-amber-800">
            {editorBrief.redactions.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </Section>
      )}

      {editorBrief.references.length > 0 && (
        <Section title="Visual references">
          <ul className="list-disc pl-6 space-y-1">
            {editorBrief.references.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </Section>
      )}

      <hr className="my-10 border-ink-mute/20" />

      <Section title="Caption variants (pick one)">
        <ol className="space-y-4">
          {caption.variants.map((v, i) => (
            <li key={i} className="border border-ink-mute/15 rounded-lg p-4">
              <p className="text-xs font-mono uppercase tracking-wider text-ink-mute mb-2">
                Variant {i + 1} — {v.angle}
              </p>
              <p className="whitespace-pre-wrap">{v.text}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Hashtags">
        <p className="font-mono text-sm">{caption.hashtags.join(" ")}</p>
      </Section>

      {caption.disclaimer && (
        <Section title="Disclaimer (mandatory in caption)">
          <p className="bg-paper-warm border border-ink-mute/20 rounded p-3 text-sm italic">
            {caption.disclaimer}
          </p>
        </Section>
      )}

      <footer className="mt-16 pt-8 border-t border-ink-mute/20 flex items-center justify-between text-sm text-ink-mute">
        <p>{loadChannel().name} · Editor brief</p>
        <p>
          {bundle.ready_for_human_review ? (
            <span className="text-emerald-700">✓ Ready for cut</span>
          ) : (
            <span className="text-amber-700">⚠ Review before cutting</span>
          )}
        </p>
      </footer>
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">{title}</h2>
      {children}
    </section>
  );
}
