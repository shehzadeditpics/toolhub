(function () {
  const $ = TW.$;
  const units = {
    B:1, KB:1e3, MB:1e6, GB:1e9, TB:1e12,
    KiB:1024, MiB:1024**2, GiB:1024**3, TiB:1024**4
  };

  function update() {
    const bytes = Number($('fs-value').value) * units[$('fs-unit').value];

    if (!Number.isFinite(bytes) || bytes < 0) {
      $('fs-result').textContent = 'Enter a valid file size.';
      return;
    }

    $('fs-result').textContent = Object.entries(units)
      .map(([u,v]) => Number((bytes/v).toPrecision(10)) + ' ' + u)
      .join('\n');
  }

  $('fs-value').oninput = update;
  $('fs-unit').onchange = update;
  $('tool-copy').onclick = () => TW.copy($('fs-result').textContent, () => $('tool-status').textContent = 'Copied!');
  $('tool-clear').onclick = () => {
    $('fs-value').value = 1;
    $('fs-unit').value = 'MB';
    update();
  };
  update();
})();
