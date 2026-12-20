(function () {
  const $ = TW.$;
  const result = $('rx-result');
  let worker;

  function update() {
    if (worker) worker.terminate();

    const code = `
      onmessage = function(e) {
        try {
          const [pattern, flags, text] = e.data;
          const re = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
          const matches = [];
          for (const m of text.matchAll(re)) {
            matches.push('Index ' + m.index + ': ' + m[0]);
            if (matches.length >= 1000) break;
          }
          postMessage(matches.length + ' matches shown\\n\\n' + matches.join('\\n'));
        } catch(e) {
          postMessage('Error: ' + e.message);
        }
      };
    `;

    const url = URL.createObjectURL(new Blob([code], {type:'text/javascript'}));
    const w = new Worker(url);
    URL.revokeObjectURL(url);
    worker = w;

    result.textContent = 'Testing...';

    const timer = setTimeout(() => {
      w.terminate();
      if (worker === w) result.textContent = 'Regex timed out.';
    }, 1500);

    w.onmessage = e => {
      clearTimeout(timer);
      if (worker === w) result.textContent = e.data;
      w.terminate();
    };

    w.postMessage([
      $('rx-pattern').value,
      $('rx-flags').value,
      $('rx-text').value
    ]);
  }

  ['rx-pattern','rx-flags','rx-text'].forEach(id =>
    $(id).addEventListener('input', update)
  );

  $('tool-copy').onclick = () => TW.copy(result.textContent, () => $('tool-status').textContent = 'Copied!');
  $('tool-clear').onclick = () => {
    $('rx-pattern').value = $('rx-text').value = '';
    $('rx-flags').value = 'gi';
    update();
  };
})();
