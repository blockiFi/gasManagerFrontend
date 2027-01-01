import animate from "tailwindcss-animate"

const token = (name) => `hsl(var(--${name}) / <alpha-value>)`

// --- Migration bridge (see src/styles/legacy-palette.css) -------------------
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
const scale = (prefix, steps = STEPS) =>
  Object.fromEntries(steps.map((step) => [step, token(`${prefix}-${step}`)]))
const neutral = scale("n", [...STEPS, 950])
const legacy = (family, suffix = "") => ({
  slate: neutral,
  gray: neutral,
  zinc: neutral,
  neutral,
  stone: neutral,
  indigo: scale(`p-brand${suffix}`),
  blue: scale(`p-brand${suffix}`),
  violet: scale(`p-brand${suffix}`),
  purple: scale(`p-brand${suffix}`),
  teal: scale(`p-brand${suffix}`),
  rose: scale(`p-danger${suffix}`),
  red: scale(`p-danger${suffix}`),
  emerald: scale(`p-success${suffix}`),
  green: scale(`p-success${suffix}`),
  amber: scale(`p-warning${suffix}`),
  orange: scale(`p-warning${suffix}`),
  yellow: scale(`p-warning${suffix}`),
  sky: scale(`p-info${suffix}`),
})
// -----------------------------------------------------------------------------

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", md: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1440px" },
    },
    extend: {
      fontFamily: {
        sans: ['"Geist Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"Geist Mono Variable"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        sm: "4px",
        md: "var(--radius-control)",
        lg: "var(--radius-card)",
        xl: "var(--radius-card)",
        "2xl": "var(--radius-panel)",
        "3xl": "var(--radius-panel)",
      },
      // Legacy text colours use a text-tuned scale so they stay readable in dark mode.
      textColor: legacy("text", "-t"),
      backgroundColor: { white: token("surface") },
      colors: {
        ...legacy("bg"),
        background: token("background"),
        foreground: token("foreground"),
        surface: {
          DEFAULT: token("surface"),
          muted: token("surface-muted"),
          raised: token("surface-raised"),
        },
        border: token("border"),
        "border-strong": token("border-strong"),
        input: token("input"),
        ring: token("ring"),
        brand: {
          DEFAULT: token("brand"),
          hover: token("brand-hover"),
          foreground: token("brand-foreground"),
          soft: token("brand-soft"),
          "soft-foreground": token("brand-soft-foreground"),
        },
        success: { DEFAULT: token("success"), soft: token("success-soft") },
        warning: {
          DEFAULT: token("warning"),
          solid: token("warning-solid"),
          soft: token("warning-soft"),
        },
        danger: { DEFAULT: token("danger"), soft: token("danger-soft") },
        info: { DEFAULT: token("info"), soft: token("info-soft") },
        meter: { DEFAULT: token("meter"), foreground: token("meter-foreground") },
        subtle: token("subtle-foreground"),

        // shadcn aliases so existing primitives pick up the theme.
        card: { DEFAULT: token("card"), foreground: token("card-foreground") },
        popover: { DEFAULT: token("popover"), foreground: token("popover-foreground") },
        primary: { DEFAULT: token("primary"), foreground: token("primary-foreground") },
        secondary: { DEFAULT: token("secondary"), foreground: token("secondary-foreground") },
        muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") },
        accent: { DEFAULT: token("accent"), foreground: token("accent-foreground") },
        destructive: {
          DEFAULT: token("destructive"),
          foreground: token("destructive-foreground"),
        },
        chart: {
          1: token("chart-1"),
          2: token("chart-2"),
          3: token("chart-3"),
          4: token("chart-4"),
          5: token("chart-5"),
          grid: token("chart-grid"),
        },
      },
      keyframes: {
        navProgress: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(320%)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        rowFlash: {
          "0%": { backgroundColor: "hsl(var(--brand-soft))" },
          "100%": { backgroundColor: "transparent" },
        },
      },
      animation: {
        "nav-progress": "navProgress 1.05s ease-in-out infinite",
        shimmer: "shimmer 1.4s ease-in-out infinite",
        "row-flash": "rowFlash 1.2s ease-out",
      },
      transitionDuration: {
        DEFAULT: "150ms",
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.2, 0, 0, 1)",
      },
    },
  },
  plugins: [animate],
}
