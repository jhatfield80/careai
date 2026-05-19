/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { dark: { 900: '#0a0e1a', 800: '#111827', 700: '#1e293b', 600: '#334155' } }
    }
  },
  plugins: []
};
