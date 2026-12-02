import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import Link from "next/link";

const BIBLE_ROOT = join(process.cwd(), "bible");

interface BibleEntry {
  path: string;
  name: string;
  category: string;
}

function listBible(): BibleEntry[] {
  const entries: BibleEntry[] = [];

  function walk(dir: string, category: string) {
    for (const entry of readdirSync(dir)) {
      if (entry.startsWith(".")) continue;
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full, entry);
      } else if (entry.endsWith(".md")) {
        const relative = full.replace(`${BIBLE_ROOT}/`, "").replace(/\.md$/, "");
        entries.push({
          path: relative,
          name: entry.replace(/\.md$/, "").replace(/^_/, ""),
          category,
        });
      }
    }
  }

  walk(BIBLE_ROOT, "root");

  return entries.sort((a, b) => {
    if (a.category !== b.category) return a.category.localeCompare(b.category);
    return a.name.localeCompare(b.name);
  });
}

export default function BiblesIndexPage() {
  const entries = listBible();
  const grouped = entries.reduce<Record<string, BibleEntry[]>>((acc, e) => {
    (acc[e.category] = acc[e.category] ?? []).push(e);
    return acc;
  }, {});

  return (
    <div>
      <header className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight mb-1">Bibles</h1>
        <p className="text-ink-soft text-sm max-w-2xl">
          The brain of the system. Every agent reads from these at runtime — edit a bible and the next generation uses the new rules. No code deploys needed.
        </p>
      </header>

      <div className="space-y-8">
        {Object.entries(grouped).map(([category, items]) => (
          <section key={category}>
            <h2 className="text-sm font-medium uppercase tracking-wider text-ink-mute mb-3">
              {category}
            </h2>
            <ul className="divide-y divide-ink-mute/15 border border-ink-mute/20 rounded-lg overflow-hidden">
              {items.map((e) => (
                <li key={e.path}>
                  <Link
                    href={`/bibles/${e.path}`}
                    className="block px-4 py-3 hover:bg-paper-warm transition text-sm"
                  >
                    <code className="font-mono">{e.path}.md</code>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
