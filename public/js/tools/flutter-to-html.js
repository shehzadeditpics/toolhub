(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('fh-status').textContent = t;
  let tk, pos, unknown;

  function tokenize(src) {
    const re = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|(r?'(?:\\.|[^'\\\n])*'|r?"(?:\\.|[^"\\\n])*")|(0x[0-9A-Fa-f]+|\d+(?:\.\d+)?)|([A-Za-z_$][\w$]*)|(\S)/g;
    return [...src.matchAll(re)].flatMap(m => m[1] ? [{ s: m[1] }] : m[2] ? [{ n: Number(m[2]) }] : m[3] || m[4] ? [{ t: m[3] || m[4] }] : []);
  }
  const peek = (o = 0) => tk[pos + o]?.t;

  // skips the rest of an expression (closures, ternaries, maths)
  function skip() {
    let depth = 0;
    while (pos < tk.length) {
      const t = peek();
      if (!depth && [',', ')', ']', '}', ';'].includes(t)) return;
      if (['(', '[', '{'].includes(t)) depth++;
      if ([')', ']', '}'].includes(t)) depth--;
      pos++;
    }
  }

  function items(close) {
    const list = [], named = {};
    while (pos < tk.length && peek() !== close) {
      const start = pos;
      if (tk[pos].t && peek(1) === ':') { const k = peek(); pos += 2; named[k] = value(); }
      else list.push(value());
      skip();
      if (peek() === ',') pos++;
      else if (pos === start) pos++;
    }
    pos++;
    return { list, named };
  }

  function value() {
    while (['const', 'new'].includes(peek())) pos++;
    const cur = tk[pos];
    if (!cur) return null;
    if (cur.s !== undefined) {
      let out = '';
      while (tk[pos]?.s !== undefined) {
        const s = tk[pos++].s;
        out += s[0] === 'r' ? s.slice(2, -1) : s.slice(1, -1).replace(/\\(.)/g, (_, c) => c === 'n' ? '\n' : c);
      }
      return out;
    }
    if (cur.n !== undefined) { pos++; return cur.n; }
    if (cur.t === '-' && tk[pos + 1]?.n !== undefined) { pos += 2; return -tk[pos - 1].n; }
    if (cur.t === '<') { while (pos < tk.length && peek() !== '[') pos++; }
    if (peek() === '[') { pos++; return items(']').list; }
    if (!/^[A-Za-z_]/.test(peek() || '')) { skip(); return null; }
    let name = tk[pos++].t;
    while (peek() === '.') { name += '.' + tk[pos + 1].t; pos += 2; }
    if (peek() === '(') { pos++; return { name, ...items(')') }; }
    return { name };
  }

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const px = n => typeof n === 'number' ? n + 'px' : null;

  function color(c) {
    if (!c?.name) return null;
    if (c.name === 'Color' && typeof c.list[0] === 'number') {
      const h = c.list[0].toString(16).padStart(8, '0');
      return '#' + h.slice(2) + h.slice(0, 2);
    }
    if (c.name === 'Color.fromRGBO') return 'rgba(' + c.list.map(Number).join(',') + ')';
    const m = c.name.match(/^Colors\.([a-z]+)/);
    return m ? { amber: '#ffc107', teal: '#009688', deepPurple: '#673ab7', blueGrey: '#607d8b' }[m[1]] || m[1] : null;
  }

  function edges(e) {
    if (!e?.name) return null;
    if (e.name.endsWith('.all')) return px(e.list[0]);
    const n = e.named || {};
    if (e.name.endsWith('.symmetric')) return (n.vertical || 0) + 'px ' + (n.horizontal || 0) + 'px';
    if (e.name.endsWith('.fromLTRB')) { const [l, t, r, b] = e.list.map(Number); return [t, r, b, l].map(v => v + 'px').join(' '); }
    return [n.top, n.right, n.bottom, n.left].map(v => (v || 0) + 'px').join(' ');
  }

  const last = v => v?.name?.split('.').pop();
  const flexWord = { start: 'flex-start', end: 'flex-end', center: 'center', stretch: 'stretch', spaceBetween: 'space-between', spaceAround: 'space-around', spaceEvenly: 'space-evenly' };
  const css = o => { const s = Object.entries(o).filter(e => e[1] != null).map(e => e.join(':')).join(';'); return s ? ' style="' + esc(s) + '"' : ''; };

  function html(w, d = 0) {
    const pad = '  '.repeat(d);
    if (!w?.name || !w.named) return '';
    const n = w.named, a = w.list, name = w.name;
    const kids = [n.appBar, n.title, n.leading, n.child, n.body, n.children].flat().filter(Boolean);
    const inner = () => kids.map(k => html(k, d + 1)).join('');
    const tag = (t, style = {}, attrs = '') => pad + '<' + t + attrs + css(style) + '>\n' + inner() + pad + '</' + t + '>\n';

    if (name === 'Text') {
      const s = n.style?.named || {};
      return pad + '<p' + css({ margin: 0, 'white-space': 'pre-wrap', 'font-size': px(s.fontSize), 'font-weight': last(s.fontWeight) === 'bold' ? 'bold' : null, 'font-style': last(s.fontStyle) === 'italic' ? 'italic' : null, color: color(s.color), 'text-align': last(n.textAlign) }) + '>' + esc(typeof a[0] === 'string' ? a[0] : '{' + (a[0]?.name || 'value') + '}') + '</p>\n';
    }
    if (['ElevatedButton', 'TextButton', 'OutlinedButton', 'FilledButton'].includes(name)) return tag('button', name === 'TextButton' ? { border: 'none', background: 'none' } : { padding: '8px 20px', 'border-radius': '20px' }, ' type="button"');
    if (name === 'TextField') return pad + '<input placeholder="' + esc(n.decoration?.named?.hintText || '') + '" type="' + (n.obscureText?.name === 'true' ? 'password' : 'text') + '">\n';
    if (name === 'Image.network' || name === 'Image.asset') return pad + '<img src="' + esc(a[0] || '') + '" alt=""' + css({ width: px(n.width), height: px(n.height), 'max-width': '100%' }) + '>\n';
    if (name === 'Divider') return pad + '<hr>\n';
    if (name === 'Icon') return pad + '<span>★</span>\n';
    if (['Column', 'Row', 'ListView'].includes(name)) return tag('div', { display: 'flex', 'flex-direction': name === 'Row' ? 'row' : 'column', 'justify-content': flexWord[last(n.mainAxisAlignment)], 'align-items': flexWord[last(n.crossAxisAlignment)] || (name === 'Row' ? 'center' : 'flex-start'), gap: px(n.spacing), padding: edges(n.padding) });
    if (name === 'Center') return tag('div', { display: 'flex', 'flex-direction': 'column', 'align-items': 'center', 'justify-content': 'center' });
    if (name === 'Padding') return tag('div', { padding: edges(n.padding) });
    if (name === 'Expanded' || name === 'Flexible') return tag('div', { flex: n.flex || 1 });
    if (name === 'AppBar') return tag('header', { padding: '16px', 'font-size': '20px', background: color(n.backgroundColor) || '#eee' });
    if (name === 'Card') return tag('div', { padding: '4px', 'border-radius': '12px', 'box-shadow': '0 1px 4px #0004', background: color(n.color) });
    if (['Container', 'SizedBox'].includes(name)) {
      const deco = n.decoration?.named || {};
      return tag('div', { width: px(n.width), height: px(n.height), padding: edges(n.padding), margin: edges(n.margin), background: color(n.color || deco.color), 'border-radius': px(deco.borderRadius?.list?.[0]) });
    }
    if (!['Scaffold', 'SafeArea', 'SingleChildScrollView'].includes(name)) unknown.add(name);
    return inner() ? tag('div') : '';
  }

  $('fh-go').onclick = () => {
    const src = $('fh-in').value.trim();
    if (!src) return say('Paste Flutter code first.');
    try {
      tk = tokenize(src);
      unknown = new Set();
      const build = tk.findIndex((x, i) => x.t === 'build' && tk[i + 1]?.t === '(');
      const ret = tk.findIndex((x, i) => i > build && x.t === 'return');
      pos = ret >= 0 ? ret + 1 : 0;
      const body = html(value(), 1);
      if (!body) return say('No widget found. Paste a widget or a build() method.');
      const page = '<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n</head>\n<body style="margin:0;font-family:sans-serif">\n' + body + '</body>\n</html>\n';
      $('fh-out').value = page;
      $('fh-view').srcdoc = page;
      say(unknown.size ? 'Done. Not fully supported: ' + [...unknown].join(', ') : 'Done!');
    } catch (err) { say('Could not convert: ' + err.message); }
  };

  $('fh-copy').onclick = async () => {
    if (!$('fh-out').value) return say('Nothing to copy.');
    try { await navigator.clipboard.writeText($('fh-out').value); say('Copied!'); }
    catch { $('fh-out').select(); say('Text selected. Copy it manually.'); }
  };

  $('fh-save').onclick = () => {
    if (!$('fh-out').value) return say('Nothing to download.');
    const url = URL.createObjectURL(new Blob([$('fh-out').value], { type: 'text/html' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'widget.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
})();
