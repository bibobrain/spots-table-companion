(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipJournalReactions = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // User-selected lines stay fixed. Additional idioms were screened for tone,
  // then matched to their exact result or Action context. Their source ledger
  // is copy-provenance.json; event qualification remains unchanged.
  const LINES = {
    "recorded": [
      "留个爪"
    ],
    "fillZero": [
      "空手而归"
    ],
    "fillOne": [
      "见面礼"
    ],
    "fillMany": [
      "各就各位"
    ],
    "fillLots": [
      "大狗嚼嚼嚼"
    ],
    "scored": [
      "收狗回家"
    ],
    "scoredMany": [
      "成群结队"
    ],
    "rareFill": [
      "全是技术"
    ],
    "veryRareFill": [
      "我要验牌"
    ],
    "rareLots": [
      "unbelievable"
    ],
    "veryRareLots": [
      "extraordinary"
    ],
    "rareScore": [
      "冷门到家"
    ],
    "rareZero": [
      "这把不算",
      "Well, I never",
      "No such luck"
    ],
    "highRiskFill": [
      "Phew",
      "Lucky dog"
    ],
    "highRiskScore": [
      "终于到家了",
      "Home sweet home"
    ],
    "highRiskZero": [
      "就当散步",
      "All bark and no bite",
      "Sniff"
    ],
    "bust": [
      "nope"
    ],
    "rareBust": [
      "概率刺客"
    ],
    "veryRareBust": [
      "概率刺客"
    ],
    "ultraRareBust": [
      "万中无一的黑",
      "概率刺客"
    ],
    "highRiskBust": [
      "胆子够大，动静也够大",
      "狗在河边走",
      "Dog's breakfast"
    ],
    "reward": [
      "开饭了吗",
      "Good gravy"
    ],
    "rewardGain": [
      "小零食",
      "Bread and butter",
      "Every little helps"
    ],
    "rewardBig": [
      "自助餐",
      "Bring home the bacon"
    ],
    "rewardZero": [
      "闻闻也行"
    ],
    "rareReward": [
      "全是技术"
    ],
    "veryRareReward": [
      "给我的？",
      "Fancy that",
      "Lo and behold"
    ],
    "rareRewardZero": [
      "饭呢",
      "No such luck"
    ],
    "highRiskReward": [
      "越危险越美味",
      "Lucky dog",
      "逢凶化吉"
    ],
    "resource": [
      "Just Business",
      "No bones about it"
    ],
    "resourceGain": [
      "狗粮到位",
      "Bring home the bacon",
      "喜出望外",
      "Here you are"
    ],
    "resourceZero": [
      "变了好像没变"
    ],
    "resourceLoss": [
      "伙食费",
      "Cost of doing business",
      "Foot the bill"
    ],
    "checkpoint": [
      "Bring A Friend",
      "All together now"
    ]
  };

  const ACTIONS = {
    "normal": {
      "safe": [
        "我来露一手",
        "Here we go",
        "Roll with it"
      ],
      "bust": [
        "No dice",
        "How about no",
        "Whoops-a-daisy"
      ]
    },
    "howl": {
      "safe": [
        "呼朋唤友"
      ],
      "bust": [
        "对方已静音",
        "All bark and no bite"
      ]
    },
    "rollover": {
      "safe": [
        "滚一身泥",
        "Up to no good"
      ],
      "bust": [
        "天旋地转",
        "Dog's breakfast"
      ],
      "cleared": [
        "Take a Load Off",
        "轻装上阵"
      ]
    },
    "dig": {
      "safe": [
        "挖呀挖呀挖",
        "Dig deep"
      ],
      "bust": [
        "mess is my passion"
      ]
    },
    "retrieve": {
      "safe": [
        "失物招领",
        "Lo and behold"
      ],
      "bust": [
        "Empty Paws",
        "No such luck"
      ]
    },
    "track": {
      "safe": [
        "这是什么味儿？",
        "The nose knows",
        "顺藤摸瓜"
      ],
      "bust": [
        "Something Smells",
        "No such luck"
      ],
      "spent": [
        "刷我的卡",
        "Foot the bill"
      ]
    },
    "trot": {
      "safe": [
        "活蹦乱跳"
      ],
      "bust": [
        "一个趔趄",
        "Whoops-a-daisy"
      ]
    },
    "walk": {
      "safe": [
        "遛个弯",
        "走马观花",
        "Take it easy"
      ],
      "bust": [
        "狗在河边走"
      ],
      "extra": [
        "还没玩够",
        "乐不思蜀"
      ],
      "stopped": [
        "No thanks",
        "浅尝辄止"
      ]
    },
    "fetch": {
      "safe": [
        "Catch!",
        "Play ball"
      ],
      "bust": [
        "没叼着",
        "Nothing doing"
      ]
    },
    "guard": {
      "safe": [
        "看家本领",
        "Hold it together"
      ],
      "bust": [
        "后院失火",
        "In a mess"
      ]
    },
    "hunt": {
      "safe": [
        "垂涎三尺"
      ],
      "bust": [
        "其实不是很饿",
        "All bark and no bite"
      ]
    },
    "scavenge": {
      "safe": [
        "Dumpster Diver"
      ],
      "bust": [
        "小拆怡情",
        "Dog's breakfast"
      ]
    },
    "search": {
      "safe": [
        "我就看看",
        "东张西望",
        "左顾右盼"
      ],
      "bust": [
        "好奇心喂饱了"
      ]
    },
    "bolt": {
      "safe": [
        "一溜烟",
        "溜之大吉"
      ],
      "bust": [
        "急刹车"
      ]
    },
    "chase": {
      "safe": [
        "别跑啊"
      ],
      "bust": [
        "只剩风声",
        "Turn tail"
      ]
    },
    "dogpile": {
      "safe": [
        "狐朋狗友"
      ],
      "bust": [
        "鸡飞狗跳"
      ],
      "oldDie": [
        "又见面了",
        "What are friends for",
        "Play well with others"
      ]
    },
    "run": {
      "safe": [
        "撒欢"
      ],
      "bust": [
        "Dog-tired",
        "Take a nap"
      ]
    },
    "sprint": {
      "safe": [
        "急着回家吃饭！"
      ],
      "bust": [
        "Oof!"
      ]
    },
    "beg": {
      "safe": [
        "星星眼",
        "Give paw"
      ],
      "gain": [
        "眼神获批"
      ]
    },
    "chew": {
      "safe": [
        "细嚼慢咽",
        "Chew on that"
      ],
      "gain": [
        "加餐了",
        "Good gravy"
      ],
      "doubled": [
        "Basic math.",
        "Put two and two together"
      ],
      "zero": [
        "当磨牙了"
      ]
    },
    "gobble": {
      "safe": [
        "啊呜一口",
        "狼吞虎咽"
      ],
      "loss": [
        "Compliments to the Chef",
        "On a full stomach"
      ]
    },
    "playdead": {
      "safe": [
        "我装的",
        "Play possum"
      ],
      "bust": [
        "穿帮了"
      ],
      "placed": [
        "不动声色",
        "Play it cool"
      ],
      "gain": [
        "睡后收入",
        "Beauty sleep",
        "不劳而获"
      ],
      "zero": [
        "再睡一觉",
        "Sleep tight"
      ]
    },
    "stay": {
      "safe": [
        "请勿打扰",
        "Bone-idle",
        "Take a nap"
      ],
      "gain": [
        "坐享其成",
        "Easy money"
      ],
      "zero": [
        "Still Hungry"
      ]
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
    if (integer(before, 0, Number.MAX_SAFE_INTEGER) && integer(after, 0, Number.MAX_SAFE_INTEGER)) return after - before;
    return integer(record.rewardBones, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ? record.rewardBones : null;
  }

  function verifiedBoneGain(record) {
    const before = object(record.beforeBoard) && record.beforeBoard.bones;
    const after = object(record.afterBoard) && record.afterBoard.bones;
    return integer(before, 0, Number.MAX_SAFE_INTEGER) &&
      integer(after, 0, Number.MAX_SAFE_INTEGER) && after > before;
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
        if (integer(before, 0, Number.MAX_SAFE_INTEGER) && integer(after, 0, Number.MAX_SAFE_INTEGER) && after === 2 * before + 1) return 'doubled';
      }
      if (delta !== null && delta > 0) return 'gain';
      if (delta === 0) return 'zero';
    }
    if (mode === 'track' && integer(record.bonesSpent, 1, Number.MAX_SAFE_INTEGER)) return 'spent';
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
   * Return reviewed plain-text reactions and stable event keys for one record.
   * Unknown Action identities keep an empty action line instead of echoing input.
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
      gained: integer(record.rewardBones, 0, Number.MAX_SAFE_INTEGER) ? record.rewardBones : null,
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
      // The approved general Dogpile line also fits its qualified old-die branch.
      const lines = mode === 'dogpile' && selected === 'oldDie'
        ? action[selected].concat(action.safe) : action[selected];
      actionLine = pick(lines, record, 'action:' + mode + ':' + selected);
    }
    // Gross rewards may only return Bones that were spent. These two new
    // gain-specific lines require the recorded balance to have increased.
    const headlineLines = !verifiedBoneGain(record) && ['rewardGain', 'resourceGain'].includes(key)
      ? LINES[key].filter(line => line !== 'Every little helps' && line !== 'Here you are')
      : LINES[key];
    return { headline: pick(headlineLines, record, 'headline:' + key), actionLine, resultKey: key, actionKey: selectedActionKey };
  }

  return Object.freeze({ forRecord });
}));
