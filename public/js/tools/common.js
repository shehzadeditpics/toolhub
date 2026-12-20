window.TW = (function () {
  var $ = function (id) { return document.getElementById(id); };
  function status(el, kind, text) {
    var c = { ok: 'text-green-600 dark:text-green-400', err: 'text-red-600 dark:text-red-400', idle: 'text-text-sub dark:text-gray-400' };
    el.className = 'flex items-start gap-2 text-sm min-h-[1.5rem] ' + c[kind];
    el.innerHTML = '<span class="material-symbols-outlined text-lg shrink-0"></span><span></span>';
    el.children[0].textContent = { ok: 'check_circle', err: 'error', idle: 'info' }[kind];
    el.children[1].textContent = text;
  }
  function copy(text, done) {
    function fb() { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done && done(); } catch (e) {} t.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done && done(); }, fb); else fb();
  }
  return { $: $, status: status, copy: copy };
})();
