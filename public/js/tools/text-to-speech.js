(function () {
  var $ = TW.$, synth = window.speechSynthesis, st = $('tts-status');
  if (!synth || !window.SpeechSynthesisUtterance) { TW.status(st, 'err', 'Is browser mein Text to Speech support nahi hai. Chrome ya Edge try karo.'); ['tts-speak', 'tts-pause', 'tts-stop'].forEach(function (id) { $(id).disabled = true; }); return; }
  var voices = [];
  function loadVoices() {
    voices = synth.getVoices(); var sel = $('tts-voice'), lang = (navigator.language || 'en').slice(0, 2), prev = sel.value;
    sel.innerHTML = '';
    voices.map(function (v, i) { return { v: v, i: i }; })
      .sort(function (a, b) { var x = a.v.lang.slice(0, 2) === lang ? 0 : 1, y = b.v.lang.slice(0, 2) === lang ? 0 : 1; return x - y; })
      .forEach(function (o) { var op = document.createElement('option'); op.value = o.i; op.textContent = o.v.name + ' (' + o.v.lang + ')'; sel.appendChild(op); });
    if (prev) sel.value = prev;
    if (!voices.length) TW.status(st, 'idle', 'Voices load ho rahi hain... (device mein koi voice installed na ho to Settings > Text-to-speech dekho)');
  }
  loadVoices(); synth.addEventListener && synth.addEventListener('voiceschanged', loadVoices);
  $('tts-rate').oninput = function () { $('tts-rate-v').textContent = this.value + 'x'; };
  $('tts-pitch').oninput = function () { $('tts-pitch-v').textContent = this.value; };
  $('tts-speak').onclick = function () {
    var text = $('tts-text').value; if (!text.trim()) return TW.status(st, 'idle', 'Pehle text likho.');
    synth.cancel();
    var list = TtsCore.chunks(text, 200), voice = voices[+$('tts-voice').value], n = 0;
    list.forEach(function (c, i) {
      var u = new SpeechSynthesisUtterance(c);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.rate = +$('tts-rate').value; u.pitch = +$('tts-pitch').value;
      u.onstart = function () { TW.status(st, 'ok', 'Bol raha hai... (' + (i + 1) + '/' + list.length + ')'); };
      u.onend = function () { if (++n === list.length) TW.status(st, 'idle', 'Ho gaya.'); };
      u.onerror = function (e) { if (e.error !== 'canceled' && e.error !== 'interrupted') TW.status(st, 'err', 'Speech error: ' + e.error); };
      synth.speak(u);
    });
  };
  $('tts-pause').onclick = function () { if (synth.paused) { synth.resume(); this.textContent = 'Pause'; } else if (synth.speaking) { synth.pause(); this.textContent = 'Resume'; } };
  $('tts-stop').onclick = function () { synth.cancel(); $('tts-pause').textContent = 'Pause'; TW.status(st, 'idle', 'Ruk gaya.'); };
  window.addEventListener('pagehide', function () { synth.cancel(); });
  TW.status(st, 'idle', 'Text likho, voice chuno aur Speak dabao.');
})();
