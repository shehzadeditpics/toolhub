(function () {
  var $ = TW.$, inp = $('wc-in');
  function update() {
    var s = WordCore.stats(inp.value);
    $('wc-words').textContent = s.words; $('wc-chars').textContent = s.chars; $('wc-nospace').textContent = s.charsNoSpaces;
    $('wc-sent').textContent = s.sentences; $('wc-para').textContent = s.paragraphs;
    $('wc-read').textContent = WordCore.fmt(s.readSec); $('wc-speak').textContent = WordCore.fmt(s.speakSec);
  }
  inp.addEventListener('input', update);
  $('wc-clear').onclick = function () { inp.value = ''; update(); inp.focus(); };
  update();
})();
