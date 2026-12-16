// Indoor 5–1 example. Zones describe service order and row eligibility for
// the whole rally. Coordinates are separate, in metres from the left and net.
window.RR = window.RR || {};
RR.rotations = (function () {
  "use strict";

  const order = ["S", "OH1", "MB1", "OPP", "OH2", "MB2"];
  const zones = [4, 3, 2, 5, 6, 1];
  const front = z => z >= 2 && z <= 4;
  const next = r => r % 6 + 1;

  function lineup(r) {
    const result = {};
    for (let z = 1; z <= 6; z++) result[z] = order[(z + r - 2) % 6];
    return result;
  }

  // Arrays below use the same reading order as the court, 432 / 561.
  // These are teaching choices, not mandatory formations. Leave visible
  // gaps between neighbours, even for the shortened setter releases.
  const base = [[1.5, 1.5], [4.5, 1.5], [7.5, 1.5],
                [1.5, 6], [4.5, 6], [7.5, 6]];
  // The zone 1 player can serve anywhere across the service zone. Serve
  // nearer the defender's base, and keep the other five in order.
  const serve = [
    [[2.7, 1], [4.5, 2.1], [6.3, 2.9], [2.1, 6.4], [3.95, 5], [7.3, 10.15]],
    [[1.5, 1.15], [5.3, 1.15], [7.3, 2.2], [1.8, 5.2], [7.1, 5.2], [4.55, 10.15]],
    [[1.7, 2.15], [3.7, 1.15], [7.4, 1.15], [5.25, 5.05], [7.2, 6.85], [1.7, 10.15]]
  ];
  const receive = [
    // R1. OH1 drops on the right. S must stay behind her.
    [[1.35, 1.3], [4.15, 1.3], [6.65, 5.25], [1.55, 5.4], [4.35, 6.25], [8.1, 7.35]],
    // R2. S tucks behind OPP, still between the other two backs.
    [[1.25, 5], [5.65, 1.05], [7.85, 1.95], [4.05, 6.35], [5.45, 3.45], [7.4, 5.6]],
    // R3. S short left, behind MB2. OH2 passes from front middle.
    [[1.2, 1.2], [2.15, 5.3], [7.55, 1.2], [3.2, 3.05], [4.9, 6.3], [7.6, 5.45]],
    // R4. Stack the front row on the left. OH2 can pass the left lane and
    // attack there without a long trip across the court after passing.
    [[.95, 1.05], [1.95, 3.27], [2.65, 5.55], [4.8, 6.4], [6.95, 5.4], [8.05, 7.5]],
    // R5. S is now front middle, OPP tucks behind S.
    [[1.3, 5.05], [5, 1.15], [7.55, 1.25], [4, 6.35], [5.9, 3.45], [7.5, 5.6]],
    // R6. OH1 pulls back between MB1 and S. OPP stays left of OH2.
    [[1.25, 1.25], [2.25, 5.25], [6.6, 1.2], [3.25, 3.1], [4.95, 6.4], [7.6, 5.5]]
  ];

  function destination(role, zone, r, serving) {
    if (!serving && role === "S") return [5.95, 1.05];
    if (!front(zone)) {
      if (role.startsWith("MB")) return serving ? [1.6, 5.15] : [2, 5.65];
      if (role.startsWith("OH")) return serving ? [4.5, 7.35] : [4.65, 6.8];
      return [7.4, 5.3];
    }
    if (role.startsWith("MB")) return serving ? [4.5, 1.1] : [3.65, 2.15];
    // In R1 keep both pins on their current sides for the first swing.
    const left = !serving && r === 1 ? role === "OPP" : role.startsWith("OH");
    return serving ? [left ? 1.55 : 7.45, 1.1] : [left ? 1.1 : 7.95, 3.2];
  }

  function formation(r, serving, libero) {
    const byZone = lineup(r);
    // USAV 19.3.1.3b. Use the libero's single service-order position
    // for MB2 (R6). Keep the MB2 slot for rotation and saved coordinates.
    const serverFor = role => libero && role === "MB2" ? "L" : role;
    const players = zones.map((zone, i) => {
      const role = byZone[zone];
      const middle = role.startsWith("MB");
      const replaced = libero && middle && !front(zone) &&
        (!serving || zone !== 1 || serverFor(role) === "L");
      const spot = serving ? serve[(r - 1) % 3][i] : receive[r - 1][i];
      return {
        role, zone, label: replaced ? "L" : role, front: front(zone),
        passes: !serving && (role.startsWith("OH") || (middle && !front(zone))),
        steps: [base[i], spot, destination(role, zone, r, serving)]
      };
    });
    const setter = players.find(p => p.role === "S");
    const by = zone => players.find(p => p.zone === zone);
    const hitters = players.filter(p => p.front && p !== setter);
    const passers = players.filter(p => p.passes).sort((a, b) => a.steps[1][0] - b.steps[1][0]);
    return { players, setter, by, hitters, passers, server: serverFor(byZone[1]), nextServer: serverFor(byZone[2]) };
  }

  // The server is exempt from USAV relative position comparisons. Spell
  // out only the neighbours relevant to a given player (never diagonals).
  const pairs = [[4, 3, "left", "right"], [3, 2, "left", "right"],
    [5, 6, "left", "right"], [6, 1, "left", "right"],
    [4, 5, "ahead", "behind"], [3, 6, "ahead", "behind"], [2, 1, "ahead", "behind"]];
  function neighbours(z, serving) {
    const result = [];
    for (const [a, b, first, second] of pairs) {
      if (serving && b === 1) continue;
      if (z === a) result.push([first, b]);
      if (z === b) result.push([second, a]);
    }
    return result;
  }

  // USAV 7.4.3. Model an equal, square stance so the two left/right
  // comparisons use the feet nearest the SAME sideline, never a torso or
  // the gap between two players. The stance is an example, not a minimum.
  function footprints(p) {
    const [x, y] = p.steps[1];
    return { left: x - .4, right: x + .4, toe: y - .13, heel: y + .13 };
  }
  function alignment(f, serving) {
    const checks = pairs.filter(([, b]) => !(serving && b === 1)).map(([a, b, side]) => {
      const first = f.by(a), second = f.by(b);
      const axis = side === "ahead" ? "toe" : a === 4 || a === 5 ? "left" : "right";
      const gap = footprints(second)[axis] - footprints(first)[axis];
      return { first, second, axis, gap, ok:gap > 0 };
    });
    if (serving) {
      const server = f.by(1), feet = footprints(server);
      checks.push({ first:server, axis:"serve", gap:feet.toe - 9,
        ok:feet.toe > 9 && feet.left >= 0 && feet.right <= 9 });
    }
    return checks;
  }

  // Quadratic control points (not waypoints). They keep athletes in separate
  // lanes when swapping sides. The serving pattern repeats every three turns.
  const releases = [
    { OH2:[3,8.7], MB2:[2.9,4.8], S:[9.1,.8], OH1:[6.2,4.6] },
    { OPP:[8,.1], MB1:[5.85,5.4], S:[4.6,.6] },
    { MB1:[5.4,4] },
    { S:[3.6,.25], MB1:[5,3.65], MB2:[3.2,3.25] },
    { MB2:[6,3.9], OPP:[5.7,5.15], OH2:[7.5,7.8] },
    { MB2:[5,5.6], OPP:[6.5,2.5], OH2:[4.5,8.2] }
  ];
  const defense = [
    { 4:[5,-.1], 3:[4.5,3], 2:[4.1,6] },
    { 3:[7,.5], 2:[6,3.9] },
    { 4:[3,3.9], 3:[2,.5] }
  ];
  function via(p, r, serving, step) {
    // The example's bends are specific to its original spacing. A moved
    // player takes a direct route through her new contact point.
    if (p.adjusted) return null;
    if (step === 0) {
      if (serving) return p.zone === 1 && r % 3 === 0 ? [7.5,11] : null;
      if (r % 3) return null;
      return p.zone === 5 ? [.25,3.4] : p.zone === 3 ? [4.7,5] : null;
    }
    return serving ? defense[(r - 1) % 3][p.zone] : releases[r - 1][p.role];
  }
  function point(from, to, control, amount) {
    return from.map((v, i) => control ?
      (1 - amount) ** 2 * v + 2 * (1 - amount) * amount * control[i] + amount ** 2 * to[i] :
      v + (to[i] - v) * amount);
  }

  // A teaching pause represents the pass. The setter releases on service
  // contact. Passers hold their lanes before moving to approach or cover.
  const passMoment = .25;
  function positionAt(p, r, serving, step, progress) {
    const wait = step === 1 && !serving && p.passes ? passMoment : 0;
    const t = Math.max(0, progress - wait) / (1 - wait);
    return point(p.steps[step], p.steps[step+1], via(p, r, serving, step), t);
  }

  return { order, zones, front, lineup, next, formation, neighbours, footprints, alignment, via, point, positionAt, passMoment };
})();
