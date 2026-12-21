(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('hf2-status').textContent = t;
  const INLINE = ['B', 'I', 'EM', 'STRONG', 'SPAN', 'SMALL', 'U', 'BR'];
  const HEAD = { H1: 32, H2: 24, H3: 20, H4: 18, H5: 16, H6: 14 };
  let sheet;

  const dart = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$/g, '\\$').replace(/\n/g, '\\n') + "'";
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) && !String(v).includes('%') ? n : null; };

  function color(v) {
    if (!v || !CSS.supports('color', v)) return null;
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.fillStyle = v;
    const c = ctx.fillStyle;
    if (c[0] === '#') return 'Color(0xFF' + c.slice(1).toUpperCase() + ')';
    const m = c.match(/^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/);
    return m ? 'Color.fromRGBO(' + m.slice(1).join(', ') + ')' : null;
  }

  // <style> rules first, inline style wins
  function styleOf(el) {
    const probe = document.createElement('div').style;
    const apply = s => { for (const p of s) probe.setProperty(p, s.getPropertyValue(p)); };
    for (const r of sheet.cssRules) {
      try { if (r.selectorText && el.matches(r.selectorText)) apply(r.style); } catch { /* unsupported selector */ }
    }
    apply(el.style);
    return probe;
  }

  function textWidget(text, s, el) {
    const t = [];
    const size = num(s.fontSize) ?? HEAD[el.tagName];
    if (size) t.push('fontSize: ' + size);
    if (HEAD[el.tagName] || ['B', 'STRONG'].includes(el.tagName) || s.fontWeight === 'bold' || +s.fontWeight >= 600) t.push('fontWeight: FontWeight.bold');
    if (['I', 'EM'].includes(el.tagName) || s.fontStyle === 'italic') t.push('fontStyle: FontStyle.italic');
    const c = color(s.color);
    if (c) t.push('color: const ' + c);
    let out = 'Text(' + dart(text);
    if (t.length) out += ', style: TextStyle(' + t.join(', ') + ')';
    if (['center', 'right', 'justify'].includes(s.textAlign)) out += ', textAlign: TextAlign.' + s.textAlign;
    return out + ')';
  }

  const list = items => '[\n' + items.map(i => i + ',\n').join('') + ']';

  function convert(node) {
    if (node.nodeType === 3) {
      const t = node.textContent.replace(/\s+/g, ' ').trim();
      return t ? 'Text(' + dart(t) + ')' : null;
    }
    if (node.nodeType !== 1) return null;
    const tag = node.tagName;
    if (['SCRIPT', 'STYLE', 'BR'].includes(tag)) return null;
    const s = styleOf(node);
    if (s.display === 'none') return null;
    const text = node.textContent.replace(/\s+/g, ' ').trim();
    let w;

    if (tag === 'HR') w = 'const Divider()';
    else if (tag === 'IMG') {
      const src = node.getAttribute('src') || '';
      const dims = ['width', 'height'].map(k => { const v = num(s[k] || node.getAttribute(k)); return v ? ', ' + k + ': ' + v : ''; }).join('');
      w = /^https?:/.test(src) ? 'Image.network(' + dart(src) + dims + ')' : 'Image.asset(' + dart(src) + dims + ')';
    } else if (tag === 'INPUT' || tag === 'TEXTAREA') {
      const hint = node.getAttribute('placeholder') || '';
      w = 'TextField(decoration: InputDecoration(hintText: ' + dart(hint) + ')' + (node.type === 'password' ? ', obscureText: true' : '') + ')';
    } else if (tag === 'BUTTON') w = 'ElevatedButton(onPressed: () {}, child: ' + textWidget(text, s, node) + ')';
    else if (tag === 'A') w = 'TextButton(onPressed: () {}, child: ' + textWidget(text, s, node) + ')';
    else if (text && [...node.children].every(c => INLINE.includes(c.tagName)) && s.display !== 'flex') w = textWidget(text, s, node);
    else {
      let kids = [...node.childNodes].map(convert).filter(Boolean);
      if (tag === 'UL' || tag === 'OL') kids = kids.map((k, i) => "Row(children: [Text('" + (tag === 'OL' ? i + 1 + '.' : '•') + " '), Expanded(child: " + k + ')])');
      const row = s.display === 'flex' && !s.flexDirection.startsWith('column');
      const main = { center: 'center', 'flex-end': 'end', 'space-between': 'spaceBetween', 'space-around': 'spaceAround', 'space-evenly': 'spaceEvenly' }[s.justifyContent];
      const cross = { center: 'center', 'flex-end': 'end', stretch: 'stretch' }[s.alignItems];
      const props = [];
      if (main) props.push('mainAxisAlignment: MainAxisAlignment.' + main);
      props.push('crossAxisAlignment: CrossAxisAlignment.' + (cross || (row ? 'center' : 'start')));
      const gap = num(s.rowGap) || num(s.columnGap);
      if (gap) props.push('spacing: ' + gap);
      props.push('children: ' + list(kids));
      w = kids.length ? (row ? 'Row(' : 'Column(') + props.join(', ') + ')' : 'const SizedBox()';
    }

    const box = [];
    for (const [css, key] of [['padding', 'padding'], ['margin', 'margin']]) {
      const [l, t, r, b] = ['Left', 'Top', 'Right', 'Bottom'].map(d => num(s[css + d]) || 0);
      if (l || t || r || b) box.push(key + ': const EdgeInsets.fromLTRB(' + [l, t, r, b].join(', ') + ')');
    }
    if (tag !== 'IMG') for (const k of ['width', 'height']) if (num(s[k])) box.push(k + ': ' + num(s[k]));
    const bg = color(s.backgroundColor), radius = num(s.borderTopLeftRadius);
    if (bg || radius) box.push('decoration: BoxDecoration(' + [bg && 'color: const ' + bg, radius && 'borderRadius: BorderRadius.circular(' + radius + ')'].filter(Boolean).join(', ') + ')');
    return box.length ? 'Container(' + box.join(', ') + ', child: ' + w + ')' : w;
  }

  function indent(code) {
    let depth = 0;
    return code.split('\n').map(line => {
      const bare = line.replace(/'(\\.|[^'\\])*'/g, '');
      const lead = /^[\])}]/.test(line) ? 1 : 0;
      const out = '  '.repeat(Math.max(0, depth - lead) + 3) + line;
      depth += (bare.match(/[([{]/g) || []).length - (bare.match(/[)\]}]/g) || []).length;
      return out;
    }).join('\n').trimStart();
  }

  $('hf2-go').onclick = () => {
    const html = $('hf2-in').value.trim();
    if (!html) return say('Paste some HTML first.');
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      sheet = new CSSStyleSheet();
      sheet.replaceSync([...doc.querySelectorAll('style')].map(e => e.textContent).join('\n'));
      const kids = [...doc.body.childNodes].map(convert).filter(Boolean);
      if (!kids.length) return say('Nothing to convert.');
      const body = kids.length === 1 ? kids[0] : 'Column(crossAxisAlignment: CrossAxisAlignment.start, children: ' + list(kids) + ')';
      const name = $('hf2-name').value.replace(/[^A-Za-z0-9_]/g, '').replace(/^[\d_]+/, '') || 'MyWidget';
      $('hf2-out').value = "import 'package:flutter/material.dart';\n\nclass " + name + " extends StatelessWidget {\n  const " + name + "({super.key});\n\n  @override\n  Widget build(BuildContext context) {\n    return SingleChildScrollView(\n      child: " + indent(body) + ",\n    );\n  }\n}\n";
      say('Done!');
    } catch (err) { say('Could not convert: ' + err.message); }
  };

  $('hf2-copy').onclick = async () => {
    if (!$('hf2-out').value) return say('Nothing to copy.');
    try { await navigator.clipboard.writeText($('hf2-out').value); say('Copied!'); }
    catch { $('hf2-out').select(); say('Text selected. Copy it manually.'); }
  };

  $('hf2-save').onclick = () => {
    if (!$('hf2-out').value) return say('Nothing to download.');
    const url = URL.createObjectURL(new Blob([$('hf2-out').value], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'widget.dart';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
})();
