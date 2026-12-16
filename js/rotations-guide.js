// Teaching copy. Keep the server, passers, zone checks and hitter list tied
// to the same formation that is on the board, including libero replacements.
window.RR = window.RR || {};
RR.rotationsGuide = function (ro) {
  "use strict";
  const t = (en, rom) => ro ? rom : en;
  const reason = RR.rotationsReasons(ro);
  const roleNames = {
    S: t("Setter", "Ridicător"), OPP: t("Opposite", "Opus"),
    OH: t("Outside hitter", "Extremă"), MB: t("Middle blocker", "Centru"), L: "Libero"
  };
  const name = id => roleNames[id.replace(/\d/, "")] + (id.match(/\d/) ? " " + id.slice(-1) : "");
  const zone = z => t("Zone ", "Zona ") + z;
  const spots = ro ?
    ["", "dreapta spate", "dreapta față", "centru față", "stânga față", "stânga spate", "centru spate"] :
    ["", "right back", "right front", "middle front", "left front", "left back", "middle back"];
  const row = p => p.front ? t("Front row", "Linia I") : t("Back row", "Linia a II-a");
  const roles = [
    ["S", t("Takes the second ball in every rotation. Follow the orange S dot. Colors show roles. In a match only the libero wears a contrasting jersey.",
      "Ridică a doua minge în fiecare rotație. Urmărește punctul portocaliu S. Culorile indică posturile. În meci doar libero poartă tricou de altă culoare.")],
    ["OH", t("Both outsides pass. The one in front usually attacks from the left antenna.",
      "Ambele extreme preiau. Extrema din prima linie atacă de obicei din stânga.")],
    ["MB", t("The front middle leads the block and attacks quick sets. A libero can replace the back middle.",
      "Centrul din față conduce blocajul și atacă pe mingi rapide. Libero poate înlocui centrul din linia a doua.")],
    ["OPP", t("Always three places from S in the order. Usually attacks and blocks on the right when in front.",
      "E mereu la trei locuri de S în rotație. În prima linie atacă și blochează de obicei în dreapta.")],
    ["L", t("A back-row defender. L takes the back middle’s place and leaves before rotating into the front row. L cannot block, attempt a block or complete an attack from anywhere if the ball is entirely above the net at contact.",
      "Specialist în apărare. L înlocuiește centrul din spate și iese înainte de a ajunge în prima linie. L nu poate bloca, încerca un blocaj sau finaliza un atac de oriunde dacă mingea este complet deasupra fileului la lovitură.")]
  ];
  const basics = [
    [t("One setter, five hitters", "Un ridicător, cinci atacanți"),
      t("One player sets through all six rotations. The five hitting roles are two outsides, two middles and one opposite. The numbers in OH1 and OH2 tell teammates apart. A zone number tells you their place in the rotation.",
        "Un singur jucător ridică în toate cele șase rotații. Atacanții sunt două extreme, doi centri și un opus. Cifrele din OH1 și OH2 deosebesc jucătorii. Numărul zonei arată locul în rotație.")],
    [t("Read the court from the end line", "Privește din spatele liniei de fund"),
      t("Face the net. The front row reads 4, 3, 2 from left to right. The back row reads 5, 6, 1. In this lineup R1 starts with S in zone 1. Follow S through 1 → 6 → 5 → 4 → 3 → 2, then back to 1.",
        "Stai cu fața la fileu. Prima linie este 4, 3, 2 de la stânga la dreapta. Linia a doua este 5, 6, 1. În exemplul nostru R1 începe cu S în zona 1. Urmărește traseul lui S prin 1 → 6 → 5 → 4 → 3 → 2 și înapoi în 1.")],
    [t("Rotate only when you win the serve", "Rotește doar la câștigarea serviciului"),
      t("Win a rally while receiving and everyone rotates clockwise one place. Zone 2 moves to 1 to serve. Win on your own serve and the same player serves again. Lose a rally and keep your order. If you serve first in a set, zone 1 opens.",
        "Dacă ai fost la preluare și câștigi punctul, toți se rotesc un loc în sensul acelor de ceasornic. Din 2 se trece în 1 la serviciu. Când câștigi pe serviciul tău, servește același jucător. La un punct pierdut păstrezi ordinea. Dacă începi setul la serviciu, servește zona 1.")],
    [t("Check feet at service contact", "Verifică picioarele la lovitura de serviciu"),
      t("Under USAV indoor rules both teams hold order at the hit, except the server. Compare the feet last touching the floor. Part of a front player’s foot must be nearer the net than both feet of the matching back player (4/5, 3/6, 2/1). Each side player needs part of a foot nearer that sideline than the middle player’s nearest foot in that row.",
        "În sală, regulile USAV cer ambelor echipe să păstreze ordinea la lovitura de serviciu, cu excepția celui care servește. Contează ultimul contact al picioarelor cu solul. O parte a unui picior din față trebuie să fie mai aproape de fileu decât ambele picioare ale perechii din spate (4/5, 3/6, 2/1). Pe fiecare linie, o parte a piciorului jucătorului lateral trebuie să fie mai aproape de tușă decât cel mai apropiat picior al celui din centru.")],
    [t("Move on the hit", "Pleacă la lovitură"),
      t("After contact, switch to playing positions. Your row stays the same for the rally. A back-row setter can set at the net but cannot complete a block or take part in a completed block. To finish an attack on a ball entirely above net height, a back-row hitter must take off fully behind the 3 m line. Landing in front is fine. The libero can never finish that attack, even from behind the line.",
        "După lovitură, treci pe postul de joc. Linia rămâne aceeași tot schimbul. Un ridicător din spate poate ridica la fileu, dar nu poate efectua sau participa la un blocaj efectiv. Pentru a finaliza un atac la mingea complet deasupra fileului, un atacant din spate trebuie să sară complet din spatele liniei de 3 m. Poate ateriza în față. Jucătorul libero nu poate finaliza un astfel de atac nici din spatele liniei.")],
    [t("Add the libero", "Introdu jucătorul libero"),
      t("L follows the replaced player’s slot and leaves before it reaches the front row. Exchange while the ball is dead, before the service whistle, through the libero replacement zone by your bench. Normally a completed rally separates replacements. USAV permits L to serve in one service-order position per set. Here L never serves.",
        "L preia locul jucătorului înlocuit și iese înainte ca acesta să ajungă în prima linie. Schimbul se face când mingea e afară din joc, înaintea fluierului de serviciu, prin zona de înlocuire de lângă bancă. De regulă, între înlocuiri se joacă un schimb complet. USAV permite ca L să servească într-o singură poziție pe set. Aici L nu servește.")],
    [t("Compare the same rotation", "Compară aceeași rotație"),
      t("Receiving and Serving show two situations for the same lineup. If you win on receive, go to the next rotation before serving. If you lose your serve, stay in this rotation and choose Receiving.",
        "Preluare și Serviciu arată două situații pentru aceeași ordine. Dacă ai câștigat la preluare, treci la rotația următoare înainte de serviciu. Dacă ai pierdut serviciul, rămâi în această rotație și alege Preluare.")]
  ];

  function relative(p, f, serving) {
    const links = RR.rotations.neighbours(p.zone, serving);
    if (!links.length) return t("Serve from behind the end line, between the extensions of the sidelines. Keep off the line at contact or takeoff.",
      "Servește din spatele liniei de fund, între prelungirile liniilor laterale. Nu călca linia la lovitură sau la desprindere.");
    const directions = ro ? {left: "la stânga de", right: "la dreapta de", ahead: "în fața lui", behind: "în spatele lui"} :
      {left: "left of", right: "right of", ahead: "in front of", behind: "behind"};
    const left = links.find(([d]) => d === "right");
    const right = links.find(([d]) => d === "left");
    const parts = [];
    if (left && right) parts.push(t("between ", "între ") + f.by(left[1]).label + t(" and ", " și ") + f.by(right[1]).label);
    for (const [d, z] of links) {
      if (left && right && (d === "left" || d === "right")) continue;
      parts.push(directions[d] + " " + f.by(z).label);
    }
    return t("Stay ", "Rămâi ") + parts.join(", ") + ".";
  }

  const receive = [
    t("OH1 drops back on the right to pass. S stays behind OH1 and right of the middle passer. Leave the right sideline clear for S.",
      "OH1 se retrage la preluare în dreapta. S rămâne în spatele lui OH1 și la dreapta celui din centru. Lasă liber culoarul de lângă tușa dreaptă pentru S."),
    t("OH2 drops to pass on the left. S can start close to the net in zone 6 if she stays behind OPP and between the other two backs.",
      "OH2 se retrage în stânga la preluare. S poate porni aproape de fileu în zona 6 dacă rămâne în spatele lui OPP și între ceilalți doi din linia a doua."),
    t("Bring S forward on the left, still behind MB2 and left of OH1. OH2 drops to pass but stays in front of OH1.",
      "Adu S aproape de fileu în stânga, în spatele lui MB2 și la stânga lui OH1. OH2 coboară la preluare dar rămâne în fața lui OH1."),
    t("Group the front row on the left. S is left of MB2 and MB2 is left of OH2. Even as the left passer, OH2 is still rightmost among the front three.",
      "Grupează prima linie în stânga. S este la stânga lui MB2, iar MB2 la stânga lui OH2. Deși preia în stânga, OH2 rămâne cel mai din dreapta dintre cei trei din față."),
    t("S starts between OH1 and MB2. OPP can step forward out of the pass as long as she stays behind S and between the other backs.",
      "S pornește între OH1 și MB2. OPP poate avansa în afara preluării dacă rămâne în spatele lui S și între ceilalți doi din linia a doua."),
    t("OH1 passes left, still right of MB1 and ahead of OH2. OPP stays short and left of OH2, then covers right back after contact.",
      "OH1 preia în stânga, la dreapta lui MB1 și în fața lui OH2. OPP stă avansat, la stânga lui OH2, apoi acoperă dreapta spate după lovitură.")
  ];
  const attack = [
    t("S goes around OH1 to set. On this first ball OPP hits left and OH1 hits right. That saves a long crossing run after the pass.",
      "S ocolește OH1 și ridică. La prima minge OPP atacă din stânga și OH1 din dreapta. Astfel evită o încrucișare lungă după preluare."),
    t("S takes the short route to the target. OPP moves wide to the right. MB1 circles behind S for a quick set in the middle.",
      "S pleacă pe drumul scurt spre țintă. OPP se deschide în dreapta. MB1 trece prin spatele lui S pentru o minge rapidă pe centru."),
    t("S runs diagonally from the left. MB2 lets S through, then closes to the middle. If the pass drifts away, set a high ball to OH2.",
      "S aleargă diagonal din stânga. MB2 lasă loc lui S și apoi vine în centru. La o preluare imprecisă, ridică înalt la OH2."),
    t("S travels along the net. MB2 moves into the middle to approach. OH2 is already on the left and can get wide quickly after passing.",
      "S trece pe lângă fileu. MB2 intră pe centru pentru elan. OH2 este deja în stânga și se poate deschide rapid după preluare."),
    t("S slides right and MB2 comes inside for a quick attack. Keep OH1 wide for a high outside set if the middle is late.",
      "S se deplasează spre dreapta și MB2 intră pentru atac rapid. OH1 se deschide în stânga pentru o minge înaltă dacă centrul întârzie."),
    t("S takes a short step to the target. MB1 comes in from the left. OH1 widens toward the left sideline after the pass to prepare her approach.",
      "S face un pas scurt la țintă. MB1 vine din stânga. După preluare OH1 se deschide spre tușa stângă pentru elan.")
  ];

  function assignment(p, serving, r) {
    const x = p.steps[2][0];
    if (serving) {
      if (p.front) return (x < 3 ? t("Block on the left.", "Blochează în stânga.") :
        x > 6 ? t("Block on the right.", "Blochează în dreapta.") :
          t("Read the setter and close the block to either side.", "Citește ridicătorul și închide blocajul la ambele margini."));
      return (x < 3 ? t("Defend left back.", "Apără în stânga spate.") :
        x > 6 ? t("Defend right back.", "Apără în dreapta spate.") :
          t("Defend deep in the middle.", "Apără lung în centru.")) +
        (p.role === "S" ? t(" Release to set after a teammate digs.", " Pleacă la ridicare după apărarea unui coleg.") : "");
    }
    if (p.role === "S") return attack[r - 1];
    const first = p.passes ? t("Call the serve in your lane. ", "Strigă la mingea din culoarul tău. ") :
      t("Let the three passers take the serve. ", "Lasă serviciul celor trei de la preluare. ");
    if (p.front) return first + (x < 3 ? t("Prepare to hit on the left.", "Pregătește atacul în stânga.") :
      x > 6 ? t("Prepare to hit on the right.", "Pregătește atacul în dreapta.") :
        t("Approach through the middle for a quick set.", "Pornește pe centru pentru o minge rapidă."));
    return first + (x < 3 ? t("Cover the hitter on the left.", "Asigură atacantul în stânga.") :
      x > 6 ? t("Cover on the right. Stay behind 3 m for a back-row takeoff.", "Asigură în dreapta. Sari din spatele liniei de 3 m pentru atac din linia a doua.") :
        t("Cover deep in the middle for a ball coming off the block.", "Asigură lung în centru pentru o minge respinsă din blocaj."));
  }

  function lesson(f, r, phase, serving) {
    const s = f.setter;
    const list = group => group.map(p => p.label).join(" · ");
    const who = f.nextServer;
    const rights = s.front ? t("S can block on the right after switching.", "S poate bloca în dreapta după schimbarea locurilor.") :
      t("S can set at the net but must stay out of the block.", "S poate ridica la fileu, dar nu participă la blocaj.");
    if (!phase) return {
      image: r === 1 ? "set" : "huddle",
      heading: t("Setter in zone ", "Ridicător în zona ") + s.zone,
      body: t("Find S at " + spots[s.zone] + ". " + (s.front ?
        "With the setter in front, two other front-row players can attack." :
        "With the setter in back, all three players in front can attack."),
        "Caută S în " + spots[s.zone] + ". " + (s.front ?
        "Cu ridicătorul în față, ceilalți doi din prima linie pot ataca." :
        "Cu ridicătorul în spate, toți cei trei jucători din față pot ataca.")),
      facts: [[t("Front-row hitters", "Atacanți din față"), list(f.hitters)],
        [t("If we serve in R", "Dacă servim în R") + r, f.server]],
      cue: t("Win the serve back? Rotate clockwise once. " + who + " moves from zone 2 to 1 to serve.",
        "Ai câștigat serviciul? Rotește o dată în sensul acelor de ceasornic. " + who + " trece din zona 2 în 1 la serviciu.")
    };
    if (phase === 1 && !serving) return {
      image: "pass", heading: t("Hold until contact", "Așteaptă lovitura"),
      body: receive[r - 1],
      facts: [[t("Passers, left to right", "Preluare, de la stânga"), list(f.passers)],
        [t("Second ball", "A doua minge"), name("S") + " · S"]],
      cue: t("Freeze at the hit. Check S first. ", "Oprește la lovitură. Verifică întâi S. ") + relative(s, f, false)
    };
    if (phase === 1) return {
      image: "serve", heading: f.server + t(" serves", " servește"),
      body: t("The zone 1 player can serve anywhere behind the end line between the extended sidelines. Here she serves from the " +
        ["right", "middle", "left"][(r-1)%3] + " to reach defense quickly. Keep the ball visible to the receivers.",
        "Jucătorul din zona 1 poate servi de oriunde din spatele liniei de fund, între prelungirile tușelor. Aici servește " +
        ["din dreapta", "din centru", "din stânga"][(r-1)%3] + " ca să ajungă rapid în apărare. Lasă mingea la vedere."),
      facts: [[t("Front row", "Prima linie"), list(f.players.slice(0, 3))],
        [t("On court in back", "Pe teren în spate"), list(f.players.slice(3, 5))]],
      cue: t("Win this rally and " + f.server + " serves again. Lose it and receive in R" + r + " without rotating.",
        "Dacă iei punctul, " + f.server + " servește din nou. Dacă pierzi, treci la preluare în R" + r + " fără rotație.")
    };
    const ordered = f.players.slice().sort((a, b) => a.steps[2][0] - b.steps[2][0]);
    if (serving) return {
      image: "huddle", heading: t("Move to defense", "Treci în apărare"),
      body: t("After the serve, " + f.server + " steps in. The front row gets ready to block. The back row spreads to dig, with the middle defender deepest.",
        "După serviciu, " + f.server + " intră pe teren. Prima linie pregătește blocajul. Linia a doua se deschide în apărare, cu jucătorul din centru mai retras."),
      facts: [[t("Block, left to right", "Blocaj, de la stânga"), list(ordered.filter(p => p.front))],
        [t("Dig, left to right", "Apărare, de la stânga"), list(ordered.filter(p => !p.front))]],
      cue: rights + " " + t("If S digs, call a backup setter.", "Dacă S apără, anunță cine ridică în locul lui.")
    };
    return {
      image: "set", heading: t("Release to attack", "Pregătește atacul"),
      body: attack[r - 1],
      facts: [[t("Hitters, left to right", "Atac, de la stânga"), list(ordered.filter(p => f.hitters.includes(p)))],
        [t("Setting target", "Ținta ridicării"), t("Right of center", "Dreapta de centru")]],
      cue: rights + " " + t("Switching spots never changes row status.", "Schimbarea locului nu schimbă linia.")
    };
  }

  // Describe the worked example at the hit, regardless of the animation frame.
  // A zone is a place in the service order. Passing and blocking lanes can differ.
  function breakdown(f, r, serving) {
    const at = z => f.by(z).label;
    const checks = RR.rotations.alignment(f, serving);
    const overlaps = checks.filter(check => check.second);
    const service = checks.find(check => check.axis === "serve");
    const title = serving ? [
      t("The two ends switch", "Jucătorii de la margini schimbă locurile"),
      t("A switch on the right", "Schimb în dreapta"),
      t("A switch on the left", "Schimb în stânga")
    ][(r - 1) % 3] : [
      t("OH1 passes on the right", "OH1 preia în dreapta"),
      t("S starts just behind OPP", "S pornește chiar în spatele lui OPP"),
      t("A shortcut from left back", "Un drum scurt din stânga spate"),
      t("The left-side stack", "Prima linie se grupează în stânga"),
      t("OPP steps out of the pass", "OPP iese din preluare"),
      t("OH1 passes on the left", "OH1 preia în stânga")
    ][r - 1];
    const insight = serving ? [
      t(`Wait for ${at(1)} to hit the serve. ${at(4)} crosses along the net to block on the right. ${at(2)} goes behind ${at(3)} to block on the left.`,
        `Așteaptă ca ${at(1)} să servească. ${at(4)} trece pe lângă fileu la blocaj în dreapta. ${at(2)} trece prin spatele lui ${at(3)} la blocaj în stânga.`),
      t(`${at(4)} holds the left side. As soon as ${at(1)} serves, ${at(3)} moves right along the net and ${at(2)} slips behind to block in the middle.`,
        `${at(4)} rămâne în stânga. Imediat ce ${at(1)} servește, ${at(3)} trece în dreapta pe lângă fileu și ${at(2)} trece prin spate la blocaj în centru.`),
      t(`${at(2)} holds the right side. Once ${at(1)} serves, ${at(3)} moves left along the net and ${at(4)} steps behind to block in the middle.`,
        `${at(2)} rămâne în dreapta. După ce ${at(1)} servește, ${at(3)} trece în stânga pe lângă fileu și ${at(4)} trece prin spate la blocaj în centru.`)
    ][(r - 1) % 3] : receive[r - 1];
    return {
      title, insight, passed: overlaps.filter(check => check.ok).length, total: overlaps.length,
      serverOK: service?.ok,
      rows: f.players.map(p => ({ p, rule: relative(p, f, serving), why: reason(p, f, r, serving) }))
    };
  }

  return { t, name, zone, spots, row, roles, basics, relative, reason, breakdown, assignment, lesson };
};
