/* BhoomiSetu – cautious land valuation.
 * Always returns a RANGE and a CONFIDENCE, never a single number.
 * Method: comparable registered sales (adjusted for irrigation, road access
 * and time) blended with the government guidance value and a farm-income
 * check. The range widens when sales are few or spread out, and the upside
 * is capped below the downside so the estimate leans conservative. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});
  const U = BS.util;

  const IRRIGATION_FACTOR = { canal: 1.25, borewell: 1.1, rainfed: 1.0 };

  const ASSUMPTIONS = {
    roadPenaltyPerKm: 0.03, // each km from a tar road lowers value 3%, up to 5 km
    roadCapKm: 5,
    appreciationPerYear: 0.05, // older sales are brought forward 5% a year
    marketToGuidance: 1.4, // assumed market / guidance ratio (configurable per district)
    capRate: 0.08, // farm-income check: net income per acre / 8%
    upsideShare: 0.8, // upside is 80% of the downside: conservative by design
    titleDiscount: {
      // how much unclear records cut what a buyer or lender will pay today
      DECEASED_OWNER: 0.15,
      NAME_MISMATCH: 0.05,
      AREA_MISMATCH: 0.05,
      NO_PARTITION: 0.1,
      PENDING_MUTATION: 0.1,
      HEIR_DISPUTE: 0.3,
    },
    maxTitleDiscount: 0.5,
  };

  function roadFactor(km) {
    return 1 - Math.min(km, ASSUMPTIONS.roadCapKm) * ASSUMPTIONS.roadPenaltyPerKm;
  }

  function adjustComp(subject, comp) {
    const fIrr = IRRIGATION_FACTOR[subject.irrigation] / IRRIGATION_FACTOR[comp.irrigation];
    const fRoad = roadFactor(subject.roadKm) / roadFactor(comp.roadKm);
    const fTime = 1 + (ASSUMPTIONS.appreciationPerYear * comp.monthsAgo) / 12;
    const factor = fIrr * fRoad * fTime;
    // nearer, newer and more similar sales count for more
    const weight = (1 / (1 + comp.km / 2)) * (1 / (1 + comp.monthsAgo / 12)) / (1 + Math.abs(Math.log(factor)) * 3);
    return Object.assign({}, comp, { fIrr, fRoad, fTime, factor, adjusted: comp.pricePerAcre * factor, weight });
  }

  function confidenceOf(n, cv) {
    if (n >= 6 && cv <= 0.12) return 'HIGH';
    if (n >= 3 && cv <= 0.25) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * @param {object} p
   * @param {object} p.subject   {irrigation, roadKm, netIncomePerAcre}
   * @param {object} p.market    {guidancePerAcre, comps[]}
   * @param {number} p.extentAcres
   * @param {string} [p.extentNote]
   * @param {string[]} [p.issuesToday]  issue codes open before the records are fixed
   * @param {number} [p.encumbrance]    outstanding loans on the land (rupees)
   */
  function estimate(p) {
    const A = ASSUMPTIONS;
    const comps = (p.market.comps || []).map((c) => adjustComp(p.subject, c));
    const n = comps.length;
    const adj = comps.map((c) => c.adjusted);
    const compPerAcre = n ? U.wQuantile(comps.map((c) => ({ v: c.adjusted, w: c.weight })), 0.5) : 0;
    const cv = n >= 2 ? U.stdev(adj) / U.mean(adj) : 0.35;
    const guidanceBased = p.market.guidancePerAcre * A.marketToGuidance;
    const incomeBased = p.subject.netIncomePerAcre / A.capRate;

    let w;
    if (n >= 5) w = { comps: 0.75, guidance: 0.15, income: 0.1 };
    else if (n >= 2) w = { comps: 0.5, guidance: 0.3, income: 0.2 };
    else if (n === 1) w = { comps: 0.3, guidance: 0.45, income: 0.25 };
    else w = { comps: 0, guidance: 0.6, income: 0.4 };

    const perAcre = compPerAcre * w.comps + guidanceBased * w.guidance + incomeBased * w.income;
    const mid = perAcre * p.extentAcres;
    const halfWidth = U.clamp(0.06 + cv * 0.9 + (n < 5 ? (5 - n) * 0.03 : 0), 0.08, 0.35);
    const clear = { low: mid * (1 - halfWidth), mid, high: mid * (1 + halfWidth * A.upsideShare) };
    const confidence = confidenceOf(n, cv);

    // value today, with the records as they are
    const codes = Array.from(new Set(p.issuesToday || []));
    let keep = 1;
    const discounts = [];
    for (const code of codes) {
      const d = A.titleDiscount[code];
      if (d) {
        keep *= 1 - d;
        discounts.push({ code, d });
      }
    }
    keep = Math.max(keep, 1 - A.maxTitleDiscount);
    const enc = p.encumbrance || 0;
    const today = { low: clear.low * keep - enc, mid: clear.mid * keep - enc, high: clear.high * keep - enc };
    const clearNet = { low: clear.low - enc, mid: clear.mid - enc, high: clear.high - enc };
    const unlocked = Math.max(0, clearNet.mid - today.mid);

    const maxKm = n ? Math.max(...comps.map((c) => c.km)) : 0;
    const maxMonths = n ? Math.max(...comps.map((c) => c.monthsAgo)) : 0;
    const reasons = [];
    if (n) reasons.push(`${n} comparable registered sale${n > 1 ? 's' : ''} within ${maxKm} km in the last ${maxMonths} months; weighted median after adjustments ${U.fmtINR(compPerAcre)} per acre.`);
    else reasons.push('No comparable sales nearby, so the estimate rests on the guidance value and farm income.');
    reasons.push(`Government guidance value ${U.fmtINR(p.market.guidancePerAcre)} per acre × assumed market ratio ${A.marketToGuidance} = ${U.fmtINR(guidanceBased)} per acre.`);
    reasons.push(`Farm-income check: net ${U.fmtINR(p.subject.netIncomePerAcre)} per acre a year ÷ ${A.capRate * 100}% = ${U.fmtINR(incomeBased)} per acre.`);
    reasons.push(`Blend: sales ${w.comps * 100}%, guidance ${w.guidance * 100}%, income ${w.income * 100}% = ${U.fmtINR(perAcre)} per acre.`);
    if (p.extentNote) reasons.push(p.extentNote);
    reasons.push(`Range is −${(halfWidth * 100).toFixed(0)}% / +${(halfWidth * A.upsideShare * 100).toFixed(0)}% because ${n < 5 ? 'there are few sales' : 'sales are tightly grouped'} (spread ${(cv * 100).toFixed(0)}%). The upside is capped below the downside: overestimates hurt borrowers.`);
    if (enc) reasons.push(`Outstanding loan of ${U.fmtINR(enc)} on the land is deducted to show the family’s net value.`);
    if (discounts.length) reasons.push(`With today’s unclear records, buyers and lenders discount the land by about ${((1 - keep) * 100).toFixed(0)}% (${discounts.map((x) => x.code.replace(/_/g, ' ').toLowerCase()).join(', ')}).`);

    return {
      perAcre, compPerAcre, guidanceBased, incomeBased, weights: w,
      n, cv, halfWidth, confidence, extentAcres: p.extentAcres,
      clear: clearNet, today, unlocked, titleDiscount: 1 - keep, discounts, encumbrance: enc,
      comps, reasons, assumptions: A,
    };
  }

  BS.valuation = { estimate, adjustComp, confidenceOf, ASSUMPTIONS, IRRIGATION_FACTOR };
})(typeof window !== 'undefined' ? window : globalThis);
