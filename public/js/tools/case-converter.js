(function () {
  var $ = TW.$, inp = $('case-in'), out = $('case-out'), st = $('case-status'), mode = null;
  function run() { if (mode) out.value = CaseCore.convert(inp.value, mode); }
  document.querySelectorAll('[data-case]').forEach(function (b) {
    b.addEventListener('click', function () { mode = b.getAttribute('data-case'); run(); TW.status(st, 'ok', 'Converted: ' + b.textContent.trim()); });
  });
  inp.addEventListener('input', run);
  $('case-clear').onclick = function () { inp.value = out.value = ''; mode = null; TW.status(st, 'idle', 'Text likho aur ek style chuno.'); };
  $('case-copy').onclick = function () { if (out.value) TW.copy(out.value, function () { TW.status(st, 'ok', 'Copy ho gaya'); }); };
  TW.status(st, 'idle', 'Text likho aur ek style chuno.');
})();
