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
  const context = vm.createContext({TextEncoder, TextDecoder, atob, btoa, localStorage});
  context.window = context;
  for (const file of ["rotations", "rotations-practice", "rotations-setups", "rotations-link"]) {
    const filename = path.join(__dirname, "..", "js", file + ".js");
    vm.runInContext(fs.readFileSync(filename, "utf8"), context, {filename});
  }
  return context.RR;
}
const {rotations:model, rotationsLink:{encode}} = page();
const {decode} = page().rotationsLink;
const plain = result => JSON.parse(JSON.stringify(result));
const start = {r:5, serving:false, libero:true};
const labels = {S:"Emilia", OH1:"Mia B", L:"Lia"};
const example = {name:"Sample", start, labels, slots:{}};
// Keep an existing link readable as the app evolves.
assert.deepEqual(plain(decode("AREGU2FtcGxlBkVtaWxpYQVNaWEgQgAAAAADTGlhR9bJRw")), example);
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

// Follow the editor -> named lineup -> link -> new phone path. A pending
// change stays on the coach’s device, while both courts play the saved spots.
const coach = page(), player = page();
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
const record = Array.from(Buffer.from(encode({name:"A", start, slots:{"5rl":slots["5rl"]}}), "base64url").subarray(header.length,-4));
for (const bytes of [[2,...header.slice(1)], [1,24,...header.slice(2)], [1,17,1,0xff,...header.slice(4)],
  [1,17,1,10,...header.slice(4)], [...header,17], [...header,24,...record.slice(1)],
  [...header,...record,...record], [...header,17,...new Array(24).fill(0)]]) {
  assert.equal(decode(forged(bytes)), null);
}
console.log("5–1 links passed for 24 situations, Unicode labels, privacy, positioning and corrupt links.");
