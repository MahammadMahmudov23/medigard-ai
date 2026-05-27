/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        medical: {
          blue: '#0066CC',
          'blue-light': '#3385d6',
          'blue-dark': '#0052a3',
          green: '#00A86B',
          'green-light': '#00c47d',
          red: '#FF4444',
          orange: '#FF8C00',
        },
      },
    },
  },
  plugins: [],
}

