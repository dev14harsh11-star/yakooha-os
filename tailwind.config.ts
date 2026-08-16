import type { Config } from "tailwindcss";

/**
 * YAKOOHA OS design tokens.
 * YAKOOHA four-color system (§12): white canvas, black typography,
 * #2D2AF0 information/interaction, red reserved for primary actions and
 * alerts. Frosted glass is applied selectively via the .glass utility.
 * All colors flow from these tokens — retheme here, not in components.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F6F5F1",
        surface: "#FFFFFF",
        ink: { DEFAULT: "#0E0E10", 2: "#4A4A50", 3: "#8A8A92" },
        line: { DEFAULT: "#E9E8E3", strong: "#D6D5CE" },
        accent: { DEFAULT: "#2D2AF0", soft: "#EBEBFE" },
        ok: { DEFAULT: "#2D2AF0", soft: "#EBEBFE" },
        warn: { DEFAULT: "#0E0E10", soft: "#ECEBE5" },
        danger: { DEFAULT: "#E5231B", soft: "#FCEAE8" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: { DEFAULT: "6px", md: "8px", lg: "12px", xl: "16px" },
      transitionDuration: { DEFAULT: "150ms" },
      maxWidth: { app: "1440px" },
    },
  },
  plugins: [],
};

export default config;
