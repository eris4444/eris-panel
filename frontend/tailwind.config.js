/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'Inter', 'ui-sans-serif', 'system-ui'],
      },
      colors: {
        eris: {
          bg: '#0a0e17',
          panel: '#10151f',
          card: '#131a26',
          border: '#1f2836',
          primary: '#6366f1',
          secondary: '#22d3ee',
          accent: '#a855f7',
          success: '#22c55e',
          warning: '#f59e0b',
          danger: '#ef4444',
          text: '#e5e9f0',
          muted: '#7c8798',
        },
      },
      boxShadow: {
        glow: '0 0 24px rgba(99,102,241,0.35)',
        'glow-cyan': '0 0 24px rgba(34,211,238,0.3)',
      },
      backgroundImage: {
        'grid-glow':
          'radial-gradient(circle at 20% 20%, rgba(99,102,241,0.15), transparent 40%), radial-gradient(circle at 80% 0%, rgba(34,211,238,0.12), transparent 40%), radial-gradient(circle at 50% 100%, rgba(168,85,247,0.12), transparent 40%)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        float: 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
}
