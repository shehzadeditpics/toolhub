(function () {
  const $ = TW.$;
  const input = $('css-in');
  const output = $('css-out');

  function format(beautify) {
    const tokens = input.value.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\*[\s\S]*?\*\/|\\[\s\S]|[{};]|\s+|[^]/g) || [];
    let result = '', depth = 0, space = false;

    for (const t of tokens) {
      if (t.startsWith('/*')) {
        if (t.startsWith('/*!')) result += t;
        else space = true;
        continue;
      }
      if (/^\s+$/.test(t)) {
        space = true;
        continue;
      }
      if (beautify && t === '{') {
        result = result.trimEnd() + ' {\n' + '  '.repeat(++depth);
      } else if (beautify && t === '}') {
        depth = Math.max(0, depth - 1);
        result = result.trimEnd() + '\n' + '  '.repeat(depth) + '}\n' + '  '.repeat(depth);
      } else if (beautify && t === ';') {
        result = result.trimEnd() + ';\n' + '  '.repeat(depth);
      } else {
        if (space && result && !/\s$/.test(result)) result += ' ';
        result += t;
      }
      space = false;
    }
    output.value = result.trim();
  }

  $('css-min').onclick = () => format(false);
  $('css-beautify').onclick = () => format(true);
  $('tool-copy').onclick = () => TW.copy(output.value, () => $('tool-status').textContent = 'Copied!');
  $('tool-clear').onclick = () => {
    input.value = output.value = '';
    $('tool-status').textContent = '';
  };
})();
