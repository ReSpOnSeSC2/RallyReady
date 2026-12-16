// Run with node scripts/verify-rotations.js. Exercise the actual 5–1 model
// and coaching copy without a browser or a team in local storage.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const context = vm.createContext({});
context.window = context;
for (const file of ["i18n", "i18n-ui", "i18n-positions", "rotations", "rotations-practice", "positions-data",
  "positions", "diagram-images", "rotations-reasons", "rotations-guide", "extras-build", "extras-data-5"]) {
  const filename = path.join(root, "js", file + ".js");
  vm.runInContext(fs.readFileSync(filename, "utf8"), context, { filename });
}
const { RR } = context;
const model = RR.rotations;
const en = RR.rotationsGuide(false);
const ro = RR.rotationsGuide(true);

// Independent fixtures in court reading order, facing the net. These fix the
// lesson's chosen six, not a requirement that every team begin with S in 1.
const zones = [4, 3, 2, 5, 6, 1];
const rotations = [
  ["OPP", "MB1", "OH1", "OH2", "MB2", "S"],
  ["OH2", "OPP", "MB1", "MB2", "S", "OH1"],
  ["MB2", "OH2", "OPP", "S", "OH1", "MB1"],
  ["S", "MB2", "OH2", "OH1", "MB1", "OPP"],
  ["OH1", "S", "MB2", "MB1", "OPP", "OH2"],
  ["MB1", "OH1", "S", "OPP", "OH2", "MB2"]
];
const setterZones = [1, 6, 5, 4, 3, 2];
assert.deepEqual(Array.from(model.zones), zones);
assert.deepEqual(Array.from(model.order), rotations.map(row => row[5]));

// USAV indoor 7.4. The server is excluded from comparisons. Nobody checks a
// diagonal. The guide must refer to the actual player at each neighbouring spot.
const checks = {
  1: [["right", 6], ["behind", 2]],
  2: [["right", 3], ["ahead", 1]],
  3: [["right", 4], ["left", 2], ["ahead", 6]],
  4: [["left", 3], ["ahead", 5]],
  5: [["left", 6], ["behind", 4]],
  6: [["right", 5], ["left", 1], ["behind", 3]]
};
const codes = text => text.match(/\b(?:OH[12]|MB[12]|S|L|OPP)\b/g) || [];
const labels = players => Array.from(players, p => p.label);
const leftToRight = phase => (a, b) => a.steps[phase][0] - b.steps[phase][0];

function translated(english, romanian, label) {
  for (const text of [english, romanian]) {
    assert.ok(typeof text === "string" && text.trim(), label);
    assert.doesNotMatch(text, /undefined|null|NaN|\[object Object\]/, label);
  }
  assert.notEqual(english, romanian, label);
  assert.deepEqual(codes(english).sort(), codes(romanian).sort(), label + " role references");
}

// Only the teaching lineup uses a grid. Players can stack at contact and
// change lanes after the serve without changing their row eligibility.
function checkGrid(zone, x, y, label) {
  const i = zones.indexOf(zone);
  assert.equal(Math.floor(x / 3), i % 3, label + " lineup column");
  assert.equal(y < 3, i < 3, label + " lineup row");
}

