// Animerede øvelsesfigurer. Hver øvelse er en funktion af t (0 = start, 1 = yderstilling),
// og albuer/knæ beregnes ud fra faste arm- og benlængder, så kroppen aldrig strækkes.
const ExAnim = (() => {
  const UA = 15, FA = 14, TH = 22, SH = 22, TORSO = 30, GROUND = 100;
  const mix = (a, b, t) => a + (b - a) * t;
  const mixP = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const polar = (p, r, deg) => [p[0] + r * Math.cos(deg * Math.PI / 180), p[1] + r * Math.sin(deg * Math.PI / 180)];
  const n = v => v.toFixed(1);

  // Led mellem a og b med knoglelængder l1 og l2; dir vælger hvilken side leddet bøjer til
  function joint(a, b, l1, l2, dir) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.min(l1 + l2 - 0.05, Math.max(Math.abs(l1 - l2) + 0.05, Math.hypot(dx, dy)));
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
    const ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy);
    return [a[0] + ux * k - uy * h * dir, a[1] + uy * k + ux * h * dir];
  }
  const arm = (s, h, dir) => [s, joint(s, h, UA, FA, dir), h];
  const leg = (hip, foot, dir) => [hip, joint(hip, foot, TH, SH, dir), foot];

  const bench = (x1, x2, y) => `
    <rect x="${x1}" y="${y}" width="${x2 - x1}" height="6" rx="3" class="xb-pad"/>
    <path d="M${x1 + 11} ${y + 6}L${x1 + 8} ${GROUND}M${x2 - 11} ${y + 6}L${x2 - 8} ${GROUND}" class="xb-leg"/>`;
  const backrest = (a, b) => `<path d="M${a}L${b}" class="xb-back"/><path d="M${a}L${b}" class="xb-back2"/>`;

  // Liggende på flad bænk med hovedet mod venstre
  const lying = { s: [52, 59], hip: [82, 60], head: [40, 57], legs: [leg([82, 60], [103, 98], -1)] };

  // Set forfra (til øvelser, hvor armene føres ud til siden): venstre side spejles til højre
  const flip = p => [150 - p[0], p[1]];
  const mirror = pts => pts.map(flip);
  const front = (y, headY, armL, legL) => ({
    front: true, s: [62, y], hip: [88, y], head: [75, headY], neck: [75, y],
    arms: [armL, mirror(armL)], legs: [legL, mirror(legL)]
  });
  const frontBench = (y, h) => `<path d="M75 ${y + h}V${GROUND}M62 ${GROUND}H88" class="xb-leg"/><rect x="58" y="${y}" width="34" height="${h}" rx="3" class="xb-pad"/>`;
  const frontLegs = y => [[69, y], [56, y + 11], [54, 98]];

  // muscle: [segment, fra, til] – den del af kroppen, der lyser op, når den arbejder
  const EX = {
    bench_press: {
      label: "Bryst, triceps og forskulder", up: "Pres op", down: "Sænk roligt", muscle: ["torso", 0.06, 0.42],
      scene: bench(30, 100, 66), db: "end",
      pose: t => ({ ...lying, arms: [arm(lying.s, mixP([64, 53], [53, 30.5], t), 1)] })
    },
    incline_press: {
      label: "Øvre bryst og forskulder", up: "Pres op", down: "Sænk roligt", muscle: ["torso", 0.04, 0.36],
      scene: `<path d="M56 64L50 ${GROUND}M90 80L93 ${GROUND}" class="xb-leg"/>` + backrest("40 50", "78 77") + `<rect x="74" y="76" width="28" height="6" rx="3" class="xb-pad"/>`, db: "end",
      pose: t => {
        const hip = [82, 70], s = [57.5, 52.8];
        return { s, hip, head: [47.5, 45], legs: [leg(hip, [106, 98], -1)], arms: [arm(s, mixP([69, 46], [59, 24.5], t), 1)] };
      }
    },
    one_arm_row: {
      label: "Ryg og bagskulder", up: "Træk mod hoften", down: "Sænk roligt", muscle: ["torso", 0.12, 0.62],
      scene: bench(36, 112, 73), db: "side",
      pose: t => {
        const hip = [58, 55.5], s = [87, mix(49, 47.5, t)];
        return { s, hip, head: [99, 43], farArms: [arm(s, [94, 72], 1)], farLegs: [leg(hip, [39, 70], -1)],
          legs: [leg(hip, [52, 98], -1)], arms: [arm(s, mixP([88, 77.5], [71, 58], t), 1)] };
      }
    },
    shoulder_press: {
      label: "Skuldre og triceps", up: "Pres op", down: "Sænk roligt", muscle: ["arm", 0, 0.55],
      scene: backrest("53 36", "58 74") + bench(54, 90, 76), db: "end",
      pose: t => {
        const hip = [67, 70], s = [63, 40.5];
        return { s, hip, head: [65, 27.5], legs: [leg(hip, [93, 98], -1)], arms: [arm(s, mixP([75, 34], [67, 12.5], t), 1)] };
      }
    },
    pullover: {
      label: "Ryg og bryst", up: "Træk tilbage", down: "Sænk bag hovedet", lowerFirst: true, muscle: ["torso", 0.06, 0.55],
      scene: bench(40, 110, 66), db: "along",
      pose: t => {
        const s = [62, 59], hip = [92, 60];
        return { s, hip, head: [50, 57], legs: [leg(hip, [113, 98], -1)], arms: [arm(s, polar(s, 27.3, mix(-86, -162, t)), 1)] };
      }
    },
    bicep_curls: {
      label: "Biceps", up: "Curl op", down: "Sænk helt ned", muscle: ["arm", 0.15, 0.9],
      scene: "", db: "side",
      pose: t => {
        const hip = [72, 54.5], s = [71, 25], e = [72, 40];
        return { s, hip, head: [73, 12], farLegs: [leg(hip, [67, 98], -1)], legs: [leg(hip, [77, 98], -1)], arms: [[s, e, polar(e, FA, mix(80, -62, t))]] };
      }
    },
    tricep_ext: {
      label: "Triceps", up: "Stræk armen", down: "Bøj kun albuen", muscle: ["arm", 0.1, 0.95],
      scene: bench(30, 100, 66), db: "end",
      pose: t => {
        const e = [50, 44.2];
        return { ...lying, arms: [[lying.s, e, polar(e, FA, mix(172, 266, t))]] };
      }
    },
    chest_fly: {
      label: "Bryst", up: "Saml over brystet", down: "Sænk ud til siden", lowerFirst: true, muscle: ["torso", 0, 1],
      scene: frontBench(66, 6), db: "end", headBehind: true,
      pose: t => front(59, 50, arm([62, 59], polar([62, 59], 27.6, mix(287, 187, t)), -1), frontLegs(64))
    },
    incline_fly: {
      label: "Øvre bryst", up: "Saml over brystet", down: "Sænk ud til siden", lowerFirst: true, muscle: ["torso", 0, 1],
      scene: frontBench(36, 42) + `<path d="M75 52V66" class="xf xf-body"/>`, db: "end", headBehind: true,
      pose: t => front(49, 36, arm([62, 49], polar([62, 49], 27.6, mix(287, 187, t)), -1), frontLegs(70))
    },
    squeeze_press: {
      label: "Indre bryst og triceps", up: "Pres sammen og op", down: "Sænk – hold presset", muscle: ["torso", 0, 1],
      scene: frontBench(66, 6), db: "end", headBehind: true,
      pose: t => front(59, 50, [[62, 59], mixP([51, 63], [59, 45.5], t), mixP([68.6, 51], [68.6, 33], t)], frontLegs(64))
    },
    bent_row: {
      label: "Ryg og biceps", up: "Træk mod maven", down: "Sænk roligt", muscle: ["torso", 0.12, 0.62],
      scene: "", db: "side",
      pose: t => {
        const hip = [58, 57.5], s = [85.5, 45.5];
        return { s, hip, head: [97, 39.5], farLegs: [leg(hip, [72, 98], -1)], legs: [leg(hip, [68, 98], -1)], arms: [arm(s, mixP([86, 74], [69, 59], t), 1)] };
      }
    },
    supported_row: {
      label: "Øvre ryg og bagskulder", up: "Træk albuerne bagud", down: "Sænk roligt", muscle: ["torso", 0.06, 0.55],
      scene: `<path d="M66 75L60 ${GROUND}M84 60L92 ${GROUND}" class="xb-leg"/>` + backrest("59 80", "88 56"), db: "side",
      pose: t => {
        const hip = [55, 70], s = [78, 50.7];
        return { s, hip, head: [88, 42], legs: [leg(hip, [35, 98], -1)], arms: [arm(s, mixP([80, 79], [64, 62], t), 1)] };
      }
    },
    reverse_fly: {
      label: "Bagskulder og øvre ryg", up: "Løft ud til siden", down: "Sænk roligt", muscle: ["torso", 0, 1],
      scene: "", db: "end",
      pose: t => front(46, 47, arm([62, 46], polar([62, 46], 27.6, mix(84, 184, t)), 1), [[69, 54], [66, 76], [63, 98]])
    },
    bulgarian_split: {
      label: "Forlår og baller", up: "Pres op", down: "Sænk hoften", lowerFirst: true, muscle: ["leg", 0.1, 0.9],
      scene: bench(12, 46, 72), db: "side",
      pose: t => {
        const hip = [mix(75, 67, t), mix(56, 76, t)], s = polar(hip, TORSO, mix(-85, -74, t));
        return { s, hip, head: polar(s, 13, mix(-80, -68, t)), farLegs: [leg(hip, [36, 70], -1)], legs: [leg(hip, [88, 98], -1)],
          farArms: [arm(s, [s[0] + 3, s[1] + 28.4], 1)], arms: [arm(s, [s[0], s[1] + 28.6], 1)] };
      }
    },
    rdl: {
      label: "Baglår, baller og lænd", up: "Skub hoften frem", down: "Hoften bagud", lowerFirst: true, muscle: ["leg", 0, 0.9],
      scene: "", db: "side",
      pose: t => {
        const hip = [mix(72, 58, t), mix(54.8, 58.5, t)], s = polar(hip, TORSO, mix(-88, -14, t));
        return { s, hip, head: polar(s, 13, mix(-84, -24, t)), farLegs: [leg(hip, [74, 98], -1)], legs: [leg(hip, [71, 98], -1)],
          arms: [arm(s, polar(s, 28.6, mix(81, 104, t)), 1)] };
      }
    }
  };

  // Tempo som i rigtig træning: løft ca. 1 sek., sænk ca. 2 sek., kort stop i yderstillingerne
  const LIFT = 1000, LOWER = 1900, HOLD = 350, CYCLE = LIFT + LOWER + 2 * HOLD;
  const ease = x => x * x * (3 - 2 * x);
  function phase(ex, ms) {
    const first = ex.lowerFirst ? LOWER : LIFT, second = CYCLE - 2 * HOLD - first;
    let m = ms % CYCLE;
    const lifting = going => going !== !!ex.lowerFirst;
    if (m < first) return { t: ease(m / first), lift: lifting(true) };
    if ((m -= first) < HOLD) return { t: 1, lift: lifting(true) };
    if ((m -= HOLD) < second) return { t: 1 - ease(m / second), lift: lifting(false) };
    return { t: 0, lift: lifting(false) };
  }

  const line = pts => "M" + pts.map(p => n(p[0]) + " " + n(p[1])).join("L");
  const sub = (a, b, from, to) => line([mixP(a, b, from), mixP(a, b, to)]);

  const DB = {
    side: `<path d="M-6 0H6" class="xd-bar"/><rect x="-10" y="-4.5" width="5.5" height="9" rx="1.6" class="xd"/><rect x="4.5" y="-4.5" width="5.5" height="9" rx="1.6" class="xd"/>`,
    end: `<path d="M-3 -5.4H3L6 0L3 5.4H-3L-6 0Z" class="xd"/><circle r="1.9" class="xd-hub"/>`
  };
  DB.along = DB.side;

  // Alle bevægelige dele som { navn: sti }
  function parts(ex, t) {
    const p = ex.pose(t), a = p.arms[0], out = {
      torso: line([p.s, p.hip]), neck: line([p.neck || p.s, mixP(p.neck || p.s, p.head, 0.6)]),
      legU: line(p.legs[0].slice(0, 2)), legL: line(p.legs[0].slice(1)), shoe: line([p.legs[0][2], [p.legs[0][2][0] + (p.front ? -2 : 6), p.legs[0][2][1]]]),
      armU: line(a.slice(0, 2)), armL: line(a.slice(1))
    };
    if (p.front) {
      const a2 = p.arms[1], l2 = p.legs[1];
      Object.assign(out, { armU2: line(a2.slice(0, 2)), armL2: line(a2.slice(1)), legU2: line(l2.slice(0, 2)), legL2: line(l2.slice(1)),
        shoe2: line([l2[2], [l2[2][0] + 2, l2[2][1]]]) });
    }
    const fl = p.farLegs?.[0], fa = p.farArms?.[0];
    if (fl) out.farLeg = line(fl);
    if (fa) out.farArm = line(fa);
    const [seg, from, to] = ex.muscle;
    const bone = seg === "torso" ? [p.s, p.hip] : seg === "arm" ? a : p.legs[0];
    out.muscle = out.muscleGlow = sub(bone[0], bone[1], from, to);
    const h = a[2];
    const rot = ex.db === "along" ? Math.atan2(h[1] - a[0][1], h[0] - a[0][0]) * 180 / Math.PI
      : ex === EX.bicep_curls ? mix(0, -28, t) : 0;
    return { paths: out, head: p.head, hand: h, hand2: p.arms[1]?.[2], rot };
  }

  const place = (p, rot) => `translate(${n(p[0])} ${n(p[1])}) rotate(${n(rot)})`;
  const ORDER = ["torso", "legU", "legL", "shoe", "legU2", "legL2", "shoe2"];
  function svg(id) {
    const ex = EX[id];
    if (!ex) return "";
    const s = parts(ex, 0);
    const path = k => s.paths[k] ? `<path data-p="${k}" class="xf xf-${k.replace("2", "")}" d="${s.paths[k]}"/>` : "";
    const steps = Array.from({ length: 13 }, (_, i) => parts(ex, i / 12));
    const trail = line(steps.map(x => x.hand)) + (s.hand2 ? line(steps.map(x => x.hand2)) : "");
    const head = `<circle data-p="head" r="6.6" cx="${n(s.head[0])}" cy="${n(s.head[1])}" class="xf-head"/>`;
    const muscle = path("muscleGlow") + path("muscle");
    const onArm = ex.muscle[0] === "arm";
    return `<svg viewBox="0 0 150 106" data-ex="${id}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M8 ${GROUND + 1}H142" class="xb-floor"/>${ex.scene}
      <path d="${trail}" class="xf-trail"/>
      ${path("farArm")}${path("farLeg")}${path("neck")}${ex.headBehind ? head : ""}
      ${ORDER.map(path).join("")}
      ${onArm ? "" : muscle}${ex.headBehind ? "" : head}
      ${["armU", "armL", "armU2", "armL2"].map(path).join("")}${onArm ? muscle : ""}
      <g data-p="db" transform="${place(s.hand, s.rot)}">${DB[ex.db]}</g>
      ${s.hand2 ? `<g data-p="db2" transform="${place(s.hand2, 0)}">${DB[ex.db]}</g>` : ""}
    </svg>`;
  }

  // Kun figurer på skærmen animeres, så det ikke koster strøm i baggrunden
  let paused = false, raf = 0, clock = 0, last = 0;
  const visible = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting && e.target.isConnected) {
        visible.set(e.target, Object.fromEntries([...e.target.querySelectorAll("[data-p]")].map(x => [x.dataset.p, x])));
        draw(e.target);
      } else visible.delete(e.target);
    }
    run();
  });

  function draw(el) {
    const ex = EX[el.dataset.ex], refs = visible.get(el), { t, lift } = phase(ex, clock), s = parts(ex, t);
    for (const k in s.paths) refs[k].setAttribute("d", s.paths[k]);
    refs.head.setAttribute("cx", n(s.head[0]));
    refs.head.setAttribute("cy", n(s.head[1]));
    refs.db.setAttribute("transform", place(s.hand, s.rot));
    if (refs.db2) refs.db2.setAttribute("transform", place(s.hand2, 0));
    refs.muscleGlow.style.opacity = refs.muscle.style.opacity = lift ? 1 : 0.55;
    const label = el.closest(".guide-box")?.querySelector(".ex-phase"), text = lift ? ex.up : ex.down;
    if (label && label.textContent !== text) { label.textContent = text; label.classList.toggle("lift", lift); }
  }
  function frame(now) {
    clock += Math.min(100, now - last);
    last = now;
    visible.forEach((_, el) => el.isConnected ? draw(el) : visible.delete(el));
    raf = visible.size && !paused ? requestAnimationFrame(frame) : 0;
  }
  function run() {
    if (!raf && !paused && visible.size) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  return {
    svg,
    muscles: id => EX[id]?.label || "",
    refresh() {
      observer.disconnect();
      visible.clear();
      document.querySelectorAll("svg[data-ex]").forEach(x => observer.observe(x));
    },
    setPaused(v) { paused = v; if (v) { cancelAnimationFrame(raf); raf = 0; } else run(); }
  };
})();
