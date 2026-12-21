(function () {
  var $ = TW.$, O = OklchCore, busy = false;
  function fromSliders() {
    var L = +$('ok-L').value, C = +$('ok-C').value, H = +$('ok-H').value, r = O.oklchToRgb(L, C, H), h = O.hex(r.rgb);
    $('ok-Lv').textContent = L.toFixed(3); $('ok-Cv').textContent = C.toFixed(3); $('ok-Hv').textContent = H.toFixed(1);
    $('ok-swatch').style.background = h; $('ok-hex').value = h; $('ok-css').value = O.css(L, C, H);
    $('ok-rgb').value = 'rgb(' + r.rgb.join(', ') + ')';
    TW.status($('ok-status'), r.inGamut ? 'ok' : 'idle', r.inGamut ? 'Color is inside the sRGB gamut' : 'This color is outside sRGB. The HEX shown is the closest sRGB color (max chroma ' + r.chroma.toFixed(3) + ').');
  }
  $('ok-hex').addEventListener('input', function () {
    var m = this.value.trim().match(/^#?([0-9a-f]{6})$/i); if (!m) return;
    var h = m[1], rgb = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }), o = O.rgbToOklch(rgb[0], rgb[1], rgb[2]);
    $('ok-L').value = o[0]; $('ok-C').value = o[1]; $('ok-H').value = o[2];
    var keep = this.value; fromSliders(); this.value = keep;
  });
  ['ok-L', 'ok-C', 'ok-H'].forEach(function (id) { $(id).addEventListener('input', fromSliders); });
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () { TW.copy($('ok-' + b.getAttribute('data-copy')).value, function () { TW.status($('ok-status'), 'ok', 'Copied to clipboard'); }); });
  });
  fromSliders();
})();
