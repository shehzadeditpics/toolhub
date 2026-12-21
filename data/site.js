function normalizeSiteUrl(value) {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('SITE_URL must be an HTTP(S) origin without a path, credentials, query or fragment');
  }
  return url.origin;
}

// Yahan apni site ki details bharo. Poori site inhi se banti hai.
module.exports = {
  name: 'ToolHub',                 // brand name
  url: normalizeSiteUrl(process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 3000}`),     // production domain (bina trailing slash)
  email: process.env.CONTACT_EMAIL || 'hello@example.com',
  author: 'Shehzad Hassan',
  gaId: process.env.GA_ID || '',                        // Google Analytics ID (G-XXXXXXXXXX); khali = analytics off
  donateUrl: process.env.DONATE_URL || '',                   // Buy Me a Coffee / donation link; khali = button hide
  social: { x: process.env.SOCIAL_X || '', facebook: process.env.SOCIAL_FACEBOOK || '', instagram: process.env.SOCIAL_INSTAGRAM || '' }   // khali = icon hide
};
