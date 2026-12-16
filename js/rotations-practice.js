// Check the coach's edited service-contact positions without changing the
// formation. Keep lineup roles for highlighting and use court labels in cues.
window.RR = window.RR || {};
RR.rotationsPractice = (function () {
  "use strict";

  function validate(f, serving, ro) {
    const model = RR.rotations;
    const checks = model.alignment(f, serving);
    const t = (en, rom) => ro ? rom : en;
    const issues = [];

    // On-court feet can touch the boundary. The server must clear the end
    // line and stay within the same width as the court (USAV 7.4, 12.4.3).
    function boundary(p, server) {
      const { left, right, toe, heel } = model.footprints(p);
      const move = [];
      if (left < 0) move.push(t("right", "spre dreapta"));
      if (right > 9) move.push(t("left", "spre stânga"));
      if (server) {
        if (toe <= 9) move.push(t("behind the end line", "în spatele liniei de fund"));
      } else {
        if (toe < 0) move.push(t("back from the net", "înapoi de la fileu"));
        if (heel > 9) move.push(t("toward the net", "spre fileu"));
      }
      if (move.length) {
        const direction = move.join(t(" and ", " și "));
        issues.push({ roles: [p.role], text: t(
          "Move " + p.label + " " + direction + ".",
          "Mută " + p.label + " " + direction + "."
        ) });
      }
    }

    for (const p of f.players) {
      if (!serving || p.zone !== 1) boundary(p, false);
    }
    for (const { first, second, axis, ok } of checks) {
      if (ok) continue;
      if (axis === "serve") {
        boundary(first, true);
        continue;
      }
      const a = first.label, b = second.label;
      const text = axis === "toe" ?
        t("Keep " + a + " closer to the net than " + b + ".",
          "Ține " + a + " mai aproape de fileu decât " + b + ".") :
        axis === "left" ?
          t("Move " + a + " to the left of " + b + ".", "Mută " + a + " la stânga lui " + b + ".") :
          t("Move " + b + " to the right of " + a + ".", "Mută " + b + " la dreapta lui " + a + ".");
      issues.push({ roles: [first.role, second.role], text });
    }

    // A crowded pair can still be legally positioned. Keep these optional
    // coaching notes separate from the verdict and the comparison count.
    const ok = !issues.length;
    f.players.forEach((p, i) => {
      const [x, y] = p.steps[1];
      for (let j = i + 1; j < f.players.length; j++) {
        const q = f.players[j];
        const [u, v] = q.steps[1];
        if (Math.hypot(x - u, y - v) < .85 - 1e-9) {
          issues.push({ roles: [p.role, q.role], spacing: true, text: t(
            "Spacing tip · Leave more room between " + p.label + " and " + q.label + ".",
            "Sfat · Lasă mai mult spațiu între " + p.label + " și " + q.label + "."
          ) });
        }
      }
    });
    return { ok, issues, count: checks.length };
  }

  // Show all permitted anchor points for one player while neighbours hold
  // still. Equal parallel stances let us compare the centres. Strict edges
  // must clear the neighbour by at least one tick on this 5 cm practice grid.
  const scale = 20;
  function placement(f, p, serving) {
    const model = RR.rotations;
    const feet = model.footprints({steps:[null, [0, 0]]});
    const server = serving && p.zone === 1;
    const after = x => (Math.floor(x * scale + 1e-8) + 1) / scale;
    const before = x => -after(-x);
    let left = -feet.left, right = 9 - feet.right;
    let top = server ? after(9 - feet.toe) : after(-feet.toe);
    let bottom = server ? 10.5 : before(9 - feet.heel);
    for (const [side, z] of model.neighbours(p.zone, serving)) {
      const [x, y] = f.by(z).steps[1];
      if (side === "left") right = Math.min(right, before(x));
      if (side === "right") left = Math.max(left, after(x));
      if (side === "ahead") bottom = Math.min(bottom, before(y));
      if (side === "behind") top = Math.max(top, after(y));
    }
    return {left, right, top, bottom};
  }

  return { validate, placement, scale };
})();
