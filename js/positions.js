// positions.js — position coaching API (RR.positions).
//
// The single source of truth for the position NAMES the app uses (consumed by the
// roster/players selects and the Drills "Position" filter), plus the logic that
// turns the static guides in positions-data.js into useful, live coaching:
//   • focusSkills(pos)          — which library skill categories the role lives in
//   • recommendedDrills(pos,t)  — real RR.drills for the role, tuned to age band
//   • ageEmphasis(team)         — how much to specialise at the team's age (youth
//                                 philosophy: broad at 8–12, specialise at 15+)
//   • rotationSpec(pos)         — a court-diagram spec (for RR.diagram.figure)
// No DOM here — pure data + helpers, so it loads early alongside the drill data.
window.RR = window.RR || {};

RR.positions = (function () {
  "use strict";

  var GUIDES = RR.POSITION_GUIDES || {};
  // The coachable positions, in display order.
  var LIST = (RR.POSITION_ORDER || []).slice();
  // The full set offered in a player <select>: a leading blank ("no position
  // yet") + the coachable roles + an "exploring" option for young players.
  var SELECT_OPTIONS = [""].concat(LIST).concat(["Not sure yet"]);

  function isCoachable(pos) { return !!(pos && GUIDES[pos]); }
  function get(pos) { return GUIDES[pos] || null; }
  function abbr(pos) { return (GUIDES[pos] && GUIDES[pos].abbr) || ""; }
  function focusSkills(pos) {
    return (GUIDES[pos] && GUIDES[pos].focusSkills) ? GUIDES[pos].focusSkills.slice() : [];
  }

  // A drill is in the team's age band when its [ageMin,ageMax] overlaps it.
  // Mirrors the rule the Drills browser uses (js/drills-ui.js).
  function inBand(drill, band) {
    return !band || (drill.ageMin <= band.max && drill.ageMax >= band.min);
  }

  // Real drills for a position: those whose skill is one of the role's focus
  // skills, intersected with the team's age band, staples first then easiest, so
  // a coach sees the most useful, age-appropriate options. `opts.limit` caps the
  // list (default 8); `opts.ignoreAge` shows the whole library for the role.
  function recommendedDrills(pos, team, opts) {
    opts = opts || {};
    var skills = focusSkills(pos);
    if (!skills.length || !Array.isArray(RR.drills)) return [];
    var band = (team && !opts.ignoreAge && RR.team && RR.team.ageRange)
      ? RR.team.ageRange(team.ageGroup) : null;

    var matches = RR.drills.filter(function (d) {
      return skills.indexOf(d.skill) !== -1 && inBand(d, band);
    });
    // Order: ranked by the role's own skill priority, then staples, then easier
    // first, then name — a stable, sensible teaching order.
    matches.sort(function (a, b) {
      var sa = skills.indexOf(a.skill), sb = skills.indexOf(b.skill);
      if (sa !== sb) return sa - sb;
      if (!!b.isStaple !== !!a.isStaple) return (b.isStaple ? 1 : 0) - (a.isStaple ? 1 : 0);
      if (a.difficulty !== b.difficulty) return a.difficulty - b.difficulty;
      return String(a.name).localeCompare(String(b.name));
    });
    var limit = opts.limit || 8;
    return matches.slice(0, limit);
  }

  // Age-appropriate specialisation guidance. Youth-development reality: at 8–12
  // everyone should rotate through every position; specialisation is real by
  // 15+. Keyed off the team's age band (RR.team.ageRange) so it's always honest.
  function ageEmphasis(team) {
    var min = 13;   // default to the "starting to specialise" message
    if (team && RR.team && RR.team.ageRange) {
      var band = RR.team.ageRange(team.ageGroup);
      if (band && typeof band.min === "number") min = band.min;
    } else {
      return {
        stage: "Position coaching",
        text: "Set up your team to tune this to their age. As a rule of thumb: young players should try every position, while older players can specialise."
      };
    }
    if (min <= 12) {
      return {
        stage: "Keep it broad at this age",
        text: "At this age, rotate every player through every position and chase touches over titles. Use these guides to teach the IDEAS of each role — don't lock a young player into one spot yet."
      };
    }
    if (min <= 14) {
      return {
        stage: "Start introducing positions",
        text: "Players can start to specialise now. Give each player a primary position and a secondary one, but keep developing all-round skills so nobody is one-dimensional."
      };
    }
    return {
      stage: "Specialise and refine",
      text: "These are old enough to own a position. Use these guides to sharpen role-specific skills, systems, and decisions — while keeping serve and pass sharp for everyone."
    };
  }

  // ---- Rotation / overlap court diagram -------------------------------------
  // Shared with the starting-lineup builder. Metres from the left sideline
  // and net on our 9 m × 9 m side. These are teaching spots, not fixed boxes.
  var ZONES = [
    { z: 1, x: 7.5, y: 6,   row: "back",  label: "Zone 1 · back-right" },
    { z: 2, x: 7.5, y: 1.5, row: "front", label: "Zone 2 · front-right" },
    { z: 3, x: 4.5, y: 1.5, row: "front", label: "Zone 3 · front-middle" },
    { z: 4, x: 1.5, y: 1.5, row: "front", label: "Zone 4 · front-left" },
    { z: 5, x: 1.5, y: 6,   row: "back",  label: "Zone 5 · back-left" },
    { z: 6, x: 4.5, y: 6,   row: "back",  label: "Zone 6 · back-middle" }
  ];
  function rotationSpec(pos) {
    var g = get(pos);
    var starts = (g && g.startZones) || [];
    var order = RR.rotations && RR.rotations.order;
    var t = RR.i18n ? RR.i18n.t : function (s) { return s; };
    var players = ZONES.map(function (zone) {
      var here = starts.indexOf(zone.z) !== -1;
      var role = order && order[zone.z - 1];
      if (here && (!role || g.abbr === "L" || g.abbr === "DS")) role = g.abbr;
      return {
        x: zone.x, y: zone.y,
        team: here ? "a" : "n",
        label: String(zone.z),
        note: role || ""
      };
    });
    // Keep the live SVG. The static role illustrations show playing bases,
    // which can differ from the order at the start of this rotation.
    return {
      title: t("5–1 example · Rotation 1") + (g ? " · " + g.abbr : ""),
      w: 9, h: 9, net: 0, lines: [{ y: 3 }],
      players: players,
      legend: [
        { tone: "a", text: "Selected role" },
        { tone: "n", text: "Other players" }
      ],
      caption: t("Net at the top. Numbers mark zones. When you win back the serve, move one spot clockwise (1 → 6 → 5 → 4 → 3 → 2 → 1).")
    };
  }

  return {
    LIST: LIST,
    ZONES: ZONES,
    SELECT_OPTIONS: SELECT_OPTIONS,
    GUIDES: GUIDES,
    isCoachable: isCoachable,
    get: get,
    abbr: abbr,
    focusSkills: focusSkills,
    recommendedDrills: recommendedDrills,
    ageEmphasis: ageEmphasis,
    rotationSpec: rotationSpec
  };
})();
