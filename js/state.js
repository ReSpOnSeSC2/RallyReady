// state.js — persistence layer.
// Loads/saves the app state to localStorage and notifies subscribers on change.
// Loads first, so it creates the single global namespace object `RR` that every
// other module attaches to.
//
// DATA MODEL (schema v2):
//   • teams[]        — every team the coach runs; each carries a stable `id`.
//   • activeTeamId   — which team the rest of the app is currently planning for.
//   • team           — a DERIVED mirror of the active team, kept so the large body
//                      of existing code that reads `getState().team` keeps working.
//   • savedSessions  — completed practices (History) + the recent-repeat lookup.
//   • clubPractices  — saved standalone practices, newest first.
//   • rotationLineups — named 5–1 lineups and their saved contact positions.
//   • customDrills[] — coach-authored drills, merged into RR.drills at boot.
//   • favorites[]    — starred drill ids (coach-wide, not per team).
//
// Older saves (schema v1, a single `team`) are migrated forward on load, so no
// coach ever loses a season to the upgrade.
window.RR = window.RR || {};

RR.state = (function () {
  "use strict";

  var STORAGE_KEY = "rallyready.v1";
  var SCHEMA = 2;
  // Cap History so a long season can never blow the ~5MB localStorage quota.
  var MAX_SAVED = 400;

  // DEFAULTS — the starting app state. No team exists yet (teams empty), so the
  // rest of the app can show a "set up your team" experience on first run.
  var DEFAULTS = {
    schemaVersion: SCHEMA,
    theme: "system",        // UI theme preference: 'system' | 'light' | 'dark'
    teams: [],              // every team the coach runs (see js/team.js)
    activeTeamId: null,     // the team the app is currently planning for
    team: null,             // DERIVED mirror of the active team (back-compat)
    savedSessions: [],      // completed practices (History) — also feeds the
                            // generator's recent-repeat avoidance + attendance/notes
    clubPractices: [],      // standalone club plans, independent of teams
    rotationLineups: [],    // owned by a team or saved without a team (teamId null)
    regen: {},              // per-(team|date|slot) "Regenerate" counters
    plannedSessions: {},    // per-(team|date|slot) hand-edited plan snapshots (Today)
    focusOverrides: {},     // per-(team|date|slot) coach-chosen skill focus
    customDrills: [],       // coach-authored drills, merged into RR.drills at boot
    favorites: [],          // starred drill ids
    savedIdeas: [],         // saved Ideas-feed item ids (separate from drill favorites)
    feedAgeGroup: null,     // Ideas-feed age band (no team setup needed); null = all ages
    installDismissed: false,// user dismissed the "Install RallyReady" banner
    settings: {
      practiceMinutes: 60,        // sensible default practice length
      tts: { enabled: true, rate: 1 }  // Tips read-aloud: on/off + speed (see js/tts.js)
    }
  };

  var listeners = [];
  var lastSaved = null;
  var current = load();

  // Clone via JSON so callers can't mutate internal state through a returned reference.
  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  // Short, collision-resistant id for teams and custom drills.
  function genId(prefix) {
    return (prefix || "id") + "-" +
      Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  // Keep the `team` mirror pointing at the active team in `teams`.
  function syncMirror(state) {
    var list = state.teams || [];
    var active = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === state.activeTeamId) { active = list[i]; break; }
    }
    // Fall back to the first team if the active id dangles (e.g. after a delete).
    if (!active && list.length) { active = list[0]; state.activeTeamId = active.id; }
    state.team = active ? clone(active) : null;
    return state;
  }

  // True for a plain object — the only shape a stored record may take. Arrays,
  // strings, numbers and null all fail, which is what filters junk entries below.
  function isRecord(x) {
    return !!x && typeof x === "object" && !Array.isArray(x);
  }

  // Keep only well-typed entries. Anything else (a string inside `teams`, a
  // number inside `favorites`) came from a corrupt save or a hand-edited backup
  // and would crash screens downstream, so it is dropped rather than trusted.
  function onlyRecords(list) {
    return Array.isArray(list) ? list.filter(isRecord) : [];
  }
  function onlyStrings(list) {
    return Array.isArray(list)
      ? list.filter(function (s) { return typeof s === "string"; })
      : [];
  }

  function isClubPractice(plan) {
    if (!(isRecord(plan) && plan.kind === "club-practice" &&
      typeof plan.id === "string" && !!plan.id && typeof plan.title === "string" &&
      ["13U", "14U", "15U", "16U"].indexOf(plan.ageGroup) !== -1 &&
      Number.isInteger(plan.totalMinutes) && plan.totalMinutes > 0 &&
      Array.isArray(plan.objectives) && plan.objectives.every(function (target) {
        return isRecord(target) && typeof target.label === "string" && typeof target.target === "string";
      }) &&
      Array.isArray(plan.adaptations) && plan.adaptations.every(function (adaptation) {
        return isRecord(adaptation) && typeof adaptation.label === "string" && typeof adaptation.description === "string";
      }) &&
      isTextList(plan.equipment) && Array.isArray(plan.blocks) && plan.blocks.length)) return false;

    var elapsed = 0;
    var validBlocks = plan.blocks.every(function (block) {
      if (!isRecord(block) || !isRecord(block.drill) || typeof block.title !== "string" ||
          typeof block.role !== "string" || !Number.isInteger(block.minutes) || block.minutes <= 0 ||
          block.startMinute !== elapsed || !isTextList(block.drill.steps) || !isTextList(block.drill.cues) ||
          !isTextList(block.drill.equipment)) return false;
      elapsed += block.minutes;
      return block.endMinute === elapsed;
    });
    return validBlocks && elapsed === plan.totalMinutes;
  }

  function isTextList(list) {
    return Array.isArray(list) && list.every(function (item) { return typeof item === "string"; });
  }

  // State loads before the court model. Check the stored shape here. The
  // court checks service order, boundaries and overlaps before using a slot.
  function isRotationLineup(item) {
    function text(s, max) {
      return typeof s === "string" && s.length > 0 && s === s.trim() &&
        !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(s) &&
        (!max || Array.from(s).length <= max);
    }
    var roles = ["S", "OH1", "MB1", "OPP", "OH2", "MB2"];
    function validRoles(values, max) {
      return isRecord(values) && Object.keys(values).every(function (role) {
        return (roles.includes(role) || role === "L") && text(values[role], max);
      });
    }
    function validChoices(values, valid) {
      return values === undefined || (isRecord(values) && Object.keys(values).every(function (r) {
        return /^[1-6]$/.test(r) && valid(values[r], r);
      }));
    }
    if (!isRecord(item) || !text(item.id) || !(item.teamId === null || text(item.teamId)) ||
        !text(item.name, 48) || !isRecord(item.start) || !Number.isInteger(item.start.r) ||
        item.start.r < 1 || item.start.r > 6 || typeof item.start.serving !== "boolean" ||
        typeof item.start.libero !== "boolean" || !isRecord(item.assignment) ||
        item.assignment.manual !== true || typeof item.assignment.show !== "boolean" ||
        !validRoles(item.assignment.picks) || !isRecord(item.slots)) return false;
    var ids = Object.values(item.assignment.picks);
    if (new Set(ids).size !== ids.length || (item.teamId === null && ids.length)) return false;
    // A shared copy carries short dot labels, never another team's player IDs.
    if (item.labels !== undefined && (ids.length || !validRoles(item.labels, 12))) return false;
    if (!validChoices(item.preferred, function (key, r) {
      return typeof key === "string" && key[0] === r && /^[1-6][sr][ln]$/.test(key);
    })) return false;
    if (!validChoices(item.guides, function (role) { return roles.includes(role); })) return false;
    return Object.keys(item.slots).every(function (slot) {
      var points = item.slots[slot];
      return /^[1-6][sr][ln]$/.test(slot) && isRecord(points) &&
        Object.keys(points).length === roles.length && roles.every(function (role) {
          var xy = points[role];
          return Array.isArray(xy) && xy.length === 2 && Number.isFinite(xy[0]) &&
            Number.isFinite(xy[1]) && xy[0] >= 0 && xy[0] <= 9 && xy[1] >= 0 && xy[1] <= 10.5;
        });
    });
  }

  // Migrate any older shape forward onto a fresh DEFAULTS copy, scrubbing field
  // types as it goes. load() and importData() both funnel through here, so junk
  // can't reach live state from disk OR from a restored backup file.
  function migrate(parsed) {
    var state = Object.assign(clone(DEFAULTS), parsed || {});
    // v1 -> v2: a single `team` object becomes the first entry in `teams`.
    state.teams = onlyRecords(state.teams);
    if (!state.teams.length && parsed && isRecord(parsed.team)) {
      var t = clone(parsed.team);
      if (!t.id) t.id = genId("team");
      state.teams = [t];
      state.activeTeamId = t.id;
    }
    state.savedSessions = onlyRecords(state.savedSessions);
    var clubPracticeIds = new Set();
    state.clubPractices = onlyRecords(state.clubPractices).filter(function (plan) {
      if (!isClubPractice(plan) || clubPracticeIds.has(plan.id)) return false;
      clubPracticeIds.add(plan.id);
      return true;
    });
    var lineupIds = new Set();
    state.rotationLineups = onlyRecords(state.rotationLineups).filter(function (item) {
      if (!isRotationLineup(item) || lineupIds.has(item.id)) return false;
      if (item.teamId !== null && !state.teams.some(function (t) { return t.id === item.teamId; })) return false;
      lineupIds.add(item.id);
      return true;
    });
    // Custom drills must at least be renderable (a record with a name), and
    // `custom: true` is re-stamped so syncCustomDrills() can always tell them
    // apart from the bundled library.
    state.customDrills = onlyRecords(state.customDrills).filter(function (d) {
      return typeof d.name === "string" && d.name;
    });
    state.customDrills.forEach(function (d) {
      if (!d.id) d.id = genId("drill");
      d.custom = true;
    });
    state.favorites = onlyStrings(state.favorites);
    state.savedIdeas = onlyStrings(state.savedIdeas);
    // Keyed lookup maps + settings must be records; anything else resets clean.
    ["regen", "plannedSessions", "focusOverrides"].forEach(function (k) {
      if (!isRecord(state[k])) state[k] = {};
    });
    if (!isRecord(state.settings)) state.settings = clone(DEFAULTS.settings);
    if (["system", "light", "dark"].indexOf(state.theme) === -1) state.theme = "system";
    if (typeof state.activeTeamId !== "string") state.activeTeamId = null;
    // Ensure every team has an id (defensive against partial older saves).
    state.teams.forEach(function (t) { if (!t.id) t.id = genId("team"); });
    if (!state.activeTeamId && state.teams.length) state.activeTeamId = state.teams[0].id;
    state.schemaVersion = SCHEMA;
    return syncMirror(state);
  }

  // Load from localStorage, falling back to DEFAULTS if missing or corrupt.
  function load() {
    try {
      lastSaved = localStorage.getItem(STORAGE_KEY);
      if (!lastSaved) return clone(DEFAULTS);
      return migrate(JSON.parse(lastSaved));
    } catch (e) {
      return clone(DEFAULTS);   // corrupt JSON / storage blocked — start clean
    }
  }

  // Trim History to the most recent MAX_SAVED before persisting.
  function capHistory(state) {
    var s = state.savedSessions;
    if (Array.isArray(s) && s.length > MAX_SAVED) {
      s.sort(function (a, b) { return (b.completedAt || 0) - (a.completedAt || 0); });
      state.savedSessions = s.slice(0, MAX_SAVED);
    }
  }

  // Persist current state. Failures (private mode / quota) are non-fatal — the
  // app keeps running on in-memory state — but they are REMEMBERED: every
  // mutation path ends in notify(), so app.js re-checks isSaveFailing() there
  // and shows a persistent "changes aren't saving" banner until a write lands.
  var saveFailed = false;
  var conflict = false;

  // A shared link can open in another tab alongside the installed app. When
  // either tab saves, keep edits made in the other tab to untouched fields.
  // Refuse competing edits to the same lineup instead of silently replacing it.
  function reconcile(raw) {
    var before = lastSaved ? migrate(JSON.parse(lastSaved)) : clone(DEFAULTS);
    var latest = migrate(JSON.parse(raw));
    var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    var merged = Object.assign({}, current);
    Object.keys(latest).forEach(function (key) {
      if (same(current[key], before[key])) merged[key] = latest[key];
    });
    var index = function (rows) { return new Map(rows.map(function (row) { return [row.id, row]; })); };
    var base = index(before.rotationLineups);
    var ours = index(current.rotationLineups);
    var theirs = index(latest.rotationLineups);
    for (var id of new Set([...base.keys(), ...ours.keys()])) {
      if (same(base.get(id), ours.get(id))) continue;
      if (!same(base.get(id), theirs.get(id)) && !same(ours.get(id), theirs.get(id))) return null;
      if (ours.has(id)) theirs.set(id, ours.get(id));
      else theirs.delete(id);
    }
    merged.rotationLineups = Array.from(theirs.values());
    if (merged.rotationLineups.some(function (item) {
      return item.teamId !== null && !merged.teams.some(function (team) { return team.id === item.teamId; });
    })) return null;
    return syncMirror(merged);
  }

  function save(replace) {
    conflict = false;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var next = !replace && raw && raw !== lastSaved ? reconcile(raw) : current;
      if (!next) {
        conflict = saveFailed = true;
        return;
      }
      capHistory(next);
      var json = JSON.stringify(next);
      localStorage.setItem(STORAGE_KEY, json);
      current = next;
      lastSaved = json;
      saveFailed = false;
    } catch (e) {
      saveFailed = true;   // quota full / storage blocked — surfaced by app.js
    }
  }

  function isSaveFailing() { return saveFailed; }

  function notify() {
    var snapshot = getState();
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](snapshot); } catch (e) { /* one listener can't break the rest */ }
    }
  }

  function getState() { return clone(current); }
  function getLanguage() { return current.lang; }

  // Shallow-merge `patch` into state at the top level, persist, notify.
  // Writing `team` is special-cased: it upserts into `teams` and marks that team
  // active, so the existing one-team write path drives the multi-team model too.
  function update(patch) {
    patch = patch || {};
    if (Object.prototype.hasOwnProperty.call(patch, "team")) {
      var t = patch.team;
      patch = Object.assign({}, patch);
      delete patch.team;
      current = Object.assign({}, current, patch);
      if (t) {
        t = clone(t);
        if (!t.id) t.id = genId("team");
        var list = (current.teams || []).slice();
        var idx = -1;
        for (var i = 0; i < list.length; i++) { if (list[i].id === t.id) { idx = i; break; } }
        if (idx === -1) list.push(t); else list[idx] = t;
        current.teams = list;
        current.activeTeamId = t.id;
      } else {
        current.team = null;   // explicit clear (no active team)
      }
    } else {
      current = Object.assign({}, current, patch);
    }
    syncMirror(current);
    save();
    notify();
    return getState();
  }

  // ---- Multi-team helpers ---------------------------------------------------
  function getTeams() { return clone(current.teams || []); }
  function getActiveTeamId() { return current.activeTeamId; }

  function setActiveTeam(id) {
    var exists = (current.teams || []).some(function (t) { return t.id === id; });
    if (!exists) return getState();
    current.activeTeamId = id;
    syncMirror(current); save(); notify();
    return getState();
  }

  // Create a fresh team from `teamObj`, make it active, return its id.
  function addTeam(teamObj) {
    var t = clone(teamObj || {});
    t.id = genId("team");
    current.teams = (current.teams || []).concat([t]);
    current.activeTeamId = t.id;
    syncMirror(current); save(); notify();
    return t.id;
  }

  // Remove a team and its History/regen; the active team falls back to the first.
  function removeTeam(id) {
    var gone = null;
    current.teams = (current.teams || []).filter(function (t) {
      if (t.id === id) { gone = t; return false; }
      return true;
    });
    if (gone) {
      current.savedSessions = (current.savedSessions || []).filter(function (s) {
        return s.teamId !== id && (s.teamId != null || s.teamName !== gone.name);
      });
      current.rotationLineups = current.rotationLineups.filter(function (item) { return item.teamId !== id; });
    }
    if (current.activeTeamId === id) current.activeTeamId = (current.teams[0] || {}).id || null;
    syncMirror(current); save(); notify();
    return getState();
  }

  // ---- Custom drills + favorites -------------------------------------------
  function addCustomDrill(drill) {
    var d = clone(drill || {});
    d.id = d.id || genId("drill");
    d.custom = true;
    current.customDrills = (current.customDrills || []).concat([d]);
    syncCustomDrills(); save(); notify();
    return d.id;
  }
  function updateCustomDrill(id, patch) {
    current.customDrills = (current.customDrills || []).map(function (d) {
      return d.id === id ? Object.assign({}, d, patch, { id: id, custom: true }) : d;
    });
    syncCustomDrills(); save(); notify();
    return getState();
  }
  function removeCustomDrill(id) {
    current.customDrills = (current.customDrills || []).filter(function (d) { return d.id !== id; });
    current.favorites = (current.favorites || []).filter(function (f) { return f !== id; });
    syncCustomDrills(); save(); notify();
    return getState();
  }

  // Merge coach-authored drills into the live RR.drills library. Idempotent: it
  // strips any previously-merged custom drills first, then appends the current
  // set, so repeated calls (and edits/removals) stay consistent. Called at boot
  // after the drill files load, and after any custom-drill mutation.
  function syncCustomDrills() {
    if (!Array.isArray(RR.drills)) return;
    RR.drills = RR.drills.filter(function (d) { return !d.custom; });
    (current.customDrills || []).forEach(function (d) { RR.drills.push(clone(d)); });
  }

  function isFavorite(id) { return (current.favorites || []).indexOf(id) !== -1; }
  function toggleFavorite(id) {
    var favs = (current.favorites || []).slice();
    var i = favs.indexOf(id);
    if (i === -1) favs.push(id); else favs.splice(i, 1);
    current.favorites = favs;
    save(); notify();
    return i === -1;   // true when it is now a favorite
  }

  // Saved Ideas-feed items — kept SEPARATE from drill `favorites`, with the same
  // shape + API so the feed mirrors the favorites pattern (see js/feed.js).
  function isSavedIdea(id) { return (current.savedIdeas || []).indexOf(id) !== -1; }
  function toggleSavedIdea(id) {
    var saved = (current.savedIdeas || []).slice();
    var i = saved.indexOf(id);
    if (i === -1) saved.push(id); else saved.splice(i, 1);
    current.savedIdeas = saved;
    save(); notify();
    return i === -1;   // true when it is now saved
  }

  function getClubPractices() { return clone(current.clubPractices); }

  function isClubPracticeSaved(id) {
    return current.clubPractices.some(function (plan) { return plan.id === id; });
  }

  function writeCollection(key, items) {
    var previous = current[key];
    current[key] = items;
    save();
    if (saveFailed) current[key] = previous;
    notify();
    return !saveFailed;
  }

  function saveClubPractice(plan) {
    if (!isClubPractice(plan)) return false;
    if (isClubPracticeSaved(plan.id)) return true;
    return writeCollection("clubPractices", [clone(plan)].concat(current.clubPractices));
  }

  function removeClubPractice(id) {
    if (!isClubPracticeSaved(id)) return true;
    return writeCollection("clubPractices", current.clubPractices.filter(function (plan) { return plan.id !== id; }));
  }

  // Guest lineups stay available if the coach creates a team later.
  function accessibleLineup(item) {
    return item.teamId === null || item.teamId === current.activeTeamId;
  }

  function getRotationLineups() {
    return clone(current.rotationLineups.filter(accessibleLineup));
  }

  function saveRotationLineup(item) {
    if (!isRecord(item)) return false;
    var items = current.rotationLineups.slice();
    var index = items.findIndex(function (existing) { return existing.id === item.id; });
    var previous = items[index];
    if (previous && !accessibleLineup(previous)) return false;
    var record = Object.assign({ teamId: previous ? previous.teamId : current.activeTeamId }, item);
    if (!isRotationLineup(record) || !accessibleLineup(record) ||
        (previous && previous.teamId !== record.teamId)) return false;
    if (previous) items[index] = clone(record);
    else items.unshift(clone(record));
    return writeCollection("rotationLineups", items);
  }

  function removeRotationLineup(id) {
    var items = current.rotationLineups.filter(function (item) { return item.id !== id || !accessibleLineup(item); });
    if (items.length === current.rotationLineups.length) return false;
    return writeCollection("rotationLineups", items);
  }

  // ---- Backup / restore (no backend — a plain JSON file) --------------------
  // Player photos live in their own localStorage store (RR.photos), so the backup
  // bundles them alongside the main data; restore puts them back too. Older
  // backups (no `photos` key) import fine — photos simply stay as they are.
  function exportData() {
    return JSON.stringify({
      app: "RallyReady", schemaVersion: SCHEMA, exportedAt: new Date().toISOString(),
      data: current,
      photos: (RR.photos && RR.photos.all) ? RR.photos.all() : {}
    }, null, 2);
  }
  // A restore can only succeed if the file fits this device's localStorage
  // budget (~5MB of UTF-16 units in most browsers). Oversized files are refused
  // up front with a clear message instead of half-importing.
  var MAX_IMPORT_CHARS = 4.5 * 1024 * 1024;

  // The minimal fingerprint of RallyReady state: at least one of these keys.
  // A random JSON file (some other app's export, a stray download) has none of
  // them and is refused rather than silently replacing everything with blanks.
  function looksLikeBackup(data) {
    if (!isRecord(data)) return false;
    var KEYS = ["schemaVersion", "teams", "team", "savedSessions", "clubPractices", "rotationLineups", "customDrills", "favorites"];
    return KEYS.some(function (k) { return Object.prototype.hasOwnProperty.call(data, k); });
  }

  // Returns { ok:true, warning? } or { ok:false, error }. Replaces all local
  // data on success; on ANY failure local data is left exactly as it was.
  function importData(json) {
    try {
      if (typeof json === "string" && json.length > MAX_IMPORT_CHARS) {
        return { ok: false, error: "That backup is too large to restore on this device." };
      }
      var parsed = (typeof json === "string") ? JSON.parse(json) : json;
      var data = parsed && parsed.data ? parsed.data : parsed;
      if (parsed && parsed.app && parsed.app !== "RallyReady") {
        return { ok: false, error: "Not a RallyReady backup file." };
      }
      if (!looksLikeBackup(data)) {
        return { ok: false, error: "Not a RallyReady backup file." };
      }

      var before = current;
      current = migrate(data);
      save(true);
      if (saveFailed) {
        // The imported state didn't fit (or storage is blocked). Put the old
        // state back — disk still holds it — so nothing is half-imported.
        current = before;
        saveFailed = false;
        return { ok: false, error: "That backup couldn't be saved on this device — storage may be full." };
      }
      syncCustomDrills(); notify();

      // Restore photos only when the backup carried them, so importing an older
      // file never wipes existing photos. A photo-quota failure isn't fatal —
      // the data import above already landed — so it comes back as a warning.
      if (parsed && parsed.photos && RR.photos && RR.photos.replaceAll) {
        if (!RR.photos.replaceAll(parsed.photos)) {
          return { ok: true, warning: "Backup restored, but the photos didn't fit in storage." };
        }
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: "That file isn't valid JSON." };
    }
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return function () {};
    listeners.push(fn);
    return function unsubscribe() {
      var idx = listeners.indexOf(fn);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULTS: DEFAULTS,
    getState: getState,
    getLanguage: getLanguage,
    update: update,
    subscribe: subscribe,
    genId: genId,
    isSaveFailing: isSaveFailing,
    hasSaveConflict: function () { return conflict; },
    // multi-team
    getTeams: getTeams,
    getActiveTeamId: getActiveTeamId,
    setActiveTeam: setActiveTeam,
    addTeam: addTeam,
    removeTeam: removeTeam,
    // custom drills + favorites
    addCustomDrill: addCustomDrill,
    updateCustomDrill: updateCustomDrill,
    removeCustomDrill: removeCustomDrill,
    syncCustomDrills: syncCustomDrills,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    isSavedIdea: isSavedIdea,
    toggleSavedIdea: toggleSavedIdea,
    getClubPractices: getClubPractices,
    isClubPracticeSaved: isClubPracticeSaved,
    saveClubPractice: saveClubPractice,
    removeClubPractice: removeClubPractice,
    getRotationLineups: getRotationLineups,
    saveRotationLineup: saveRotationLineup,
    removeRotationLineup: removeRotationLineup,
    // backup
    exportData: exportData,
    importData: importData
  };
})();
