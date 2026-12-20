const express = require('express');
const path = require('path');
const tools = require('./data/tools.json');
const site = require('./data/site');

const app = express();
app.locals.site = site;
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => res.render('index', { tools }));

// Baaki pages (tools, category, about...) agle steps mein banenge
app.use((req, res) => res.status(404).send('Coming soon'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
