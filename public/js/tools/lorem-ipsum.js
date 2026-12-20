(function () {
  const $ = TW.$;
  const sentences = [
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.',
    'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.',
    'Excepteur sint occaecat cupidatat non proident.',
    'Integer posuere erat a ante venenatis dapibus posuere velit aliquet.'
  ];

  function generate() {
    const n = Math.min(100, Math.max(1, Math.floor(Number($('li-count').value) || 1)));
    $('li-count').value = n;
    $('li-out').value = Array.from({length:n}, (_, i) =>
      Array.from({length:5}, (_, j) =>
        sentences[(i + j) % sentences.length]
      ).join(' ')
    ).join('\n\n');
  }

  $('li-generate').onclick = generate;
  $('tool-copy').onclick = () => TW.copy($('li-out').value, () => $('tool-status').textContent = 'Copied!');
  $('tool-clear').onclick = () => {
    $('li-count').value = 3;
    generate();
  };
  generate();
})();
