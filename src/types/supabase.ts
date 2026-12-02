/**
 * Supabase Database types. After running `pnpm db:push` and `supabase gen types typescript`,
 * regenerate this file with: `npx supabase gen types typescript --project-id <id> > src/types/supabase.ts`.
 *
 * For now, a permissive stub — Supabase Auth works without specific table types.
 */
export type Database = {
  public: {
    Tables: Record<string, { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> }>;
    Views: Record<string, { Row: Record<string, unknown> }>;
    Functions: Record<string, { Args: Record<string, unknown>; Returns: unknown }>;
    Enums: Record<string, string>;
  };
};
