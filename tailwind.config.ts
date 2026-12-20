import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Upgraded luxury editorial palette (keeps legacy token names for full-app harmony)
        ivory: "#F7F6F2",
        canvas: "#F7F6F2",
        surfaceMuted: "#F0EDE6",
        line: "#E5E1D8",
        ink: "#111214",
        obsidian: "#0C0D10",
        slateMuted: "#5A5D63",
        jade: {
          50: "#ECF5F2",
          100: "#D0E8DF",
          200: "#A4D2C1",
          500: "#137A5E",
          600: "#0B5D47",
          700: "#084736",
          800: "#063327",
        },
        terracotta: {
          50: "#FDF3EE",
          100: "#F9DFD2",
          500: "#DB5A2E",
          600: "#C84B24",
          700: "#A53A18",
        },
        amberWarm: {
          50: "#FAF5E8",
          100: "#F1E3C1",
          500: "#C79A3E",
          600: "#9E7622",
        },
        champagne: {
          50: "#FBF8F1",
          200: "#E8D4A2",
          400: "#D4AE5E",
          500: "#C79A3E",
          600: "#9E7622",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
      },
      animation: {
        marquee: "marquee 34s linear infinite",
        shimmer: "shimmer 2.8s linear infinite",
        floatSlow: "floatSlow 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
