import { NextResponse } from "next/server";

import { bible } from "@/agents/shared/bible-loader";
import { loadChannel, loadHosts } from "@/config/channel";

export const dynamic = "force-dynamic";

export async function GET() {
  const channel = loadChannel();
  return NextResponse.json({
    channel: { name: channel.name, handle: channel.handle, tagline: channel.tagline },
    hosts: loadHosts().map(({ slug, name, tagline, color, position }) => ({
      slug,
      name,
      tagline,
      color,
      position,
    })),
    modes: ["punch", "narrative"],
    ips: bible.listIps(),
    formats: bible.listFormats(),
  });
}
