/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0875D1',
        'primary-dark': '#09264B',
        accent: '#FFB91F',
        surface: '#FFFFFF',
        background: '#F5F8FC',
        text: '#10264C',
        secondary: '#718096',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI Variable Text', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}