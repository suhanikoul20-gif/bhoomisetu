/* BhoomiSetu – shared helpers.
 * Every file attaches to one global namespace (window.BS / globalThis.BS),
 * so the app runs from plain <script> tags with no build step and the
 * same files load in Node for tests. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});

  const START_DATE = new Date(Date.UTC(2026, 11, 1)); // simulated case clock starts 1 Dec 2026

  function levenshtein(a, b) {
    a = a || ''; b = b || '';
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    return prev[n];
  }

  const util = {
    uid(prefix = 'id') {
      return prefix + '-' + Math.random().toString(36).slice(2, 8);
    },
    sleep(ms) {
      return new Promise((r) => setTimeout(r, ms));
    },
    clamp(x, lo, hi) {
      return Math.min(hi, Math.max(lo, x));
    },
    clone(o) {
      return JSON.parse(JSON.stringify(o));
    },
    /** acres + guntas (1 acre = 40 guntas) -> decimal acres */
    toAcres(ext) {
      return ext.acres + ext.guntas / 40;
    },
    fromAcres(a) {
      let acres = Math.floor(a + 1e-9);
      let guntas = Math.round((a - acres) * 40);
      if (guntas === 40) { acres += 1; guntas = 0; }
      return { acres, guntas };
    },
    fmtExtent(ext, lang = 'en') {
      const e = typeof ext === 'number' ? util.fromAcres(ext) : ext;
      if (lang === 'kn') return `${e.acres} ಎಕರೆ ${e.guntas} ಗುಂಟೆ`;
      if (lang === 'hi') return `${e.acres} एकड़ ${e.guntas} गुंठा`;
      return `${e.acres} acres ${e.guntas} guntas`;
    },
    /** rupees -> "₹18.4 lakh" in the chosen language */
    fmtLakh(rupees, lang = 'en') {
      const l = rupees / 1e5;
      const s = l >= 100 ? l.toFixed(0) : l >= 10 ? l.toFixed(1) : l.toFixed(2);
      if (lang === 'kn') return `₹${s} ಲಕ್ಷ`;
      if (lang === 'hi') return `₹${s} लाख`;
      return `₹${s} lakh`;
    },
    fmtINR(rupees) {
      const s = Math.round(rupees).toString();
      const last3 = s.slice(-3);
      const rest = s.slice(0, -3);
      return '₹' + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3 : last3);
    },
    /** day offset on the simulated case clock -> "1 Dec 2026" */
    fmtDay(day) {
      const d = new Date(START_DATE.getTime() + day * 86400000);
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    },
    mean(xs) {
      return xs.reduce((s, x) => s + x, 0) / (xs.length || 1);
    },
    stdev(xs) {
      if (xs.length < 2) return 0;
      const m = util.mean(xs);
      return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
    },
    /** weighted quantile; pairs = [{v, w}] */
    wQuantile(pairs, q) {
      const ps = pairs.filter((p) => p.w > 0).sort((a, b) => a.v - b.v);
      const total = ps.reduce((s, p) => s + p.w, 0);
      let acc = 0;
      for (const p of ps) {
        acc += p.w;
        if (acc >= q * total) return p.v;
      }
      return ps.length ? ps[ps.length - 1].v : 0;
    },
    /** 1 = identical, 0 = nothing alike (case/space-insensitive) */
    nameSimilarity(a, b) {
      const x = (a || '').toLowerCase().replace(/[^a-z]/g, '');
      const y = (b || '').toLowerCase().replace(/[^a-z]/g, '');
      if (!x && !y) return 1;
      return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
    },
    /** fill "{name}" placeholders */
    fill(tpl, params = {}) {
      return String(tpl).replace(/\{(\w+)\}/g, (_, k) => (params[k] !== undefined ? params[k] : '{' + k + '}'));
    },
    escape(s) {
      return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
  };

  /** localStorage can be missing or throw (private mode, sandboxed frames): never let it break the app */
  const store = {
    get(key, fallback = null) {
      try {
        const v = g.localStorage && g.localStorage.getItem('bhoomisetu:' + key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        g.localStorage && g.localStorage.setItem('bhoomisetu:' + key, JSON.stringify(value));
      } catch (e) { /* ignore */ }
    },
    del(key) {
      try {
        g.localStorage && g.localStorage.removeItem('bhoomisetu:' + key);
      } catch (e) { /* ignore */ }
    },
  };

  BS.util = util;
  BS.store = store;
})(typeof window !== 'undefined' ? window : globalThis);
