// One R1–R6 set per board. Each rotation remembers which court to open.
// Retain saved alternatives so changing situation never destroys a formation.
window.RR = window.RR || {};
RR.rotationsSetups = (function () {
  "use strict";
  const model = RR.rotations;
  const slot = (r, serving, libero) => r + (serving ? "s" : "r") + (libero ? "l" : "n");
  const situation = key => ({r:Number(key[0]), serving:key[1] === "s", libero:key[2] === "l"});
  const rounds = [1,2,3,4,5,6];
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
    const data = () => item || read(prefix + ".set");
    const hasSet = () => !!data()?.preferred;
    // Older practice boards used one key per situation. After the first
    // successful set save, missing entries mean resets, never legacy values.
    const saved = (...args) => {
      const set = data();
      return set ? set.slots?.[slot(...args)] : read(legacy(...args));
    };
    const load = (...args) => apply(...args, saved(...args)) || model.formation(...args);
    // A libero occupies the same lineup slot. Reuse the court when only
    // the badge changes, while honouring distinct older saves on either side.
    function court(r, serving, libero) {
      return apply(r, serving, libero, saved(r, serving, libero)) ||
        apply(r, serving, libero, saved(r, serving, !libero)) || model.formation(r, serving, libero);
    }
    const clearDraft = (...args) => write(draftKey(...args), null);
    function writeDraft(r, serving, libero, f, role) {
      const args = [r, serving, libero];
      const positions = points(f);
      if (!model.order.includes(role) || !apply(...args, positions, true)) return false;
      const base = JSON.stringify(points(court(...args)));
      if (base === JSON.stringify(positions)) return clearDraft(...args);
      return write(draftKey(...args), {base, positions, role});
    }
    function readDraft(...args) {
      if (item && !item.id) return null;
      const data = read(draftKey(...args));
      // A different save or backup restore supersedes the old work in progress.
      if (!data || !model.order.includes(data.role) || data.base !== JSON.stringify(points(court(...args)))) return null;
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
      const set = data();
      for (const args of situations) {
        const key = slot(...args);
        const f = apply(...args, set ? set.slots?.[key] : read(legacy(...args)));
        if (f?.custom) slots[key] = points(f);
      }
      return slots;
    }
    function guides() {
      const stored = item ? item.guides : read(prefix + ".guides");
      return Object.fromEntries(rounds.filter(r => model.order.includes(stored?.[r])).map(r => [r, stored[r]]));
    }
    function setGuides(value) {
      return item ? !!commit && commit({guides:{...value}}) : write(prefix + ".guides", value);
    }
    // Resolve older saves once per rotation. Use their actual saved court
    // even when the current tab has a different libero or serve setting.
    function bundle(fallback, choices = {}) {
      const slots = snapshot();
      const savedChoices = data()?.preferred;
      const preferred = {};
      for (const r of rounds) {
        const key = choices[r] || savedChoices?.[r];
        const mode = item?.start?.r === r ? item.start : fallback;
        const requested = slot(r, mode.serving, mode.libero);
        preferred[r] = typeof key === "string" && /^[1-6][sr][ln]$/.test(key) && +key[0] === r ? key :
          slots[requested] ? requested : Object.keys(slots).find(s => +s[0] === r) || requested;
        // Freeze unchanged courts too, so a future change to a teaching
        // example cannot move a player in an already shared set.
        if (!slots[preferred[r]]) {
          const {serving, libero} = situation(preferred[r]);
          slots[preferred[r]] = points(court(r, serving, libero));
        }
      }
      return {slots, preferred, guides:guides()};
    }
    function boards(set) {
      return rounds.map(r => {
        const key = set.preferred[r];
        const choice = situation(key);
        const args = [r, choice.serving, choice.libero];
        const f = apply(...args, set.slots[key]) || model.formation(...args);
        return {...choice, f, track:set.guides[r]};
      });
    }
    function saveAll(changes, fallback, choices = {}) {
      const edited = {};
      for (const {r, serving, libero} of changes) edited[r] = slot(r, serving, libero);
      const set = bundle(fallback, {...edited, ...choices});
      for (const {r, serving, libero, f} of changes) {
        const args = [r, serving, libero];
        const positions = points(f);
        const checked = apply(...args, positions);
        if (!checked) return false;
        const key = slot(...args);
        if (checked.custom || set.preferred[r] === key) set.slots[key] = positions;
        else delete set.slots[key];
      }
      // A single write is important here. Keep every draft if any position
      // is invalid, storage is full, or a named lineup changed in another tab.
      const patch = {slots:set.slots, preferred:set.preferred};
      if (item?.start) patch.start = situation(set.preferred[item.start.r]);
      if (item ? !commit || !commit(patch) : !write(prefix + ".set", patch)) return false;
      for (const {r, serving, libero} of changes) clearDraft(r, serving, libero);
      return true;
    }
    function save(r, serving, libero, f) {
      return saveAll([{r, serving, libero, f}], {serving, libero});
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
      const first = data()?.preferred?.[1];
      return initial(first && /^1[sr][ln]$/.test(first) ? situation(first) : existing.length === 1 ? existing[0] : null);
    }
    function forget() {
      write(prefix + ".view", null);
      situations.forEach(args => clearDraft(...args));
    }
    return {load, court, save, saveAll, readDraft, writeDraft, clearDraft, list, snapshot,
      bundle, boards, hasSet, guides, setGuides, remember, restore, forget};
  }
  return {...forLineup(), forLineup, initial, slot, situation};
})();
