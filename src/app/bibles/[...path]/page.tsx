import { existsSync } from "node:fs";
import { join } from "node:path";

import { notFound } from "next/navigation";

import BibleEditor from "./editor";

const BIBLE_ROOT = join(process.cwd(), "bible");

export default async function BiblePage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const rel = `${path.join("/")}.md`;
  const full = join(BIBLE_ROOT, rel);

  if (!full.startsWith(BIBLE_ROOT) || !existsSync(full)) notFound();

  return <BibleEditor path={rel} />;
}
