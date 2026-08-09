/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './index.html',
    './App.tsx',
    './index.tsx',
    './components/**/*.tsx',
    './context/**/*.tsx',
    './services/**/*.ts',
    './types.ts',
    './i18n/**/*.ts',
  ],
  theme: {
    extend: {
      colors: {
        suno: {
          DEFAULT: '#0a0a12',
          sidebar: '#08080f',
          panel: '#10101a',
          card: '#16161f',
          hover: '#27272a',
          border: '#27272a',
        },
        neon: {
          pink: '#f472b6',
          purple: '#a78bfa',
          cyan: '#22d3ee',
        },
      },
      fontFamily: {
        sans: ['Inter', 'PingFang SC', 'Microsoft YaHei', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
