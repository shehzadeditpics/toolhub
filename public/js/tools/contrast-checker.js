(function () {
  var $ = TW.$;
  function hex(rgb) { return '#' + rgb.map(function (v) { return (v + 256).toString(16).slice(1); }).join(''); }
  function link(textId, pickId) {
    var t = $(textId), p = $(pickId);
    p.addEventListener('input', function () { t.value = p.value; update(); });
    t.addEventListener('input', function () { var c = ContrastCore.parseHex(t.value); if (c) p.value = hex(c); update(); });
  }
  function update() {
    var fg = ContrastCore.parseHex($('cc-fg').value), bg = ContrastCore.parseHex($('cc-bg').value), res = $('cc-result');
    if (!fg || !bg) { $('cc-ratio').textContent = '--'; res.innerHTML = ''; TW.status($('cc-status'), 'err', 'Enter a valid HEX color (for example #1c1c0d).'); return; }
    TW.status($('cc-status'), 'idle', 'WCAG 2.1 contrast ratio');
    var r = ContrastCore.ratio(fg, bg), g = ContrastCore.grades(r);
    $('cc-ratio').textContent = (Math.floor(r * 100) / 100).toFixed(2) + ' : 1';
    $('cc-preview').style.color = hex(fg); $('cc-preview').style.background = hex(bg);
    res.innerHTML = '';
    Object.keys(g).forEach(function (k) {
      var d = document.createElement('div'), ok = g[k];
      d.className = 'flex items-center justify-between rounded-2xl px-4 py-2 text-sm bg-background-light dark:bg-background-dark';
      var a = document.createElement('span'); a.className = 'text-text-main dark:text-white'; a.textContent = k;
      var b = document.createElement('span'); b.className = 'font-bold ' + (ok ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'); b.textContent = ok ? 'Pass' : 'Fail';
      d.appendChild(a); d.appendChild(b); res.appendChild(d);
    });
  }
  link('cc-fg', 'cc-fg-pick'); link('cc-bg', 'cc-bg-pick');
  $('cc-swap').onclick = function () {
    var a = $('cc-fg').value; $('cc-fg').value = $('cc-bg').value; $('cc-bg').value = a;
    [['cc-fg', 'cc-fg-pick'], ['cc-bg', 'cc-bg-pick']].forEach(function (x) { var c = ContrastCore.parseHex($(x[0]).value); if (c) $(x[1]).value = hex(c); });
    update();
  };
  update();
})();
