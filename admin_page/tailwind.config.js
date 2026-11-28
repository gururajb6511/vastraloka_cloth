/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        luxury: {
          bg: '#FAF8F5',
          surface: '#FFFFFF',
          card: '#FFFFFF',
          subtle: '#F4EFEA',
          border: '#E8E2D8',
          borderDark: '#D8CFBF',
          gold: '#B89058',
          goldLight: '#DFCAA7',
          goldDark: '#936D33',
          goldMetallic: '#C5A880',
          dark: '#18181B',
          charcoal: '#27272A',
          muted: '#71717A',
          cream: '#FDFBF7',
        }
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        cinzel: ['Cinzel', 'serif'],
      }
    },
  },
  plugins: [],
}
