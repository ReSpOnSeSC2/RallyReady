// Why each player starts here at service contact in the guided formations.
window.RR = window.RR || {};
RR.rotationsReasons = function (ro) {
  "use strict";
  const t = (en, rom) => ro ? rom : en;

  // In R2 and R5 the left and right passers are the two outsides.
  const wideOutsides = {
    4: me => t(`${me} drops back along the left sideline to pass. That leaves room to build speed for a left-side attack.`,
      `${me} se retrage la preluare lângă tușa stângă. De aici are loc să își ia elan pentru atacul din stânga.`),
    5: (me, at) => t(`${me} shifts toward the middle to cover deep serves between ${at(4)} and ${at(1)}.`,
      `${me} se apropie de centru ca să preia serviciile lungi dintre ${at(4)} și ${at(1)}.`),
    1: (me, at) => t(`${me} stays wide to take serves down the right sideline while ${at(5)} covers the middle.`,
      `${me} stă aproape de tușa dreaptă ca să preia serviciile pe linie, iar ${at(5)} acoperă centrul.`)
  };

  // In R3 and R6 the front-row outside rotates through the middle.
  const outsideInMiddle = {
    4: (me, at) => t(`${me} starts close to the left antenna so ${at(3)} can pass on the left and still be to the right of ${me}.`,
      `${me} pornește lângă antena stângă pentru ca ${at(3)} să poată prelua în stânga, rămânând la dreapta lui ${me}.`),
    3: (me, at) => t(`${me} drops back just to the right of ${at(4)} to pass on the left, only a few steps from the attack.`,
      `${me} se retrage puțin la dreapta lui ${at(4)}. De aici poate prelua în stânga și începe elanul în doar câțiva pași.`),
    6: (me, at) => t(`${me} stands deeper so ${at(3)} can drop back to pass on the left without stepping behind ${me}.`,
      `${me} stă mai în spate, astfel încât ${at(3)} să poată coborî la preluare în stânga fără să treacă în spatele lui ${me}.`),
    1: (me, at) => t(`${me} takes the right sideline so ${at(6)} can stay deep in the middle and reach serves to either side.`,
      `${me} acoperă tușa dreaptă, iar ${at(6)} poate rămâne în centru spate pentru a ajunge la serviciile din ambele părți.`)
  };

  const receive = [
    {
      4: () => t("With OPP already wide on the left, OH1 can attack on the right. Neither hitter has to cross the court.",
        "Cu OPP deja lângă tușa stângă, OH1 poate ataca în dreapta. Niciunul dintre atacanți nu trebuie să traverseze terenul."),
      3: () => t("MB1 stays near the net between OPP and OH1, ready for a quick set if the pass is good.",
        "MB1 stă lângă fileu între OPP și OH1, gata de atac rapid după o preluare bună."),
      2: () => t("OH1 drops back to pass on the right but leaves the sideline clear for S to run past.",
        "OH1 se retrage la preluare în dreapta, dar lasă tușa liberă ca S să poată trece spre fileu."),
      5: () => t("OH2 covers the left sideline so OPP can stay near the net and prepare to attack.",
        "OH2 acoperă tușa stângă pentru ca OPP să poată rămâne lângă fileu și să pregătească atacul."),
      6: me => t(`${me} starts a step deeper than both outsides to reach long serves between OH2 and OH1.`,
        `${me} stă cu un pas în spatele celor două extreme ca să ajungă la serviciile lungi dintre OH2 și OH1.`),
      1: () => t("S starts deep to give OH1 room to pass and close to the sideline for a clear run to the net.",
        "S stă în spate ca să lase loc lui OH1 la preluare și aproape de tușă pentru a avea drum liber spre fileu.")
    },
    {
      ...wideOutsides,
      3: () => t("OPP starts close to the net so S can stand just behind OPP, already near the setting target.",
        "OPP stă lângă fileu, astfel încât S să poată porni chiar în spatele lui OPP, aproape de locul ridicării."),
      2: () => t("MB1 starts a step off the net to leave OPP a clear path along the net to the right.",
        "MB1 pornește la un pas de fileu pentru a lăsa lui OPP loc să treacă spre dreapta pe lângă fileu."),
      6: () => t("S steps forward between the two back passers to shorten the run to the net for the second ball.",
        "S avansează între cei doi jucători din spate de la preluare ca să ajungă mai repede la fileu pentru a doua minge.")
    },
    {
      ...outsideInMiddle,
      2: () => t("OPP stays near the right antenna so the team has a right-side attack even while OH2 is passing.",
        "OPP rămâne lângă antena dreaptă, astfel încât echipa să aibă o opțiune de atac în dreapta cât timp OH2 preia."),
      5: () => t("S starts in front of the passers to cut the diagonal run from left back to the setting target.",
        "S pornește în fața celor de la preluare ca să scurteze drumul pe diagonală din stânga spate până la locul ridicării.")
    },
    {
      4: () => t("S starts closest to the left sideline to make room for both MB2 and OH2 on the left.",
        "S pornește cel mai aproape de tușa stângă ca să le facă loc și lui MB2 și lui OH2 în stânga."),
      3: () => t("MB2 leaves space in front for S to run along the net and space behind for OH2 to pass.",
        "MB2 lasă loc în față pentru trecerea lui S pe lângă fileu și în spate pentru preluarea lui OH2."),
      2: () => t("With S and MB2 farther left, OH2 is rightmost in the front row yet can pass and attack on the left.",
        "Cu S și MB2 mai la stânga, OH2 rămâne cel mai la dreapta din prima linie, dar preia și atacă în stânga."),
      5: (me, at) => t(`${me} moves toward the middle to cover the gap between OH2 on the left and ${at(6)} on the right.`,
        `${me} se apropie de centru ca să acopere spațiul dintre OH2 în stânga și ${at(6)} în dreapta.`),
      6: me => t(`${me} takes the right passing lane so OPP can wait behind the passers and stay out of their way.`,
        `${me} preia în dreapta, astfel încât OPP să poată aștepta în spatele celor de la preluare fără să îi încurce.`),
      1: (me, at) => t(`${me} starts deep by the right sideline to give ${at(6)} room to move either way for the pass.`,
        `${me} stă retras lângă tușa dreaptă ca să îi lase lui ${at(6)} loc să se deplaseze în ambele direcții la preluare.`)
    },
    {
      ...wideOutsides,
      3: () => t("S can start near the setting target because OH1 and MB2 leave the middle of the net open.",
        "S poate porni aproape de locul ridicării deoarece OH1 și MB2 lasă liber centrul fileului."),
      2: () => t("From the right, MB2 can approach the middle for a quick attack without getting between S and the net.",
        "Din dreapta, MB2 poate intra pe centru pentru atac rapid fără să treacă între S și fileu."),
      6: () => t("OPP steps up behind S to leave the middle of the court open for the three passers.",
        "OPP avansează în spatele lui S ca să lase centrul terenului liber pentru cei trei de la preluare.")
    },
    {
      ...outsideInMiddle,
      2: () => t("S starts just right of the setting target, close enough to watch the pass without a long run first.",
        "S pornește puțin la dreapta locului ridicării și poate urmări preluarea fără să alerge mai întâi spre fileu."),
      5: () => t("OPP starts in front of the passers to leave OH1 room on the left and keep a clear path to right back.",
        "OPP pornește în fața celor de la preluare ca să lase loc lui OH1 în stânga și să aibă drum liber spre dreapta spate.")
    }
  ];

  // The blocking switches and the server's route repeat every three turns.
  const serve = [
    {
      4: me => t(`${me} starts closest to the net to cross to the right in front of both teammates without getting in their way.`,
        `${me} pornește cel mai aproape de fileu ca să treacă spre dreapta prin fața ambilor colegi fără să îi încurce.`),
      3: (me, at) => t(`${me} leaves a path along the net for ${at(4)} to go right and a path behind for ${at(2)} to go left.`,
        `${me} lasă loc lângă fileu pentru ${at(4)} spre dreapta și în spate pentru ${at(2)} spre stânga.`),
      2: me => t(`${me} starts farthest from the net in the front row to cross behind both teammates for the left block.`,
        `${me} stă cel mai departe de fileu din prima linie ca să treacă prin spatele colegilor la blocaj în stânga.`),
      5: (me, at) => t(`${me} starts deeper than ${at(6)} so they can switch places without crossing each other’s path.`,
        `${me} stă mai în spate decât ${at(6)} ca să poată schimba locurile fără să se încurce.`),
      6: (me, at) => t(`${me} starts near the middle, a step closer to the net than ${at(5)}, leaving a clear path to defend the left.`,
        `${me} pornește în centru, cu un pas mai aproape de fileu decât ${at(5)}, având drum liber spre stânga în apărare.`),
      1: me => t(`Serving from the right gives ${me} a straight run into right back while the other two defenders switch places.`,
        `Servind din dreapta, ${me} intră direct în dreapta spate cât timp ceilalți doi apărători schimbă locurile.`)
    },
    {
      4: me => t(`${me} is already near the left antenna, ready to block while the other two front players switch on the right.`,
        `${me} este deja lângă antena stângă pentru blocaj, în timp ce ceilalți doi din prima linie schimbă locurile în dreapta.`),
      3: (me, at) => t(`${me} starts close to the net so ${at(2)} can move behind on the way to block in the middle.`,
        `${me} pornește lângă fileu pentru ca ${at(2)} să poată trece prin spate spre blocajul din centru.`),
      2: (me, at) => t(`${me} starts a step back to leave ${at(3)} a clear path along the net to the right antenna.`,
        `${me} pornește cu un pas mai în spate ca să îi lase lui ${at(3)} drum liber pe lângă fileu spre antena dreaptă.`),
      5: (me, at) => t(`${me} can guard the left sideline immediately because ${at(1)} serves from the middle and comes straight in.`,
        `${me} poate apăra imediat tușa stângă pentru că ${at(1)} servește din centru și intră direct în teren.`),
      6: (me, at) => t(`With ${at(1)} serving from the middle, ${me} can start near the right sideline and leave the center open for ${at(1)}.`,
        `${at(1)} servește din centru, așa că ${me} poate porni lângă tușa dreaptă și lăsa centrul liber pentru ${at(1)}.`),
      1: me => t(`Serving from the middle puts ${me} directly behind the gap between the two defenders, ready to cover deep attacks.`,
        `Servind din centru, ${me} se află chiar în spatele spațiului dintre cei doi apărători și poate acoperi atacurile lungi.`)
    },
    {
      4: (me, at) => t(`${me} starts a step off the net so ${at(3)} can move left in front while ${me} moves to the middle.`,
        `${me} pornește la un pas de fileu pentru ca ${at(3)} să treacă prin față spre stânga, iar ${me} să ajungă în centru.`),
      3: (me, at) => t(`${me} starts close to the net and left of center to shorten the run past ${at(4)} to the left antenna.`,
        `${me} pornește lângă fileu, la stânga centrului, pentru a trece rapid prin fața lui ${at(4)} spre antena stângă.`),
      2: me => t(`${me} can watch the opposing setter from the right antenna while the two blockers on the left switch places.`,
        `${me} poate urmări ridicătorul advers de lângă antena dreaptă în timp ce colegii din stânga schimbă locurile la blocaj.`),
      5: (me, at) => t(`With ${at(1)} coming in on the left, ${me} can start near the middle for a shorter run to right back.`,
        `${at(1)} intră în teren prin stânga, așa că ${me} poate porni aproape de centru pentru a ajunge rapid în dreapta spate.`),
      6: (me, at) => t(`${me} starts deep on the right to leave ${at(5)} room to cross in front without blocking the route to the middle.`,
        `${me} pornește în spate pe dreapta ca să lase loc lui ${at(5)} să treacă prin față și să aibă drum liber spre centru.`),
      1: me => t(`Serving from the left gives ${me} a straight run to left back while the other defenders cover the middle and right.`,
        `Servind din stânga, ${me} intră direct în stânga spate, iar ceilalți apărători acoperă centrul și dreapta.`)
    }
  ];

  return function reason(p, f, r, serving) {
    const formation = serving ? serve[(r - 1) % 3] : receive[r - 1];
    return formation[p.zone](p.label, z => f.by(z).label);
  };
};
