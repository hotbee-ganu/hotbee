/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // HOTBEE design tokens: warm paper, deep ink and a single honey accent.
        ink: {
          DEFAULT: '#15130f',
          soft: '#2b2823',
          muted: '#6f695f',
          faint: '#a39d92',
        },
        paper: '#faf8f4',
        sand: {
          DEFAULT: '#f2eee6',
          deep: '#e8e2d6',
        },
        line: {
          DEFAULT: '#e7e2d9',
          strong: '#d6cfc2',
        },
        honey: {
          DEFAULT: '#f5a400',
          light: '#ffc23d',
          soft: '#fff3d6',
          deep: '#9a6000',
        },
        ember: {
          DEFAULT: '#e0481f',
          soft: '#fdeae3',
        },
        leaf: {
          DEFAULT: '#1f8a4c',
          soft: '#e4f4ea',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-jakarta)', 'var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(21,19,15,0.04), 0 4px 16px -4px rgba(21,19,15,0.08)',
        lift: '0 2px 4px rgba(21,19,15,0.04), 0 18px 40px -12px rgba(21,19,15,0.18)',
        ring: '0 0 0 4px rgba(245,164,0,0.18)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: 0, transform: 'translateY(14px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        'slide-in-right': {
          from: { transform: 'translateX(100%)' },
          to: { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(0)' },
        },
        'pop-in': {
          from: { opacity: 0, transform: 'scale(0.96) translateY(8px)' },
          to: { opacity: 1, transform: 'scale(1) translateY(0)' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.16,1,0.3,1) both',
        'fade-in': 'fade-in 0.25s ease both',
        'slide-in-right': 'slide-in-right 0.35s cubic-bezier(0.16,1,0.3,1) both',
        'slide-in-left': 'slide-in-left 0.35s cubic-bezier(0.16,1,0.3,1) both',
        'pop-in': 'pop-in 0.3s cubic-bezier(0.16,1,0.3,1) both',
        marquee: 'marquee 40s linear infinite',
      },
    },
  },
  plugins: [],
};
