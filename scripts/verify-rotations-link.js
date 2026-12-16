// Run with node scripts/verify-rotations-link.js. The sender and recipient
// share no browser storage. Both use the app's own court and positioning rules.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
function page() {
  const store = new Map();
  const localStorage = {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key)
  };
  const context = vm.createContext({TextEncoder, TextDecoder, atob, btoa, localStorage, location:{hash:"#rotations"}});
  context.window = context;
  for (const file of ["rotations", "rotations-practice", "rotations-setups", "rotations-link", "rotations-lineups"]) {
    const filename = path.join(__dirname, "..", "js", file + ".js");
    vm.runInContext(fs.readFileSync(filename, "utf8"), context, {filename});
  }
  const rr = context.RR;
  // Exercise the real board controller without rendering its toolbar.
  rr.openBoard = (hash = "#rotations") => {
    context.location.hash = hash;
    const stub = () => ({classList:{add(){}}});
    rr.ui = {h:stub};
    rr.state = {getState:() => ({}), getRotationLineups:() => []};
    rr.rotationsRoster = stub;
    return rr.rotationsLineups({t:en => en}, {icon:stub, btn:stub, txt:stub});
  };
  return rr;
}
const {rotations:model, rotationsLink:{encode}} = page();
const {decode} = page().rotationsLink;
const plain = result => JSON.parse(JSON.stringify(result));
const start = {r:5, serving:false, libero:true};
const labels = {S:"Emilia", OH1:"Mia B", L:"Lia"};
const example = {name:"Sample", start, labels, slots:{}};
// Keep an existing link readable as the app evolves.
assert.deepEqual(plain(decode("AREGU2FtcGxlBkVtaWxpYQVNaWEgQgAAAAADTGlhR9bJRw")), example);
assert.equal(encode({...example, preferred:{}, guides:{}}), "AREGU2FtcGxlBkVtaWxpYQVNaWEgQgAAAAADTGlhR9bJRw");
assert.deepEqual(plain(decode(encode({name:"Sample", start}))), {...example, labels:{}});

const slots = {};
for (let r = 1; r <= 6; r++) for (const serving of [true,false]) for (const libero of [true,false]) {
  const opening = {r, serving, libero};
  const key = r + (serving ? "s" : "r") + (libero ? "l" : "n");
  const f = model.formation(r, serving, libero);
  const positions = Object.fromEntries(f.players.map(p => [p.role, Array.from(p.steps[1])]));
  const first = positions[f.by(4).role];
  first[0] = +(first[0] + (Object.keys(slots).length + 1) / 100).toFixed(2);
  if (key === "5rl") positions.OPP = [5.9, 7.75];
  if (key === "6sl") positions.MB2 = [7, 10.5];
  slots[key] = positions;
  const single = {...example, start:opening, slots:{[key]:positions}};
  assert.deepEqual(plain(decode(encode(single))), single, "Opening situation " + key);
}
const copy = {name:"Sâmbătă 🏐", start, labels:{...labels, MB1:"Ștefania", MB2:"Zoë", OPP:"林", OH2:"Mia D"}, slots};
const token = encode(copy);
assert.match(token, /^[A-Za-z0-9_-]+$/);
assert.ok(token.length < 1000);
assert.deepEqual(plain(decode(token)), copy);

