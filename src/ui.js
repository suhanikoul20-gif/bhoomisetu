/* BhoomiSetu – user interface (vanilla JS, no framework). */
(function (g) {
  'use strict';
  const BS = g.BS;
  const U = BS.util;
  const I = BS.i18n;
  const R = BS.rules;
  const esc = (x) => U.escape(x == null ? '' : x);
  const $ = (sel, root) => (root || document).querySelector(sel);

  const ICON = {
    mic: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-2.08A7 7 0 0 0 19 12h-2Z"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 20.5 21 12 3 3.5V10l12 2-12 2z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M17 9V7a5 5 0 0 0-10 0v2H5v12h14V9h-2Zm-8 0V7a3 3 0 0 1 6 0v2H9Z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 10.4 3.3 3.3-1.4 1.4L11 13.2V6h2v6.4Z"/></svg>',
  };
  const STATUS = {
    pending: ['○', 'Pending'], running: ['◔', 'Working'], done: ['✓', 'Done'], waiting: ['⏳', 'Waiting on office'],
    returned: ['↺', 'Returned → re-planned'], declined: ['✕', 'Declined by human'], skipped: ['–', 'Skipped'], blocked: ['■', 'Blocked'], failed: ['!', 'Failed'],
  };
  const TRACE_LABEL = { input: 'Heard', think: 'Thinks', tool: 'Tool call', event: 'Observed', approval: 'Human gate', error: 'Error' };
  const TABS = [['overview', 'Overview'], ['records', 'Records'], ['family', 'Family'], ['problems', 'Problems & fixes'], ['value', 'Value'], ['report', 'Report'], ['timeline', 'Timeline']];
  const QUICK = {
    BORROW: { kn: 'ಸಾಲ ಬೇಕು', hi: 'लोन चाहिए', en: 'I need a loan' },
    SELL: { kn: 'ಜಮೀನು ಮಾರಾಟ', hi: 'ज़मीन बेचनी है', en: 'I want to sell' },
    INHERIT: { kn: 'ವಾರಸು ಖಾತೆ ಮಾಡಿಸಬೇಕು', hi: 'वारिसों के नाम करवाना है', en: 'Transfer to heirs' },
  };

  const UI = {
    caseId: 'ramappa',
    lang: 'kn',
    tab: 'overview',
    view: 'farmer',
    auto: false,
    agent: null,
    seenSteps: new Set(),
    inbox: [],

    init() {
      this.el = {
        caseSel: $('#caseSel'), langSel: $('#langSel'), chat: $('#chat'), quick: $('#quick'), form: $('#composer'), msg: $('#msg'),
        mic: $('#micBtn'), plan: $('#plan'), trace: $('#trace'), tabs: $('#tabs'), body: $('#tabBody'), head: $('#caseHead'),
        clock: $('#clock'), play: $('#playBtn'), reset: $('#resetBtn'), subs: $('#subsChk'), speak: $('#voiceChk'),
        farmerView: $('#farmerView'), lenderView: $('#lenderView'), brain: $('#brainLbl'), toast: $('#toast'),
        settings: $('#settingsDlg'), lyzrUrl: $('#lyzrUrl'), lyzrMsg: $('#lyzrMsg'), print: $('#printArea'), agentState: $('#agentState'),
      };
      this.inbox = BS.store.get('inbox', []);
      for (const c of Object.values(BS.data.cases)) {
        const o = document.createElement('option');
        o.value = c.id;
        o.textContent = c.title;
        this.el.caseSel.appendChild(o);
      }
      this.el.mic.innerHTML = ICON.mic;
      $('#sendBtn').innerHTML = ICON.send;
      this.el.tabs.innerHTML = TABS.map(([id, label]) => `<button role="tab" data-tab="${id}">${label}</button>`).join('');
      this.bind();
      this.loadCase(this.caseId);
      this.renderBrain();
    },

    bind() {
      const e = this.el;
      e.caseSel.addEventListener('change', () => this.loadCase(e.caseSel.value));
      e.langSel.addEventListener('change', () => {
        this.lang = e.langSel.value;
        if (this.agent) this.agent.lang = this.lang;
        this.renderQuick();
        e.msg.placeholder = this.placeholder();
      });
      e.form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        this.send(e.msg.value);
      });
      e.mic.addEventListener('click', () => this.listen());
      e.play.addEventListener('click', () => this.playDemo());
      e.reset.addEventListener('click', () => this.loadCase(this.caseId));
      e.subs.addEventListener('change', () => e.chat.classList.toggle('no-subs', !e.subs.checked));
      e.speak.addEventListener('change', () => {
        if (e.speak.checked && this.lang !== 'en' && !BS.voice.canSpeak(this.lang)) this.toast('No ' + I.LANGS[this.lang] + ' voice on this device; replies stay on screen.');
        if (!e.speak.checked) BS.voice.stop();
      });
      e.tabs.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-tab]');
        if (b) this.showTab(b.dataset.tab);
      });
      document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => this.showView(b.dataset.view)));
      $('#settingsBtn').addEventListener('click', () => {
        e.lyzrUrl.value = BS.lyzr.url();
        e.lyzrMsg.textContent = '';
        e.settings.showModal ? e.settings.showModal() : e.settings.setAttribute('open', '');
      });
      $('#lyzrSave').addEventListener('click', (ev) => {
        ev.preventDefault();
        BS.lyzr.setUrl(e.lyzrUrl.value);
        this.renderBrain();
        e.settings.close ? e.settings.close() : e.settings.removeAttribute('open');
      });
      $('#lyzrTest').addEventListener('click', async (ev) => {
        ev.preventDefault();
        BS.lyzr.setUrl(e.lyzrUrl.value);
        e.lyzrMsg.textContent = 'Testing…';
        try {
          const h = await BS.lyzr.health();
          e.lyzrMsg.textContent = 'Connected: ' + (h.lyzr_configured ? 'Lyzr agent ready' : 'bridge is up, but LYZR_API_KEY / LYZR_AGENT_ID are not set');
        } catch (err) {
          e.lyzrMsg.textContent = 'Could not reach the bridge: ' + err.message;
        }
        this.renderBrain();
      });
      $('#lyzrClose').addEventListener('click', (ev) => {
        ev.preventDefault();
        e.settings.close ? e.settings.close() : e.settings.removeAttribute('open');
      });
      $('#printBtnTop').addEventListener('click', () => this.printReport());
    },

    placeholder() {
      return { kn: 'ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ…', hi: 'बोलिए या टाइप कीजिए…', en: 'Speak or type…' }[this.lang];
    },

    // ---------- case lifecycle ----------
    loadCase(id) {
      this.auto = false;
      BS.voice.stop();
      this.caseId = id;
      this.el.caseSel.value = id;
      this.agent = new BS.agent.Agent({ caseData: BS.data.cases[id], lang: this.lang, io: this.io(), brain: BS.lyzr });
      this.seenSteps = new Set();
      this.el.chat.innerHTML = '';
      this.el.trace.innerHTML = '';
      this.el.msg.value = '';
      this.el.msg.placeholder = this.placeholder();
      this.el.play.disabled = false;
      this.addMsg({ from: 'agent', text: I.t('greet', this.lang), en: I.t('greet', 'en'), lang: this.lang });
      this.renderPlan({ steps: [] });
      this.renderQuick();
      this.renderClock();
      this.setAgentState('idle');
      this.tab = 'overview';
      this.renderAll();
    },

    io() {
      return {
        emit: (type, data) => this.onEvent(type, data),
        approve: (req) => this.askApproval(req),
        wait: (req) => this.askWait(req),
        pause: (ms) => U.sleep(this.auto ? ms * 1.1 : ms),
      };
    },

    onEvent(type, data) {
      switch (type) {
        case 'say':
          this.addMsg(data);
          if (this.el.speak.checked) BS.voice.speak(data.text, data.lang);
          if (this.auto) this.autoTab(data.key);
          break;
        case 'trace':
          this.addTrace(data);
          break;
        case 'plan':
          this.renderPlan(data);
          break;
        case 'state':
          this.renderAll();
          break;
        case 'day':
          this.renderClock();
          break;
        case 'quick':
          this.renderQuick(true);
          break;
        case 'shared':
          this.addToInbox(data);
          break;
        case 'done':
          this.setAgentState('idle');
          this.renderQuick();
          this.renderAll();
          if (this.auto) {
            this.auto = false;
            this.el.play.disabled = false;
            this.toast('Demo finished. Open the Report tab or the Lender view.');
          }
          break;
        default:
      }
    },

    autoTab(key) {
      const map = { records_done: 'records', issues_found: 'problems', ask_contact_heirs: 'family', app_approved_succession: 'records', valuation_done: 'value', report_ready: 'report', blocked: 'report' };
      if (map[key]) this.showTab(map[key]);
    },

    async send(text) {
      text = (text || '').trim();
      if (!text) return;
      if (this.agent.busy) {
        this.toast('The agent is working. Answer its question above, or wait a moment.');
        return;
      }
      this.el.msg.value = '';
      this.addMsg({ from: 'farmer', text, lang: this.lang });
      this.el.quick.innerHTML = '';
      this.setAgentState('working');
      await this.agent.hear(text);
      if (!this.agent.busy) this.setAgentState('idle');
    },

    async listen() {
      if (!BS.voice.canListen()) {
        this.toast('Voice input needs Chrome or Edge. You can type, or tap a suggestion.');
        return;
      }
      this.el.mic.classList.add('listening');
      try {
        const heard = await BS.voice.listen(this.lang);
        this.el.msg.value = heard;
        this.send(heard);
      } catch (err) {
        this.toast(err.message);
      } finally {
        this.el.mic.classList.remove('listening');
      }
    },

    async playDemo() {
      this.loadCase(this.caseId);
      this.auto = true;
      this.el.play.disabled = true;
      const c = BS.data.cases[this.caseId];
      const line = c.sample[this.lang];
      await U.sleep(700);
      for (let i = 1; i <= line.length; i++) {
        this.el.msg.value = line.slice(0, i);
        await U.sleep(28);
      }
      await U.sleep(350);
      this.send(line);
    },

    // ---------- chat ----------
    addMsg(m) {
      const d = document.createElement('div');
      d.className = 'msg ' + (m.from === 'agent' ? 'agent' : 'farmer');
      d.innerHTML = `<p class="txt" lang="${esc(m.lang || 'en')}">${esc(m.text)}</p>` + (m.from === 'agent' && m.lang !== 'en' ? `<p class="sub" lang="en">${esc(m.en)}</p>` : '');
      this.el.chat.appendChild(d);
      this.scrollChat();
    },
    scrollChat() {
      const c = this.el.chat;
      c.scrollTop = c.scrollHeight;
    },

    askApproval(req) {
      this.setAgentState('approval');
      return new Promise((resolve) => {
        const lang = this.lang;
        const card = document.createElement('div');
        card.className = 'approval';
        const ledger = req.ledger ? `<ul class="ledger">${req.ledger.map((l) => `<li><span>${esc(l.name)}</span><span class="pill ${l.status === 'consent' ? 'ok' : l.status === 'object' ? 'bad' : 'warn'}">${l.status === 'consent' ? 'Consent on record' : l.status === 'object' ? 'Objects' : 'Pending'}</span></li>`).join('')}</ul>` : '';
        const yes = I.label('yes', lang) + (lang !== 'en' ? ' · Yes' : '');
        const no = I.label('no', lang) + (lang !== 'en' ? ' · No' : '');
        card.innerHTML = `<p class="ap-head">${ICON.lock} Human approval needed</p><p class="ap-what">${esc(req.title)}</p><p class="ap-who">Approver: ${esc(req.approver)}</p>${ledger}<div class="ap-btns"><button type="button" class="btn yes">${esc(yes)}</button><button type="button" class="btn no">${esc(no)}</button></div>`;
        this.el.chat.appendChild(card);
        this.scrollChat();
        const finish = (ok) => {
          card.classList.add(ok ? 'approved' : 'declined');
          $('.ap-btns', card).innerHTML = `<p class="ap-result">${ok ? '✓ Approved' : '✕ Declined'} by ${esc(req.approver.split(' (')[0])}</p>`;
          this.setAgentState('working');
          resolve(ok);
        };
        $('.yes', card).addEventListener('click', () => finish(true));
        $('.no', card).addEventListener('click', () => finish(false));
        if (this.auto) {
          setTimeout(() => {
            const b = $('.yes', card);
            if (b) b.classList.add('pulse');
            setTimeout(() => b && b.isConnected && b.click(), 900);
          }, 1100);
        }
      });
    },

    askWait(req) {
      this.setAgentState('waiting');
      return new Promise((resolve) => {
        const card = document.createElement('div');
        card.className = 'waitcard';
        card.innerHTML = `<p>${ICON.clock} ${esc(req.label)}</p><button type="button" class="btn">⏩ Skip ahead ${req.days} days</button><p class="muted small">Simulated time. The agent keeps the case in memory and follows up.</p>`;
        this.el.chat.appendChild(card);
        this.scrollChat();
        const btn = $('button', card);
        btn.addEventListener('click', () => {
          btn.outerHTML = `<p class="ap-result">⏩ Jumped to ${esc(U.fmtDay(req.day + req.days))}</p>`;
          card.classList.add('done');
          this.setAgentState('working');
          resolve();
        });
        if (this.auto) setTimeout(() => btn.isConnected && btn.click(), 1500);
      });
    },

    renderQuick(force) {
      const q = this.el.quick;
      const a = this.agent;
      if (a && a.goal && !force) {
        q.innerHTML = a.finished ? `<button type="button" class="chip" data-reset>↺ Start this case again</button>` : '';
      } else {
        const c = BS.data.cases[this.caseId];
        q.innerHTML = `<button type="button" class="chip say" data-say="${esc(c.sample[this.lang])}">“${esc(c.sample[this.lang])}”</button>` + ['BORROW', 'SELL', 'INHERIT'].map((k) => `<button type="button" class="chip" data-say="${esc(QUICK[k][this.lang])}">${esc(QUICK[k][this.lang])}</button>`).join('');
      }
      q.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', () => this.send(b.dataset.say)));
      q.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => this.loadCase(this.caseId)));
    },

    setAgentState(st) {
      const label = { idle: 'Idle – waiting for the farmer', working: 'Working', approval: 'Waiting for a human approval', waiting: 'Waiting on an office (simulated time)' }[st];
      this.el.agentState.textContent = label;
      this.el.agentState.className = 'agent-state ' + st;
    },

    renderClock() {
      const d = this.agent ? this.agent.day : 0;
      this.el.clock.textContent = `Day ${d} · ${U.fmtDay(d)}`;
    },

    renderBrain() {
      const on = BS.lyzr.configured();
      this.el.brain.innerHTML = on ? `Understanding: rules + <b>Lyzr agent</b> via bridge` : 'Understanding: rules (offline) · Lyzr: not connected';
    },

    // ---------- agent panel ----------
    renderPlan(p) {
      const steps = p.steps || [];
      const firstRender = this.seenSteps.size === 0;
      this.el.plan.innerHTML = steps.length
        ? steps.map((st) => {
          const fresh = !firstRender && !this.seenSteps.has(st.id);
          const [icon, label] = STATUS[st.status] || ['?', st.status];
          return `<li class="st ${st.status}${fresh ? ' inserted' : ''}"><span class="si" aria-hidden="true">${icon}</span><span class="stt">${esc(st.title)}${st.gate ? ` <span class="gate">${ICON.lock} human</span>` : ''}${fresh ? ' <span class="re">re-planned</span>' : ''}</span><span class="ss">${label}</span></li>`;
        }).join('')
        : '<li class="empty">The plan appears when the farmer says what they need.</li>';
      steps.forEach((st) => this.seenSteps.add(st.id));
    },

    addTrace(e) {
      const d = document.createElement('div');
      d.className = 'tr ' + e.type;
      d.innerHTML = `<p class="tr-h"><span class="tr-t">${TRACE_LABEL[e.type] || e.type}</span><span class="tr-d">Day ${e.day}</span></p><p class="tr-x">${esc(e.text)}</p>${e.detail ? `<p class="tr-dt">${esc(e.detail)}</p>` : ''}`;
      this.el.trace.appendChild(d);
      this.el.trace.scrollTop = this.el.trace.scrollHeight;
    },

    // ---------- case file ----------
    showTab(id) {
      this.tab = id;
      this.renderAll();
    },
    renderAll() {
      this.renderHead();
      this.el.tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === this.tab)));
      const fn = this['tab_' + this.tab];
      this.el.body.innerHTML = fn ? fn.call(this) : '';
      if (this.view === 'lender') this.renderLender();
    },

    renderHead() {
      const a = this.agent;
      const c = a.base;
      let status = '<span class="pill">Not started</span>';
      if (a.goal) {
        if (a.report) status = a.report.ready ? (a.shared ? '<span class="pill ok">Shared</span>' : '<span class="pill ok">Ready</span>') : '<span class="pill bad">Blocked</span>';
        else status = '<span class="pill warn">In progress</span>';
      }
      this.el.head.innerHTML = `<div><p class="eb">Case file · synthetic</p><h2>${esc(c.farmer.name)} · ${esc(c.land.village)}, Sy. No. ${esc(c.land.survey)}</h2><p class="muted">${esc(c.summary)}</p></div><div class="head-r">${a.goal ? `<span class="pill goal">${esc(BS.report.GOAL_LABEL[a.goal])}</span>` : ''}${status}</div>`;
    },

    tab_overview() {
      const a = this.agent;
      const c = a.base;
      const s = a.s;
      if (!a.goal) {
        return `<div class="intro">
          <h3>Try it</h3>
          <ol>
            <li>Press <b>▶ Play demo</b> to watch the whole case run by itself (approvals and waiting are clicked for you), or</li>
            <li>Tap the mic and say <b lang="kn">“${esc(c.sample.kn)}”</b> (${esc(c.sample.en)}), or tap a suggestion under the chat.</li>
          </ol>
          <h3>What to watch</h3>
          <ul>
            <li><b>Agent panel (right):</b> the plan grows and changes as the agent learns; every tool call and human approval is logged.</li>
            <li><b>Records tab:</b> the Pahani changes once the mutation is approved.</li>
            <li><b>Value tab:</b> a range and a confidence level, never a single number.</li>
            <li><b>Report tab:</b> the Land Trust Report a lender or buyer receives; <b>Lender view</b> shows what they see after the family agrees.</li>
          </ul>
          <p class="muted small">${esc(R.DISCLAIMER)} All data here is synthetic.</p>
        </div>`;
      }
      const v = a.valuation;
      const issuesSeen = this.issuesSeen();
      const resolved = issuesSeen.filter((i) => BS.report.issueStatus(a, i.code).tone === 'ok').length;
      return `<div class="cards">
        <div class="card"><p class="k">Land</p><p class="v">${esc(c.land.village)}, ${esc(c.land.taluk)} taluk, ${esc(c.land.district)}</p><p class="muted">Sy. No. ${esc(c.land.survey)} · ${esc(U.fmtExtent(s.rtc.extent))} on the Pahani · ${esc(s.rtc.landType)}</p></div>
        <div class="card"><p class="k">Owners on the Pahani now</p><p class="v">${s.rtc.owners.map((o) => esc(o.name) + ' (' + esc(o.share) + ')').join(', ')}</p><p class="muted">Mutation ${esc(s.rtc.mutationRef)}</p></div>
        <div class="card"><p class="k">Problems</p><p class="v">${issuesSeen.length ? `${resolved} of ${issuesSeen.length} handled` : 'None found'}</p><p class="muted">${issuesSeen.map((i) => esc(i.info.label)).join(' · ') || 'Records agree with each other'}</p></div>
        <div class="card"><p class="k">Applications</p><p class="v">${s.applications.length || 'None'}</p><p class="muted">${s.applications.map((x) => esc(x.title) + ': ' + esc(x.status)).join(' · ')}</p></div>
        <div class="card wide"><p class="k">Value</p>${v ? `<p class="v big">${U.fmtLakh(v.clear.low)} – ${U.fmtLakh(v.clear.high)}</p><p class="muted">${esc(v.confidence[0] + v.confidence.slice(1).toLowerCase())} confidence${v.unlocked > 50000 ? ` · clean records unlock about ${U.fmtLakh(v.unlocked)}` : ''}</p>` : '<p class="muted">Not estimated yet</p>'}</div>
        <div class="card wide"><p class="k">Sharing</p><p class="v">${a.shared ? 'Shared with ' + esc(a.report.sharedWith) : a.report ? (a.report.ready ? 'Ready, not shared' : 'Held back: not ready') : 'Nothing shared'}</p><p class="muted">Nothing leaves the family without their approval.</p></div>
      </div>`;
    },

    issuesSeen() {
      const a = this.agent;
      const m = new Map();
      for (const i of (a.firstIssues || []).concat(a.issues || [])) if (!m.has(i.code)) m.set(i.code, i);
      return Array.from(m.values());
    },

    tab_records() {
      const a = this.agent;
      const s = a.s;
      const src = (k) => `<span class="src">${esc(BS.data.SOURCES[k])}</span>`;
      const changed = s.mutations.length > a.base.mutations.length;
      if (!a.goal || a.plan.every((x) => x.kind !== 'fetch_records' || x.status === 'pending' || x.status === 'skipped')) {
        return '<p class="muted">The agent reads the records only after the farmer agrees.</p>';
      }
      return `
      <section class="rec"><h3>Pahani (RTC) ${src('rtc')}</h3>
        ${changed ? '<p class="note ok">Updated after the succession mutation was certified.</p>' : ''}
        <table><tr><th>Owner</th><th>Share</th><th>Khata</th></tr>${s.rtc.owners.map((o) => `<tr><td>${esc(o.name)}</td><td>${esc(o.share)}</td><td>${esc(o.khata)}</td></tr>`).join('')}</table>
        <p class="muted small">Extent ${esc(U.fmtExtent(s.rtc.extent))} · ${esc(s.rtc.landType)} · mutation ${esc(s.rtc.mutationRef)}</p>
        <table><tr><th>Season</th><th>Crop</th><th>Area</th></tr>${s.rtc.crops.map((c) => `<tr><td>${esc(c.season)}</td><td>${esc(c.crop)}</td><td>${esc(c.area)}</td></tr>`).join('')}</table>
      </section>
      <section class="rec"><h3>Mutation register ${src('mutation')}</h3>
        <table><tr><th>MR</th><th>Type</th><th>From</th><th>To</th><th>Date</th><th>Status</th></tr>${s.mutations.map((m) => `<tr><td>${esc(m.mr)}</td><td>${esc(m.type)}</td><td>${esc(m.from)}</td><td>${esc(m.to)}</td><td>${esc(m.date)}</td><td>${esc(m.status)}</td></tr>`).join('')}</table>
      </section>
      <section class="rec"><h3>Encumbrance certificate ${src('ec')}</h3>
        <p class="muted small">Period ${esc(s.ec.period)}</p>
        ${s.ec.entries.length ? `<table><tr><th>Date</th><th>Type</th><th>With</th><th>Amount</th><th>Status</th></tr>${s.ec.entries.map((x) => `<tr><td>${esc(x.date)}</td><td>${esc(x.type)}</td><td>${esc(x.party)}</td><td>${U.fmtINR(x.amount)}</td><td>${esc(x.status)}</td></tr>`).join('')}</table>` : '<p>No transactions in this period.</p>'}
      </section>
      <section class="rec"><h3>Survey sketch ${src('survey')}</h3>
        <p>${esc(s.survey.sketch)} · extent <b>${esc(U.fmtExtent(s.survey.extent))}</b></p>
        <table><tr>${Object.keys(s.survey.boundaries).map((k) => `<th>${esc(k)}</th>`).join('')}</tr><tr>${Object.values(s.survey.boundaries).map((v) => `<td>${esc(v)}</td>`).join('')}</tr></table>
      </section>
      <section class="rec"><h3>Death records ${src('deaths')}</h3>
        <table><tr><th>Name</th><th>Relation</th><th>Died</th><th>Certificate</th></tr>${s.deaths.map((d) => `<tr><td>${esc(d.name)}</td><td>${esc(d.relation)}</td><td>${esc(d.died)}</td><td>${esc(d.certificate)}</td></tr>`).join('')}</table>
      </section>`;
    },

    tab_family() {
      const a = this.agent;
      const s = a.s;
      const root = s.deaths[0];
      return `<p class="muted">${esc(s.family.note)}</p>
      <div class="tree">
        ${root ? `<div class="node root"><p class="k">${esc(root.relation)} · late</p><p class="v">${esc(root.name)}</p><p class="muted small">Died ${esc(root.died)}</p></div><div class="tree-line" aria-hidden="true"></div>` : ''}
        <div class="kids">${s.family.members.map((m) => {
          const st = s.heirStatus[m.id];
          return `<div class="node"><p class="k">${esc(m.relation)}${m.applicant ? ' · applicant' : ''}</p><p class="v">${esc(m.name)}</p><p class="muted small">Share ${esc(m.share)} · lives in ${esc(m.lives)}</p><p><span class="pill ${st === 'consent' ? 'ok' : st === 'object' ? 'bad' : 'warn'}">${st === 'consent' ? 'Consent given' : st === 'object' ? 'Objects' : 'Not asked yet'}</span></p>${m.response && st !== 'pending' ? `<p class="muted small">via ${esc(m.response.channel)}</p>` : ''}</div>`;
        }).join('')}</div>
      </div>
      <h3>Consent ledger</h3>
      ${s.consents.length ? `<table><tr><th>Ref</th><th>Who</th><th>What</th><th>When</th><th>How</th></tr>${s.consents.map((c) => `<tr><td>${esc(c.ref)}</td><td>${esc(c.who)}</td><td>${esc(c.what)}</td><td>${esc(U.fmtDay(c.day))}</td><td class="muted">${esc(c.channel)}</td></tr>`).join('')}</table>` : '<p class="muted">No consents recorded yet.</p>'}`;
    },

    tab_problems() {
      const a = this.agent;
      const issues = this.issuesSeen();
      const s = a.s;
      if (!a.goal) return '<p class="muted">Problems appear after the agent checks the records.</p>';
      return `${issues.length ? issues.map((i) => {
        const st = BS.report.issueStatus(a, i.code);
        return `<article class="issue ${st.tone}">
          <header><h3>${esc(i.info.label)}</h3><span class="pill ${i.severity === 'blocker' ? 'bad' : 'warn'}">${i.severity === 'blocker' ? 'Blocks ' + esc(i.info.blocks) : 'Warning'}</span></header>
          <p class="muted small">Evidence: ${esc(i.evidence.join('; '))}</p>
          <p><b>Status:</b> <span class="pill ${st.tone}">${esc(st.label)}</span></p>
          <details><summary>How to fix: ${esc(i.fix.title)}</summary><p><b>Office:</b> ${esc(i.fix.office)}</p><p><b>Documents:</b> ${i.fix.docs.map(esc).join(', ')}</p><p><b>Typical time:</b> ${esc(i.fix.time)}</p></details>
        </article>`;
      }).join('') : '<p>No problems found. The records agree with each other.</p>'}
      ${s.applications.length ? `<h3>Applications</h3><table><tr><th>ID</th><th>Application</th><th>Status</th><th>History</th></tr>${s.applications.map((x) => `<tr><td>${esc(x.id)}</td><td>${esc(x.title)}<br><span class="muted small">${esc(x.office)}</span></td><td><span class="pill">${esc(x.status)}</span></td><td class="small">${x.history.map((h) => `${esc(U.fmtDay(h.day))}: ${esc(h.status)}${h.note ? ' – ' + esc(h.note) : ''}`).join('<br>')}</td></tr>`).join('')}</table>` : ''}
      ${s.todos.length ? `<h3>Family’s to-do list</h3><ul>${s.todos.map((t) => `<li>${esc(t.title)}</li>`).join('')}</ul>` : ''}
      <p class="muted small">${esc(R.DISCLAIMER)}</p>`;
    },

    tab_value() {
      const v = this.agent.valuation;
      if (!v) return '<p class="muted">The agent values the land after it has checked the records.</p>';
      const lo = Math.min(v.today.low, v.clear.low) * 0.88;
      const hi = v.clear.high * 1.06;
      const pos = (x) => (((x - lo) / (hi - lo)) * 100).toFixed(2) + '%';
      const w = (a, b) => (((b - a) / (hi - lo)) * 100).toFixed(2) + '%';
      const lenderSafe = this.agent.report && this.agent.report.valuation ? this.agent.report.valuation.lenderSafe : v.clear.low;
      const showToday = v.titleDiscount > 0;
      return `<div class="value-top">
          <div><p class="k">Likely value with clean records</p><p class="big">${U.fmtLakh(v.clear.low)} – ${U.fmtLakh(v.clear.high)}</p></div>
          <div class="conf"><span class="k">Confidence</span>${['LOW', 'MEDIUM', 'HIGH'].map((c) => `<span class="cpill${c === v.confidence ? ' on' : ''}">${c[0] + c.slice(1).toLowerCase()}</span>`).join('')}</div>
        </div>
        <div class="bars" role="img" aria-label="Value range ${U.fmtLakh(v.clear.low)} to ${U.fmtLakh(v.clear.high)}">
          ${showToday ? `<p class="bar-l">With today’s records</p><div class="track"><div class="band today" style="left:${pos(v.today.low)};width:${w(v.today.low, v.today.high)}"></div></div>` : ''}
          <p class="bar-l">With clean records</p><div class="track"><div class="band clear" style="left:${pos(v.clear.low)};width:${w(v.clear.low, v.clear.high)}"></div><div class="marker" style="left:${pos(lenderSafe)}"><span>Lender-safe ${U.fmtLakh(lenderSafe)}</span></div></div>
          <div class="scale"><span>${U.fmtLakh(lo)}</span><span>${U.fmtLakh((lo + hi) / 2)}</span><span>${U.fmtLakh(hi)}</span></div>
        </div>
        ${v.unlocked > 50000 ? `<p class="callout">Clean records unlock about <b>${U.fmtLakh(v.unlocked)}</b> of value for this family.</p>` : ''}
        <h3>Why this range</h3>
        <ul>${v.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
        <h3>Comparable sales (synthetic)</h3>
        <table><tr><th>Sale</th><th>Village</th><th>Distance</th><th>When</th><th>Irrigation</th><th>Road</th><th>Price / acre</th><th>Adjusted</th><th>Weight</th></tr>
        ${v.comps.map((c) => `<tr><td>${esc(c.id)}</td><td>${esc(c.village)}</td><td>${c.km} km</td><td>${c.monthsAgo} mo</td><td>${esc(c.irrigation)}</td><td>${c.roadKm} km</td><td>${U.fmtINR(c.pricePerAcre)}</td><td>${U.fmtINR(c.adjusted)}</td><td>${c.weight.toFixed(2)}</td></tr>`).join('')}</table>
        <details><summary>Model assumptions</summary><ul>
          <li>Irrigation factors: canal 1.25, borewell 1.10, rainfed 1.00</li>
          <li>Road access: −${v.assumptions.roadPenaltyPerKm * 100}% per km from a tar road (up to ${v.assumptions.roadCapKm} km)</li>
          <li>Time: +${v.assumptions.appreciationPerYear * 100}% a year for older sales</li>
          <li>Market / guidance ratio: ${v.assumptions.marketToGuidance} (set per district)</li>
          <li>Farm-income check: net income ÷ ${v.assumptions.capRate * 100}%</li>
          <li>Upside is ${v.assumptions.upsideShare * 100}% of the downside, so estimates lean low</li>
        </ul></details>`;
    },

    tab_report() {
      const r = this.agent.report;
      return (r ? `<div class="toolbar"><button type="button" class="btn" id="printBtn">Print / save as PDF</button><button type="button" class="btn ghost" id="jsonBtn">Download JSON</button></div>` : '') + BS.report.html(r);
    },

    tab_timeline() {
      const a = this.agent;
      if (!a.trace.length) return '<p class="muted">The case memory fills in as the agent works.</p>';
      const byDay = new Map();
      for (const e of a.trace) {
        if (e.type === 'tool') continue;
        if (!byDay.has(e.day)) byDay.set(e.day, []);
        byDay.get(e.day).push(e);
      }
      return `<p class="muted">The agent’s memory of this case: what happened, when, and who approved it. Tool calls are in the agent panel.</p>
      <ol class="timeline">${Array.from(byDay.entries()).map(([day, es]) => `<li><p class="tl-d">Day ${day} · ${esc(U.fmtDay(day))}</p><ul>${es.map((e) => `<li class="tl-${e.type}"><b>${esc(TRACE_LABEL[e.type] || e.type)}:</b> ${esc(e.text)}${e.detail ? ` <span class="muted">– ${esc(e.detail)}</span>` : ''}</li>`).join('')}</ul></li>`).join('')}</ol>`;
    },

    // ---------- lender view ----------
    showView(v) {
      this.view = v;
      document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
      this.el.farmerView.hidden = v !== 'farmer';
      this.el.lenderView.hidden = v !== 'lender';
      if (v === 'lender') this.renderLender();
    },
    addToInbox(r) {
      this.inbox = this.inbox.filter((x) => x.caseId !== r.caseId);
      this.inbox.unshift(U.clone(r));
      BS.store.set('inbox', this.inbox);
    },
    renderLender(openId) {
      const box = $('#inbox');
      const detail = $('#inboxDetail');
      if (!this.inbox.length) {
        box.innerHTML = '<p class="muted">No files yet. Run a case in the Farmer view (try ▶ Play demo); the file arrives here only after the family approves sharing.</p>';
        detail.innerHTML = '';
        return;
      }
      box.innerHTML = this.inbox.map((r) => `<button type="button" class="inbox-item${openId === r.id ? ' on' : ''}" data-open="${esc(r.id)}">
        <p class="k">${esc(r.id)} · ${esc(r.goalLabel)}</p>
        <p class="v">${esc(r.farmer)} · ${esc(r.land.village)}, Sy. ${esc(r.land.survey)}</p>
        <p>${r.valuation ? `${U.fmtLakh(r.valuation.low)} – ${U.fmtLakh(r.valuation.high)} · ${esc(r.valuation.confidence[0] + r.valuation.confidence.slice(1).toLowerCase())} confidence · lender-safe ${U.fmtLakh(r.valuation.lenderSafe)}` : ''}</p>
        <p class="muted small">${r.consents.length} consents on record · shared ${esc(U.fmtDay(r.sharedDay || r.day))} · read-only, revocable</p></button>`).join('');
      box.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => this.renderLender(b.dataset.open)));
      const r = this.inbox.find((x) => x.id === openId) || this.inbox[0];
      detail.innerHTML = `<div class="toolbar"><button type="button" class="btn">Start loan application (mock)</button><button type="button" class="btn ghost">Request field visit (mock)</button></div>` + BS.report.html(r);
    },

    // ---------- misc ----------
    printReport() {
      const r = this.agent.report;
      if (!r) return this.toast('Run a case first; the report appears when the agent builds it.');
      this.el.print.innerHTML = BS.report.html(r);
      g.print();
    },
    downloadJSON() {
      const r = this.agent.report;
      if (!r) return;
      try {
        const blob = new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = r.id + '.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (e) {
        this.toast('Download is blocked here: ' + e.message);
      }
    },
    toast(text) {
      const t = this.el.toast;
      t.textContent = text;
      t.classList.add('on');
      clearTimeout(this._toastT);
      this._toastT = setTimeout(() => t.classList.remove('on'), 3800);
    },
  };

  // delegated clicks for buttons rendered inside tab bodies
  document.addEventListener('click', (ev) => {
    if (ev.target.closest('#printBtn')) UI.printReport();
    if (ev.target.closest('#jsonBtn')) UI.downloadJSON();
  });

  BS.ui = UI;
})(window);
