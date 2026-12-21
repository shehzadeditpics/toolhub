const express = require('express');
const path = require('path');
const fs = require('fs');
const tools = require('./data/tools.json');
const site = require('./data/site');
const categories = require('./data/categories');
const pages = require('./data/pages');
const ui = require('./data/ui');

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
const escapeXml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
app.locals.site = site;
app.locals.ui = ui;
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const paths = ['/', '/tools', '/about', '/contact', '/privacy-policy', '/terms', '/cookie-policy', '/disclaimer',
    ...categories.map((c) => `/category/${c.slug}`),
    ...tools.map((t) => `/tools/${t.slug}`)];
  const urls = [...new Set(paths)].map((p) => `<url><loc>${escapeXml(site.url + p)}</loc></url>`).join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
});

app.get('/', (req, res) => res.render('index', { tools }));

app.get('/tools/:slug', (req, res) => {
  const tool = tools.find((t) => t.slug === req.params.slug);
  if (!tool) return res.status(404).send('Tool not found');
  const view = path.join(__dirname, 'views', 'tools', tool.slug + '.ejs');
  res.render('tool', {
    tools,
    tool,
    hasView: fs.existsSync(view),
    meta: {
      title: `${tool.name} – Free Online Tool | ${site.name}`,
      description: tool.description,
      path: `/tools/${tool.slug}`
    }
  });
});

app.get('/tools', (req, res) => {
  res.render('category', {
    cat: { name: 'All Tools', blurb: 'Every free tool in one place.' },
    list: tools,
    cats: categories,
    tools,
    meta: { title: `All Free Online Tools | ${site.name}`, description: `Browse all ${tools.length} free online tools on ${site.name}.`, path: '/tools' }
  });
});

app.get('/category/:slug', (req, res, next) => {
  const cat = categories.find((c) => c.slug === req.params.slug);
  if (!cat) return next();
  res.render('category', {
    cat,
    list: tools.filter((t) => t.category === cat.name),
    cats: categories,
    tools,
    meta: { title: `${cat.name} – Free Online | ${site.name}`, description: cat.blurb, path: `/category/${cat.slug}` }
  });
});

app.get(['/about', '/contact', '/privacy-policy', '/terms', '/cookie-policy', '/disclaimer'], (req, res) => {
  const slug = req.path.replace(/^\/|\/$/g, '');
  const page = pages[slug.toLowerCase()](site);
  res.render('page', { tools, page, meta: { title: `${page.title} | ${site.name}`, description: page.description, path: req.path } });
});

app.get('/services', (req, res) => res.redirect(301, '/tools'));
app.get(['/pdf-editor', '/pdf-editor/'], (req, res) => res.redirect(301, '/tools/pdf-editor'));

app.use((req, res) => {
  res.status(404).render('page', {
    tools,
    showHomeLink: true,
    page: { title: 'Page not found', sections: [{ h: 'Ye page nahi mila', p: ['Link galat ho sakta hai ya page hata diya gaya hai.'] }] },
    meta: { title: `Page not found | ${site.name}`, description: 'Page not found.', path: '/404' }
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).type('text/plain').send('Internal server error. Please try again later.');
});

const PORT = Number(process.env.PORT || 3000);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('Invalid PORT');
if (require.main === module) {
  app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
}
module.exports = app;
