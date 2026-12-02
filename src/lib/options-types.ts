/** Shape of GET /api/options, shared by client pages. */
export type HostOption = {
  slug: string;
  name: string;
  tagline: string;
  color: string;
  position: "left" | "right" | "center";
};

export type OptionsResponse = {
  channel: { name: string; handle: string; tagline: string };
  hosts: HostOption[];
  modes: string[];
  ips: string[];
  formats: string[];
};
