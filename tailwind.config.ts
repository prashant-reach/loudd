import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        ink: {
          DEFAULT: "#1a1a1a",
          soft: "#3b3b3b",
          mute: "#6b6b6b",
        },
        paper: {
          DEFAULT: "#fafaf7",
          warm: "#f5f3ed",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
