(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.OklchCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  function toLin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function toSrgb(c) { return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }
  function rgbToOklch(r, g, b) {
    r = toLin(r); g = toLin(g); b = toLin(b);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
        m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
        s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
        A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
        B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    var C = Math.sqrt(A * A + B * B), H = C < 1e-4 ? 0 : Math.atan2(B, A) * 180 / Math.PI;
    return [L, C, (H + 360) % 360];
  }
  function linear(L, C, H) {
    var h = H * Math.PI / 180, a = C * Math.cos(h), b = C * Math.sin(h);
    var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  }
  function inGamut(v) { return v.every(function (x) { return x >= -1e-6 && x <= 1 + 1e-6; }); }
  function pack(v) { return v.map(function (x) { return Math.min(255, Math.max(0, Math.round(toSrgb(Math.min(1, Math.max(0, x))) * 255))); }); }
  // Gamut ke bahar ho to chroma kam karke sRGB mein laata hai
  function oklchToRgb(L, C, H) {
    var v = linear(L, C, H);
    if (inGamut(v)) return { rgb: pack(v), inGamut: true, chroma: C };
    var lo = 0, hi = C;
    for (var i = 0; i < 24; i++) { var mid = (lo + hi) / 2; if (inGamut(linear(L, mid, H))) lo = mid; else hi = mid; }
    return { rgb: pack(linear(L, lo, H)), inGamut: false, chroma: lo };
  }
  function hex(rgb) { return '#' + rgb.map(function (v) { return (v + 256).toString(16).slice(1); }).join(''); }
  function css(L, C, H) { return 'oklch(' + (L * 100).toFixed(1) + '% ' + C.toFixed(3) + ' ' + H.toFixed(1) + ')'; }
  return { rgbToOklch: rgbToOklch, oklchToRgb: oklchToRgb, hex: hex, css: css };
});
