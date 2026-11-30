/* BhoomiSetu – start the app. ?case=shivanna&lang=hi&view=lender&autoplay=1 work too. */
(function (g) {
  'use strict';
  const BS = g.BS;
  function start() {
    const p = new URLSearchParams(g.location.search);
    const lang = p.get('lang');
    const id = p.get('case');
    if (lang && BS.i18n.LANGS[lang]) {
      BS.ui.lang = lang;
      document.getElementById('langSel').value = lang;
    }
    if (id && BS.data.cases[id]) BS.ui.caseId = id;
    BS.ui.init();
    if (p.get('view') === 'lender') BS.ui.showView('lender');
    if (p.get('tab')) BS.ui.showTab(p.get('tab'));
    if (p.get('autoplay') === '1') BS.ui.playDemo();
    // voices load late in Chrome
    if ('speechSynthesis' in g) g.speechSynthesis.onvoiceschanged = () => {};
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
