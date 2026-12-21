// Yahan apni site ki details bharo. Poori site inhi se banti hai.
module.exports = {
  name: 'ToolHub',                 // brand name
  url: process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000',     // production domain (bina trailing slash)
  email: 'hello@example.com',
  author: 'Shehzad Hassan',
  gaId: '',                        // Google Analytics ID (G-XXXXXXXXXX); khali = analytics off
  donateUrl: '',                   // Buy Me a Coffee / donation link; khali = button hide
  social: { x: '', facebook: '', instagram: '' }   // khali = icon hide
};
