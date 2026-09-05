import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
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
          glow: "hsl(var(--primary-glow))",
          variant: "hsl(var(--primary-variant))",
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
        premium: {
          DEFAULT: "hsl(var(--premium-gold))",
          glow: "hsl(var(--premium-glow))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          glow: "hsl(var(--success-glow))",
        },
        danger: {
          DEFAULT: "hsl(var(--danger))",
          glow: "hsl(var(--danger-glow))",
        },
        warning: "hsl(var(--warning))",
        chart: {
          1: "hsl(var(--chart-1))",
          2: "hsl(var(--chart-2))",
          3: "hsl(var(--chart-3))",
          4: "hsl(var(--chart-4))",
          5: "hsl(var(--chart-5))",
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      backgroundImage: {
        'gradient-hero': 'var(--gradient-hero)',
        'gradient-mint': 'var(--gradient-mint)',
        'gradient-dark-card': 'var(--gradient-dark-card)',
        'gradient-gold': 'var(--gradient-gold)',
        'gradient-violet': 'var(--gradient-violet)',
      },
      boxShadow: {
        xs: 'var(--shadow-xs)',
        soft: 'var(--shadow-sm)',
        elevated: 'var(--shadow-md)',
        floating: 'var(--shadow-lg)',
        glow: 'var(--shadow-glow)',
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: {
            height: "0",
          },
          to: {
            height: "var(--radix-accordion-content-height)",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
          },
          to: {
            height: "0",
          },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translate3d(0,14px,0)" },
          to: { opacity: "1", transform: "translate3d(0,0,0)" },
        },
        "fade-in-down": {
          from: { opacity: "0", transform: "translate3d(0,-14px,0)" },
          to: { opacity: "1", transform: "translate3d(0,0,0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translate3d(24px,0,0)" },
          to: { opacity: "1", transform: "translate3d(0,0,0)" },
        },
        "shine-sweep": {
          "0%": { transform: "translateX(-120%) skewX(-18deg)" },
          "100%": { transform: "translateX(220%) skewX(-18deg)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 0 hsl(var(--primary) / 0.35)" },
          "50%": { boxShadow: "0 0 28px 4px hsl(var(--primary) / 0.28)" },
        },
        "ping-ring": {
          "0%": { transform: "scale(0.85)", opacity: "0.7" },
          "100%": { transform: "scale(1.9)", opacity: "0" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
        aurora: {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)", opacity: "0.75" },
          "33%": { transform: "translate3d(6%,-4%,0) scale(1.12)", opacity: "1" },
          "66%": { transform: "translate3d(-5%,5%,0) scale(0.94)", opacity: "0.65" },
        },
        "float-3d": {
          "0%, 100%": { transform: "translateY(0) rotate(-1.5deg)" },
          "50%": { transform: "translateY(-10px) rotate(1.5deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pop-in": {
          "0%": { opacity: "0", transform: "scale(0.85) translateY(8px)" },
          "60%": { opacity: "1", transform: "scale(1.04) translateY(0)" },
          "100%": { transform: "scale(1)" },
        },
        "crystal-ripple": {
          "0%": { transform: "scale(0)", opacity: "0.55" },
          "100%": { transform: "scale(28)", opacity: "0" },
        },
        "crystal-grow": {
          "0%": { transform: "rotate(45deg) scale(0.4)", opacity: "0" },
          "50%": { opacity: "1" },
          "100%": { transform: "rotate(405deg) scale(1)", opacity: "0" },
        },
        "digit-roll": {
          "0%": { transform: "translateY(45%)", opacity: "0.15", filter: "blur(2px)" },
          "100%": { transform: "translateY(0)", opacity: "1", filter: "blur(0)" },
        },
        "spark-up": {
          "0%": { transform: "translateY(0) scale(1)", opacity: "0.9" },
          "100%": { transform: "translateY(-22px) scale(0.3)", opacity: "0" },
        },
        "spark-down": {
          "0%": { transform: "translateY(0) scale(1)", opacity: "0.9" },
          "100%": { transform: "translateY(18px) scale(0.3)", opacity: "0" },
        },
        "specular-sweep": {
          "0%": { transform: "translateX(-140%) rotate(12deg)", opacity: "0" },
          "20%": { opacity: "0.55" },
          "100%": { transform: "translateX(220%) rotate(12deg)", opacity: "0" },
        },
        heartbeat: {
          "0%, 92%, 100%": { opacity: "0" },
          "96%": { opacity: "0.35" },
        },
        "sheet-rise": {
          "0%": { transform: "translateY(28px) scale(0.98)", opacity: "0" },
          "70%": { transform: "translateY(-4px) scale(1.004)", opacity: "1" },
          "100%": { transform: "translateY(0) scale(1)" },
        },
        "tilt-hover": {
          "0%, 100%": { transform: "perspective(800px) rotateY(-6deg)" },
          "50%": { transform: "perspective(800px) rotateY(6deg)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.4s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in-up": "fade-in-up 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "fade-in-down": "fade-in-down 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "scale-in": "scale-in 0.35s cubic-bezier(0.22,1,0.36,1) both",
        "slide-in-right": "slide-in-right 0.45s cubic-bezier(0.22,1,0.36,1) both",
        "shine-sweep": "shine-sweep 2.4s cubic-bezier(0.4,0,0.2,1) infinite",
        float: "float 5s ease-in-out infinite",
        "glow-pulse": "glow-pulse 3s ease-in-out infinite",
        "ping-ring": "ping-ring 1.8s cubic-bezier(0,0,0.2,1) infinite",
        "spin-slow": "spin-slow 14s linear infinite",
        aurora: "aurora 18s ease-in-out infinite",
        "float-3d": "float-3d 6s ease-in-out infinite",
        shimmer: "shimmer 2.6s linear infinite",
        "pop-in": "pop-in 0.45s cubic-bezier(0.22,1,0.36,1) both",
        "tilt-hover": "tilt-hover 7s ease-in-out infinite",
        "crystal-ripple": "crystal-ripple 0.65s cubic-bezier(0.22,1,0.36,1) forwards",
        "crystal-grow": "crystal-grow 1.8s cubic-bezier(0.4,0,0.2,1) infinite",
        "digit-roll": "digit-roll 0.42s cubic-bezier(0.22,1,0.36,1) both",
        "spark-up": "spark-up 1s ease-out forwards",
        "spark-down": "spark-down 1s ease-out forwards",
        "specular-sweep": "specular-sweep 6s cubic-bezier(0.4,0,0.2,1) infinite",
        heartbeat: "heartbeat 10s ease-in-out infinite",
        "sheet-rise": "sheet-rise 0.5s cubic-bezier(0.22,1,0.36,1) both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
