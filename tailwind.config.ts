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
        background: "var(--background)",
        foreground: "var(--foreground)",
        gold: {
          50: "#FFFBEB",
          100: "#FDF6E3",
          200: "#F9E9B8",
          300: "#F2D98A",
          400: "#E6C15A",
          500: "#D4A72C",
          600: "#B8860B",
          700: "#8A6508",
        },
        azure: {
          100: "#D9F0FF",
          200: "#B8E2FF",
          300: "#93D5FF",
          400: "#74C9FF",
          500: "#3FA9E0",
          600: "#2E7FA8",
          700: "#245F7E",
        },
        night: {
          600: "#222A3F",
          700: "#1A2030",
          800: "#10131C",
          900: "#0C0F16",
        },
        "warm-white": "#FCFAF5",
      },
      fontFamily: {
        display: ["var(--font-playfair)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;