/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f4f7fb',
          100: '#e7eef6',
          200: '#cad9eb',
          300: '#9bbada',
          400: '#6595c5',
          500: '#4378ae',
          600: '#335f92',
          700: '#2b4d77',
          800: '#274263',
          900: '#243854',
          950: '#172538',
        },
      },
      fontFamily: {
        sans: [
          '"Hiragino Sans"',
          '"Yu Gothic UI"',
          '"Meiryo"',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
