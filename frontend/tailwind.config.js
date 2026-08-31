/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#dbe4ff',
          400: '#748ffc',
          500: '#4c6ef5',
          600: '#3b5bdb',
          700: '#2f4ac0',
          900: '#1a2f8a',
        },
        critical: {
          light: '#ffe3e3',
          DEFAULT: '#fa5252',
          dark:  '#c92a2a',
        },
        stable: {
          light: '#d3f9d8',
          DEFAULT: '#40c057',
          dark:  '#2f9e44',
        },
        transit: {
          light: '#fff3bf',
          DEFAULT: '#fab005',
          dark:  '#e67700',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
