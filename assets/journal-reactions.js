(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./journal-strategy.js'));
  else root.PipJournalReactions = factory(root.PipJournalStrategy);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Strategy) {
  'use strict';

  // Signature lines stay in their original contexts. Source-backed variants
  // share each pool; extra factual claims have explicit evidence guards.
  // See copy-provenance.json for phrase sources and adaptation notes.
  const LINES = {
  "recorded": [
    "留个爪"
  ],
  "fillZero": [
    "空手而归",
    "Ah well"
  ],
  "fillOne": [
    "见面礼",
    "Well spotted",
    "How about that!",
    "Neato"
  ],
  "fillMany": [
    "各就各位",
    "There we go",
    "Nice one",
    "Hey presto",
    "How about that!",
    "Voilà"
  ],
  "fillLots": [
    "大狗嚼嚼嚼",
    "That's the stuff",
    "Lovely jubbly",
    "Happy days",
    "Yippee"
  ],
  "scored": [
    "收狗回家",
    "There we go",
    "Nice one",
    "Voilà"
  ],
  "scoredMany": [
    "成群结队",
    "There we go",
    "Nice one"
  ],
  "rareFill": [
    "全是技术",
    "Out of the blue",
    "Well, well, well",
    "What do you know!",
    "A stroke of luck",
    "赶巧了"
  ],
  "veryRareFill": [
    "我要验牌",
    "Oh my word",
    "Hold the phone"
  ],
  "rareLots": [
    "unbelievable",
    "Out of the blue",
    "What do you know!",
    "A stroke of luck",
    "赶巧了"
  ],
  "veryRareLots": [
    "extraordinary",
    "Oh my word",
    "Love a duck",
    "Hold the phone"
  ],
  "rareScore": [
    "冷门到家"
  ],
  "rareZero": [
    "这把不算",
    "Well, I never",
    "No such luck",
    "Out of the blue",
    "Hard luck"
  ],
  "highRiskFill": [
    "Phew",
    "Lucky dog",
    "Breathe easy",
    "As luck would have it",
    "Whew"
  ],
  "highRiskScore": [
    "终于到家了",
    "Home sweet home"
  ],
  "highRiskZero": [
    "就当散步",
    "All bark and no bite",
    "Sniff",
    "Breathe easy",
    "Whew"
  ],
  "bust": [
    "nope",
    "Uh-oh",
    "Ah well",
    "Went pear-shaped",
    "No comment",
    "Doggone",
    "泪眼汪汪",
    "一言难尽",
    "哭笑不得"
  ],
  "rareBust": [
    "概率刺客",
    "Out of the blue"
  ],
  "veryRareBust": [
    "概率刺客",
    "Oh my word"
  ],
  "ultraRareBust": [
    "万中无一的黑",
    "概率刺客"
  ],
  "highRiskBust": [
    "胆子够大，动静也够大",
    "狗在河边走",
    "Dog's breakfast",
    "Good grief"
  ],
  "reward": [
    "开饭了吗",
    "Good gravy"
  ],
  "rewardGain": [
    "小零食",
    "Bread and butter",
    "Every little helps",
    "A bite to eat",
    "That's something",
    "不够塞牙缝"
  ],
  "rewardBig": [
    "自助餐",
    "Bring home the bacon",
    "Like a dog with two tails"
  ],
  "rewardZero": [
    "闻闻也行",
    "Ah well",
    "No joy"
  ],
  "rareReward": [
    "全是技术",
    "Well, well, well",
    "Love a duck"
  ],
  "veryRareReward": [
    "给我的？",
    "Fancy that",
    "Lo and behold",
    "Oh my word",
    "大吃一惊"
  ],
  "rareRewardZero": [
    "饭呢",
    "No such luck",
    "Out of the blue"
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
    "Here you are",
    "Much obliged",
    "Happy days",
    "Sweet"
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
      "Whoops-a-daisy",
      "Hard luck",
      "Went pear-shaped"
    ]
  },
  "howl": {
    "safe": [
      "呼朋唤友",
      "Awoo"
    ],
    "bust": [
      "对方已静音",
      "All bark and no bite",
      "Awoo"
    ]
  },
  "rollover": {
    "safe": [
      "滚一身泥",
      "Up to no good",
      "一骨碌",
      "四爪朝天"
    ],
    "bust": [
      "天旋地转",
      "Dog's breakfast",
      "Good grief",
      "一骨碌"
    ],
    "cleared": [
      "Take a Load Off",
      "轻装上阵",
      "Sorted",
      "一干二净",
      "一举两得"
    ]
  },
  "dig": {
    "safe": [
      "挖呀挖呀挖",
      "Dig deep"
    ],
    "bust": [
      "mess is my passion",
      "坑到家了",
      "一鼻子灰"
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
      "顺藤摸瓜",
      "鼻子真灵"
    ],
    "bust": [
      "Something Smells",
      "No such luck",
      "Rats",
      "无迹可寻"
    ],
    "spent": [
      "刷我的卡",
      "Foot the bill",
      "Bone dry"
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
      "Take it easy",
      "不紧不慢"
    ],
    "bust": [
      "狗在河边走"
    ],
    "extra": [
      "还没玩够",
      "乐不思蜀",
      "Encore",
      "依依不舍"
    ],
    "stopped": [
      "No thanks",
      "浅尝辄止",
      "不紧不慢"
    ]
  },
  "fetch": {
    "safe": [
      "Catch!",
      "Play ball",
      "Well spotted"
    ],
    "bust": [
      "没叼着",
      "Nothing doing",
      "Tough break",
      "Ah shucks"
    ]
  },
  "guard": {
    "safe": [
      "看家本领",
      "Hold it together",
      "Well spotted",
      "一狗当关",
      "耳听八方"
    ],
    "bust": [
      "后院失火",
      "In a mess",
      "Uh-oh"
    ]
  },
  "hunt": {
    "safe": [
      "垂涎三尺",
      "轻手轻脚"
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
      "Dog's breakfast",
      "Ah shucks"
    ]
  },
  "search": {
    "safe": [
      "我就看看",
      "东张西望",
      "左顾右盼",
      "鼻子真灵",
      "轻手轻脚"
    ],
    "bust": [
      "好奇心喂饱了",
      "Rats",
      "无迹可寻"
    ]
  },
  "bolt": {
    "safe": [
      "一溜烟",
      "溜之大吉"
    ],
    "bust": [
      "急刹车",
      "Came unstuck"
    ]
  },
  "chase": {
    "safe": [
      "别跑啊"
    ],
    "bust": [
      "只剩风声",
      "Turn tail",
      "Came unstuck"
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
      "Play well with others",
      "There and back",
      "Yoink",
      "物尽其用"
    ]
  },
  "run": {
    "safe": [
      "撒欢",
      "爪不点地"
    ],
    "bust": [
      "Dog-tired",
      "Take a nap",
      "Tough break",
      "Doggone",
      "无精打采"
    ]
  },
  "sprint": {
    "safe": [
      "急着回家吃饭！",
      "爪不点地",
      "归心如箭"
    ],
    "bust": [
      "Oof!",
      "No comment"
    ]
  },
  "beg": {
    "safe": [
      "星星眼",
      "Give paw",
      "Pretty please",
      "目不转睛"
    ],
    "gain": [
      "眼神获批",
      "Much obliged",
      "Pretty please",
      "举爪之劳",
      "目不转睛"
    ]
  },
  "chew": {
    "safe": [
      "细嚼慢咽",
      "Chew on that",
      "舔舔嘴"
    ],
    "gain": [
      "加餐了",
      "Good gravy",
      "That's the stuff",
      "Order up",
      "津津有味"
    ],
    "doubled": [
      "Basic math.",
      "Put two and two together",
      "That's the stuff",
      "Order up",
      "津津有味"
    ],
    "zero": [
      "当磨牙了"
    ]
  },
  "gobble": {
    "safe": [
      "啊呜一口",
      "狼吞虎咽",
      "舔舔嘴"
    ],
    "loss": [
      "Compliments to the Chef",
      "On a full stomach",
      "舔舔嘴"
    ]
  },
  "playdead": {
    "safe": [
      "我装的",
      "Play possum",
      "一本正经",
      "雷打不动",
      "四爪朝天"
    ],
    "bust": [
      "穿帮了"
    ],
    "placed": [
      "不动声色",
      "Play it cool",
      "不声不响",
      "一本正经",
      "四爪朝天"
    ],
    "gain": [
      "睡后收入",
      "Beauty sleep",
      "不劳而获",
      "饭来张口"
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
      "Take a nap",
      "足不出门",
      "雷打不动"
    ],
    "gain": [
      "坐享其成",
      "Easy money",
      "足不出门",
      "饭来张口"
    ],
    "zero": [
      "Still Hungry",
      "No joy",
      "足不出门"
    ]
  }
};

  const MOMENTS = {
  "newDog": [
    "Make yourself at home",
    "Aww",
    "Howdy",
    "Henlo",
    "久闻大名",
    "露一鼻子",
    "一见如故"
  ]
};

  const SIGNATURE_POOLS = {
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
  "rewardZero": [
    "闻闻也行"
  ],
  "rareReward": [
    "全是技术"
  ],
  "howl:safe": [
    "呼朋唤友"
  ],
  "dogpile:safe": [
    "狐朋狗友"
  ],
  "dig:bust": [
    "mess is my passion"
  ],
  "beg:gain": [
    "眼神获批"
  ]
};

  const PHRASE_GUARDS = {
  "Every little helps": [
    "netBoneGain"
  ],
  "Here you are": [
    "netBoneGain"
  ],
  "Out of the blue": [
    "rareResult"
  ],
  "Bone dry": [
    "stockUsedUp"
  ],
  "Oh my word": [
    "rareResult"
  ],
  "Well spotted": [
    "positiveFill"
  ],
  "Hard luck": [
    "randomOutcome"
  ],
  "Like a dog with two tails": [
    "netBoneGain"
  ],
  "What do you know!": [
    "rareResult"
  ],
  "Love a duck": [
    "rareResult"
  ],
  "There and back": [
    "oldDieReuse"
  ],
  "A stroke of luck": [
    "rareResult"
  ],
  "A bite to eat": [
    "smallBoneReceipt",
    "netBoneGain"
  ],
  "That's the stuff": [
    "positiveOutcome"
  ],
  "Hold the phone": [
    "rareResult"
  ],
  "Much obliged": [
    "netBoneGain"
  ],
  "Tough break": [
    "randomOutcome"
  ],
  "Breathe easy": [
    "highRiskSafe"
  ],
  "Hey presto": [
    "positiveFill"
  ],
  "Lovely jubbly": [
    "positiveFill"
  ],
  "That's something": [
    "singleBoneNetGain"
  ],
  "Happy days": [
    "positiveOutcome"
  ],
  "Order up": [
    "boneReceipt"
  ],
  "How about that!": [
    "positiveFill"
  ],
  "As luck would have it": [
    "highRiskSafe",
    "positiveFill"
  ],
  "Yippee": [
    "positiveFill"
  ],
  "Neato": [
    "positiveFill"
  ],
  "Sorted": [
    "yardCleared"
  ],
  "Whew": [
    "highRiskSafe"
  ],
  "Tidy": [
    "yardCleared"
  ],
  "Sweet": [
    "netBoneGain"
  ],
  "Yoink": [
    "oldDieReuse"
  ],
  "物尽其用": [
    "oldDieReuse",
    "positiveFill"
  ],
  "一干二净": [
    "yardCleared"
  ],
  "赶巧了": [
    "rareResult"
  ],
  "不够塞牙缝": [
    "singleBoneNetGain"
  ],
  "津津有味": [
    "netBoneGain"
  ],
  "鼻子真灵": [
    "positiveFill"
  ],
  "大吃一惊": [
    "netBoneGain"
  ],
  "一举两得": [
    "positiveFill",
    "yardRelief"
  ],
  "举爪之劳": [
    "netBoneGain"
  ],
  "无迹可寻": [
    "randomOutcome"
  ],
  "饭来张口": [
    "netBoneGain"
  ]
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
  function pick(lines, record, namespace, signatures) {
    if (!Array.isArray(lines) || lines.length === 0) return '';
    const identity = typeof record.id === 'string' || typeof record.id === 'number'
      ? String(record.id)
      : String(record.createdAt || '') + ':' + String(record.sequence || '') + ':' + String(record.kind || '');
    const seed = identity + ':' + namespace;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
    const anchors = Array.isArray(signatures) ? lines.filter(line => signatures.includes(line)) : [];
    const variants = lines.filter(line => !anchors.includes(line));
    // Keep the familiar voice prominent while letting new wording surface.
    if (anchors.length && variants.length) {
      const pool = (hash & 1) === 0 ? anchors : variants;
      return pool[(hash >>> 1) % pool.length];
    }
    return lines[(hash >>> 0) % lines.length];
  }

  function boneDelta(record) {
    const before = object(record.beforeBoard) && record.beforeBoard.bones;
    const after = object(record.afterBoard) && record.afterBoard.bones;
    if (integer(before, 0, Number.MAX_SAFE_INTEGER) && integer(after, 0, Number.MAX_SAFE_INTEGER)) return after - before;
    return integer(record.rewardBones, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER) ? record.rewardBones : null;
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

  function allowedLines(lines, record, facts, details) {
    return lines.filter(line => (PHRASE_GUARDS[line] || []).every(rule => {
      if (rule === 'positiveFill') return record.kind === 'fill' && facts.count > 0;
      if (rule === 'zeroFill') return record.kind === 'fill' && facts.count === 0;
      if (rule === 'positiveOutcome') return (record.kind === 'fill' && facts.count > 0) || details.has('bone-net-gain');
      if (rule === 'randomOutcome') return facts.randomOutcome;
      if (rule === 'boneReceipt') return details.has('bone-income');
      if (rule === 'netBoneGain') return details.has('bone-net-gain');
      if (rule === 'singleBoneNetGain') return details.get('bone-net-gain')?.facts.netBonesAdded === '1';
      if (rule === 'smallBoneReceipt') return facts.gained >= 1 && facts.gained <= 2 && details.has('bone-income');
      if (rule === 'stockUsedUp') return details.has('bone-stock-used-up');
      if (rule === 'yardCleared') return details.has('yard-cleared');
      if (rule === 'yardRelief') return details.has('yard-relief');
      if (rule === 'spreadPlacement') return details.has('pack-placement');
      if (rule === 'focusedPlacement') return details.has('focused-placement');
      if (rule === 'oldDieReuse') return details.has('old-die-reuse');
      if (rule === 'highRiskSafe') return facts.qualified && facts.highRisk && record.kind !== 'bust';
      if (rule === 'rareResult') return facts.rare;
      if (rule === 'twoDogsCompleted') {
        const detail = details.get('multi-dogs-completed');
        return !!detail && detail.facts.dogsMin === 2 && detail.facts.dogsMax === 2;
      }
      return false;
    }));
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
      randomOutcome: probability !== null && probability < 1,
      highRisk: qualified && risk >= 0.5,
      count: integer(record.actualFilled, 0, 24) ? record.actualFilled : null,
      gained: integer(record.rewardBones, 0, Number.MAX_SAFE_INTEGER) ? record.rewardBones : null,
      delta: boneDelta(record)
    };
    const key = headlineKey(record, facts);
    const mode = typeof snapshot.mode === 'string' && Object.prototype.hasOwnProperty.call(ACTIONS, snapshot.mode)
      ? snapshot.mode : null;
    const report = Strategy && typeof Strategy.inspect === 'function' ? Strategy.inspect([record]) : null;
    const details = new Map(report ? report.details.map(item => [item.id, item]) : []);
    // Balance-specific wording needs both the recorded balance and its arithmetic.
    const headlineLines = allowedLines(LINES[key], record, facts, details);
    const headline = pick(headlineLines.length ? headlineLines : SIGNATURE_POOLS[key] || ['留个爪'],
      record, 'headline:' + key, SIGNATURE_POOLS[key]);
    let actionLine = '', selectedActionKey = null;
    if (mode) {
      const action = ACTIONS[mode];
      const requested = actionKey(record, facts, mode, params);
      const selected = Object.prototype.hasOwnProperty.call(action, requested) ? requested : 'safe';
      selectedActionKey = mode + ':' + selected;
      const oldDie = mode === 'dogpile' && selected === 'oldDie';
      const pool = oldDie ? action[selected].concat(action.safe) : action[selected];
      const eligible = allowedLines([...new Set(pool)], record, facts, details);
      const distinct = eligible.filter(line => line !== headline);
      const anchors = SIGNATURE_POOLS[oldDie ? 'dogpile:safe' : selectedActionKey];
      actionLine = pick(distinct.length ? distinct : eligible, record, 'action:' + selectedActionKey, anchors);
    }
    return { headline, actionLine, resultKey: key, actionKey: selectedActionKey };
  }

  function forMoment(kind, identity) {
    if (kind === 'scored' || kind === 'scoredMany') {
      return pick(LINES[kind], {id:identity}, 'headline:' + kind, SIGNATURE_POOLS[kind]);
    }
    return Object.prototype.hasOwnProperty.call(MOMENTS, kind)
      ? pick(MOMENTS[kind], {id:identity}, 'moment:' + kind) : '';
  }
  return Object.freeze({ forRecord, forMoment });
}));
