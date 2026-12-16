// Each lineup has 24 independently editable contact formations. Keep the
// original practice board keys so existing coaches retain all their saves.
window.RR = window.RR || {};
RR.rotationsSetups = (function () {
  "use strict";
  const model = RR.rotations;
  const slot = (r, serving, libero) => r + (serving ? "s" : "r") + (libero ? "l" : "n");
  const legacy = (r, serving, libero) =>
    "rallyready.rotations.v1." + r + (serving ? ".serve" : ".receive") + (libero ? ".libero" : ".six");
  const points = f => Object.fromEntries(f.players.map(p => [p.role, p.steps[1].slice()]));
  const situations = [];
  for (let r = 1; r <= 6; r++) for (const serving of [false, true]) for (const libero of [false, true]) {
    situations.push([r, serving, libero]);
  }

  function apply(r, serving, libero, positions, editing = false) {
    if (!positions || typeof positions !== "object") return null;
    const f = model.formation(r, serving, libero);
    for (const p of f.players) {
      const xy = positions[p.role];
      const depth = serving && p.zone === 1 ? 10.5 : 9;
      if (!Array.isArray(xy) || xy.length !== 2 || !xy.every(Number.isFinite) ||
          xy[0] < 0 || xy[0] > 9 || xy[1] < 0 || xy[1] > depth) return null;
      p.adjusted = xy.some((v, i) => v !== p.steps[1][i]);
      p.steps[1] = xy.slice();
    }
    // A draft may still contain a fault. Never play it until it passes.
    if (!editing && !RR.rotationsPractice.validate(f, serving, false).ok) return null;
    f.custom = f.players.some(p => p.adjusted);
    for (const p of f.players) p.custom = f.custom;
    f.passers.sort((a,b) => a.steps[1][0] - b.steps[1][0]);
    return f;
  }

  function view(data) {
    if (!data) return null;
    const {r, serving, libero, phase, track, paths, showZones} = data;
    if (!Number.isInteger(r) || r < 1 || r > 6 || ![0,1,2].includes(phase) ||
        !model.order.includes(track) || ![serving, libero, paths, showZones].every(v => typeof v === "boolean")) return null;
    return {r, serving, libero, phase, track, paths, showZones};
  }
  function initial(start) {
    const {r, serving, libero} = start || {r:1, serving:false, libero:false};
    return {r, serving, libero, phase:start ? 1 : 0, paths:true, showZones:true,
      track:serving ? model.lineup(r)[1] : "S"};
  }
  function read(id) {
    try { return JSON.parse(window.localStorage.getItem(id)); } catch { return null; }
  }
  function write(id, value) {
    try {
      if (value === null) window.localStorage.removeItem(id);
      else window.localStorage.setItem(id, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  function forLineup(item, commit) {
    const prefix = "rallyready.rotations.board.v1." + (item ? "lineup." + item.id : "practice");
    const draftKey = (...args) => prefix + ".draft." + slot(...args);
    const saved = (...args) => item ? item.slots[slot(...args)] : read(legacy(...args));
    const load = (...args) => apply(...args, saved(...args)) || model.formation(...args);
    const clearDraft = (...args) => write(draftKey(...args), null);
    function save(r, serving, libero, f) {
      const args = [r, serving, libero];
      const positions = points(f);
      const checked = apply(...args, positions);
      if (!checked) return false;
      if (item) {
        const slots = {...item.slots};
        if (checked.custom) slots[slot(...args)] = positions;
        else delete slots[slot(...args)];
        if (!commit || !commit({slots})) return false;
      } else if (!write(legacy(...args), checked.custom ? positions : null)) return false;
      clearDraft(...args);
      return true;
    }
    function writeDraft(r, serving, libero, f, role) {
      const args = [r, serving, libero];
      const positions = points(f);
      if (!model.order.includes(role) || !apply(...args, positions, true)) return false;
      const base = JSON.stringify(points(load(...args)));
      if (base === JSON.stringify(positions)) return clearDraft(...args);
      return write(draftKey(...args), {base, positions, role});
    }
    function readDraft(...args) {
      if (item && !item.id) return null;
      const data = read(draftKey(...args));
      // A different save or backup restore supersedes the old work in progress.
      if (!data || !model.order.includes(data.role) || data.base !== JSON.stringify(points(load(...args)))) return null;
      const f = apply(...args, data.positions, true);
      return f ? {f, role:data.role} : null;
    }
    function list() {
      const result = [];
      for (const args of situations) {
        const [r, serving, libero] = args;
        const f = apply(...args, saved(...args));
        const draft = !!readDraft(...args);
        if (f?.custom || draft) result.push({r, serving, libero, draft, positions:f?.custom ? points(f) : null});
      }
      return result;
    }
    function snapshot() {
      const slots = {};
      for (const {r, serving, libero, positions} of list()) {
        if (positions) slots[slot(r, serving, libero)] = positions;
      }
      return slots;
    }
    function remember(data) {
      const clean = view(data);
      return !!clean && write(prefix + ".view", clean);
    }
    function restore() {
      const last = view(read(prefix + ".view"));
      if (last) return last;
      if (item) return initial(item.start);
      const existing = list();
      return initial(existing.length === 1 ? existing[0] : null);
    }
    function forget() {
      write(prefix + ".view", null);
      situations.forEach(args => clearDraft(...args));
    }
    return {load, save, readDraft, writeDraft, clearDraft, list, snapshot, remember, restore, forget};
  }
  return {...forLineup(), forLineup, initial, slot};
})();