const preferred = {1:"1rl", 2:"2sn", 3:"3rn", 4:"4rl", 5:"5rl", 6:"6sl"};
const guides = {1:"S", 2:"OH1", 3:"MB1", 4:"OPP", 5:"OH2", 6:"MB2"};
{
  const device = page();
  const court = device.openBoard();
  assert.deepEqual(plain(court.guides), {});
  court.setGuide(3, "OH1", preferred);
  for (let r = 1; r <= 6; r++) {
    assert.equal(court.guides[r], r === 2 ? model.lineup(2)[3] : "OH1",
      "Lines follow the player across rotations, except when serving");
  }
  court.setGuide(4, "MB1");
  const reopened = device.openBoard();
  assert.deepEqual(plain(reopened.guides), plain(court.guides), "Each tab keeps its player after reopening");
  const shared = device.openBoard("#rotations/" + encode({...example, ...court.boardSet()}));
  assert.deepEqual(plain(shared.guides), plain(court.guides));
  shared.setGuide(5);
  assert.deepEqual(plain(shared.guides), {}, "One switch turns all six off");
  assert.deepEqual(plain(device.openBoard().guides), plain(court.guides), "A preview cannot change the sender's board");
  reopened.setGuide(1);
  assert.deepEqual(plain(device.openBoard().guides), {}, "Off persists across rotations and reloads");
  const old = device.openBoard("#rotations/" + encode({...example, guides:{3:"OH2", 4:"MB1"}}));
  assert.equal(Object.keys(old.guides).length, 6, "Older links with some lines on work across all six rotations");
  assert.equal(old.guides[3], "OH2");
  assert.equal(old.guides[4], "MB1");
}
for (const settings of [{preferred}, {guides}, {preferred:{4:"4rl", 5:"5sn"}, guides:{3:"OH2", 5:"MB2"}}, {preferred, guides}]) {
  for (const lineup of [example, copy]) {
    const link = encode({...lineup, ...settings});
    assert.equal(link.length, encode(lineup).length + 8);
    assert.deepEqual(plain(decode(link)), {...lineup, ...settings}, "R1–R6 choices work with examples and with saved positions");
    assert.equal(encode({...lineup, ...settings, id:"Private", notes:"Private", drafts:{}}), link);
  }
}
for (const settings of [{preferred:[]}, {preferred:null}, {preferred:{4:"5rl"}}, {preferred:{0:"0rn"}},
  {preferred:{2:"2nx"}}, {preferred:{4:["4rn"]}}, {guides:{7:"S"}}, {guides:{1:"L"}}, {guides:{3:true}},
  {guides:{1:"S", notes:"private"}}, {guides:[]}, {guides:null}]) {
  assert.equal(encode({...example, ...settings}), null, JSON.stringify(settings));
}

// Follow the editor -> named lineup -> link -> new phone path. A pending
// change stays on the coach’s device, while both courts play the saved spots.
const coach = page(), player = page();
// The practice board can go straight from a single batch save to one link.
// The recipient has no team, settings or local courts from the sender.
const practice = coach.rotationsSetups;
const changes = Object.values(preferred).map(key => {
  const s = practice.situation(key);
  const f = practice.court(s.r, s.serving, s.libero);
  for (const p of f.players) p.steps[1] = slots[key][p.role];
  return {...s, f};
});
assert.ok(practice.saveAll(changes, start));
assert.ok(practice.setGuides({3:"OH2", 4:"MB1"}));
const set = practice.bundle(start);
const linkSet = decode(encode({name:"Match day", start:practice.situation(set.preferred[1]), ...set}));
const phone = player.rotationsSetups.forLineup(linkSet);
assert.deepEqual(plain(phone.bundle(linkSet.start)), plain(set));
for (const b of phone.boards(phone.bundle(linkSet.start))) {
  assert.equal(practice.slot(b.r, b.serving, b.libero), preferred[b.r]);
  for (const p of b.f.players) assert.deepEqual(Array.from(p.steps[1]), slots[preferred[b.r]][p.role]);
}
assert.equal(phone.saveAll(changes, start), false);
assert.equal(phone.setGuides({1:"S"}), false);
assert.equal(player.rotationsSetups.hasSet(), false);
const firstLineup = {id:"first", ...example};
const secondLineup = {id:"second", ...example};
const board = coach.rotationsSetups.forLineup(firstLineup, patch => Object.assign(firstLineup, patch));
const other = coach.rotationsSetups.forLineup(secondLineup, patch => Object.assign(secondLineup, patch));
for (const [key, positions] of Object.entries(slots)) {
  const args = [Number(key[0]), key[1] === "s", key[2] === "l"];
  const f = board.load(...args);
  f.players.forEach(p => { p.steps[1] = positions[p.role]; });
  assert.ok(board.save(...args, f));
}
const args = [5,false,true];
const draft = board.load(...args);
draft.by(6).steps[1] = [5.9,7.8];
assert.ok(board.writeDraft(...args, draft, "OPP"));
assert.equal(other.readDraft(...args), null);
assert.deepEqual(plain(other.snapshot()), {});
const received = player.rotationsLink.decode(coach.rotationsLink.encode({...firstLineup, slots:board.snapshot()}));
const preview = player.rotationsSetups.forLineup(received);
assert.deepEqual(plain(preview.snapshot()), slots);
assert.deepEqual(plain(preview.load(...args).by(6).steps[1]), [5.9,7.75]);
assert.equal(preview.readDraft(...args), null);
assert.equal(preview.save(...args,draft), false, "A link preview is read-only");
assert.ok(board.save(...args,draft));
assert.deepEqual(plain(preview.load(...args).by(6).steps[1]), [5.9,7.75], "A later edit cannot change a sent link");
assert.equal(encode({...copy, roster:[{name:"Private"}], id:"team1", drafts:{}, picks:{S:"id"},
  labels:{...copy.labels, full:"Private"}, slots:{...slots, "5rl":{...slots["5rl"], notes:"private"}}}),
  token, "Extra roster fields, IDs and drafts never reach the link");
