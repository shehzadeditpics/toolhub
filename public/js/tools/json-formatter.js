(function () {
  var $ = function (id) { return document.getElementById(id); };
  var input = $('json-input'), output = $('json-output'), status = $('json-status');
  if (!input || !window.JsonCore) return;

  var SAMPLE = '{"name":"ToolHub","tools":[{"id":1,"free":true},{"id":2,"free":true}],"private":true,"version":1.0}';

  function opts(minify) {
    var v = $('json-indent').value;
    return { minify: minify, sort: $('json-sort').checked, indent: v === 'tab' ? '\t' : parseInt(v, 10) };
  }

  function setStatus(kind, text) {
    var colors = { ok: 'text-green-600 dark:text-green-400', err: 'text-red-600 dark:text-red-400', idle: 'text-text-sub dark:text-gray-400' };
    var icon = { ok: 'check_circle', err: 'error', idle: 'info' }[kind];
    status.className = 'flex items-start gap-2 text-sm min-h-[1.5rem] ' + colors[kind];
    status.innerHTML = '<span class="material-symbols-outlined text-lg shrink-0"></span><span></span>';
    status.children[0].textContent = icon;
    status.children[1].textContent = text;
  }

  function bytes(s) { return new Blob([s]).size; }

  function process(minify) {
    var r = JsonCore.run(input.value, opts(minify));
    if (r.empty) { output.value = ''; setStatus('idle', 'JSON paste karo ya type karo.'); return; }
    if (!r.ok) {
      output.value = '';
      var e = r.error;
      setStatus('err', 'Invalid JSON: ' + e.message + (e.line ? ' (line ' + e.line + ', column ' + e.col + ')' : ''));
      return;
    }
    output.value = r.output;
    setStatus('ok', 'Valid JSON · ' + bytes(input.value) + ' B → ' + bytes(r.output) + ' B');
  }

  // Typing karte waqt sirf validate (debounced)
  var t;
  input.addEventListener('input', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      var r = JsonCore.run(input.value, opts(false));
      if (r.empty) setStatus('idle', 'JSON paste karo ya type karo.');
      else if (r.ok) setStatus('ok', 'Valid JSON');
      else setStatus('err', 'Invalid JSON: ' + r.error.message + (r.error.line ? ' (line ' + r.error.line + ', column ' + r.error.col + ')' : ''));
    }, 300);
  });

  $('btn-format').addEventListener('click', function () { process(false); });
  $('btn-minify').addEventListener('click', function () { process(true); });
  $('btn-sample').addEventListener('click', function () { input.value = SAMPLE; process(false); });
  $('btn-clear').addEventListener('click', function () { input.value = ''; output.value = ''; setStatus('idle', 'JSON paste karo ya type karo.'); input.focus(); });

  $('btn-copy').addEventListener('click', function () {
    if (!output.value) return;
    var done = function () { setStatus('ok', 'Copy ho gaya'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(output.value).then(done, fallback);
    else fallback();
    function fallback() { output.select(); try { document.execCommand('copy'); done(); } catch (e) {} }
  });

  $('btn-download').addEventListener('click', function () {
    if (!output.value) return;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([output.value], { type: 'application/json' }));
    a.download = 'formatted.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  setStatus('idle', 'JSON paste karo ya type karo.');
})();
