(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.ContrastCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  function parseHex(s) {
    s = String(s).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, '$&$&');
    if (!/^[0-9a-f]{6}$/i.test(s)) return null;
    return [0, 2, 4].map(function (i) { return parseInt(s.substr(i, 2), 16); });
  }
  function lum(rgb) {
    var c = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) { var x = lum(a), y = lum(b), hi = Math.max(x, y), lo = Math.min(x, y); return (hi + 0.05) / (lo + 0.05); }
  function grades(r) { return { 'AA normal text': r >= 4.5, 'AA large text': r >= 3, 'AAA normal text': r >= 7, 'AAA large text': r >= 4.5, 'UI components': r >= 3 }; }
  return { parseHex: parseHex, lum: lum, ratio: ratio, grades: grades };
});
