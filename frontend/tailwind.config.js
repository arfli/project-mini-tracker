/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#12161c',
        panel: '#1b212b',
        rail: '#242c39',
        accent: '#5b7fff',
        accentSoft: '#5b7fff22',
        done: '#3ecf8e',
        progress: '#f2b84b',
        draft: '#8a94a6',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
