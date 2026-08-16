import type { Config } from "tailwindcss";

/**
 * YAKOOHA OS design tokens.
 * Trello-inspired dark theme: near-black glass panels floating on a vivid
 * indigo→magenta gradient, rounded geometry, one bright blue accent.
 * All colors flow from these tokens — retheme here, not in components.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#1D2125",
        surface: "#282E33",
        ink: { DEFAULT: "#F7F8F9", 2: "#B6C2CF", 3: "#8C9BAB" },
        line: { DEFAULT: "#323A41", strong: "#48545E" },
        accent: { DEFAULT: "#579DFF", soft: "#1C2B41" },
        ok: { DEFAULT: "#4BCE97", soft: "#16342A" },
        warn: { DEFAULT: "#F5CD47", soft: "#39311A" },
        danger: { DEFAULT: "#F87168", soft: "#3E2523" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: { DEFAULT: "8px", md: "10px", lg: "14px", xl: "18px" },
      transitionDuration: { DEFAULT: "150ms" },
      maxWidth: { app: "1440px" },
    },
  },
  plugins: [],
};

export default config;
