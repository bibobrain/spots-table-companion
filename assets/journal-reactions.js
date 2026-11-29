(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipJournalReactions = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Only wording explicitly approved by the user is active. Empty pools retain
  // their event identity while the remaining choices await review.
  const LINES = {
    recorded: [],
    fillZero: [],
    fillOne: [],
    fillMany: [],
    fillLots: [],
    scored: ["收狗回家"],
    scoredMany: [],
    rareFill: ["全是技术"],
    veryRareFill: [],
    rareLots: [],
    veryRareLots: [],
    rareScore: [],
    rareZero: [],
    highRiskFill: [],
    highRiskScore: [],
    highRiskZero: [],
    bust: [],
    rareBust: ["概率刺客"],
    veryRareBust: ["概率刺客"],
    ultraRareBust: ["万中无一的黑", "概率刺客"],
    highRiskBust: ["胆子够大，动静也够大", "狗在河边走"],
    reward: [],
    rewardGain: [],
    rewardBig: [],
    rewardZero: [],
    rareReward: ["全是技术"],
    veryRareReward: [],
    rareRewardZero: [],
    highRiskReward: [],
    resource: [],
    resourceGain: [],
    resourceZero: [],
    resourceLoss: [],
    checkpoint: []
  };

  const ACTIONS = {
    normal: {
      safe: [],
      bust: []
    },
    howl: {
      safe: [],
      bust: []
    },
    rollover: {
      safe: [],
      bust: [],
      cleared: []
    },
    dig: {
      safe: [],
      bust: []
    },
    retrieve: {
      safe: [],
      bust: []
    },
    track: {
      safe: [],
      bust: [],
      spent: []
    },
    trot: {
      safe: [],
      bust: []
    },
    walk: {
      safe: [],
      bust: [],
      extra: [],
      stopped: []
    },
    fetch: {
      safe: [],
      bust: []
    },
    guard: {
      safe: [],
      bust: []
    },
    hunt: {
      safe: [],
      bust: []
    },
    scavenge: {
      safe: [],
      bust: []
    },
    search: {
      safe: [],
      bust: []
    },
    bolt: {
      safe: [],
      bust: []
    },
    chase: {
      safe: [],
      bust: []
    },
    dogpile: {
      safe: [],
      bust: [],
      oldDie: []
    },
    run: {
      safe: [],
      bust: []
    },
    sprint: {
      safe: [],
      bust: []
    },
    beg: {
      safe: [],
      gain: ['眼神获批']
    },
    chew: {
      safe: [],
      gain: [],
      doubled: [],
      zero: []
    },
    gobble: {
      safe: [],
      loss: []
    },
    playdead: {
      safe: [],
      bust: [],
      placed: [],
      gain: [],
      zero: []
    },
    stay: {
      safe: [],
      gain: [],
      zero: []
    }
  };

  function object(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function integer(value, min, max) {
    return Number.isInteger(value) && value >= min && value <= max;
  }

  function probabilityValue(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= -1e-10 && value <= 1 + 1e-10
      ? Math.min(1, Math.max(0, value)) : null;
  }

  // A known result can have exact odds even when another branch stops at a
  // new-dog checkpoint. That unknown branch blocks full-plan risk analysis,
  // but need not erase the rarity of this matched, already settled result.
  function observedProbability(record) {
    if (!['fill', 'bust', 'reward'].includes(record.kind)) return null;
    const observed = probabilityValue(record.probability);
    if (!(observed > 0)) return null;
    const snapshot = record.calculationSnapshot;
    const distribution = object(snapshot) && snapshot.distribution;
    if (!object(distribution) ||
        (distribution.invalid !== undefined && distribution.invalid !== false) ||
        distribution.resource != null || !Array.isArray(distribution.fills) || !distribution.fills.length) return null;
    const bust = probabilityValue(distribution.bust);
    const unknown = distribution.unknown === undefined ? 0 : probabilityValue(distribution.unknown);
    if (bust === null || unknown === null) return null;
    const fills = distribution.fills.map(probabilityValue);
    if (fills.some(p => p === null)) return null;
    if (Math.abs(fills.reduce((sum, p) => sum + p, bust + unknown) - 1) > 1e-6) return null;
    let expected;
    if (record.kind === 'bust') expected = bust;
    else if (record.bucket === '5+') expected = fills.slice(5).reduce((sum, p) => sum + p, 0);
    else if (Number.isInteger(record.bucket) && record.bucket >= 0 && record.bucket <= 4) expected = fills[record.bucket];
    else return null;
    return expected > 0 && Math.abs(observed - expected) <= 1e-7 * Math.max(observed, expected)
      ? observed : null;
  }

  // Keep a saved event's wording stable across reopening, undo/restore and
  // list reordering. Pool selection never depends on the other records.
  function pick(lines, record, namespace) {
    if (!Array.isArray(lines) || lines.length === 0) return '';
    const identity = typeof record.id === 'string' || typeof record.id === 'number'
      ? String(record.id)
      : String(record.createdAt || '') + ':' + String(record.sequence || '') + ':' + String(record.kind || '');
    const seed = identity + ':' + namespace;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
    return lines[(hash >>> 0) % lines.length];
  }

  function boneDelta(record) {
    const before = object(record.beforeBoard) && record.beforeBoard.bones;
    const after = object(record.afterBoard) && record.afterBoard.bones;
    if (integer(before, 0, 99) && integer(after, 0, 99)) return after - before;
    return integer(record.rewardBones, -99, 99) ? record.rewardBones : null;
  }

  function newlyScored(record) {
    const before = object(record.beforeBoard) && record.beforeBoard.cards;
    const after = object(record.afterBoard) && record.afterBoard.cards;
    if (!Array.isArray(before) || !Array.isArray(after)) return 0;
    const old = new Map(before.filter(object).map(card => [card.id, card]));
    return after.filter(card => object(card) && typeof card.id === 'string' &&
      card.scored === true && old.has(card.id) && old.get(card.id).scored === false).length;
  }

  function headlineKey(record, facts) {
    const { qualified, rare, veryRare, ultraRare, highRisk, count, gained, delta } = facts;
    if (record.kind === 'unknown') return 'checkpoint';
    if (record.kind === 'resource') return delta === null ? 'resource' :
      delta > 0 ? 'resourceGain' : delta < 0 ? 'resourceLoss' : 'resourceZero';
    if (record.kind === 'bust') return ultraRare ? 'ultraRareBust' : veryRare ? 'veryRareBust' : rare ? 'rareBust' :
      highRisk ? 'highRiskBust' : 'bust';
    if (record.kind === 'reward') {
      if (gained === null) return 'reward';
      if (gained === 0) return rare ? 'rareRewardZero' : 'rewardZero';
      return veryRare ? 'veryRareReward' : rare ? 'rareReward' : highRisk ? 'highRiskReward' :
        gained >= 5 ? 'rewardBig' : 'rewardGain';
    }
    if (record.kind !== 'fill' || count === null) return 'recorded';
    if (count === 0) return rare ? 'rareZero' : highRisk ? 'highRiskZero' : 'fillZero';
    const scored = newlyScored(record);
    if (scored) return rare ? 'rareScore' : highRisk ? 'highRiskScore' : scored > 1 ? 'scoredMany' : 'scored';
    if (rare) return count >= 5 ? (veryRare ? 'veryRareLots' : 'rareLots') :
      (veryRare ? 'veryRareFill' : 'rareFill');
    if (qualified && highRisk) return 'highRiskFill';
    return count >= 5 ? 'fillLots' : count === 1 ? 'fillOne' : 'fillMany';
  }

  function actionKey(record, facts, mode, params) {
    if (record.kind === 'bust') return 'bust';
    const { qualified, count, gained, delta } = facts;
    if (mode === 'playdead') {
      if (record.kind === 'reward' && gained !== null) return gained > 0 ? 'gain' : 'zero';
      if (record.kind === 'fill' && count > 0) return 'placed';
    }
    if (record.kind === 'resource') {
      if (mode === 'gobble' && delta !== null && delta < 0) return 'loss';
      if (mode === 'chew' && delta > 0) {
        const before = object(record.beforeBoard) && record.beforeBoard.bones;
        const after = object(record.afterBoard) && record.afterBoard.bones;
        if (integer(before, 0, 99) && integer(after, 0, 99) && after === 2 * before + 1) return 'doubled';
      }
      if (delta !== null && delta > 0) return 'gain';
      if (delta === 0) return 'zero';
    }
    if (mode === 'track' && integer(record.bonesSpent, 1, 99)) return 'spent';
    if (mode === 'rollover') {
      const before = object(record.beforeBoard) && record.beforeBoard.yard;
      const after = object(record.afterBoard) && record.afterBoard.yard;
      if (integer(before, 1, 7) && integer(after, 0, 7) && after < before) return 'cleared';
    }
    // The frozen plan may include a step the real move never reached. Only a
    // matched safe settlement can use its optional-step wording, and even the
    // extra-step lines describe the plan, not an invented execution trace.
    if (mode === 'walk' && qualified) {
      if (params.walkExtra === 1) return 'extra';
      if (params.walkExtra === 0) return 'stopped';
    }
    if (mode === 'dogpile' && qualified && ['dog', 'yard'].includes(params.source)) return 'oldDie';
    return 'safe';
  }

  /**
   * Return approved plain-text reactions and stable event keys for one record.
   * An empty reaction means that event's wording has not been approved.
   * options.risk must be the number|null returned by PipJournalStrategy.riskOf.
   * Rarity independently checks the observed outcome against its frozen bucket;
   * risk is the complete plan's pre-action BUST probability. Neither is inferred
   * from the other. Missing or unmatched odds get outcome-only copy. A genuine
   * zero risk remains valid, and a known result beside an unknown branch can
   * still be rare without being described as an adventurous decision.
   */
  function forRecord(input, options) {
    const record = object(input) ? input : {};
    const snapshot = object(record.calculationSnapshot) ? record.calculationSnapshot : {};
    const params = object(snapshot.params) ? snapshot.params : {};
    const risk = object(options) ? options.risk : null;
    const probability = observedProbability(record);
    const qualified = probability !== null &&
      typeof risk === 'number' && Number.isFinite(risk) && risk >= 0 && risk <= 1;
    const facts = {
      qualified,
      rare: probability !== null && probability <= 0.05,
      veryRare: probability !== null && probability <= 0.01,
      // Reserve the one-in-ten-thousand phrase for matched positive odds.
      // This selects copy only; the displayed rarity bands are unchanged.
      ultraRare: probability !== null && probability <= 0.0001,
      highRisk: qualified && risk >= 0.5,
      count: integer(record.actualFilled, 0, 24) ? record.actualFilled : null,
      gained: integer(record.rewardBones, 0, 99) ? record.rewardBones : null,
      delta: boneDelta(record)
    };
    const key = headlineKey(record, facts);
    const mode = typeof snapshot.mode === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, snapshot.mode)
      ? snapshot.mode : null;
    let actionLine = '', selectedActionKey = null;
    if (mode) {
      const action = ACTIONS[mode];
      const requested = actionKey(record, facts, mode, params);
      const selected = Object.prototype.hasOwnProperty.call(action, requested) ? requested : 'safe';
      selectedActionKey = mode + ':' + selected;
      actionLine = pick(action[selected], record, 'action:' + mode + ':' + selected);
    }
    return { headline: pick(LINES[key], record, 'headline:' + key), actionLine, resultKey: key, actionKey: selectedActionKey };
  }

  return Object.freeze({ forRecord });
}));
