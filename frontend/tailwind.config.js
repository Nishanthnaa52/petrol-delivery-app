/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'primary': '#4285F4',
        'secondary': '#FBBC05',
        'dark': '#333333',
        'light': '#E0E0E0',
        'white': '#FFFFFF',
      },
    },
  },
  plugins: [],
}
