(function () {
  var $ = TW.$, inp = $('jd-in'), out = $('jd-out'), st = $('jd-status');
  function go() {
    if (!inp.value.trim()) { out.value = ''; return TW.status(st, 'idle', 'Paste your JSON.'); }
    try {
      out.value = DartCore.generate(JSON.parse(inp.value), $('jd-name').value || 'Root');
      TW.status(st, 'ok', (out.value.match(/^class /gm) || []).length + ' class(es) generated');
    } catch (e) { out.value = ''; TW.status(st, 'err', e.message); }
  }
  $('jd-gen').onclick = go; inp.addEventListener('input', function () { clearTimeout(go.t); go.t = setTimeout(go, 400); }); $('jd-name').addEventListener('input', go);
  $('jd-copy').onclick = function () { if (out.value) TW.copy(out.value, function () { TW.status(st, 'ok', 'Copied to clipboard'); }); };
  $('jd-save').onclick = function () {
    if (!out.value) return;
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out.value], { type: 'text/plain' }));
    a.download = ($('jd-name').value || 'root').replace(/[A-Z]/g, function (c, i) { return (i ? '_' : '') + c.toLowerCase(); }).replace(/[^a-z0-9_]/g, '') + '.dart';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  };
  TW.status(st, 'idle', 'Paste your JSON.');
})();
