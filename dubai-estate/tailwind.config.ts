import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", md: "1.5rem", lg: "2rem" }, screens: { "2xl": "1360px" } },
    extend: {
      colors: {
        ink: { DEFAULT: "#0B1220", 700: "#1F2937", 500: "#4B5563", 400: "#6B7280", 300: "#9CA3AF" },
        line: "#E5E7EB",
        mist: "#F6F7F9",
        navy: { DEFAULT: "#0B2545", 50: "#EEF3FA", 100: "#D6E2F2", 500: "#1D4E89", 600: "#13396A", 700: "#0B2545", 900: "#061529" },
        gold: { DEFAULT: "#B08D57", 50: "#FAF6EF", 100: "#F1E7D6", 500: "#B08D57", 600: "#94733F" },
        emerald: { 50: "#ECFDF5", 600: "#059669", 700: "#047857" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "ui-sans-serif", "system-ui"],
      },
      borderRadius: { xl: "0.875rem", "2xl": "1.25rem" },
      boxShadow: {
        card: "0 1px 2px rgba(11,18,32,0.04), 0 4px 16px rgba(11,18,32,0.05)",
        lift: "0 8px 30px rgba(11,18,32,0.10)",
      },
      keyframes: { "fade-up": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } } },
      animation: { "fade-up": "fade-up .35s ease-out both" },
    },
  },
  plugins: [],
} satisfies Config;
