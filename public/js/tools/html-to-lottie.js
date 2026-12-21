(() => {
  const $ = id => document.getElementById(id);
  const say = t => $('hl-status').textContent = t;
  const FPS = 30;
  let json = null, player = null;

  const fixed = k => ({ a: 0, k });
  const rgba = s => { const m = s.match(/[\d.]+/g); return m ? { c: [m[0] / 255, m[1] / 255, m[2] / 255, 1], a: m[3] === undefined ? 1 : +m[3] } : { c: [0, 0, 0, 1], a: 0 }; };
  const key = (t0, t1, from, to) => ({ a: 1, k: [{ t: t0, s: from, o: { x: [0.2], y: [0] }, i: { x: [0.2], y: [1] } }, { t: t1, s: to }] });

  function load(html, width) {
    return new Promise(res => {
      const f = $('hl-frame');
      f.style.width = width + 'px';
      f.onload = () => res(f.contentDocument);
      f.srcdoc = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:"><body style="margin:0;font-family:sans-serif;display:flow-root">' + html;
    });
  }

  // one line of text drawn as an image, so any language works
  function textImage(text, st, w, h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * 2);
    c.height = Math.ceil(h * 2);
    const x = c.getContext('2d');
    x.scale(2, 2);
    x.font = st.fontStyle + ' ' + st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
    x.fillStyle = st.color;
    x.direction = st.direction;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2, w);
    return c.toDataURL();
  }

  function collect(doc) {
    const win = doc.defaultView, items = [], range = doc.createRange();
    const walk = el => {
      const st = win.getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      const bg = rgba(st.backgroundColor), bw = parseFloat(st.borderTopWidth) || 0;
      if (el !== doc.body && r.width && r.height && (bg.a || bw)) {
        items.push({ type: 'box', r, bg, bw, border: rgba(st.borderTopColor), radius: Math.min(parseFloat(st.borderTopLeftRadius) || 0, r.width / 2, r.height / 2), name: el.tagName });
      }
      if (el.tagName === 'IMG' && el.src.startsWith('data:') && el.naturalWidth) {
        const c = document.createElement('canvas');
        c.width = el.naturalWidth;
        c.height = el.naturalHeight;
        c.getContext('2d').drawImage(el, 0, 0);
        items.push({ type: 'img', r, data: c.toDataURL(), name: 'image' });
      }
      for (const node of el.childNodes) {
        if (node.nodeType === 1 && !['STYLE', 'SCRIPT'].includes(node.tagName)) walk(node);
        if (node.nodeType !== 3 || !node.textContent.trim()) continue;
        const lines = [];
        for (const m of node.textContent.matchAll(/\S+/g)) {
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const b = range.getBoundingClientRect();
          let line = lines.find(l => Math.abs(l.top - b.top) < 3);
          if (!line) lines.push(line = { top: b.top, height: b.height, left: b.left, right: b.right, words: [] });
          line.left = Math.min(line.left, b.left);
          line.right = Math.max(line.right, b.right);
          line.words.push(m[0]);
        }
        for (const l of lines) {
          const box = { left: l.left, top: l.top, width: l.right - l.left, height: l.height };
          const text = l.words.join(' ');
          items.push({ type: 'img', r: box, data: textImage(text, st, box.width, box.height), name: text });
        }
      }
    };
    walk(doc.body);
    return items;
  }

  function build(items, w, h) {
    const dur = Math.max(3, Math.round((+$('hl-dur').value || 0.6) * FPS));
    const gap = Math.max(0, Math.round((+$('hl-gap').value || 0) * FPS));
    const anim = $('hl-anim').value;
    const end = dur + gap * (items.length - 1) + FPS;
    const assets = [];
    const layers = items.map((it, i) => {
      const t0 = i * gap, t1 = t0 + dur;
      const cx = it.r.left + it.r.width / 2, cy = it.r.top + it.r.height / 2;
      const layer = {
        ddd: 0, ind: i + 1, nm: it.name.slice(0, 30), sr: 1, ip: 0, op: end, st: 0, bm: 0,
        ks: {
          o: key(t0, t1, [0], [100]),
          r: fixed(0),
          p: anim === 'up' ? key(t0, t1, [cx, cy + 40, 0], [cx, cy, 0]) : fixed([cx, cy, 0]),
          a: fixed([0, 0, 0]),
          s: anim === 'zoom' ? key(t0, t1, [60, 60, 100], [100, 100, 100]) : fixed([100, 100, 100])
        }
      };
      if (it.type === 'img') {
        const id = 'img' + i, scale = 2;
        const aw = Math.ceil(it.r.width * scale), ah = Math.ceil(it.r.height * scale);
        assets.push({ id, w: aw, h: ah, u: '', p: it.data, e: 1 });
        // shape the asset to the on-screen size
        layer.ty = 2;
        layer.refId = id;
        layer.ks.a = fixed([aw / 2, ah / 2, 0]);
        const base = [100 / scale, 100 / scale, 100];
        layer.ks.s = anim === 'zoom' ? key(t0, t1, [base[0] * 0.6, base[1] * 0.6, 100], base) : fixed(base);
      } else {
        const shapes = [{ ty: 'rc', d: 1, p: fixed([0, 0]), s: fixed([it.r.width, it.r.height]), r: fixed(it.radius) }];
        if (it.bw) shapes.push({ ty: 'st', c: fixed(it.border.c), o: fixed(it.border.a * 100), w: fixed(it.bw), lc: 1, lj: 1 });
        if (it.bg.a) shapes.push({ ty: 'fl', c: fixed(it.bg.c), o: fixed(it.bg.a * 100), r: 1 });
        shapes.push({ ty: 'tr', p: fixed([0, 0]), a: fixed([0, 0]), s: fixed([100, 100]), r: fixed(0), o: fixed(100) });
        layer.ty = 4;
        layer.shapes = [{ ty: 'gr', it: shapes }];
      }
      return layer;
    });
    // Lottie draws the first layer on top
    return { v: '5.7.0', fr: FPS, ip: 0, op: end, w, h, assets, layers: layers.reverse() };
  }

  $('hl-go').onclick = async () => {
    const html = $('hl-in').value.trim();
    if (!html) return say('Paste some HTML first.');
    $('hl-go').disabled = true;
    say('Working...');
    try {
      const width = Math.min(1200, Math.max(100, parseInt($('hl-width').value, 10) || 360));
      const doc = await load(html, width);
      const items = collect(doc);
      if (!items.length) throw new Error('Nothing visible to animate.');
      const height = Math.ceil(doc.body.getBoundingClientRect().height) || 100;
      json = build(items, width, height);
      if (player) player.destroy();
      $('hl-view').textContent = '';
      player = lottie.loadAnimation({ container: $('hl-view'), renderer: 'svg', loop: true, autoplay: true, animationData: structuredClone(json) });
      say(items.length + ' layers created.');
    } catch (err) { say('Failed: ' + err.message); }
    $('hl-go').disabled = false;
  };

  $('hl-save').onclick = () => {
    if (!json) return say('Create the animation first.');
    const url = URL.createObjectURL(new Blob([JSON.stringify(json)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'animation.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
})();
