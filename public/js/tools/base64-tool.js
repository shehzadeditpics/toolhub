(function () {
  var $ = TW.$, inp = $('b64-in'), out = $('b64-out'), st = $('b64-status');
  function go(mode) {
    if (!inp.value) { out.value = ''; return TW.status(st, 'idle', 'Text ya Base64 paste karo.'); }
    try {
      out.value = mode === 'enc' ? Base64Core.encode(inp.value, $('b64-url').checked) : Base64Core.decode(inp.value);
      TW.status(st, 'ok', mode === 'enc' ? 'Encoded' : 'Decoded');
    } catch (e) { out.value = ''; TW.status(st, 'err', e.message); }
  }
  $('b64-enc').onclick = function () { go('enc'); };
  $('b64-dec').onclick = function () { go('dec'); };
  $('b64-swap').onclick = function () { var v = out.value; out.value = inp.value; inp.value = v; };
  $('b64-clear').onclick = function () { inp.value = out.value = ''; TW.status(st, 'idle', 'Text ya Base64 paste karo.'); };
  $('b64-copy').onclick = function () { if (out.value) TW.copy(out.value, function () { TW.status(st, 'ok', 'Copy ho gaya'); }); };
  TW.status(st, 'idle', 'Text ya Base64 paste karo.');
})();