function checkPlayer(f, p, serving, label) {
  const comparisons = checks[p.zone].filter(([, z]) => !serving || (p.zone !== 1 && z !== 1));
  const asKeys = pairs => Array.from(pairs, pair => pair.join(" ")).sort();
  assert.deepEqual(asKeys(model.neighbours(p.zone, serving)), asKeys(comparisons), label + " checks");
  for (const [direction, zone] of comparisons) {
    const [x, y] = p.steps[1];
    const [otherX, otherY] = f.by(zone).steps[1];
    const valid = { left: x < otherX, right: x > otherX, ahead: y < otherY, behind: y > otherY };
    assert.ok(valid[direction], label + " must be " + direction + " of zone " + zone + " at contact");
  }
  const neighbours = comparisons.map(([, z]) => f.by(z).label).sort();
  const cue = en.relative(p, f, serving);
  translated(cue, ro.relative(p, f, serving), label + " overlap cue");
  assert.deepEqual(codes(cue).sort(), neighbours, label + " displayed neighbours");
  assert.equal(p.steps.length, 3, label + " phases");
  checkGrid(p.zone, ...p.steps[0], label);
  p.steps.forEach(([x, y], phase) => {
    const server = serving && phase === 1 && p.zone === 1;
    assert.ok(Number.isFinite(x) && x > 0 && x < 9, label + " sideline bounds");
    assert.ok(Number.isFinite(y) && (server ? y > 9 : y > 0 && y < 9), label + " net and end line");
  });
}

function checkBreakdown(f, r, serving, label) {
  const a = en.breakdown(f, r, serving);
  const b = ro.breakdown(f, r, serving);
  translated(a.title, b.title, label + " formation name");
  translated(a.insight, b.insight, label + " formation explanation");
  const active = labels(f.players);
  const onCourt = text => codes(text).every(code => active.includes(code));
  assert.ok(onCourt(a.title) && onCourt(a.insight), label + " active formation");
  for (const data of [a, b]) {
    assert.equal(data.total, serving ? 5 : 7, label + " overlap count");
    assert.equal(data.passed, data.total, label + " passed comparisons");
    assert.equal(data.serverOK, serving ? true : undefined, label + " separate service check");
    assert.deepEqual(Array.from(data.rows, row => row.p.zone), zones, label + " six zone rows");
    assert.equal(new Set(data.rows.map(row => row.why)).size, 6, label + " distinct reasons");
  }
  for (const [i, { p, rule, why }] of a.rows.entries()) {
    const tag = label + " " + p.label;
    assert.equal(p, f.players[i], tag + " player");
    assert.equal(rule, en.relative(p, f, serving), tag + " same rule as the player dialog");
    translated(rule, b.rows[i].rule, tag + " rule");
    translated(why, b.rows[i].why, tag + " reason");
    assert.ok(codes(why).includes(p.label) && onCourt(why), tag + " active players in reason");
    const at = z => f.by(z).label;
    if (serving && p.zone === 1) {
      assert.match(rule, /behind the end line/);
      continue;
    }
    const expected = {
      4: "left of " + at(3) + ", in front of " + at(5),
      3: "between " + at(4) + " and " + at(2) + ", in front of " + at(6),
      2: "right of " + at(3) + (serving ? "" : ", in front of " + at(1)),
      5: "left of " + at(6) + ", behind " + at(4),
      6: (serving ? "right of " + at(5) : "between " + at(5) + " and " + at(1)) + ", behind " + at(3),
      1: "right of " + at(6) + ", behind " + at(2)
    };
    assert.equal(rule, "Stay " + expected[p.zone] + ".", tag + " required positioning");
  }
}

// Sweep both axes separately at every 5 cm tick. Every order or boundary
// comparison involves just one axis, so these also test every rectangle edge.
function checkPlacement(f, p, serving, label) {
  const {left, right, top, bottom} = RR.rotationsPractice.placement(f, p, serving);
  const [x, y] = p.steps[1];
  assert.ok(x >= left && x <= right && y >= top && y <= bottom, label + " sample outside shaded area");
  const original = p.steps[1];
  function compare(u, v) {
    p.steps[1] = [u, v];
    const answer = RR.rotationsPractice.validate(f, serving, false);
    assert.equal(answer.ok, u >= left && u <= right && v >= top && v <= bottom,
      label + " practice shading at " + u + ", " + v);
  }
  for (let i = 0; i <= 180; i++) compare(i / 20, y);
  for (let i = 0; i <= (serving && p.zone === 1 ? 210 : 180); i++) compare(x, i / 20);
  p.steps[1] = original;
}

