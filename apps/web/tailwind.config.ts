import type { Config } from 'tailwindcss'
import forms from '@tailwindcss/forms'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f1f5ff',
          100: '#dfe7ff',
          200: '#c0ceff',
          300: '#9bb3ff',
          400: '#6d8cff',
          500: '#4766ff',
          600: '#3048db',
          700: '#2738a8',
          800: '#1e2b82',
          900: '#142054',
        },
      },
      boxShadow: {
        card: '0 20px 45px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [forms],
}

export default config
