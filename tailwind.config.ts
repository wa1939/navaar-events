import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        paper: { DEFAULT: "hsl(var(--paper))", card: "hsl(var(--paper-card))" },
        ink: {
          DEFAULT: "hsl(var(--ink))",
          deep: "hsl(var(--ink-deep))",
          soft: "hsl(var(--ink-soft))",
          muted: "hsl(var(--ink-muted))",
        },
        wine: { DEFAULT: "hsl(var(--wine))", deep: "hsl(var(--wine-deep))", foreground: "hsl(var(--paper-card))" },
        vermilion: { DEFAULT: "hsl(var(--vermilion))", foreground: "hsl(var(--ink))" },
        rust: { DEFAULT: "hsl(var(--rust))", foreground: "hsl(var(--paper-card))" },
        ochre: { DEFAULT: "hsl(var(--ochre))", soft: "hsl(var(--ochre-soft))", foreground: "hsl(var(--ink))" },
        blush: { DEFAULT: "hsl(var(--blush))", foreground: "hsl(var(--ink))" },
        agenda: {
          mandatory: "hsl(var(--agenda-mandatory))",
          "mandatory-fg": "hsl(var(--agenda-mandatory-fg))",
          reserved: "hsl(var(--agenda-reserved))",
          "reserved-fg": "hsl(var(--agenda-reserved-fg))",
          optional: "hsl(var(--agenda-optional))",
          "optional-fg": "hsl(var(--agenda-optional-fg))",
          break: "hsl(var(--agenda-break))",
          "break-fg": "hsl(var(--agenda-break-fg))",
          alert: "hsl(var(--agenda-alert))",
          "alert-fg": "hsl(var(--agenda-alert-fg))",
          benefit: "hsl(var(--agenda-benefit))",
          "benefit-fg": "hsl(var(--agenda-benefit-fg))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: ['Inter Variable', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
        arabic: ['IBM Plex Sans Arabic', 'Inter Variable', 'system-ui', 'sans-serif'],
        display: ['Inter Variable', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