function checkLesson(f, r, phase, serving, label) {
  const a = en.lesson(f, r, phase, serving);
  const b = ro.lesson(f, r, phase, serving);
  for (const field of ["heading", "body", "cue"]) translated(a[field], b[field], label + " " + field);
  assert.equal(a.image, b.image, label + " photo");
  assert.ok(fs.existsSync(path.join(root, "images", "rotations", a.image + ".webp")), label + " missing photo");
  assert.equal(a.facts.length, 2, label + " fact count");
  assert.equal(b.facts.length, 2, label + " Romanian fact count");
  for (let i = 0; i < 2; i++) {
    translated(a.facts[i][0], b.facts[i][0], label + " fact heading");
    assert.deepEqual(codes(a.facts[i][1]), codes(b.facts[i][1]), label + " bilingual player list");
  }
  const facts = Array.from(a.facts, pair => codes(pair[1]));
  if (phase === 0) {
    assert.match(a.heading, new RegExp(f.setter.zone + "$"), label + " setter zone");
    assert.match(b.heading, new RegExp(f.setter.zone + "$"), label + " Romanian setter zone");
    assert.deepEqual(facts, [labels(f.hitters), [f.server]], label + " hitters and server");
    assert.deepEqual(codes(a.cue), [f.nextServer], label + " next server after side-out");
  } else if (phase === 1 && serving) {
    assert.deepEqual(codes(a.heading), [f.server], label + " serving player");
    assert.deepEqual(facts, [labels(f.players.slice(0, 3)), labels(f.players.slice(3, 5))], label + " five on court");
    assert.deepEqual(codes(a.cue), [f.server], label + " same server after scoring");
    for (const cue of [a.cue, b.cue]) assert.ok(cue.includes("R" + r), label + " keep order after losing serve");
  } else if (phase === 1) {
    assert.deepEqual(facts, [labels(f.passers), ["S"]], label + " passing lanes and second ball");
  } else if (serving) {
    const front = f.players.filter(p => p.front).sort(leftToRight(2));
    const back = f.players.filter(p => !p.front).sort(leftToRight(2));
    assert.deepEqual(facts, [labels(front), labels(back)], label + " blocking and digging lanes");
    assert.ok(front.every(p => p.steps[2][1] < 3) && back.every(p => p.steps[2][1] > 3), label + " defensive base");
  } else {
    assert.deepEqual(facts[0], labels(f.hitters.slice().sort(leftToRight(2))), label + " attack lanes");
    translated(a.facts[1][1], b.facts[1][1], label + " target");
    const [x, y] = f.setter.steps[2];
    assert.ok(x > 4.5 && y < 3, label + " setter reaches right of center near the net");
    if (r === 1) assert.deepEqual(facts[0], ["OPP", "MB1", "OH1"], "R1 pins stay on their sides for first swing");
  }
}

// Check the shared playback clock, including the read-and-pass interval.
function checkMotion(f, r, serving, label) {
  for (const step of [0, 1]) for (let frame = 0; frame <= 96; frame++) {
    const xy = f.players.map(p => model.positionAt(p, r, serving, step, frame / 96));
    xy.forEach(([x, y], i) => {
      const p = f.players[i];
      if (!frame || frame === 96 || (step === 1 && p.passes && frame <= 24)) {
        const expected = p.steps[frame === 96 ? step + 1 : step];
        assert.ok(Math.hypot(x - expected[0], y - expected[1]) < 1e-8, label + " timing " + p.role);
      }
      if (!serving && step === 1 && p.role === "S" && frame === 24) {
        assert.ok(Math.hypot(x - p.steps[1][0], y - p.steps[1][1]) > .1, label + " setter releases on hit");
      }
      assert.ok(x > 0 && x < 9 && y > 0, label + " path crosses net or sideline");
      for (let j = 0; j < i; j++) {
        assert.ok(Math.hypot(x - xy[j][0], y - xy[j][1]) > 1.5,
          label + " path collision between " + f.players[i].role + " and " + f.players[j].role);
      }
    });
  }
}

