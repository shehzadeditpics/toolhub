(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.Base64Core = f(); })(typeof self !== 'undefined' ? self : this, function () {
  function encode(text, urlSafe) {
    var bytes = new TextEncoder().encode(text), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    var b = btoa(bin);
    return urlSafe ? b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b;
  }
  function decode(input) {
    var s = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.replace(/=+$/, '').length % 4 === 1) throw new Error('Input is not valid Base64');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (e) { throw new Error('Decoded data is not valid UTF-8 text (it may be a binary file)'); }
  }
  return { encode: encode, decode: decode };
});
