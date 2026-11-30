/* BhoomiSetu – optional Lyzr agent "brain".
 * The app runs fully offline with rule-based understanding. When a
 * BhoomiSetu bridge (backend/main.py) is running, the agent also asks a
 * Lyzr agent to (a) understand requests the rules miss and (b) answer free
 * questions about the case. The Lyzr API key stays on the server. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});

  function parseJSON(text) {
    const m = String(text || '').match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      return JSON.parse(m[0]);
    } catch (e) {
      return null;
    }
  }

  const lyzr = {
    session: 'bhoomisetu-' + Math.random().toString(36).slice(2, 10),
    url() {
      return (BS.store.get('lyzrUrl', '') || '').replace(/\/+$/, '');
    },
    setUrl(u) {
      BS.store.set('lyzrUrl', (u || '').trim());
    },
    configured() {
      return !!this.url();
    },
    async call(message) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl && setTimeout(() => ctrl.abort(), 15000);
      try {
        const res = await fetch(this.url() + '/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: this.session, message }),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (!res.ok) throw new Error('Bridge returned HTTP ' + res.status);
        const j = await res.json();
        return j.response || '';
      } finally {
        if (timer) clearTimeout(timer);
      }
    },
    async health() {
      const res = await fetch(this.url() + '/health');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    },
    /** → {intent: BORROW|SELL|INHERIT|QUESTION|UNKNOWN, reply?: string} */
    async classify(text, lang) {
      const prompt = [
        'TASK: CLASSIFY',
        `LANGUAGE: ${lang}`,
        `FARMER SAID: ${text}`,
        'Reply with JSON only: {"intent": "BORROW" | "SELL" | "INHERIT" | "QUESTION" | "UNKNOWN", "reply": "<one short sentence in the farmer’s language if intent is QUESTION or UNKNOWN>"}',
      ].join('\n');
      return parseJSON(await this.call(prompt)) || { intent: 'UNKNOWN' };
    },
    async ask(question, context) {
      const prompt = [
        'TASK: ANSWER',
        `LANGUAGE: ${context.language}`,
        `CASE: ${JSON.stringify(context)}`,
        `FARMER ASKED: ${question}`,
        'Answer in 1–3 short sentences in the farmer’s language. Never give final legal advice; say which office decides.',
      ].join('\n');
      return (await this.call(prompt)).trim();
    },
  };

  BS.lyzr = lyzr;
})(typeof window !== 'undefined' ? window : globalThis);
