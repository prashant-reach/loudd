/** Host slug = filename of bible/hosts/<slug>.md. Validated at runtime against the roster. */
export type HostSlug = string;
export type Mode = "punch" | "narrative";
export type CriticVerdict = "ship" | "revise" | "kill";

export interface ScriptInput {
  topic: string;
  host: HostSlug;
  ipSlug: string;
  formatSlug: string;
  mode: Mode;
  notes?: string;
  /** When this topic is an installment of a series, the part label (e.g. "Salary < ₹50k"). */
  seriesPart?: string;
}

export interface OnScreenTextBeat {
  time: string;
  text: string;
  style: "large-bold" | "subtitle" | "highlight";
}

export interface SaveBeat {
  time: string;
  what: string;
}

export interface ScriptOutput {
  cover_text: string;
  cover_face_position: "left" | "right" | "center";
  audio_strategy: "original" | "trending";
  hook: string;
  beats: Array<{ time: string; speaker: HostSlug; line: string }>;
  on_screen_text_beats: OnScreenTextBeat[];
  save_beat: SaveBeat;
  settle_line: string;
  word_count_estimate: number;
  carousel_companion: boolean;
}

export interface LinterViolation {
  severity: "hard_fail" | "soft_warn";
  rule: string;
  location: string;
  detail: string;
  suggestion?: string;
}

export interface LinterResult {
  passed: boolean;
  hardFails: LinterViolation[];
  softWarns: LinterViolation[];
}

export interface CriticReport {
  critic: "insta-expert" | "anxious-viewer";
  verdict: CriticVerdict;
  body: string;
}

export interface EditorBriefOutput {
  format: string;
  shot_list: Array<{ time: string; shot: string; notes: string }>;
  b_roll: string[];
  on_screen_text: OnScreenTextBeat[];
  subtitle_style: string;
  music_vibe: string;
  cuts: string;
  references: string[];
  redactions: string[];
}

export interface CaptionOutput {
  variants: Array<{ angle: string; text: string }>;
  hashtags: string[];
  disclaimer: string | null;
}

export interface FullBundle {
  input: ScriptInput;
  script: ScriptOutput;
  linter: LinterResult;
  critics: CriticReport[];
  editorBrief: EditorBriefOutput;
  caption: CaptionOutput;
  ready_for_human_review: boolean;
}
