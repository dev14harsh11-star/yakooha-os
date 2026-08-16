import type { Config } from "tailwindcss";

/**
 * YAKOOHA OS design tokens.
 * Editorial engineering-studio palette: near-black ink on warm paper,
 * hairline borders, one restrained ultramarine accent. The UI must still
 * read as premium in pure grayscale — color is reserved for status.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F6F5F1",
        surface: "#FFFFFF",
        ink: { DEFAULT: "#1A1915", 2: "#57544C", 3: "#8B877C" },
        line: { DEFAULT: "#E6E4DC", strong: "#CFCCC2" },
        accent: { DEFAULT: "#2440B3", soft: "#EDF0FB" },
        ok: { DEFAULT: "#1E6E4A", soft: "#E9F2ED" },
        warn: { DEFAULT: "#8A5B00", soft: "#F7EFDC" },
        danger: { DEFAULT: "#B3261E", soft: "#F8ECEA" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: { DEFAULT: "3px", md: "4px", lg: "6px" },
      transitionDuration: { DEFAULT: "150ms" },
      maxWidth: { app: "1440px" },
    },
  },
  plugins: [],
};

export default config;
