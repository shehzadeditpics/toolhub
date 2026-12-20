(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.CaseCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  function words(line) { return line.replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, '$1 $2').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean); }
  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }
  var modes = {
    upper: function (l) { return l.toUpperCase(); },
    lower: function (l) { return l.toLowerCase(); },
    title: function (l) { return l.toLowerCase().replace(/(^|[^\p{L}\p{M}\p{N}'’])(\p{L})/gu, function (m, a, b) { return a + b.toUpperCase(); }); },
    sentence: function (l) { return l.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, function (m, a, b) { return a + b.toUpperCase(); }); },
    camel: function (l) { return words(l).map(function (w, i) { return i ? cap(w) : w.toLowerCase(); }).join(''); },
    pascal: function (l) { return words(l).map(cap).join(''); },
    snake: function (l) { return words(l).map(function (w) { return w.toLowerCase(); }).join('_'); },
    kebab: function (l) { return words(l).map(function (w) { return w.toLowerCase(); }).join('-'); },
    constant: function (l) { return words(l).map(function (w) { return w.toUpperCase(); }).join('_'); }
  };
  function convert(text, mode) { var f = modes[mode]; return f ? text.split('\n').map(f).join('\n') : text; }
  return { convert: convert, modes: Object.keys(modes) };
});
