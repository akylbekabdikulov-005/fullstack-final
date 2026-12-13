import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class', // toggled by <ThemeToggle/>; first paint decided by the inline script in layout.tsx
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        // System stack: zero font downloads, no layout shift, no third-party request.
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      colors: {
        accent: 'rgb(var(--accent) / <alpha-value>)',
      },
    },
  },
  plugins: [],
} satisfies Config;
