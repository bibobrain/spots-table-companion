/* Full table snapshots: undo and redo restore the same action, never replay it. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipHistory = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const clone = value => {
    if (typeof structuredClone === 'function') return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  };

  function create({ limit = 100, groupWindow = 900 } = {}) {
    if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isFinite(groupWindow) || groupWindow < 0) throw new Error('History limits must be positive.');
    const past = [], future = [];
    let lastGroup = null;

    function remember(snapshot, label = '', group = '', now = Date.now()) {
      // Clone before changing history so a rejected snapshot leaves it intact.
      const saved = clone(snapshot);
      const coalesce = group && !future.length && lastGroup && lastGroup.key === group &&
        now >= lastGroup.at && now <= lastGroup.until;
      if (!coalesce) {
        past.push({ label: String(label), snapshot: saved });
        if (past.length > limit) past.shift();
      }
      future.length = 0;
      lastGroup = group ? { key: group, at: now, until: now + groupWindow } : null;
    }

    function move(from, to, current) {
      if (!from.length) return null;
      const saved = clone(current), entry = from[from.length - 1];
      const restored = clone(entry.snapshot);
      from.pop(); to.push({ label: entry.label, snapshot: saved });
      lastGroup = null;
      return { label: entry.label, snapshot: restored };
    }

    return Object.freeze({
      remember,
      undo: current => move(past, future, current),
      redo: current => move(future, past, current),
      clear() { past.length = 0; future.length = 0; lastGroup = null; },
      breakGroup() { lastGroup = null; },
      get canUndo() { return past.length > 0; },
      get canRedo() { return future.length > 0; },
      get undoCount() { return past.length; },
      get redoCount() { return future.length; },
      get undoLabel() { return past.at(-1)?.label || ''; },
      get redoLabel() { return future.at(-1)?.label || ''; },
    });
  }

  return Object.freeze({ create });
}));
