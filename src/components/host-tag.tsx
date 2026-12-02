import { loadHosts } from "@/config/channel";

/**
 * Server component: renders a host's display name in their bible color.
 * Unknown slugs (e.g. a host removed from the bible after a bundle was made)
 * fall back to the raw slug.
 */
export function HostTag({ slug, className = "", suffix = "" }: { slug: string; className?: string; suffix?: string }) {
  const host = loadHosts().find((h) => h.slug === slug);
  return (
    <span className={className} style={host ? { color: host.color } : undefined}>
      {host?.name ?? slug}
      {suffix}
    </span>
  );
}
