/**
 * Re-export of the persistence layer for backwards compat with existing imports.
 */
export {
  listBundles,
  loadBundle,
  markEditorReady,
  markScriptApprovedByHuman,
  saveBundle,
  type BundleSummary,
} from "./persistence/bundles";

import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const GENERATED_ROOT = join(process.cwd(), "generated");

export function loadBundleMarkdown(id: string, name: string): string | null {
  const mdPath = join(GENERATED_ROOT, id, `${name}.md`);
  if (!existsSync(mdPath)) return null;
  return readFileSync(mdPath, "utf-8");
}
