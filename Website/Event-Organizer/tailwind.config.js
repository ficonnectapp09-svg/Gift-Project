/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F6E4E8',
          100: '#F0D0D8',
          200: '#E2A6B6',
          300: '#CE768E',
          400: '#B54566',
          500: '#941E41',
          600: '#780B2C',
          700: '#650824',
          800: '#50061C',
          900: '#3D0415',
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
        emeraldBrand: '#075A46',
        champagneGold: '#C9952A',
        bride: {
          50: '#F6E4E8',
          100: '#F0D0D8',
          600: '#780B2C',
          700: '#650824',
        },
        groom: {
          50: '#E2F3EB',
          100: '#CBEAD9',
          600: '#075A46',
          700: '#054435',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
