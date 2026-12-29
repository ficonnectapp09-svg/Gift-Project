/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F6E4E8',
          600: '#780B2C',
          700: '#650824',
        },
        ivory: {
          50: '#FFFFFF',
          100: '#FAF9F6',
          200: '#F3F1EC',
          300: '#E8E7E4',
        },
        pastel: {
          rose: '#F6E4E8',
          mint: '#E2F3EB',
          gold: '#FAF1DC',
          lavender: '#EEE9F6',
        },
        bride: {
          50: '#F6E4E8',
          100: '#F0D0D8',
          500: '#941E41',
          600: '#780B2C',
          700: '#650824',
          800: '#50061C',
          900: '#3D0415',
        },
        groom: {
          50: '#E2F3EB',
          100: '#CBEAD9',
          500: '#0B6E56',
          600: '#075A46',
          700: '#054435',
          800: '#04362A',
          900: '#03281F',
        },
        gold: {
          50: '#FAF1DC',
          100: '#F5E4B8',
          400: '#D9A944',
          500: '#C9952A',
          600: '#A6781E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
