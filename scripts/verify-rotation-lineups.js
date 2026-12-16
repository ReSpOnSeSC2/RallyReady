// Run with node scripts/verify-rotation-lineups.js. Reopen the real state
// module between sessions, keeping only its simulated browser storage.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const filename = path.join(__dirname, "../js/state.js");
const source = fs.readFileSync(filename, "utf8");
const plain = value => JSON.parse(JSON.stringify(value));
const storage = new Map();
let blocked = false;
function reopen() {
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem(key, value) {
      if (blocked) throw new Error("Storage full");
      storage.set(key, value);
    }
  };
  const page = {localStorage};
  page.window = page;
  vm.runInNewContext(source, page, {filename});
  return page.RR.state;
}

const state = reopen();
const guest = {
  id:state.genId("lineup"), name:"Shared lineup",
  start:{r:5, serving:false, libero:true},
  slots:{"5rl":{OH1:[1.3,5.05], S:[5,1.15], MB1:[7.55,1.25], MB2:[4,6.35], OPP:[5.9,7.75], OH2:[7.5,5.6]}},
  assignment:{show:true, manual:true, picks:{}}, labels:{OH1:"Mia B", OPP:"Ana", L:"Sofia"}
};
assert.deepEqual(plain(state.getRotationLineups()), []);
assert.ok(state.saveRotationLineup(guest));
const first = state.addTeam({name:"U14"});
const home = {
  id:state.genId("lineup"), name:"Opening set",
  start:{r:6, serving:true, libero:true},
  slots:{"6sl":{MB1:[1.7,2.15], OH1:[3.7,1.15], S:[7.4,1.15], OPP:[5.25,5.05], OH2:[7.2,6.85], MB2:[7,10.5]}},
  preferred:{1:"1rl", 2:"2sn", 3:"3rn", 4:"4rl", 5:"5rn", 6:"6sl"},
  guides:{3:"OH2", 5:"MB2"},
  assignment:{show:true, manual:true, picks:{S:"player-1", OH1:"player-2", L:"player-3"}}
};
assert.ok(state.saveRotationLineup(home));
const expected = [{...plain(home), teamId:first}, {...plain(guest), teamId:null}];
home.slots["6sl"].MB2[0] = 0;
home.guides[5] = "OH1";
state.getRotationLineups()[0].preferred[6] = "6rn";
state.getRotationLineups()[0].assignment.picks.S = "changed";
assert.deepEqual(plain(state.getRotationLineups()), expected, "Save and read clone assignments, court positions and rotation settings");

const next = reopen();
assert.deepEqual(plain(next.getRotationLineups()), expected, "Both lineups survive a restart");
expected[0].name = "Set two";
assert.ok(next.saveRotationLineup(expected[0]));
assert.ok(next.saveRotationLineup(guest));
assert.deepEqual(plain(next.getRotationLineups()), expected, "Updates keep the existing team and never duplicate a lineup");
const second = next.addTeam({name:"U16"});
assert.deepEqual(plain(next.getRotationLineups()), expected.slice(1), "Unassigned copy remains available after changing teams");
assert.equal(next.saveRotationLineup(home), false, "Prevent overwriting another team's lineup by ID");
assert.equal(next.removeRotationLineup(home.id), false);
assert.equal(next.saveRotationLineup({...guest, teamId:second}), false, "Do not take ownership of the unassigned copy");
assert.equal(next.saveRotationLineup({...home, id:guest.id}), false, "Unassigned lineups cannot hold a team's player IDs");
assert.equal(next.saveRotationLineup({...guest, id:"mixed", assignment:home.assignment}), false, "Shared labels stay independent of local picks");
const other = {...expected[0], id:next.genId("lineup"), teamId:second, slots:{}};
assert.ok(next.saveRotationLineup(other));
const backup = next.exportData();
assert.ok(next.removeRotationLineup(guest.id));
assert.deepEqual(plain(reopen().getRotationLineups()), [other], "Removal persists");
assert.ok(next.importData(backup).ok);
assert.deepEqual(plain(next.getRotationLineups()), [other, expected[1]]);
next.setActiveTeam(first);
assert.deepEqual(plain(next.getRotationLineups()), expected, "Backup retains lineups for every team");

blocked = true;
assert.equal(next.saveRotationLineup({...expected[0], name:"Failed update"}), false);
assert.equal(next.saveRotationLineup({...guest, id:"new"}), false);
assert.equal(next.removeRotationLineup(guest.id), false);
assert.ok(next.isSaveFailing());
assert.deepEqual(plain(next.getRotationLineups()), expected, "Failed writes roll back");
assert.deepEqual(plain(reopen().getRotationLineups()), expected);
blocked = false;
next.removeTeam(first);
assert.deepEqual(plain(reopen().getState().rotationLineups), [other, expected[1]], "Deleting a team only removes its own lineups");

const invalid = [
  {name:" "}, {name:"x".repeat(49)}, {start:{...guest.start, r:7}}, {start:{...guest.start, serving:"yes"}},
  {slots:{"5rx":guest.slots["5rl"]}}, {slots:{"5rl":{...guest.slots["5rl"], OPP:[5.9,null]}}},
  {preferred:{4:"5rl"}}, {preferred:{0:"0rn"}}, {preferred:{2:"2nx"}}, {preferred:{4:["4rn"]}},
  {preferred:null}, {preferred:[]}, {guides:{7:"S"}}, {guides:{1:"L"}}, {guides:{3:true}}, {guides:[]},
  {assignment:home.assignment}, {assignment:{...home.assignment, picks:{S:"a", OPP:"a"}}, labels:undefined},
  {labels:{wrong:"A"}}, {labels:{L:"A".repeat(13)}}, {labels:[1]}
].map((patch,i) => ({...guest, id:"bad" + i, teamId:null, ...patch}));
for (const item of invalid) assert.equal(next.saveRotationLineup(item), false, item.id);
const mixed = JSON.parse(backup);
mixed.data.rotationLineups.push(...invalid, other, null);
assert.ok(next.importData(JSON.stringify(mixed)).ok);
assert.deepEqual(plain(reopen().getState().rotationLineups), [other, ...expected], "Restore skips malformed and duplicate records");
assert.ok(next.importData({schemaVersion:2, teams:[]}).ok);
assert.deepEqual(plain(reopen().getRotationLineups()), [], "An older backup works without saved lineups");
const secondTab = reopen();
assert.ok(next.saveRotationLineup(guest));
secondTab.update({theme:"dark"});
assert.equal(reopen().getRotationLineups().length, 1, "A stale tab cannot erase another window’s new lineup");
assert.ok(next.saveRotationLineup({...guest, name:"New start"}));
assert.equal(reopen().getState().theme, "dark", "Keep unrelated changes from the second tab");
assert.equal(secondTab.saveRotationLineup({...guest, name:"Old start"}), false);
assert.ok(secondTab.hasSaveConflict());
assert.equal(reopen().getRotationLineups()[0].name, "New start");
assert.ok(secondTab.importData(backup).ok);
assert.deepEqual(plain(reopen().getState().rotationLineups), [other, ...expected], "An explicit restore still replaces local data");
console.log("5–1 lineup storage passed for sessions, guests, teams, backups, validation and failed writes.");
