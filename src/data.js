/* BhoomiSetu – SYNTHETIC demo data.
 * Every person, survey number, record and sale below is invented for the
 * prototype. Nothing here is a real land record. The record shapes follow
 * Karnataka's systems (Bhoomi RTC/Pahani, mutation register, Kaveri EC,
 * survey sketch) so a real state adapter can replace this file later. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});

  const SOURCES = {
    rtc: 'Bhoomi RTC / Pahani (MOCK)',
    mutation: 'Bhoomi mutation register (MOCK)',
    ec: 'Kaveri encumbrance certificate (MOCK)',
    survey: 'Survey sketch / Dishank (MOCK)',
    deaths: 'Civil registration – death records (MOCK)',
    family: 'Family tree / Vamshavruksha (MOCK)',
    market: 'Registered sales + guidance value (SYNTHETIC)',
  };

  const cases = {
    ramappa: {
      id: 'ramappa',
      title: 'Ramappa · late father still on the Pahani',
      summary: 'Unpartitioned family land, father died in 2018, brother in Bengaluru. Wants a loan.',
      farmer: { name: 'Ramappa', phone: '+91 9xxxx xx421', lang: 'kn' },
      defaultGoal: 'BORROW',
      sample: {
        kn: 'ನನ್ನ ತಂದೆಯ ಜಮೀನಿನ ಮೇಲೆ ಸಾಲ ಬೇಕು',
        hi: 'मुझे अपने पिता की ज़मीन पर लोन चाहिए',
        en: 'I need a loan on my father’s land',
      },
      shareTarget: { BORROW: 'Demo Cooperative Bank, Gubbi', SELL: 'Verified buyer (demo)', INHERIT: 'All heirs and the Nadakacheri' },
      names: {
        Ramappa: { kn: 'ರಾಮಪ್ಪ', hi: 'रामप्पा' },
        Narasimaiah: { kn: 'ನರಸಿಮಯ್ಯ', hi: 'नरसिमैया' },
        Narasimhaiah: { kn: 'ನರಸಿಂಹಯ್ಯ', hi: 'नरसिम्हैया' },
        Krishnappa: { kn: 'ಕೃಷ್ಣಪ್ಪ', hi: 'कृष्णप्पा' },
        Gowramma: { kn: 'ಗೌರಮ್ಮ', hi: 'गौरम्मा' },
        Hosahalli: { kn: 'ಹೊಸಹಳ್ಳಿ', hi: 'होसहल्ली' },
        'Demo Cooperative Bank, Gubbi': { kn: 'ಡೆಮೊ ಸಹಕಾರಿ ಬ್ಯಾಂಕ್, ಗುಬ್ಬಿ', hi: 'डेमो सहकारी बैंक, गुब्बी' },
        'Verified buyer (demo)': { kn: 'ಪರಿಶೀಲಿತ ಖರೀದಿದಾರ (ಡೆಮೊ)', hi: 'सत्यापित ख़रीदार (डेमो)' },
      },
      land: { district: 'Tumakuru', taluk: 'Gubbi', hobli: 'Kasaba', village: 'Hosahalli', survey: '47/2' },
      rtc: {
        owners: [{ name: 'Narasimaiah', share: 'Full', khata: '112' }],
        extent: { acres: 4, guntas: 10 },
        landType: 'Dry land with borewell',
        crops: [
          { season: '2025-26 Kharif', crop: 'Ragi', area: '2 acres 0 guntas' },
          { season: 'Perennial', crop: 'Coconut (60 trees)', area: '2 acres 10 guntas' },
        ],
        mutationRef: 'MR 12/2009-10',
      },
      mutations: [
        { mr: 'MR 12/2009-10', type: 'Sale', from: 'Byrappa', to: 'Narasimaiah', date: '2009-11-20', status: 'Certified' },
      ],
      ec: {
        period: '01-04-2011 to 30-11-2026',
        entries: [{ date: '2014-06-02', type: 'Mortgage (crop loan)', party: 'Demo PACS, Hosahalli', amount: 60000, status: 'Closed on 2016-05-30' }],
      },
      survey: { sketch: '11E sketch (MOCK)', extent: { acres: 4, guntas: 6 }, boundaries: { North: 'Sy. No. 46', South: 'Village road', East: 'Sy. No. 48/1', West: 'Tank bund' } },
      deaths: [
        { name: 'Narasimhaiah', relation: 'Father', died: '2018-03-12', certificate: 'DC/GBI/2018/0412' },
        { name: 'Puttamma', relation: 'Mother', died: '2020-08-02', certificate: 'DC/GBI/2020/0877' },
      ],
      family: {
        note: 'Children of the late Narasimhaiah and the late Puttamma. Class I heirs share equally.',
        members: [
          { id: 'h1', name: 'Ramappa', relation: 'Son', lives: 'Hosahalli', share: '1/3', applicant: true },
          { id: 'h2', name: 'Krishnappa', relation: 'Son', lives: 'Bengaluru', share: '1/3', response: { type: 'consent', channel: 'Voice call in Kannada', delayDays: 2 } },
          { id: 'h3', name: 'Gowramma', relation: 'Daughter', lives: 'Tiptur', share: '1/3', response: { type: 'consent', channel: 'WhatsApp voice note', delayDays: 3 } },
        ],
      },
      profile: { irrigation: 'borewell', roadKm: 1.2, soil: 'Red loam', netIncomePerAcre: 38000 },
      applications: {
        succession_mutation: [
          { status: 'rejected', reason: 'family_tree_missing', afterDays: 15 },
          { status: 'approved', afterDays: 21 },
        ],
        survey_request: [{ status: 'scheduled', afterDays: 30 }],
      },
      market: {
        guidancePerAcre: 320000,
        comps: [
          { id: 'S1', village: 'Hosahalli', km: 0.8, monthsAgo: 5, acres: 2.0, pricePerAcre: 500000, irrigation: 'borewell', roadKm: 0.6 },
          { id: 'S2', village: 'Hosahalli', km: 1.5, monthsAgo: 11, acres: 3.5, pricePerAcre: 455000, irrigation: 'rainfed', roadKm: 1.0 },
          { id: 'S3', village: 'Kallur', km: 3.2, monthsAgo: 8, acres: 1.5, pricePerAcre: 560000, irrigation: 'borewell', roadKm: 0.2 },
          { id: 'S4', village: 'Doddahalli', km: 4.0, monthsAgo: 16, acres: 5.0, pricePerAcre: 410000, irrigation: 'rainfed', roadKm: 2.5 },
          { id: 'S5', village: 'Hosahalli', km: 1.1, monthsAgo: 20, acres: 2.2, pricePerAcre: 470000, irrigation: 'borewell', roadKm: 1.5 },
        ],
      },
    },

    lakshmamma: {
      id: 'lakshmamma',
      title: 'Lakshmamma · clean records, quick loan',
      summary: 'Widow, sole owner since 2019, canal-irrigated land. Wants a crop-cycle loan fast.',
      farmer: { name: 'Lakshmamma', phone: '+91 9xxxx xx118', lang: 'kn' },
      defaultGoal: 'BORROW',
      sample: {
        kn: 'ನನ್ನ ಜಮೀನಿನ ಮೇಲೆ ಸಾಲ ಬೇಕು',
        hi: 'मुझे अपनी ज़मीन पर लोन चाहिए',
        en: 'I want a loan against my land',
      },
      shareTarget: { BORROW: 'Demo Grameena Bank, Maddur', SELL: 'Verified buyer (demo)', INHERIT: 'All heirs and the Nadakacheri' },
      names: {
        Lakshmamma: { kn: 'ಲಕ್ಷ್ಮಮ್ಮ', hi: 'लक्ष्मम्मा' },
        Kalenahalli: { kn: 'ಕಾಳೇನಹಳ್ಳಿ', hi: 'कालेनहल्ली' },
        'Demo Grameena Bank, Maddur': { kn: 'ಡೆಮೊ ಗ್ರಾಮೀಣ ಬ್ಯಾಂಕ್, ಮದ್ದೂರು', hi: 'डेमो ग्रामीण बैंक, मद्दूर' },
        'Verified buyer (demo)': { kn: 'ಪರಿಶೀಲಿತ ಖರೀದಿದಾರ (ಡೆಮೊ)', hi: 'सत्यापित ख़रीदार (डेमो)' },
      },
      land: { district: 'Mandya', taluk: 'Maddur', hobli: 'Koppa', village: 'Kalenahalli', survey: '112/1A' },
      rtc: {
        owners: [{ name: 'Lakshmamma', share: 'Full', khata: '58' }],
        extent: { acres: 2, guntas: 20 },
        landType: 'Wet land (canal)',
        crops: [
          { season: '2025-26', crop: 'Sugarcane', area: '1 acre 20 guntas' },
          { season: '2025-26 Kharif', crop: 'Paddy', area: '1 acre 0 guntas' },
        ],
        mutationRef: 'MR 31/2019-20',
      },
      mutations: [
        { mr: 'MR 31/2019-20', type: 'Succession', from: 'Siddegowda (deceased)', to: 'Lakshmamma', date: '2019-09-03', status: 'Certified' },
      ],
      ec: { period: '01-04-2011 to 30-11-2026', entries: [] },
      survey: { sketch: '11E sketch (MOCK)', extent: { acres: 2, guntas: 20 }, boundaries: { North: 'Canal', South: 'Sy. No. 113', East: 'Cart track', West: 'Sy. No. 111/2' } },
      deaths: [{ name: 'Siddegowda', relation: 'Husband', died: '2018-12-19', certificate: 'DC/MDR/2018/1290' }],
      family: {
        note: 'Sole owner after the succession mutation of 2019.',
        members: [{ id: 'h1', name: 'Lakshmamma', relation: 'Owner', lives: 'Kalenahalli', share: 'Full', applicant: true }],
      },
      profile: { irrigation: 'canal', roadKm: 0.1, soil: 'Black clay loam', netIncomePerAcre: 90000 },
      applications: {},
      market: {
        guidancePerAcre: 600000,
        comps: [
          { id: 'S1', village: 'Kalenahalli', km: 0.5, monthsAgo: 4, acres: 1.0, pricePerAcre: 1000000, irrigation: 'canal', roadKm: 0.2 },
          { id: 'S2', village: 'Kalenahalli', km: 1.2, monthsAgo: 9, acres: 2.0, pricePerAcre: 960000, irrigation: 'canal', roadKm: 0.5 },
          { id: 'S3', village: 'Koppa', km: 2.8, monthsAgo: 6, acres: 1.5, pricePerAcre: 1050000, irrigation: 'canal', roadKm: 0.1 },
          { id: 'S4', village: 'Koppa', km: 3.1, monthsAgo: 14, acres: 3.0, pricePerAcre: 920000, irrigation: 'canal', roadKm: 0.8 },
          { id: 'S5', village: 'Besagarahalli', km: 4.5, monthsAgo: 10, acres: 2.5, pricePerAcre: 870000, irrigation: 'borewell', roadKm: 0.3 },
          { id: 'S6', village: 'Kalenahalli', km: 0.9, monthsAgo: 18, acres: 1.2, pricePerAcre: 900000, irrigation: 'canal', roadKm: 0.4 },
          { id: 'S7', village: 'Koppa', km: 2.2, monthsAgo: 2, acres: 0.8, pricePerAcre: 1080000, irrigation: 'canal', roadKm: 0.1 },
        ],
      },
    },

    shivanna: {
      id: 'shivanna',
      title: 'Shivanna · brothers disagree, wants to sell',
      summary: 'Joint land with his brother, an active PACS loan, area mismatch and very few sales nearby.',
      farmer: { name: 'Shivanna', phone: '+91 9xxxx xx907', lang: 'kn' },
      defaultGoal: 'SELL',
      sample: {
        kn: 'ನನ್ನ ಪಾಲಿನ ಜಮೀನನ್ನು ಮಾರಾಟ ಮಾಡಬೇಕು',
        hi: 'मुझे अपने हिस्से की ज़मीन बेचनी है',
        en: 'I want to sell my share of the land',
      },
      shareTarget: { BORROW: 'Demo PACS, Halekote', SELL: 'Verified buyer (demo)', INHERIT: 'All co-owners and the Nadakacheri' },
      names: {
        Shivanna: { kn: 'ಶಿವಣ್ಣ', hi: 'शिवन्ना' },
        Mallesha: { kn: 'ಮಲ್ಲೇಶ', hi: 'मल्लेशा' },
        Halekote: { kn: 'ಹಳೇಕೋಟೆ', hi: 'हलेकोटे' },
        'Demo PACS, Halekote': { kn: 'ಡೆಮೊ ಪ್ಯಾಕ್ಸ್, ಹಳೇಕೋಟೆ', hi: 'डेमो पैक्स, हलेकोटे' },
        'Verified buyer (demo)': { kn: 'ಪರಿಶೀಲಿತ ಖರೀದಿದಾರ (ಡೆಮೊ)', hi: 'सत्यापित ख़रीदार (डेमो)' },
      },
      land: { district: 'Chitradurga', taluk: 'Hiriyur', hobli: 'Aimangala', village: 'Halekote', survey: '23/4' },
      rtc: {
        owners: [
          { name: 'Shivanna', share: '1/2', khata: '201' },
          { name: 'Mallesha', share: '1/2', khata: '201' },
        ],
        extent: { acres: 6, guntas: 0 },
        landType: 'Dry land (rainfed)',
        crops: [{ season: '2025-26 Kharif', crop: 'Groundnut', area: '6 acres 0 guntas' }],
        mutationRef: 'MR 07/2015-16',
      },
      mutations: [
        { mr: 'MR 07/2015-16', type: 'Succession', from: 'Thimmappa (deceased)', to: 'Shivanna, Mallesha', date: '2015-08-11', status: 'Certified' },
      ],
      ec: {
        period: '01-04-2011 to 30-11-2026',
        entries: [{ date: '2022-07-14', type: 'Mortgage (crop loan)', party: 'Demo PACS, Halekote', amount: 120000, status: 'Active' }],
      },
      survey: { sketch: '11E sketch (MOCK)', extent: { acres: 5, guntas: 30 }, boundaries: { North: 'Sy. No. 22', South: 'Sy. No. 24 (boundary disputed)', East: 'Nala', West: 'Cart track' } },
      deaths: [{ name: 'Thimmappa', relation: 'Father', died: '2014-11-02', certificate: 'DC/HRR/2014/0733' }],
      family: {
        note: 'Brothers hold the land jointly after their father’s succession mutation in 2015.',
        members: [
          { id: 'h1', name: 'Shivanna', relation: 'Co-owner', lives: 'Halekote', share: '1/2', applicant: true },
          { id: 'h2', name: 'Mallesha', relation: 'Co-owner (brother)', lives: 'Halekote', share: '1/2', response: { type: 'object', channel: 'In person, with the village accountant', delayDays: 1, reason: 'wants the boundary with Sy. No. 24 surveyed before any sale' } },
        ],
      },
      profile: { irrigation: 'rainfed', roadKm: 3.0, soil: 'Red sandy', netIncomePerAcre: 14000 },
      applications: {
        survey_request: [{ status: 'scheduled', afterDays: 30 }],
        mediation_referral: [{ status: 'scheduled', afterDays: 21 }],
      },
      market: {
        guidancePerAcre: 160000,
        comps: [
          { id: 'S1', village: 'Aimangala', km: 6.0, monthsAgo: 14, acres: 4.0, pricePerAcre: 240000, irrigation: 'rainfed', roadKm: 2.0 },
          { id: 'S2', village: 'Javagondanahalli', km: 9.0, monthsAgo: 22, acres: 3.0, pricePerAcre: 330000, irrigation: 'borewell', roadKm: 0.5 },
        ],
      },
    },
  };

  /** Show a name in the farmer's script when we know it; else as recorded */
  function nm(caseData, name, lang) {
    if (lang === 'en' || !caseData || !caseData.names) return name;
    const entry = caseData.names[name];
    return (entry && entry[lang]) || name;
  }

  BS.data = { SOURCES, cases, nm };
})(typeof window !== 'undefined' ? window : globalThis);
