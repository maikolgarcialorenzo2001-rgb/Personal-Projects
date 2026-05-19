module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],

  theme: {
    extend: {
      keyframes: {
        shine: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(220%)' },
        },
      },

      animation: {
        shine: 'shine 1.2s ease-in-out infinite',
      },
    },
  },

  plugins: [],
};