// Coaching lanes are specific to this system. Check against explicit
// assignments rather than deriving expected positions from the board.
const passingLanes = [
  ["OH2","MB2","OH1"], ["OH2","MB2","OH1"], ["OH2","OH1","MB1"],
  ["OH2","OH1","MB1"], ["OH1","MB1","OH2"], ["OH1","OH2","MB2"]
];
function checkAssignments(f, r, serving, libero, label) {
  const pins = r < 4 ? "OPP" : "S";
  const OH = [1,2,2,2,1,1][r-1];
  const MB = [1,1,2,2,2,1][r-1];
  const front = ["OH"+OH, "MB"+MB, pins];
  const back = ["MB"+(3-MB), "OH"+(3-OH), r < 4 ? "S" : "OPP"];
  const playing = role => libero && role === back[0] && !(serving && role === f.server) ? "L" : role;
  const lanes = frontRow => labels(f.players.filter(p => p.front === frontRow).sort(leftToRight(2)));
  assert.deepEqual(lanes(true), !serving && r === 1 ? front.reverse() : front, label + " front lanes");
  assert.deepEqual(lanes(false), back.map(playing), label + " back lanes");
  if (serving) {
    const server = f.by(1);
    assert.equal(server.label, f.server, label + " server remains on court roster");
    assert.equal(Math.floor(server.steps[1][0]/3), [2,1,0,2,1,0][r-1], label + " service lane");
  } else {
    assert.deepEqual(labels(f.passers), passingLanes[r-1].map(playing), label + " receive order");
    f.passers.forEach((p,i) => assert.equal(Math.floor(p.steps[1][0]/3), i, label + " reception lane " + i));
  }
}

// The companion drill uses a different drawing scale. Match each court
// position and attack lane, independent of its coach and actor array order.
const scenes = RR.extras["run-the-rotation-offense"].diagrams;
assert.equal(scenes.length, 6);
function checkDrill(scene, r, order) {
  const label = "Run-the-Rotation Offense R" + r;
  const byZone = z => scene.players.find(p => p.courtPosition === "P" + z);
  for (const z of zones) assert.equal(byZone(z)?.label, order[z], label + " zone " + z);
  const front = [4, 3, 2].map(byZone);
  const outside = front.find(p => p.label.startsWith("OH"));
  const opposite = front.find(p => p.label === "OPP");
  const hit = scene.contacts.find(c => c.action === "front-row attack");
  assert.equal(hit.actor, outside.id, label + " front outside gets the set");
  const pin = p => Math.floor(scene.offenseBases[p.id][0] / 3);
  assert.equal(pin(outside), r === 1 ? 2 : 0, label + " outside attacks right only in R1");
  if (opposite) assert.equal(pin(opposite), r === 1 ? 0 : 2, label + " opposite attacks left only in R1");
  assert.deepEqual(scene.paths[hit.pathIndex].from, scene.offenseBases[outside.id], label + " attack starts at the pin");
}

