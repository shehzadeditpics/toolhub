// Dark/light theme: saved choice ya system preference
(function () {
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('tw_theme'); } catch (e) {}
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.classList.toggle('dark', dark);
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-theme-toggle], #theme-toggle')) return;
    var isDark = root.classList.toggle('dark');
    try { localStorage.setItem('tw_theme', isDark ? 'dark' : 'light'); } catch (err) {}
  });
})();
