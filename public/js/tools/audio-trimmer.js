(function () {
  var $ = TW.$, st = $('at-status'), ctx, buffer, channels, dur = 0, playing = null, fileName = 'audio';
  var cv = $('at-wave'), g = cv.getContext('2d');
  function sel() { var a = +$('at-start').value, b = +$('at-end').value; return a < b ? [a, b] : [b, a]; }
  function draw() {
    if (!buffer) return;
    var w = cv.width, h = cv.height, p = AudioCore.peaks(channels[0], w), s = sel(), dark = document.documentElement.classList.contains('dark');
    g.clearRect(0, 0, w, h);
    g.fillStyle = dark ? '#3f3f46' : '#d4d4d8';
    for (var x = 0; x < w; x++) { var a = p[x] * h / 2; g.fillRect(x, h / 2 - a, 1, Math.max(1, a * 2)); }
    var x1 = s[0] / dur * w, x2 = s[1] / dur * w;
    g.fillStyle = 'rgba(240,240,16,0.35)'; g.fillRect(x1, 0, x2 - x1, h);
    g.fillStyle = '#c9c900'; g.fillRect(x1, 0, 2, h); g.fillRect(x2 - 2, 0, 2, h);
    $('at-times').textContent = AudioCore.fmtTime(s[0]) + ' → ' + AudioCore.fmtTime(s[1]) + '  (' + AudioCore.fmtTime(s[1] - s[0]) + ')';
  }
  function stop() { if (playing) { try { playing.onended = null; playing.stop(); } catch (e) {} playing = null; } $('at-play').textContent = 'Preview'; }
  $('at-file').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; stop();
    fileName = f.name.replace(/\.[^.]+$/, '') || 'audio';
    TW.status(st, 'idle', 'File load ho rahi hai...');
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    f.arrayBuffer().then(function (ab) { return ctx.decodeAudioData(ab); }).then(function (b) {
      buffer = b; dur = b.duration; channels = []; for (var c = 0; c < b.numberOfChannels; c++) channels.push(b.getChannelData(c));
      ['at-start', 'at-end'].forEach(function (id) { $(id).max = dur; $(id).step = 0.01; });
      $('at-start').value = 0; $('at-end').value = dur; $('at-ui').classList.remove('hidden'); draw();
      TW.status(st, 'ok', f.name + ' · ' + AudioCore.fmtTime(dur) + ' · ' + b.sampleRate + ' Hz · ' + b.numberOfChannels + ' ch');
    }).catch(function () { TW.status(st, 'err', 'Is file ko decode nahi kar paye. MP3, WAV, M4A, OGG try karo.'); });
  });
  ['at-start', 'at-end'].forEach(function (id) { $(id).addEventListener('input', function () { stop(); draw(); }); });
  $('at-play').onclick = function () {
    if (playing) return stop();
    var s = sel(), src = ctx.createBufferSource(); src.buffer = buffer; src.connect(ctx.destination);
    if (ctx.state === 'suspended') ctx.resume();
    src.onended = stop; src.start(0, s[0], s[1] - s[0]); playing = src; this.textContent = 'Stop';
  };
  $('at-save').onclick = function () {
    var s = sel(); if (s[1] - s[0] < 0.01) return TW.status(st, 'err', 'Selection bahut chhota hai.');
    var wav = AudioCore.encodeWav(AudioCore.slice(channels, buffer.sampleRate, s[0], s[1]), buffer.sampleRate);
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })); a.download = fileName + '-trimmed.wav';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    TW.status(st, 'ok', 'WAV save ho gaya (' + Math.round(wav.byteLength / 1024) + ' KB)');
  };
  TW.status(st, 'idle', 'Audio file chuno (MP3, WAV, M4A, OGG).');
})();
