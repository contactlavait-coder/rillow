/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Rillow red — replaces Zillow's blue throughout the product.
        brand: {
          50: '#FFF1F2',
          100: '#FFE0E3',
          200: '#FFC5CB',
          300: '#FF959F',
          400: '#FA5B6C',
          500: '#EE2340',
          600: '#E4002B', // primary
          700: '#BE0023',
          800: '#9B041F',
          900: '#7F0A20',
          950: '#46000E',
        },
        ink: {
          DEFAULT: '#0E1420',
          soft: '#3C4757',
          mute: '#6B7787',
          line: '#E4E8EE',
          bg: '#F6F7F9',
        },
        good: '#0E8F5A',
        warn: '#B26A00',
      },
      fontFamily: {
        sans: ['Inter', 'Inter Variable', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
        display: ['Manrope Variable', 'Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(14,20,32,.06), 0 8px 24px -12px rgba(14,20,32,.18)',
        pop: '0 8px 40px -8px rgba(14,20,32,.28)',
        ring: '0 0 0 3px rgba(228,0,43,.18)',
      },
      borderRadius: { xl2: '14px' },
      keyframes: {
        'fade-up': { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
        'pop-in': { '0%': { opacity: 0, transform: 'scale(.97)' }, '100%': { opacity: 1, transform: 'none' } },
      },
      animation: {
        'fade-up': 'fade-up .35s cubic-bezier(.22,1,.36,1) both',
        'pop-in': 'pop-in .18s ease-out both',
      },
    },
  },
  plugins: [],
};
