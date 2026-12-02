import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { z } from "zod";

/**
 * Channel + host configuration, read from the bible at runtime.
 *
 *   bible/channel.md      → who the channel is (frontmatter, see ChannelSchema)
 *   bible/hosts/<slug>.md → one file per host (frontmatter, see HostSchema)
 *
 * Everything that used to be hard-coded (channel name, hashtags, host roster,
 * research sources) comes from here, so a new channel is a bible edit, not a
 * code change. Server-only: uses node:fs.
 */

export const BIBLE_ROOT = join(process.cwd(), process.env.BIBLE_DIR || "bible");

const SubredditSchema = z.object({
  name: z.string(),
  sort: z.enum(["hot", "new", "top", "rising"]).default("hot"),
  timeFilter: z.enum(["hour", "day", "week", "month", "year", "all"]).optional(),
  limit: z.number().int().positive().max(100).default(20),
});

const RssFeedSchema = z.object({ name: z.string(), url: z.string().url() });

export const ChannelSchema = z.object({
  name: z.string().min(1),
  handle: z.string().default(""),
  tagline: z.string().default(""),
  platform: z.string().default("Instagram Reels"),
  niche: z.string().min(1),
  audience: z.string().min(1),
  region: z.string().default(""),
  geo: z.string().length(2).default("US"),
  language: z.string().default("English"),
  currency: z.string().default("USD"),
  disclaimer: z.string().nullable().default(null),
  hashtags: z
    .object({
      broad: z.array(z.string()).default([]),
      niche: z.array(z.string()).default([]),
      branded: z.array(z.string()).default([]),
    })
    .default({}),
  brand_terms: z.array(z.string()).default([]),
  research: z
    .object({
      lanes: z.record(z.string()).default({}),
      max_news_per_batch: z.number().int().min(0).default(1),
      youtube: z
        .object({
          trending_queries: z.array(z.string()).default([]),
          beginner_queries: z.array(z.string()).default([]),
        })
        .default({}),
      reddit: z.object({ subreddits: z.array(SubredditSchema).default([]) }).default({}),
      rss: z.array(RssFeedSchema).default([]),
      trends_keywords: z.array(z.string()).default([]),
      relevance_keywords: z.array(z.string()).default([]),
      competitors: z
        .array(
          z.object({
            name: z.string(),
            ytHandle: z.string().optional(),
            notes: z.string().optional(),
          }),
        )
        .default([]),
    })
    .default({}),
});

export type Channel = z.infer<typeof ChannelSchema> & { body: string };
export type SubredditSpec = z.infer<typeof SubredditSchema>;
export type RssFeed = z.infer<typeof RssFeedSchema>;

export const HostSchema = z.object({
  name: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  tagline: z.string().default(""),
  position: z.enum(["left", "right", "center"]).default("center"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#6B7280"),
});

export type Host = z.infer<typeof HostSchema> & { body: string };

// Bible files are read on every call in dev (so edits show up immediately) and
// cached in production, where the bundle is immutable.
const cacheEnabled = process.env.NODE_ENV === "production";
let channelCache: Channel | null = null;
let hostsCache: Host[] | null = null;

export function loadChannel(): Channel {
  if (cacheEnabled && channelCache) return channelCache;
  const file = join(BIBLE_ROOT, "channel.md");
  if (!existsSync(file)) {
    throw new Error(
      `Missing ${file}. Every channel needs bible/channel.md — copy the demo one and edit it.`,
    );
  }
  const { data, content } = matter(readFileSync(file, "utf-8"));
  const parsed = ChannelSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Invalid bible/channel.md frontmatter:\n${parsed.error.toString()}`);
  }
  channelCache = { ...parsed.data, body: content.trim() };
  return channelCache;
}

export function loadHosts(): Host[] {
  if (cacheEnabled && hostsCache) return hostsCache;
  const dir = join(BIBLE_ROOT, "hosts");
  const files = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith(".md") && !f.startsWith("_")).sort()
    : [];
  const hosts = files.map((f) => {
    const slugFromFile = f.replace(/\.md$/, "");
    const { data, content } = matter(readFileSync(join(dir, f), "utf-8"));
    const parsed = HostSchema.safeParse({ slug: slugFromFile, name: slugFromFile, ...data });
    if (!parsed.success) {
      throw new Error(`Invalid frontmatter in bible/hosts/${f}:\n${parsed.error.toString()}`);
    }
    if (parsed.data.slug !== slugFromFile) {
      throw new Error(
        `bible/hosts/${f}: frontmatter slug "${parsed.data.slug}" must match the filename "${slugFromFile}".`,
      );
    }
    return { ...parsed.data, body: content.trim() };
  });
  if (hosts.length === 0) {
    throw new Error(`No hosts found in ${dir}. Add at least one bible/hosts/<slug>.md.`);
  }
  hostsCache = hosts;
  return hosts;
}

export const hostSlugs = (): string[] => loadHosts().map((h) => h.slug);

export const isHostSlug = (value: string): boolean => hostSlugs().includes(value);

export function getHost(slug: string): Host {
  const host = loadHosts().find((h) => h.slug === slug);
  if (!host) {
    throw new Error(`Unknown host "${slug}". Known hosts: ${hostSlugs().join(", ")}`);
  }
  return host;
}

/** Zod validator for a host slug — validates against the live roster at parse time. */
export const hostSlugSchema = z
  .string()
  .refine((v) => isHostSlug(v), (v) => ({ message: `Unknown host "${v}"` }));

/** One-line roster summary for prompts, e.g. "maya (Maya: the friend who …)". */
export function hostRosterForPrompt(): string {
  return loadHosts()
    .map((h) => `- ${h.slug} (${h.name}${h.tagline ? `: ${h.tagline}` : ""}; camera ${h.position})`)
    .join("\n");
}

/** Short identity line every agent's system prompt starts from. */
export function channelIdentity(): string {
  const c = loadChannel();
  const hosts = loadHosts();
  const parts = [
    `${c.name}${c.handle ? ` (${c.handle})` : ""} is a ${c.platform} channel about ${c.niche}`,
    c.region ? ` for an audience in ${c.region}` : "",
    `. Audience: ${c.audience}`,
    ` Language: ${c.language}.`,
    ` ${hosts.length === 1 ? "One host" : `${hosts.length} rotating hosts`}: ${hosts
      .map((h) => h.name)
      .join(", ")}.`,
  ];
  return parts.join("");
}
