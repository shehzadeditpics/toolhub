(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.UuidCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  function rand(b) { return (typeof crypto !== 'undefined' ? crypto : require('crypto').webcrypto).getRandomValues(b); }
  function v4(random) {
    var b = (random || rand)(new Uint8Array(16)), h = '';
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    for (var i = 0; i < 16; i++) h += (b[i] + 256).toString(16).slice(1);
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  function generate(count, o, random) {
    o = o || {}; var out = [];
    for (var i = 0; i < count; i++) { var u = v4(random); if (o.noHyphens) u = u.replace(/-/g, ''); if (o.upper) u = u.toUpperCase(); out.push(u); }
    return out;
  }
  return { v4: v4, generate: generate };
});
