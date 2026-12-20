(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.WordCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  function stats(text) {
    var w = (text.match(/\p{N}+(?:[.,]\p{N}+)+|[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu) || []).length;
    return {
      words: w,
      chars: Array.from(text).length,
      charsNoSpaces: Array.from(text.replace(/\s/g, '')).length,
      sentences: text.split(/[.!?]+(?:\s|$)/).filter(function (s) { return s.trim(); }).length,
      paragraphs: text.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length,
      readSec: Math.round(w / 200 * 60),
      speakSec: Math.round(w / 130 * 60)
    };
  }
  function fmt(sec) { return sec < 60 ? sec + ' sec' : Math.floor(sec / 60) + ' min ' + (sec % 60) + ' sec'; }
  return { stats: stats, fmt: fmt };
});
