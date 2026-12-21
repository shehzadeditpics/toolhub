// Tool pages ke shared Tailwind class strings (tailwind.config.js ismein bhi scan karta hai)
const btn = 'inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-full text-sm font-semibold transition-colors';
module.exports = {
  btn,
  primary: btn + ' bg-primary text-text-main hover:brightness-95',
  ghost: btn + ' bg-background-light dark:bg-background-dark text-text-main dark:text-white hover:bg-primary hover:text-text-main',
  card: 'w-full',   // card ab tool.ejs ka bahari frame hai, isliye yahan sirf width
  area: 'w-full h-[34vh] min-h-[220px] rounded-2xl p-4 font-mono text-sm bg-background-light dark:bg-background-dark text-text-main dark:text-white border border-gray-200/60 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-primary resize-y',
  label: 'block text-sm font-semibold text-text-main dark:text-white mb-2',
  input: 'h-10 rounded-full px-4 bg-background-light dark:bg-background-dark text-text-main dark:text-white border border-gray-200/60 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-primary'
};
module.exports.contentFor = require('./tool-content');
