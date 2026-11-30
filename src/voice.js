/* BhoomiSetu – voice in and out with the browser's Web Speech API.
 * Speech recognition works in Chrome and Edge (kn-IN, hi-IN, en-IN).
 * Spoken replies use whatever voices the device has installed; when there
 * is no Kannada or Hindi voice the reply stays on screen only. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});
  const LOCALES = { kn: 'kn-IN', hi: 'hi-IN', en: 'en-IN' };

  function recognizer() {
    return g.SpeechRecognition || g.webkitSpeechRecognition || null;
  }

  const voice = {
    LOCALES,
    canListen() {
      return !!recognizer();
    },
    listen(lang) {
      return new Promise((resolve, reject) => {
        const SR = recognizer();
        if (!SR) return reject(new Error('Speech recognition is not available in this browser. Try Chrome, or type instead.'));
        const r = new SR();
        r.lang = LOCALES[lang] || 'en-IN';
        r.interimResults = false;
        r.maxAlternatives = 1;
        let done = false;
        r.onresult = (e) => {
          done = true;
          resolve(e.results[0][0].transcript);
        };
        r.onerror = (e) => {
          done = true;
          reject(new Error(e.error === 'not-allowed' ? 'Microphone permission was blocked.' : 'Could not hear that (' + e.error + ').'));
        };
        r.onend = () => {
          if (!done) reject(new Error('No speech heard. Tap the mic and speak.'));
        };
        try {
          r.start();
        } catch (e) {
          reject(e);
        }
      });
    },
    canSpeak(lang) {
      if (!('speechSynthesis' in g)) return false;
      const vs = g.speechSynthesis.getVoices() || [];
      return vs.some((v) => (v.lang || '').toLowerCase().startsWith(lang));
    },
    speak(text, lang) {
      if (!('speechSynthesis' in g)) return false;
      const vs = g.speechSynthesis.getVoices() || [];
      const v = vs.find((x) => (x.lang || '').toLowerCase().startsWith(lang));
      if (!v && lang !== 'en') return false;
      const u = new g.SpeechSynthesisUtterance(String(text).replace(/•/g, ''));
      u.lang = LOCALES[lang] || 'en-IN';
      if (v) u.voice = v;
      u.rate = 0.95;
      g.speechSynthesis.speak(u);
      return true;
    },
    stop() {
      try {
        g.speechSynthesis && g.speechSynthesis.cancel();
      } catch (e) { /* ignore */ }
    },
  };

  BS.voice = voice;
})(typeof window !== 'undefined' ? window : globalThis);
