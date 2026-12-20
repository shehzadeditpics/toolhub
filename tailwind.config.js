/** Original compiled styles.css nahi mila, isliye theme yahan reconstruct kiya hai. */
const toolColors = ["amber", "blue", "cyan", "emerald", "fuchsia", "gray", "green", "indigo", "orange", "pink", "purple", "red", "sky", "slate", "stone", "teal", "violet", "zinc"];
module.exports = {
  darkMode: 'class',
  content: ['./views/**/*.ejs', './public/js/**/*.js', './data/**/*.js'],
  // Home page JS runtime pe from-${color}-50 jaisi classes banata hai, isliye safelist zaroori hai
  safelist: [{
    pattern: new RegExp('^(from|to|border|text|bg|shadow)-(' + toolColors.join('|') + ')-(50|100|200|400|500|600|700|900)(/\\d+)?$'),
    variants: ['dark', 'group-hover']
  }],
  theme: {
    extend: {
      fontFamily: { sans: ['Spline Sans', 'sans-serif'] },
      colors: {
        primary: '#f0f010',
        'primary-strong': '#8a8a00',
        'background-light': '#f8f8f5',
        'background-dark': '#09090b',
        'surface-light': '#ffffff',
        'surface-dark': '#18181b',
        'text-main': '#1c1c0d',
        'text-sub': '#6b6b5a'
      },
      boxShadow: { soft: '0 4px 20px -2px rgba(0,0,0,0.06)' }
    }
  },
  plugins: []
};
