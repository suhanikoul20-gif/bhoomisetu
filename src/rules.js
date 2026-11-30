/* BhoomiSetu – record checks and the fix-it knowledge base.
 * detectIssues() compares the records with each other; it never decides who
 * owns the land. Fix steps are indicative for Karnataka and must be
 * confirmed with the taluk office. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});
  const U = BS.util;

  const DISCLAIMER = 'Indicative steps for Karnataka; confirm with your taluk office. BhoomiSetu prepares the case; revenue authorities and courts decide ownership.';

  const ISSUE_INFO = {
    DECEASED_OWNER: { label: 'Deceased owner still on record', blocks: 'sale, clean inheritance and loans' },
    NAME_MISMATCH: { label: 'Name spelled differently across records', blocks: 'mutation and loans' },
    AREA_MISMATCH: { label: 'Pahani area ≠ survey sketch area', blocks: 'sale; lenders use the smaller area' },
    ENCUMBRANCE: { label: 'Active loan on the land (EC)', blocks: 'sale until closed' },
    NO_PARTITION: { label: 'Joint land, not partitioned', blocks: 'selling one share' },
    JOINT_OWNERS: { label: 'Several co-owners on record', blocks: 'nothing, if all co-owners sign' },
    PENDING_MUTATION: { label: 'Mutation pending or under objection', blocks: 'everything until certified' },
    HEIR_DISPUTE: { label: 'A co-heir or co-owner objects', blocks: 'sale and partition until settled' },
  };

  const FIX = {
    DECEASED_OWNER: {
      title: 'Transfer the khata to the legal heirs (succession mutation)',
      office: 'Nadakacheri / village accountant → Revenue Inspector → Tahsildar',
      docs: ['Death certificate', 'Family tree certificate (Vamshavruksha)', 'Latest Pahani (RTC)', 'ID proof of every heir', 'Consent of all heirs'],
      time: 'About 3–6 weeks; varies by taluk',
      app: 'succession_mutation',
    },
    NAME_MISMATCH: {
      title: 'Correct the name spelling',
      office: 'Filed together with the succession application',
      docs: ['Affidavit on the name variation', 'Any ID showing both spellings'],
      time: 'Same application',
      app: 'succession_mutation',
    },
    AREA_MISMATCH: {
      title: 'Request a fresh survey measurement',
      office: 'Taluk survey office (11E / hissa sketch request)',
      docs: ['Pahani (RTC)', 'ID proof', 'Survey fee receipt'],
      time: 'Survey visit in about a month; varies',
      app: 'survey_request',
    },
    ENCUMBRANCE: {
      title: 'Close the existing loan and get a no-dues certificate',
      office: 'The lender holding the mortgage; Sub-Registrar if a release deed is needed',
      docs: ['Loan account statement', 'No-dues certificate', 'Release deed (if the mortgage was registered)'],
      time: 'Depends on repayment',
      app: null,
    },
    NO_PARTITION: {
      title: 'Partition among co-owners, or all co-owners sign together',
      office: 'Sub-Registrar (Kaveri) for a registered partition deed, then mutation',
      docs: ['Partition deed signed by all co-owners', 'Survey sketch for each share', 'Pahani (RTC)', 'ID proofs'],
      time: 'A few weeks, once everyone agrees',
      app: null,
    },
    JOINT_OWNERS: {
      title: 'All co-owners sign the loan documents',
      office: 'Lender branch',
      docs: ['ID proof of every co-owner', 'Consent recorded in BhoomiSetu'],
      time: 'At loan signing',
      app: null,
    },
    PENDING_MUTATION: {
      title: 'Follow up the pending mutation',
      office: 'Revenue Inspector / Tahsildar',
      docs: ['Mutation acknowledgement', 'Supporting documents'],
      time: 'Varies',
      app: null,
    },
    HEIR_DISPUTE: {
      title: 'Free mediation before anything else',
      office: 'District Legal Services Authority (DLSA)',
      docs: ['Case summary from BhoomiSetu', 'Records bundle'],
      time: 'First sitting in about 3 weeks; varies',
      app: 'mediation_referral',
    },
  };

  const APPS = {
    succession_mutation: { title: 'Succession mutation', office: FIX.DECEASED_OWNER.office, docs: FIX.DECEASED_OWNER.docs },
    survey_request: { title: 'Survey (11E) measurement request', office: FIX.AREA_MISMATCH.office, docs: FIX.AREA_MISMATCH.docs },
    mediation_referral: { title: 'Free mediation request', office: FIX.HEIR_DISPUTE.office, docs: FIX.HEIR_DISPUTE.docs },
  };

  /**
   * @param {object} s     working copy of the records (rtc, mutations, ec, survey, deaths, family, heirStatus, resolved)
   * @param {string} goal  BORROW | SELL | INHERIT
   */
  function detectIssues(s, goal) {
    const issues = [];
    const add = (code, severity, facts, evidence) => issues.push({ code, severity, facts, evidence, info: ISSUE_INFO[code], fix: FIX[code] });

    // 1. an owner on the Pahani who appears in the death records
    for (const owner of s.rtc.owners) {
      let best = null;
      let bestSim = 0;
      for (const d of s.deaths) {
        const sim = U.nameSimilarity(owner.name, d.name);
        if (sim > bestSim) { bestSim = sim; best = d; }
      }
      if (best && bestSim >= 0.8) {
        add('DECEASED_OWNER', 'blocker', { owner: owner.name, death: best }, [`Pahani owner “${owner.name}” matches death record “${best.name}” (died ${best.died}), ${(bestSim * 100).toFixed(0)}% name match`]);
        if (bestSim < 1) add('NAME_MISMATCH', 'blocker', { a: owner.name, b: best.name }, [`Pahani spells “${owner.name}”; death certificate ${best.certificate} spells “${best.name}”`]);
      }
    }

    // 2. Pahani area vs survey sketch area (more than 2% apart)
    const rtcA = U.toAcres(s.rtc.extent);
    const surA = U.toAcres(s.survey.extent);
    const diff = Math.abs(rtcA - surA) / rtcA;
    if (diff > 0.02) {
      add('AREA_MISMATCH', goal === 'SELL' ? 'blocker' : 'warning', { rtcA, surA, diff }, [`Pahani ${U.fmtExtent(s.rtc.extent)} vs survey sketch ${U.fmtExtent(s.survey.extent)} (${(diff * 100).toFixed(1)}% apart)`]);
    }

    // 3. active loans in the encumbrance certificate
    for (const e of s.ec.entries) {
      if (/^active/i.test(e.status)) {
        add('ENCUMBRANCE', goal === 'SELL' ? 'blocker' : 'warning', { amount: e.amount, lender: e.party, date: e.date }, [`EC: ${e.type} with ${e.party}, ${U.fmtINR(e.amount)}, since ${e.date}`]);
      }
    }

    // 4. joint ownership
    if (s.rtc.owners.length > 1) {
      if (goal === 'SELL' || goal === 'INHERIT') add('NO_PARTITION', 'blocker', { owners: s.rtc.owners.map((o) => o.name) }, [`${s.rtc.owners.length} co-owners on one khata, no partition entry`]);
      else add('JOINT_OWNERS', 'warning', { owners: s.rtc.owners.map((o) => o.name) }, [`${s.rtc.owners.length} co-owners on one khata`]);
    }

    // 5. mutations not yet certified
    for (const m of s.mutations) {
      if (/pending|objection/i.test(m.status)) add('PENDING_MUTATION', 'blocker', { mr: m.mr }, [`${m.mr} is ${m.status}`]);
    }

    // 6. co-heirs who object
    for (const mem of s.family.members) {
      if (s.heirStatus && s.heirStatus[mem.id] === 'object') {
        add('HEIR_DISPUTE', 'blocker', { name: mem.name, reason: mem.response && mem.response.reason }, [`${mem.name}: ${mem.response && mem.response.reason}`]);
      }
    }

    return issues.filter((i) => !(s.resolved && s.resolved[i.code]));
  }

  BS.rules = { detectIssues, ISSUE_INFO, FIX, APPS, DISCLAIMER };
})(typeof window !== 'undefined' ? window : globalThis);