const max = {...copy, name:"🏐".repeat(48), labels:Object.fromEntries(Object.keys(copy.labels).map(k => [k, "🏐".repeat(12)]))};
assert.deepEqual(plain(decode(encode(max))), max);
const maxSet = {...max, preferred, guides};
assert.equal(encode(maxSet).length, 1531);
assert.deepEqual(plain(decode(encode(maxSet))), maxSet);
for (const invalid of [null, {}, {...copy, start:{...start,r:7}}, {...copy, start:{...start,libero:"false"}},
  {...copy, slots:{"1ll":slots["5rl"]}}, {...copy, labels:{S:"x".repeat(13)}}, {...copy, labels:{S:{full:"private"}}},
  ...["", " leading", "trailing ", "line\nbreak", "hidden\u202e", "🏐".repeat(49)].map(name => ({...example,name}))]) {
  assert.equal(encode(invalid), null);
}
for (const xy of [null, [5.9], [NaN,1], [5.9,7.751], [5.9,1], [5.9,9], [8,7.75]]) {
  assert.equal(encode({...example, slots:{"5rl":{...slots["5rl"], OPP:xy}}}), null);
}
assert.equal(encode({...example, slots:{"6sl":{...slots["6sl"], MB2:[7,10.51]}}}), null);
for (const bad of [null, "", "#", {}, token + "=", "x".repeat(2000), token.slice(1), token.slice(0,-3)]) {
  assert.equal(decode(bad), null);
}
for (let i = 0; i < token.length; i++) {
  assert.equal(decode(token.slice(0,i) + (token[i] === "A" ? "B" : "A") + token.slice(i+1)), null);
}

// Malformed links must fail even with a matching checksum.
function forged(bytes) {
  const hash = bytes.reduce((h, byte) => Math.imul(h ^ byte, 16777619), 2166136261);
  const suffix = Buffer.alloc(4);
  suffix.writeUInt32BE(hash >>> 0);
  return Buffer.concat([Buffer.from(bytes), suffix]).toString("base64url");
}
const header = [1,17,1,65,0,0,0,0,0,0,0]; // R5 receive + libero, name A, no labels
assert.equal(decode(forged(header)).name, "A");
const v2 = [2,17,0,0,0,0,0,0x46,...header.slice(2)];
assert.deepEqual(plain(decode(forged(v2))), {name:"A", start, labels:{}, slots:{}, preferred:{6:"6sl"}, guides:{6:"MB2"}});
for (const bad of [0x50, 0x07, 0xff]) {
  assert.equal(decode(forged([...v2.slice(0,7),bad,...v2.slice(8)])), null, "Reject invalid situation or role in R6");
}
const record = Array.from(Buffer.from(encode({name:"A", start, slots:{"5rl":slots["5rl"]}}), "base64url").subarray(header.length,-4));
for (const bytes of [[2,...header.slice(1)], [3,...v2.slice(1)], [1,24,...header.slice(2)], [1,17,1,0xff,...header.slice(4)],
  [1,17,1,10,...header.slice(4)], [...header,17], [...header,24,...record.slice(1)],
  [...header,...record,...record], [...header,17,...new Array(24).fill(0)]]) {
  assert.equal(decode(forged(bytes)), null);
}
console.log("5–1 links passed for R1–R6 choices and guides, 24 situations, Unicode labels, privacy, positioning and corrupt links.");
