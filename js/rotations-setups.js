// One local practice setup per rotation, situation and libero choice.
// Store just the six contact coordinates. Never change the teaching examples,
// the quiz or the players' rotational and front/back row assignments.
window.RR = window.RR || {};
RR.rotationsSetups = (function () {
  "use strict";
  const key = (r, serving, libero) =>
    "rallyready.rotations.v1." + r + (serving ? ".serve" : ".receive") + (libero ? ".libero" : ".six");

  function apply(r, serving, libero, positions) {
    if (!positions || typeof positions !== "object") return null;
    const f = RR.rotations.formation(r, serving, libero);
    for (const p of f.players) {
      const xy = positions[p.role];
      if (!Array.isArray(xy) || xy.length !== 2 || !xy.every(Number.isFinite) || xy[1] > 10.5) return null;
      p.adjusted = xy.some((v, i) => v !== p.steps[1][i]);
      p.steps[1] = xy.slice();
    }
    if (!RR.rotationsPractice.validate(f, serving, false).ok) return null;
    f.custom = f.players.some(p => p.adjusted);
    for (const p of f.players) p.custom = f.custom;
    f.passers.sort((a,b) => a.steps[1][0] - b.steps[1][0]);
    return f;
  }

  function load(r, serving, libero) {
    try {
      const raw = window.localStorage.getItem(key(r, serving, libero));
      const saved = raw && apply(r, serving, libero, JSON.parse(raw));
      if (saved && saved.custom) return saved;
    } catch {
      // A blocked store or corrupt entry must not prevent opening the lesson.
    }
    return RR.rotations.formation(r, serving, libero);
  }

  function save(r, serving, libero, f) {
    try {
      const positions = Object.fromEntries(f.players.map(p => [p.role, p.steps[1]]));
      const checked = apply(r, serving, libero, positions);
      if (!checked) return false;
      const id = key(r, serving, libero);
      if (checked.custom) window.localStorage.setItem(id, JSON.stringify(positions));
      else window.localStorage.removeItem(id);
      return true;
    } catch {
      return false;
    }
  }
  return { load, save };
})();
