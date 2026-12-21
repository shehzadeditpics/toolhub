(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.TtsCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  // Lamba text chhote tukdon mein (browsers lambi speech beech mein rok dete hain)
  function chunks(text, max) {
    max = max || 200;
    var parts = text.match(/[^.!?।\n]+[.!?।]*\s*/g) || [], out = [], cur = '';
    function push(s) { if (s.trim()) out.push(s.trim()); }
    parts.forEach(function (p) {
      while (p.length > max) {
        var cut = p.lastIndexOf(' ', max); if (cut < max / 2) cut = max;
        if (cur) { push(cur); cur = ''; } push(p.slice(0, cut)); p = p.slice(cut);
      }
      if ((cur + p).length > max) { push(cur); cur = p; } else cur += p;
    });
    push(cur);
    return out;
  }
  return { chunks: chunks };
});
