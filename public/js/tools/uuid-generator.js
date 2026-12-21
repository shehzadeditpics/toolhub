(function () {
  var $ = TW.$, out = $('uuid-out'), st = $('uuid-status');
  function gen() {
    var n = Math.max(1, Math.min(500, parseInt($('uuid-n').value, 10) || 1));
    $('uuid-n').value = n;
    out.value = UuidCore.generate(n, { upper: $('uuid-upper').checked, noHyphens: $('uuid-nohy').checked }).join('\n');
    TW.status(st, 'ok', n + (n === 1 ? ' UUID' : ' UUIDs') + ' generated (v4)');
  }
  $('uuid-gen').onclick = gen;
  $('uuid-copy').onclick = function () { if (out.value) TW.copy(out.value, function () { TW.status(st, 'ok', 'Copied to clipboard'); }); };
  gen();
})();
