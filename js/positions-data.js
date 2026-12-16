// positions-data.js — the canonical volleyball POSITION content (data only).
//
// One entry per position the roster offers (keys match the exact strings in
// RR.positions.LIST, which roster/players write onto each player). Each guide is
// real, coachable youth-volleyball content: what the role does, front- and
// back-row responsibilities, "say this" technique cues, common mistakes with a
// fix, where they line up, and a deterministic YouTube SEARCH url (never a guessed
// video id — see the brief). RR.positions (js/positions.js) reads this; the
// Position Coaching screen (js/positions-ui.js) renders it. No DOM here.
window.RR = window.RR || {};

// Deterministic "how to <q> volleyball" search url — same convention as drills.
function rrPositionVideo(q) {
  return "https://www.youtube.com/results?search_query=" +
    encodeURIComponent("how to " + q + " volleyball");
}

// Display order (front-court to back-court, setter first as the offense hub).
RR.POSITION_ORDER = [
  "Setter", "Outside hitter", "Opposite",
  "Middle blocker", "Libero", "Defensive specialist"
];

// startZones refer to the 5–1 lesson's first rotation, before switching to
// playing positions. L and DS show example replacements in that same lineup.
RR.POSITION_GUIDES = {
  "Setter": {
    abbr: "S",
    tagline: "The quarterback who runs the offense.",
    blurb: "The setter takes the team's second contact and delivers hittable balls to the attackers, choosing who swings and controlling the tempo of the offense. It's the on-court decision-maker — quick feet, soft consistent hands, and calm leadership matter more than height.",
    focusSkills: ["Setting", "Ball Control", "Defense"],
    startZones: [1],
    responsibilities: {
      front: [
        "Beat the ball to the target (just right of middle-front) and square up to the left antenna before it arrives.",
        "Deliver consistent, hittable sets; push the ball 1–2 feet off the net so hitters can swing away from the block.",
        "Run the offense — distribute to your hot hitter and change tempo and location to beat the block.",
        "Be the backup attacker: dump the second ball over on a tight pass to keep the defense honest."
      ],
      back: [
        "On serve receive, hold your order until the server hits the ball. Then move to the setting target near the net.",
        "You can set at the net. Stay out of the block and never finish an attack from the front zone if the ball is entirely above the net at contact.",
        "After you set, move — cover your hitter's tip-back or get ready to dig a roll shot.",
        "Play out-of-system balls high to the pins so a hitter still gets a swing."
      ]
    },
    cues: [
      "Beat the ball to the spot — get there early and stopped, then set with your legs, not just your hands.",
      "Meet the ball above your forehead with relaxed hands and extend toward the target.",
      "Square your hips and shoulders to the target so every set looks the same to the blockers.",
      "Set the ball, then move: cover your hitter or get ready to dig the tip."
    ],
    mistakes: [
      { miss: "Reaching with the arms instead of moving the feet to the ball.", fix: "Sprint to the spot first and arrive balanced, so the legs power the set." },
      { miss: "Setting tight to the net so hitters get stuffed.", fix: "Aim the set a foot or two off the net and let it drop into the swing." },
      { miss: "Telegraphing by turning the body toward the target early.", fix: "Hold a neutral, square base until the last instant so the block can't read you." },
      { miss: "Spinny, 'double' hands on the set.", fix: "Contact both hands at the same instant and push — don't throw or carry." }
    ],
    rotation: "One setter runs all six rotations in a 5–1. Start in zone 1 in this example. With the setter in the back row (1, 6, 5), all three front-row teammates can hit. With the setter in front (4, 3, 2), two other front-row hitters are available."
  },

  "Outside hitter": {
    abbr: "OH",
    tagline: "The go-to attacker on the left pin.",
    blurb: "Outside hitters usually attack on the left and handle many of the team's difficult sets. They also pass serves and defend in the back row. Agree on who covers each gap between passers.",
    focusSkills: ["Passing", "Hitting", "Serving", "Defense"],
    startZones: [2, 5],
    responsibilities: {
      front: [
        "Attack the high outside ball — including tough, off-the-net sets — and stay aggressive.",
        "Block the opponent's right-side attacker.",
        "Score smart: tip and roll-shot when the block is well formed, swing hard when it isn't."
      ],
      back: [
        "Pass serve receive — you're a primary passer in most systems.",
        "Move to your assigned defensive spot after the serve and read the hitter's angle.",
        "Be ready for the back-row 'pipe' attack when the offense calls it."
      ]
    },
    cues: [
      "Quick, big last two steps — left-right-left for a righty — and swing both arms back to load the jump.",
      "Contact the ball at full reach with a fast wrist snap to hit down into the court.",
      "Hit the ball in front of your hitting shoulder — adjust your approach to the set, don't drift under it.",
      "See the block in the air: tip or hit high off the hands when it's set, swing hard when it's split."
    ],
    mistakes: [
      { miss: "Approaching too early and waiting under the ball.", fix: "Time it so you're moving and exploding up as the ball drops to swing height." },
      { miss: "Slow, low-elbow swing with no snap.", fix: "Lead with a high elbow and a fast hand for power and topspin." },
      { miss: "Always hammering cross-court into the block.", fix: "Mix line, tip, and high-hands shots so the defense can't cheat one angle." },
      { miss: "Forgetting to pass because they're thinking about hitting.", fix: "Pass first, THEN transition off the net to attack — every rally starts with the pass." }
    ],
    rotation: "Start OH1 in zone 2 and OH2 in zone 5. They stay three spots apart in the serving order, so one is always in front. In this first rotation, OH1 passes on the right and stays there for the first attack."
  },

  "Opposite": {
    abbr: "OPP",
    tagline: "The right-side attacker and primary blocker.",
    blurb: "The opposite is three spots from the setter in the serving order. Many teams keep the opposite out of serve receive to prepare for a right-side attack. They often block the other team's outside hitter and can be the backup setter.",
    focusSkills: ["Hitting", "Blocking", "Serving"],
    startZones: [4],
    responsibilities: {
      front: [
        "Usually attack on the right. In our R1 receive pattern, stay left for the first attack.",
        "Be the primary blocker against the opponent's left-side hitter — usually their main scorer.",
        "If you're the backup setter, call for the second ball when the setter takes the first."
      ],
      back: [
        "For a right-back attack above the net, take off behind the 3 m line without touching it. You can land in front.",
        "Play right-back defense and cover tips behind the block.",
        "Serve aggressively — opposites often carry one of the team's biggest serves."
      ]
    },
    cues: [
      "Approach from outside the antenna and turn the ball back into the court.",
      "Block the opponent's best hitter — press over the net and take away their cross-court angle.",
      "Stay ready to back-set or right-side set the instant the setter takes the first ball."
    ],
    mistakes: [
      { miss: "Drifting under right-side sets and hitting into the antenna.", fix: "Approach from wide so the ball stays in front of your hitting shoulder." },
      { miss: "Late, reaching blocks against the outside hitter.", fix: "Watch the setter's hands, move early, and press the block straight over the net." }
    ],
    rotation: "With the setter in zone 1, the opposite starts in zone 4. On serve receive, keep the opposite on the left for the first attack. On our serve, have the opposite move right to block once the ball is hit."
  },

  "Middle blocker": {
    abbr: "MB",
    tagline: "The net's first line of defense and quick attacker.",
    blurb: "The middle blocker reads the setter and blocks across the whole net, then hits fast quick-sets to beat the block before it forms. Middles cover the most lateral ground at the net and are usually replaced by the libero in the back row so they can focus on front-row work.",
    focusSkills: ["Blocking", "Hitting"],
    startZones: [3, 6],
    responsibilities: {
      front: [
        "Block the middle and close the block on the pins — you set the team's blocking tempo.",
        "Hit quick sets (a '1' or a slide) to beat the block before it's formed.",
        "Be the loud communicator at the net: call the other team's middle and help close the block."
      ],
      back: [
        "Middles usually rotate out for the libero in the back row.",
        "If you stay in, serve and play simple, disciplined back-row defense."
      ]
    },
    cues: [
      "Watch the setter, not the ball — read where the set is going and move to close the block there.",
      "Press your hands over the net and squeeze the ball; land balanced without touching the net.",
      "On the quick attack, be in the air as the setter releases — beat the block, don't wait for it."
    ],
    mistakes: [
      { miss: "Ball-watching and reacting to the pins too late.", fix: "Track the setter's hands and shoulders to read the set early." },
      { miss: "Swinging the arms sideways and netting on the block.", fix: "Jump straight up, press over, and pull the hands back down on landing." },
      { miss: "A slow approach, so the quick set arrives too fast.", fix: "Be moving as the pass comes up, loading your jump as the setter touches the ball." }
    ],
    rotation: "Start MB1 in zone 3 and MB2 in zone 6. The middles stay three spots apart, so one is always in front to block. A libero can replace the back-row middle."
  },

  "Libero": {
    abbr: "L",
    tagline: "The back-row defensive captain in the off-colour jersey.",
    blurb: "The libero wears a contrasting jersey and leads the back row in serve receive and defense. Libero replacements do not count against the team's substitutions. Normally a rally must finish between two replacements.",
    focusSkills: ["Passing", "Defense", "Ball Control"],
    startZones: [6],
    responsibilities: {
      front: [
        "A libero cannot play a front-row position, block or attempt to block. From anywhere on court, a libero cannot complete an attack if the ball is entirely above the net at contact."
      ],
      back: [
        "Pass the bulk of serve receive with a platform that lands right at the setter's target.",
        "Play the team's best defense — read the hitter and dig the hard-driven ball.",
        "Run down free balls and tips, and be the on-court voice for the back-row defense.",
        "When the setter digs, use your forearms in the front zone. If you set with your fingers overhead from that zone, a teammate cannot complete an attack on that ball while it is entirely above the net."
      ]
    },
    cues: [
      "Get to the spot early and stop — pass from a balanced, still platform, not on the move.",
      "Angle the platform to the target and let the ball play off it; absorb, don't swing.",
      "Watch the hitter's arm and shoulders to read the dig, and stay low in your defensive stance.",
      "Be loud — call the ball, call the seam, and direct the back row."
    ],
    mistakes: [
      { miss: "Swinging the arms at the pass.", fix: "Set a still platform and let the ball rebound to target — the legs do the work." },
      { miss: "Standing tall in defense and getting handcuffed by hard hits.", fix: "Stay low with weight forward so you can play the ball up off a hard swing." },
      { miss: "Drifting while passing, so the ball shanks off at an angle.", fix: "Beat the ball to the spot, stop, and pass square to the setter." }
    ],
    rotation: "After the referee checks the starting six, the libero can replace MB2 in zone 6. Bring MB2 back when that spot reaches zone 4. Under USA Volleyball indoor rules, the libero can serve in one spot in the order per set."
  },

  "Defensive specialist": {
    abbr: "DS",
    tagline: "A back-row sub who passes and plays defense.",
    blurb: "A defensive specialist (DS) strengthens passing and defense. The DS wears the team jersey, uses a regular substitution and can serve in the spot they take over.",
    focusSkills: ["Passing", "Defense", "Serving"],
    startZones: [5],
    responsibilities: {
      front: [
        "Defensive specialists are back-row players — they're usually subbed out before rotating to the front row."
      ],
      back: [
        "Pass serve receive and play defense in place of a weaker back-row passer.",
        "Serve tough — a DS often comes in as a serving and passing upgrade.",
        "Cover tips and chase down free balls; keep every rally alive."
      ]
    },
    cues: [
      "Beat the ball to the spot and pass from a balanced platform aimed at the setter.",
      "Stay low and read the hitter so you're ready to dig the hard swing.",
      "Communicate constantly — call the ball and call the seam."
    ],
    mistakes: [
      { miss: "Passing on the move and shanking the ball.", fix: "Get there early, stop, and present a still platform to target." },
      { miss: "Serving tentatively when subbed in specifically to serve.", fix: "Trust your routine and serve aggressively at a target zone." }
    ],
    rotation: "In this example the DS takes OH2's place in zone 5. At the next side-out that spot moves to zone 4. You can bring OH2 back with a legal substitution or let the DS play in the front row."
  }
};

// Attach the deterministic search url to each guide (kept here so the content
// above stays readable and the url convention lives in exactly one place).
Object.keys(RR.POSITION_GUIDES).forEach(function (name) {
  RR.POSITION_GUIDES[name].videoUrl = rrPositionVideo("play " + name.toLowerCase());
});
