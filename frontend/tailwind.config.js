/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Crimson-Black Premium Theme
        'bg': '#000000',               // Jet Black
        'surface': '#111111',          // Card/Panel background
        'muted-surface': '#1A1A1A',    // Lighter surface variant
        'crimson': '#FF0000',          // Primary accent
        'text': '#E6E6E6',             // Primary text
        'subtext': '#9A9A9A',          // Secondary text
        'divider': '#262626',          // Borders/dividers
        'success': '#2FBF71',          // Success green
        'warning': '#FFC857',          // Warning amber
        'error': '#E15554',            // Error red
        
        // Keep existing shadcn colors for compatibility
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
        chart: {
          1: "hsl(var(--chart-1))",
          2: "hsl(var(--chart-2))",
          3: "hsl(var(--chart-3))",
          4: "hsl(var(--chart-4))",
          5: "hsl(var(--chart-5))",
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
        card: "12px",
        "card-lg": "16px",
      },
      fontFamily: {
        sans: ['Rethink Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      fontSize: {
        'h1': ['48px', { lineHeight: '1.2', letterSpacing: '0.02em', fontWeight: '700' }],
        'h2': ['34px', { lineHeight: '1.2', letterSpacing: '0.02em', fontWeight: '700' }],
        'h3': ['24px', { lineHeight: '1.3', letterSpacing: '0.02em', fontWeight: '700' }],
        'body': ['16px', { lineHeight: '1.5', fontWeight: '400' }],
        'subhead': ['16px', { lineHeight: '1.5', fontWeight: '500' }],
      },
      lineHeight: {
        relaxed: '1.6',
        generous: '1.7',
      },
      letterSpacing: {
        'heading': '0.02em',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(255, 0, 0, 0.05)',
        'glow-lg': '0 0 30px rgba(255, 0, 0, 0.1)',
        'card': '0 4px 20px rgba(0, 0, 0, 0.6)',
        'inner': 'inset 0 2px 4px rgba(0, 0, 0, 0.6)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
