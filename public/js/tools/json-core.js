// JSON Formatter ka pure logic (DOM se independent, taaki test ho sake)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.JsonCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  function sortKeys(v) {
    if (Array.isArray(v)) return v.map(sortKeys);
    if (v && typeof v === 'object') {
      var out = {};
      Object.keys(v).sort().forEach(function (k) { out[k] = sortKeys(v[k]); });
      return out;
    }
    return v;
  }

  function lineCol(text, pos) {
    var before = text.slice(0, pos), lines = before.split('\n');
    return { line: lines.length, col: lines[lines.length - 1].length + 1 };
  }

  // Chhota strict JSON scanner: sirf error ki exact jagah dhundhne ke liye
  // (naye JS engines ke messages mein position nahi hoti).
  function locate(text) {
    var i = 0, n = text.length;
    function fail(msg, at) { throw { msg: msg, pos: at === undefined ? i : at }; }
    function ws() { while (i < n && ' \t\n\r'.indexOf(text[i]) !== -1) i++; }
    function show(c) { return c === undefined ? 'end of input' : "'" + c + "'"; }
    function str() {
      var start = i; i++;
      while (i < n) {
        var c = text[i];
        if (c === '"') { i++; return; }
        if (c === '\\') {
          var e = text[i + 1];
          if (e === 'u') { if (!/^[0-9a-fA-F]{4}$/.test(text.substr(i + 2, 4))) fail('Invalid \\u escape', i); i += 6; }
          else if ('"\\/bfnrt'.indexOf(e) !== -1 && e !== undefined) i += 2;
          else fail('Invalid escape sequence', i);
        } else if (c < ' ') fail('Control character in string (use \\n instead)', i);
        else i++;
      }
      fail('Unterminated string', start);
    }
    function val() {
      ws();
      var c = text[i];
      if (c === '{') return obj();
      if (c === '[') return arr();
      if (c === '"') return str();
      if (c === '-' || (c >= '0' && c <= '9')) {
        var m = /-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/y; m.lastIndex = i;
        var r = m.exec(text); if (!r) fail('Invalid number'); i += r[0].length; return;
      }
      var lit = ['true', 'false', 'null'];
      for (var k = 0; k < 3; k++) if (text.substr(i, lit[k].length) === lit[k]) { i += lit[k].length; return; }
      if (c === "'") fail("Strings must use double quotes, not single quotes");
      fail('Unexpected ' + show(c) + ', expected a value');
    }
    function obj() {
      i++; ws();
      if (text[i] === '}') { i++; return; }
      for (;;) {
        ws();
        if (text[i] !== '"') fail(text[i] === '}' ? 'Trailing comma is not allowed' : 'Expected property name in double quotes, found ' + show(text[i]));
        str(); ws();
        if (text[i] !== ':') fail("Expected ':' after property name, found " + show(text[i]));
        i++; val(); ws();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === '}') { i++; return; }
        fail("Expected ',' or '}', found " + show(text[i]));
      }
    }
    function arr() {
      i++; ws();
      if (text[i] === ']') { i++; return; }
      for (;;) {
        ws();
        if (text[i] === ']') fail('Trailing comma is not allowed');
        val(); ws();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === ']') { i++; return; }
        fail("Expected ',' or ']', found " + show(text[i]));
      }
    }
    try {
      val(); ws();
      if (i < n) fail('Unexpected ' + show(text[i]) + ' after JSON value');
      return null;
    } catch (e) {
      if (e && e.msg) return e;
      throw e;
    }
  }

  function describeError(text, err) {
    var loc = null;
    try { loc = locate(text); } catch (e) {}
    if (loc) {
      var lc = lineCol(text, loc.pos);
      return { message: loc.msg, pos: loc.pos, line: lc.line, col: lc.col };
    }
    return { message: String(err && err.message || err), pos: null, line: null, col: null };
  }

  // indent: number (spaces) ya '\t'; minify = true to compact
  function run(text, opts) {
    opts = opts || {};
    if (!text.trim()) return { ok: false, empty: true };
    try {
      var data = JSON.parse(text);
      if (opts.sort) data = sortKeys(data);
      var out = JSON.stringify(data, null, opts.minify ? 0 : (opts.indent === undefined ? 2 : opts.indent));
      return { ok: true, output: out };
    } catch (e) {
      return { ok: false, error: describeError(text, e) };
    }
  }

  return { run: run, sortKeys: sortKeys, describeError: describeError };
});
