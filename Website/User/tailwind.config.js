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
        emeraldBrand: '#075A46',
        champagneGold: '#C9952A',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
