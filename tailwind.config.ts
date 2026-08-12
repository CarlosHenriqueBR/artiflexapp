import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          0: '#0e0e0d',
          1: '#1a1a19',
          2: '#232322',
          3: '#2e2e2c',
        },
        ink: {
          primary: '#ffffff',
          secondary: '#c3c2b7',
          muted: '#8a8a80',
        },
        line: '#383835',
        series: {
          1: '#3987e5',
          2: '#d95926',
          3: '#199e70',
          4: '#c98500',
          5: '#d55181',
          6: '#9085e9',
        },
        good: '#199e70',
        warn: '#c98500',
        bad: '#e66767',
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
