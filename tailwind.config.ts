import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--ink-rgb) / <alpha-value>)",
        cream: "rgb(243 234 214 / <alpha-value>)",
        gold: {
          DEFAULT: "rgb(212 180 131 / <alpha-value>)",
          bright: "rgb(232 213 163 / <alpha-value>)",
        },
        void: "#070706",
        mist: "#1a1814",
        panel: "rgb(18 17 14 / <alpha-value>)",
        brand: {
          red: "rgb(212 180 131 / <alpha-value>)",
          blue: "rgb(212 180 131 / <alpha-value>)",
          cyan: "rgb(232 213 163 / <alpha-value>)",
          magenta: "rgb(212 180 131 / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["var(--font-manrope)", "Segoe UI", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      boxShadow: {
        panel: "var(--panel-shadow)",
      },
      backgroundImage: {
        atmosphere:
          "radial-gradient(ellipse 70% 50% at 12% 0%, rgba(232,213,163,0.14), transparent 55%), radial-gradient(ellipse 50% 40% at 90% 8%, rgba(212,180,131,0.08), transparent 50%), linear-gradient(180deg, #070706 0%, #0c0b09 100%)",
      },
    },
  },
  plugins: [],
} satisfies Config;