for (const [index, court] of rotations.entries()) {
  const r = index + 1;
  const order = model.lineup(r);
  const next = model.next(r);
  assert.equal(next, r === 6 ? 1 : r + 1);
  assert.deepEqual(zones.map(z => order[z]), court, "R" + r + " lineup");
  assert.equal(model.lineup(next)[1], order[2], "R" + r + " right front rotates to serve");
  checkDrill(scenes[index], r, order);
  for (const serving of [false, true]) for (const libero of [false, true]) {
    const label = "R" + r + (serving ? " serving" : " receiving") + (libero ? " with L" : "");
    const f = model.formation(r, serving, libero);
    checkAssignments(f, r, serving, libero, label);
    checkBreakdown(f, r, serving, label);
    checkMotion(f, r, serving, label);
    const practice = RR.rotationsPractice.validate(f, serving, false);
    assert.ok(practice.ok && practice.issues.length === 0, label + " clean practice example");
    assert.equal(practice.count, serving ? 6 : 7, label + " practice comparison count");
    const proof = model.alignment(f, serving);
    assert.equal(proof.length, serving ? 6 : 7);
    assert.deepEqual(Array.from(proof, c => [c.first.zone, c.second?.zone, c.axis]), [
      [4, 3, "left"], [3, 2, "right"], [5, 6, "left"],
      ...serving ? [] : [[6, 1, "right"]],
      [4, 5, "toe"], [3, 6, "toe"], serving ? [1, undefined, "serve"] : [2, 1, "toe"]
    ], label + " foot references");
    for (const check of proof) {
      assert.ok(check.ok && check.gap >= .69, label + " needs visible clearance at contact");
      // Shift one athlete onto the neighbour's reference and verify that
      // the checker rejects a tied foot instead of blindly displaying OK.
      const player = check.first;
      const original = player.steps[1];
      player.steps[1] = check.second ? check.second.steps[1] : [4.5, 9];
      assert.ok(model.alignment(f, serving).some(c => !c.ok), label + " rejects an overlap or line fault");
      const invalid = en.breakdown(f, r, serving);
      if (check.second) assert.ok(invalid.passed < invalid.total, label + " shows failed overlap");
      else assert.equal(invalid.serverOK, false, label + " shows failed service check");
      player.steps[1] = original;
    }
    assert.deepEqual(Array.from(f.players, p => p.zone), zones, label + " zone order");
    assert.equal(f.setter, f.by(setterZones[index]), label + " setter location");
    assert.equal(f.server, order[1], label + " current server");
    assert.equal(f.nextServer, order[2], label + " next server");
    assert.deepEqual(labels(f.hitters), court.slice(0, 3).filter(id => id !== "S"), label + " front attackers");
    const passers = f.players.filter(p => p.role.startsWith("OH") || (!p.front && p.role.startsWith("MB")));
    assert.deepEqual(labels(f.passers), serving ? [] : labels(passers.sort(leftToRight(1))), label + " passers");
    for (const p of f.players) {
      const tag = label + " zone " + p.zone;
      const feet = model.footprints(p);
      assert.ok(feet.left >= 0 && feet.right <= 9 && feet.toe > 0 &&
        (serving && p.zone === 1 ? feet.toe > 9 : feet.heel < 9), tag + " feet inside legal area");
      assert.equal(f.by(p.zone), p, tag);
      assert.equal(p.role, order[p.zone], tag + " original slot");
      assert.equal(p.front, [4, 3, 2].includes(p.zone), tag + " row eligibility");
      assert.equal(model.front(p.zone), p.front, tag);
      const replaced = libero && !p.front && p.role.startsWith("MB") && !(serving && p.zone === 1);
      assert.equal(p.label, replaced ? "L" : p.role, tag + " libero replacement");
      assert.equal(p.passes, f.passers.includes(p), tag + " passing duty");
      checkPlayer(f, p, serving, tag);
      checkPlacement(f, p, serving, tag);
      translated(en.assignment(p, serving, r), ro.assignment(p, serving, r), tag + " assignment");
    }
    for (const phase of [0, 1, 2]) checkLesson(f, r, phase, serving, label + " phase " + phase);
  }
}

