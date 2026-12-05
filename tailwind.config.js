/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        carbon: {
          DEFAULT: '#080B10',
          surface: '#0E141F',
          elevated: '#141C2B'
        },
        plasma: {
          DEFAULT: '#00F0FF'
        },
        amberSpark: {
          DEFAULT: '#FFB000'
        },
        ink: {
          primary: '#F5F8FF',
          secondary: '#9AA8C4'
        }
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
};
