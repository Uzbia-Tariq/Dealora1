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
        ivory: "#FAF9F6",
        ink: "#0F1419",
        slateMuted: "#536471",
        jade: {
          50: "#EEF8F4",
          100: "#D5EFE5",
          600: "#0D6E52",
          700: "#0A5841",
          800: "#084433",
        },
        terracotta: {
          50: "#FDF2EE",
          100: "#FADFD4",
          600: "#C2592B",
          700: "#A3461E",
        },
        amberWarm: {
          50: "#FEF8EC",
          600: "#B7791F",
        },
      },
      fontFamily: {
        sans: ["Segoe UI", "Inter", "system-ui", "-apple-system", "sans-serif"],
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
