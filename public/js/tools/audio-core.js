(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.AudioCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  function slice(channels, sr, start, end) {
    var a = Math.max(0, Math.floor(start * sr)), b = Math.min(channels[0].length, Math.floor(end * sr));
    return channels.map(function (c) { return c.subarray(a, Math.max(a, b)); });
  }
  // 16-bit PCM WAV (interleaved)
  function encodeWav(channels, sr) {
    var n = channels.length, len = channels[0].length, data = len * n * 2, buf = new ArrayBuffer(44 + data), v = new DataView(buf), o = 0;
    function str(s) { for (var i = 0; i < s.length; i++) v.setUint8(o++, s.charCodeAt(i)); }
    function u32(x) { v.setUint32(o, x, true); o += 4; } function u16(x) { v.setUint16(o, x, true); o += 2; }
    str('RIFF'); u32(36 + data); str('WAVE'); str('fmt '); u32(16); u16(1); u16(n); u32(sr); u32(sr * n * 2); u16(n * 2); u16(16); str('data'); u32(data);
    for (var i = 0; i < len; i++) for (var c = 0; c < n; c++) {
      var s = Math.max(-1, Math.min(1, channels[c][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7FFF, true); o += 2;
    }
    return buf;
  }
  function peaks(ch, n) {
    var out = new Array(n), step = ch.length / n;
    for (var i = 0; i < n; i++) { var a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)), m = 0; for (var j = a; j < b && j < ch.length; j++) { var x = Math.abs(ch[j]); if (x > m) m = x; } out[i] = m; }
    return out;
  }
  function fmtTime(s) { var m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(2).padStart(5, '0'); }
  return { slice: slice, encodeWav: encodeWav, peaks: peaks, fmtTime: fmtTime };
});