// Move one player in a known R1 grid. These fixtures stay independent of
// changes to the sample stacks. L occupies MB2's slot in zone 6.
function checkMove(zone, xy, roles = [], direction, { serving = false, spacing = false } = {}) {
  const f = model.formation(1, serving, true);
  const grid = [[1.5, 2], [4.5, 2], [7.5, 2], [1.5, 6], [4.5, 6], [7.5, serving ? 10 : 6]];
  f.players.forEach((p, i) => { p.steps[1] = grid[i]; });
  f.by(zone).steps[1] = xy;
  const label = "Practice zone " + zone + " at " + xy;
  const before = JSON.stringify(f.players);
  const a = RR.rotationsPractice.validate(f, serving, false);
  const b = RR.rotationsPractice.validate(f, serving, true);
  assert.equal(JSON.stringify(f.players), before, label + " leaves positions untouched");
  for (const result of [a, b]) {
    assert.equal(result.ok, !roles.length || spacing, label);
    assert.equal(result.count, serving ? 6 : 7, label);
    assert.equal(result.issues.length, roles.length ? 1 : 0, label);
    if (!roles.length) continue;
    const issue = result.issues[0];
    assert.equal(!!issue.spacing, spacing, label);
    assert.deepEqual(Array.from(issue.roles).sort(), roles.slice().sort(), label + " highlighted slots");
    assert.deepEqual(codes(issue.text).sort(), roles.map(id => id === "MB2" ? "L" : id).sort(), label + " court labels");
  }
  if (roles.length) {
    translated(a.issues[0].text, b.issues[0].text, label);
    assert.match(a.issues[0].text, direction, label);
  }
}

// Equal foot references fail even when the two players are far apart.
checkMove(4, [4.5, 3.5], ["OPP", "MB1"], /left/);
checkMove(6, [5.9, 2], ["MB1", "MB2"], /closer to the net/);
checkMove(1, [3.5, 7], ["MB2", "S"], /right/);
// Feet can touch the court boundaries. A server can stand far left but
// must clear the end line and remain inside the extended sidelines.
checkMove(4, [.4, .13]);
checkMove(1, [8.6, 8.87]);
checkMove(4, [.39, 2], ["OPP"], /right/);
checkMove(2, [8.61, 2], ["OH1"], /left/);
checkMove(4, [1.5, .12], ["OPP"], /back/);
checkMove(5, [1.5, 8.88], ["OH2"], /toward the net/);
checkMove(1, [.4, 9.14], [], null, { serving: true });
checkMove(1, [.4, 9.13], ["S"], /behind the end line/, { serving: true });
checkMove(1, [8.61, 10], ["S"], /left/, { serving: true });
// The 85 cm spacing tip is optional and never changes the legal verdict.
checkMove(4, [3.65, 2]);
checkMove(4, [3.66, 2], ["OPP", "MB1"], /spacing/i, { spacing: true });

// The existing Position Coaching screens must use this same R1. L replaces
// MB2 and DS substitutes for OH2 only in their respective example diagrams.
assert.equal(RR.positions.LIST.length, 6);
for (const name of RR.positions.LIST) {
  const guide = RR.positions.get(name);
  const expected = rotations[0].slice();
  if (guide.abbr === "L") expected[4] = "L";
  if (guide.abbr === "DS") expected[3] = "DS";
  RR.state = { getLanguage: () => "en" };
  const spec = RR.positions.rotationSpec(name);
  assert.equal(RR.diagramImages.resolve(spec).kind, "svg", name + " live diagram");
  assert.equal(spec.net, 0);
  assert.equal(spec.lines[0].y, 3);
  assert.equal(spec.players.length, 6);
  for (const z of zones) {
    const p = spec.players.find(player => player.label === String(z));
    checkGrid(z, p.x, p.y, name + " zone " + z);
    assert.deepEqual([p.x, p.y], Array.from(model.formation(1, false, false).by(z).steps[0]), name + " lineup anchor " + z);
    assert.equal(p.note, expected[zones.indexOf(z)], name + " R1 zone " + z);
    assert.equal(p.team === "a", p.note.startsWith(guide.abbr), name + " highlight " + z);
  }
  RR.state = { getLanguage: () => "ro" };
  const local = RR.positions.rotationSpec(name);
  translated(spec.title, local.title, name + " diagram title");
  translated(spec.caption, local.caption, name + " diagram caption");
  translated(guide.rotation, RR.i18n.t(guide.rotation), name + " rotation guide");
}

console.log("5–1 rotations passed for 24 formations, practice moves, 72 bilingual lesson steps, six position guides and six drill diagrams.");
