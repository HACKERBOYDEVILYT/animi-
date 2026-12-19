import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#07070a",
          900: "#0b0b10",
          850: "#101018",
          800: "#15151f",
          700: "#1e1e2b",
          600: "#2a2a3a"
        },
        gold: {
          400: "#f5c451",
          500: "#e8a92b",
          600: "#c98a15"
        },
        blood: {
          500: "#e0322f",
          600: "#b91f1d"
        }
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "sans-serif"]
      },
      boxShadow: {
        card: "0 18px 40px -24px rgba(0,0,0,.9)",
        glow: "0 0 0 1px rgba(232,169,43,.35), 0 16px 50px -20px rgba(232,169,43,.35)"
      },
      keyframes: {
        shimmer: {
          "100%": { transform: "translateX(100%)" }
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        shimmer: "shimmer 1.6s infinite",
        fadeUp: "fadeUp .35s ease-out both"
      }
    }
  },
  plugins: []
};

export default config;
