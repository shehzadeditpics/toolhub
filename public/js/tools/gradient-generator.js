(function () {
  const $ = TW.$;

  function update() {
    const angle = $('gr-range').value;
    const a = $('gr-a').value;
    const b = $('gr-b').value;
    const gradient = `linear-gradient(${angle}deg, ${a}, ${b})`;

    $('gr-preview').style.background = gradient;
    $('gr-angle').textContent = angle;
    $('gr-out').value = `background: ${gradient};`;
  }

  ['gr-a','gr-b','gr-range'].forEach(id =>
    $(id).addEventListener('input', update)
  );

  $('tool-copy').onclick = () => TW.copy($('gr-out').value, () => $('tool-status').textContent = 'Copied!');
  $('tool-clear').onclick = () => {
    $('gr-a').value = '#6366f1';
    $('gr-b').value = '#ec4899';
    $('gr-range').value = 90;
    update();
  };
  update();
})();
