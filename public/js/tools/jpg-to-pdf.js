(() => {
  const $ = id => document.getElementById(id);
  let items = [];
  const say = t => $('jp-status').textContent = t;

  function move(i, to) {
    if (to < 0 || to >= items.length) return;
    items.splice(to, 0, ...items.splice(i, 1));
    render();
  }

  function render() {
    $('jp-list').textContent = '';
    items.forEach((it, i) => {
      const box = document.createElement('div');
      box.className = 'p-1 rounded-xl border border-gray-200 dark:border-zinc-800 text-center text-text-main dark:text-white';
      const img = document.createElement('img');
      img.src = it.url;
      img.alt = it.file.name;
      img.className = 'w-full h-28 object-contain';
      img.style.transform = 'rotate(' + it.turn + 'deg)' + (it.turn % 180 ? ' scale(0.7)' : '');
      box.append(img);
      [['←', 'Move left', () => move(i, i - 1)],
       ['↻', 'Rotate', () => { it.turn = (it.turn + 90) % 360; render(); }],
       ['→', 'Move right', () => move(i, i + 1)],
       ['✕', 'Remove', () => { URL.revokeObjectURL(it.url); items.splice(i, 1); render(); }]
      ].forEach(([text, label, fn]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = text;
        b.setAttribute('aria-label', label);
        b.className = 'px-2 py-1';
        b.onclick = fn;
        box.append(b);
      });
      $('jp-list').append(box);
    });
    say(items.length ? items.length + ' images' : '');
  }

  function add(files) {
    for (const file of files) {
      if (/^image\/(jpeg|png|webp)$/.test(file.type)) items.push({ file, url: URL.createObjectURL(file), turn: 0 });
    }
    render();
  }

  // draws the image rotated on a white background and returns JPEG bytes
  async function toJpeg(it, quality) {
    const bmp = await createImageBitmap(it.file);
    const side = it.turn % 180 !== 0;
    const c = document.createElement('canvas');
    c.width = side ? bmp.height : bmp.width;
    c.height = side ? bmp.width : bmp.height;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(it.turn * Math.PI / 180);
    ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
    bmp.close();
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', quality));
    return blob.arrayBuffer();
  }

  $('jp-file').onchange = e => { add(e.target.files); e.target.value = ''; };
  $('jp-drop').ondragover = e => e.preventDefault();
  $('jp-drop').ondrop = e => { e.preventDefault(); add(e.dataTransfer.files); };
  $('jp-clear').onclick = () => { items.forEach(it => URL.revokeObjectURL(it.url)); items = []; render(); };

  $('jp-go').onclick = async () => {
    if (!items.length) return say('Add images first.');
    $('jp-go').disabled = true;
    try {
      const pdf = await PDFLib.PDFDocument.create();
      const size = $('jp-size').value, orient = $('jp-orient').value;
      const margin = +$('jp-margin').value;
      for (const [i, it] of items.entries()) {
        say('Adding ' + (i + 1) + ' of ' + items.length + '...');
        const img = await pdf.embedJpg(await toJpeg(it, +$('jp-quality').value));
        let w, h;
        if (size === 'fit') {
          w = img.width + margin * 2;
          h = img.height + margin * 2;
        } else {
          [w, h] = size === 'a4' ? [595.28, 841.89] : [612, 792];
          if (orient === 'l' || (orient === 'auto' && img.width > img.height)) [w, h] = [h, w];
        }
        const k = Math.min((w - margin * 2) / img.width, (h - margin * 2) / img.height);
        const dw = img.width * k, dh = img.height * k;
        pdf.addPage([w, h]).drawImage(img, { x: (w - dw) / 2, y: (h - dh) / 2, width: dw, height: dh });
      }
      const url = URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = ($('jp-name').value.trim() || 'images') + '.pdf';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      say('Done!');
    } catch (err) { say('Could not create PDF: ' + err.message); }
    $('jp-go').disabled = false;
  };
})();
