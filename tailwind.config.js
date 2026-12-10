/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          red: '#FF3130',
          wine: '#A00012',
          ink: '#0B090A',
          gold: '#D6A64B',
          paper: '#F5F2ED',
          smoke: '#16131A',
        },
      },
      fontFamily: {
        display: ['Anton', 'Impact', 'Arial Narrow', 'sans-serif'],
        sans: ['Montserrat', 'system-ui', 'sans-serif'],
      },
      borderRadius: { DEFAULT: '3px', sm: '2px', md: '4px', lg: '6px' },
      screens: { xs: '400px' },
    },
  },
  plugins: [],
}
