(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipJournalReactions = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Short reactions combine original copy with familiar gaming expressions.
  // They describe this recorded move, never a future roll or a player's character.
  const LINES = {
    recorded: ['这一笔，记下了', '有案可查', '留个爪印'],
    fillZero: ['空手而归', '路过，没坐下', '白忙一场'],
    fillOne: ['先占一格', '落子有声', '一点进账', '这一颗有着落'],
    fillMany: ['各就各位', '安排得明白', '一并收下', '有序入座'],
    fillLots: ['满载而归', '大户进场', '排着队入座', '这桌坐得下'],
    scored: ['收狗回家', '牵走一位', '这一只，齐了'],
    scoredMany: ['一并牵走', '结伴回家', '收队有方'],
    rareFill: ['全是技术', '凭本事走运', '冷门开了', '借了点东风'],
    veryRareFill: ['建议查查骰子', '概率留了后门', '天选之骰'],
    rareLots: ['欧气有点盈余', '冷门开大了', '一并破例'],
    veryRareLots: ['建议查查骰子', '概率集体请假', '欧气包场'],
    rareScore: ['凭本事收狗', '天意也来凑整', '冷门送到家'],
    rareZero: ['精准避奖', '空手中的孤品', '运气用在了别处'],
    highRiskFill: ['悬崖上捡漏', '刀尖上落子', '富贵险中求'],
    highRiskScore: ['虎口牵狗', '悬崖边收队', '险路送到家'],
    highRiskZero: ['刀尖上空转', '空手凯旋', '虚惊一场'],
    bust: ['体面散场', '此处省略战报', '计划赶不上骰子', '后院谢幕'],
    rareBust: ['冷门有埋伏', '概率刺客', '偏偏这一颗'],
    veryRareBust: ['冷门留了座', '概率刺客', '天谴局'],
    ultraRareBust: ['万中无一的黑', '概率刺客'],
    highRiskBust: ['胆子够大，动静也够大', '风度留在起跳时', '狗在河边走'],
    reward: ['骨头另算', '换个计量单位'],
    rewardGain: ['骨头到手', '口粮到账', '有骨为证'],
    rewardBig: ['一捧收下', '大份到账', '口粮很有分量'],
    rewardZero: ['没领到骨头', '空碗而归', '骨头缺席'],
    rareReward: ['冷门送骨', '全是技术', '凭本事领赏'],
    veryRareReward: ['建议查查骰子', '概率留了后门', '天选口粮'],
    rareRewardZero: ['精准避骨', '罕见的空碗'],
    highRiskReward: ['刀尖上添饭', '悬崖边取餐', '险中取骨'],
    resource: ['骨头另算', '翻翻账本'],
    resourceGain: ['余粮添了', '骨头入库', '存粮见长'],
    resourceZero: ['库存未动', '账面如常', '骨头没变'],
    resourceLoss: ['库存见薄', '花骨有声', '骨头出库'],
    checkpoint: ['等下一位落座', '新客未入席', '留个位子']
  };

  const ACTIONS = {
    normal: {
      safe: ['落骰为定', '点数已落座'],
      bust: ['场面一度安静', '此骰作罢']
    },
    howl: {
      safe: ['回声不算', '一嗓子开场'],
      bust: ['一声震院', '余音绕梁']
    },
    rollover: {
      safe: ['翻身未必翻盘', '这一面朝上'],
      bust: ['翻身也是翻车', '侧翻现场'],
      cleared: ['院子松了口气', '翻出点空地']
    },
    dig: {
      safe: ['刨根问底', '地下作业'],
      bust: ['坑归自己了', '挖到此为止']
    },
    retrieve: {
      safe: ['按图索骥', '带着门牌来'],
      bust: ['按图翻车', '门牌没保平安']
    },
    track: {
      safe: ['鼻子说了算', '循味而行'],
      bust: ['鼻子也有盲区', '嗅到一阵冷风'],
      spent: ['付费闻一闻', '这鼻子有账单']
    },
    trot: {
      safe: ['小步快跑', '小跑一程'],
      bust: ['小步踩了大坑', '小跑大动静']
    },
    walk: {
      safe: ['随骰散步', '沿途看看'],
      bust: ['散步散到沟里', '回家突然顺路'],
      extra: ['还惦记着远路', '归程多留一步'],
      stopped: ['到此收绳', '不加这一程']
    },
    fetch: {
      safe: ['只认这一门', '一色通行'],
      bust: ['一色也翻车', '偏爱没偏成']
    },
    guard: {
      safe: ['门槛说了算', '大点数谢绝'],
      bust: ['守门没守住', '门内起风了']
    },
    hunt: {
      safe: ['只留两席', '二位有请'],
      bust: ['名额少，动静大', '精选的麻烦']
    },
    scavenge: {
      safe: ['低头寻宝', '路边捡一手'],
      bust: ['捡了个响的', '路边也有坑']
    },
    search: {
      safe: ['七颗寻八', '一心凑个八'],
      bust: ['寻宝寻到坑', '算盘先收一收']
    },
    bolt: {
      safe: ['一颗一步', '爪子管刹车'],
      bust: ['后院先喊停', '飞奔急停']
    },
    chase: {
      safe: ['追着悬念跑', '先追上再说'],
      bust: ['风停在后院', '追到一声响']
    },
    dogpile: {
      safe: ['挤出点热闹', '尾巴各归各'],
      bust: ['叠出了动静', '挤翻了场面'],
      oldDie: ['旧骰也入席', '新旧同桌']
    },
    run: {
      safe: ['耳后有风', '跑出点风声'],
      bust: ['风停在这步', '奔跑临时收场']
    },
    sprint: {
      safe: ['各跑各的缺口', '斑点没齐先起跑'],
      bust: ['齐步急停', '集体歇一脚']
    },
    beg: {
      safe: ['眼神递申请', '碗已就位'],
      gain: ['眼神获批', '准予加餐']
    },
    chew: {
      safe: ['细嚼慢算', '慢慢嚼账'],
      gain: ['嚼出了余粮', '骨头越嚼越多'],
      doubled: ['翻倍还带零头', '两份还添一根'],
      zero: ['嚼了个原数', '嘴忙账不动']
    },
    gobble: {
      safe: ['先咽了再说', '这一口很忙'],
      loss: ['吃到账本上', '库存下了肚']
    },
    playdead: {
      safe: ['闭目候场', '眼闭耳开'],
      bust: ['这下躺实了', '躺也没躲过'],
      placed: ['不动声色', '闭眼落子'],
      gain: ['闭目收礼', '骨头送到枕边'],
      zero: ['躺着没领到', '骨头没来']
    },
    stay: {
      safe: ['坐等下文', '以静制动'],
      gain: ['坐收骨头', '坐等有了回音'],
      zero: ['骨头也没动', '安坐如初']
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
   * Return original plain-text reactions to one saved record.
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
    let actionLine = '';
    if (mode) {
      const action = ACTIONS[mode];
      const requested = actionKey(record, facts, mode, params);
      const selected = Object.prototype.hasOwnProperty.call(action, requested) ? requested : 'safe';
      actionLine = pick(action[selected], record, 'action:' + mode + ':' + selected);
    }
    return { headline: pick(LINES[key], record, 'headline:' + key), actionLine };
  }

  return Object.freeze({ forRecord });
}));
