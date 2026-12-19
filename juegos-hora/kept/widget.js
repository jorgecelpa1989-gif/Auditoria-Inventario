const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FFFFFF", "#16181D"), INK = P("#111827", "#EEF0F3"), ACC = P("#4F46E5", "#8B8CF8"), KEYBG = P("#E2E5EE", "#2E323D");
const { t, second, root: base } = system({ ground: GROUND, well: P("#F1F2F6", "#23262E"), ink: INK, gray: P("#111827B3", "#EEF0F3B3"), accent: ACC, muted: P("#1118279E", "#EEF0F38C") });
const NAMES = ["Ruta", "Bloques", "Parcelas"], ICONS = ["path", "stack", "grid-four"], KEYS = ["ru", "ca", "pa"], HOUR = 3600000;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const MEMO = new Map(), memo = (k, f) => { if (!MEMO.has(k)) MEMO.set(k, f()); return MEMO.get(k); };
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const pick = (r, n) => Math.floor(r() * n);
const hIdx = ms => Math.floor(ms / HOUR);   // 1 number per hour, never the same twice: the seed of each board
const hourOf = ctx => Number(new Intl.DateTimeFormat("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const level = ctx => hourOf(ctx) + 1;      // 1 at midnight (easiest) to 24 at 23:00 (hardest)
const clock = (ctx, ms) => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));

// RUTA: a path through every cell, numbers in order
const rutaOf = (H, lv) => memo("r" + H + "-" + lv, () => {
  const n = lv <= 6 ? 4 : lv <= 14 ? 5 : 6, L = n * n, r = rng(H * 7 + 101);
  let p = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) p.push(y * n + (y % 2 ? n - 1 - x : x));
  for (let k = 0; k < L * 30; k++) {   // backbite moves keep a path through every cell
    if (r() < 0.5) p.reverse();
    const e = p[L - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [e % n + dx, ((e / n) | 0) + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < n && y < n);
    const [cx, cy] = nb[pick(r, nb.length)], i = p.indexOf(cy * n + cx);
    if (i !== L - 2) p = p.slice(0, i + 1).concat(p.slice(i + 1).reverse());
  }
  const K = Math.min(9, Math.max(4, Math.round(L * (0.42 - lv * 0.012)))), idx = new Set([0, L - 1]);
  while (idx.size < K) idx.add(1 + pick(r, L - 2));
  const num = {}; [...idx].sort((a, b) => a - b).forEach((i, k) => { num[p[i]] = k + 1; });
  return { n, L, K, start: p[0], num };
});
const rutaMove = (pz, st, d) => { const n = pz.n, head = st.p[st.p.length - 1], x = head % n + d[0], y = ((head / n) | 0) + d[1];
  if (x < 0 || y < 0 || x >= n || y >= n) return; const c = y * n + x;
  if (c === st.p[st.p.length - 2]) return void st.p.pop();
  if (st.p.includes(c)) return;
  const want = st.p.filter(q => pz.num[q]).length + 1;
  if (pz.num[c] && pz.num[c] !== want) return;
  st.p.push(c); };

// BLOQUES: falling blocks, turn by turn, clear the goal lines
const C = 8, R = 14;
const SH = [[[0, 1], [1, 1], [2, 1], [3, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]]];
const shape = (k, r) => { let c = SH[k]; for (let i = 0; i < r % 4; i++) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map(q => q[0])), my = Math.min(...c.map(q => q[1])); return c.map(([x, y]) => [x - mx, y - my]); };
const cellsOf = p => shape(p.k, p.r).map(([x, y]) => [x + p.x, y + p.y]);
const fits = (b, p) => cellsOf(p).every(([x, y]) => x >= 0 && x < C && y >= 0 && y < R && !b[y * C + x]);
const spawn = (H, i) => ({ k: pick(rng(H * 7 + 202 + i * 7919), 7), r: 0, x: 3, y: 0 });
const caidaOf = (H, lv) => memo("c" + H + "-" + lv, () => { const r = rng(H * 7 + 203), G = Math.floor(lv / 4), b = Array(C * R).fill(0);
  for (let y = R - G; y < R; y++) { const holes = new Set([pick(r, C), pick(r, C)]); for (let x = 0; x < C; x++) if (!holes.has(x)) b[y * C + x] = 8; }
  return { goal: 2 + Math.floor(lv / 5), b0: b }; });
const lock = (H, st) => { for (const [x, y] of cellsOf(st.p)) st.b[y * C + x] = st.p.k + 1;
  const rows = []; for (let y = 0; y < R; y++) { const row = st.b.slice(y * C, (y + 1) * C); if (row.every(v => v)) st.lines++; else rows.push(row); }
  st.b = Array(C * (R - rows.length)).fill(0).concat(...rows);
  st.i++; st.p = spawn(H, st.i); if (!fits(st.b, st.p)) st.over = 1; };

// PARCELAS: split the grid into rectangles, each holds 1 number = its area
const parcelasOf = (H, lv) => memo("p" + H + "-" + lv, () => { const n = lv <= 10 ? 5 : 6, maxA = lv <= 4 ? 4 : lv <= 12 ? 6 : 8, r = rng(H * 7 + 303), rects = [];
  const split = (x, y, w, h) => { const cuts = []; for (let c = 1; c < w; c++) if (c * h >= 2 && (w - c) * h >= 2) cuts.push([0, c]); for (let c = 1; c < h; c++) if (c * w >= 2 && (h - c) * w >= 2) cuts.push([1, c]);
    if (!cuts.length || (w * h <= maxA && (w * h <= 2 || r() < 0.4))) return void rects.push([x, y, w, h]);
    const [o, c] = cuts[pick(r, cuts.length)]; if (o) { split(x, y, w, c); split(x, y + c, w, h - c); } else { split(x, y, c, h); split(x + c, y, w - c, h); } };
  split(0, 0, n, n);
  const clues = rects.map(([x, y, w, h]) => ({ c: (y + pick(r, h)) * n + x + pick(r, w), a: w * h })).sort((a, b) => a.c - b.c);
  return { n, clues }; });
const inR = (x, y, [rx, ry, rw, rh]) => x >= rx && y >= ry && x < rx + rw && y < ry + rh;
const overlap = (A, B) => A[0] < B[0] + B[2] && B[0] < A[0] + A[2] && A[1] < B[1] + B[3] && B[1] < A[1] + A[3];
const options = (pz, j) => { const { n, clues } = pz, { c, a } = clues[j], cx = c % n, cy = (c / n) | 0, out = [];
  for (let w = 1; w <= a; w++) { if (a % w) continue; const h = a / w; if (w > n || h > n) continue;
    for (let y = cy - h + 1; y <= cy; y++) for (let x = cx - w + 1; x <= cx; x++) { const rc = [x, y, w, h];
      if (x >= 0 && y >= 0 && x + w <= n && y + h <= n && clues.every((q, k) => k === j || !inR(q.c % n, (q.c / n) | 0, rc))) out.push(rc); } }
  return out; };
const area = st => Object.values(st.pick).reduce((s, q) => s + q[2] * q[3], 0);

const PUZ = [rutaOf, caidaOf, parcelasOf];
const fresh = (g, H, pz) => (g === 0 ? { h: H, p: [pz.start] } : g === 1 ? { h: H, b: pz.b0.slice(), p: spawn(H, 0), i: 0, lines: 0, over: 0 } : { h: H, sel: 0, pick: {} });
const tabOf = ctx => (ctx.state.g || {})[ctx.family] ?? 0;
const cur = (ctx, g, write) => { const H = hIdx(ctx.now), pz = PUZ[g](H, level(ctx)); let st = ctx.state[KEYS[g]];
  if (!st || st.h !== H) { st = fresh(g, H, pz); if (write) ctx.state[KEYS[g]] = st; } return [pz, st, H]; };
const isWon = (g, pz, st) => (g === 0 ? st.p.length === pz.L && pz.num[st.p[st.p.length - 1]] === pz.K : g === 1 ? st.lines >= pz.goal : area(st) === pz.n * pz.n);
const play = (ctx, f) => { const g = tabOf(ctx), [pz, st, H] = cur(ctx, g, true); if (isWon(g, pz, st) || st.over) return; f(g, pz, st, H);
  if (isWon(g, pz, st)) { const won = ctx.state.won || (ctx.state.won = {}), w = (won[KEYS[g]] = (won[KEYS[g]] || []).filter(h => h > H - 48)); if (!w.includes(H)) w.push(H); } };

// VIEWS
const dots = (data, n, w, h) => Dots({ data, columns: n, gap: 0.12, shape: "rounded", color: ACC, width: w, height: h });
const badge = (k, x, y, D, ring) => ZStack({ width: D + 6, height: D + 6, offset: { x: x - D / 2 - 3, y: y - D / 2 - 3 } },
  ring ? Circle({ stroke: ACC, lineWidth: 2.5 }) : null, Text(String(k), { font: 13, weight: "bold", color: GROUND, width: D, height: D, background: INK, clip: "circle" }));
const FONT = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"];
const pixels = (n, S, fill, link, digit, inv) => { const out = [];   // small: the whole board as 1 Dots, 6 marks a cell, numbers in a 3x5 font
  for (let y = 0; y < n * 6; y++) for (let x = 0; x < n * 6; x++) { const cx = (x / 6) | 0, cy = (y / 6) | 0, sx = x % 6, sy = y % 6, i = cy * n + cx;
    if (sx === 5 && sy === 5) out.push(null);
    else if (sx === 5) out.push(cx < n - 1 && link(i, i + 1) ? Math.min(fill(i), fill(i + 1)) : null);
    else if (sy === 5) out.push(cy < n - 1 && link(i, i + n) ? Math.min(fill(i), fill(i + n)) : null);
    else { const d = digit(i), on = d && sx >= 1 && sx <= 3 && FONT[d][sy * 3 + sx - 1] === "1"; out.push(on ? (inv(i) ? 0 : 1) : d && inv(i) ? 1 : fill(i)); } }
  return Dots({ data: out, columns: n * 6, gap: 0.1, shape: "square", color: ACC, width: S, height: S }); };
const boardOf = (g, pz, st, h, w, bare) => {
  if (g === 1) { const ch = Math.min(h / R, w / C), act = new Set(cellsOf(st.p).map(([x, y]) => y * C + x)); let gp = st.p; while (fits(st.b, { ...gp, y: gp.y + 1 })) gp = { ...gp, y: gp.y + 1 };
    const ghost = new Set(cellsOf(gp).map(([x, y]) => y * C + x)), live = !st.over && fits(st.b, st.p);
    return dots(st.b.map((v, i) => (live && act.has(i) ? 1 : v === 8 ? 0.35 : v ? 0.6 : live && ghost.has(i) ? 0.2 : 0)), C, ch * C, ch * R); }
  const n = pz.n, S = Math.min(h, w), cs = S / n, D = Math.max(17, Math.min(26, cs * 0.62)), at = c => [(c % n + 0.5) * cs, (((c / n) | 0) + 0.5) * cs];
  if (g === 0 && bare) { const pos = new Map(st.p.map((c, i) => [c, i])), head = st.p[st.p.length - 1];
    return pixels(n, S, i => (i === head ? 0.6 : pos.has(i) ? 0.3 : 0), (a, b2) => pos.has(a) && pos.has(b2) && Math.abs(pos.get(a) - pos.get(b2)) === 1, i => pz.num[i] || 0, () => false); }
  if (g === 2 && bare) { const own = Array(n * n).fill(-1); for (const j in st.pick) { const [x, y, w2, h2] = st.pick[j]; for (let yy = y; yy < y + h2; yy++) for (let xx = x; xx < x + w2; xx++) own[yy * n + xx] = +j; }
    const clue = new Map(pz.clues.map((q, j) => [q.c, j]));
    return pixels(n, S, i => (own[i] < 0 ? 0 : [0.25, 0.45][own[i] % 2]), (a, b2) => own[a] >= 0 && own[a] === own[b2], i => (clue.has(i) ? pz.clues[clue.get(i)].a : 0), i => clue.get(i) === st.sel); }
  if (g === 0) { const on = new Set(st.p), head = st.p[st.p.length - 1];
    return ZStack({ align: "topLeading", width: S, height: S }, dots(Array.from({ length: n * n }, (_, i) => (i === head ? 0.6 : on.has(i) ? 0.28 : 0)), n, S, S),
      st.p.length > 1 ? Path({ d: st.p.map((c, i) => [i ? "L" : "M", (c % n + 0.5) / n, (((c / n) | 0) + 0.5) / n]), width: S, height: S, stroke: ACC, lineWidth: Math.max(3, cs * 0.2), lineCap: "round" }) : null,
      Object.keys(pz.num).map(c => badge(pz.num[c], ...at(+c), D))); }
  const owner = Array(n * n).fill(-1); for (const j in st.pick) { const [x, y, w2, h2] = st.pick[j]; for (let yy = y; yy < y + h2; yy++) for (let xx = x; xx < x + w2; xx++) owner[yy * n + xx] = +j; }
  return ZStack({ align: "topLeading", width: S, height: S }, dots(owner.map((o, i) => (o < 0 ? 0 : [0.3, 0.7, 0.5, 0.9][o % 4])), n, S, S),
    Path({ d: Object.values(st.pick).flatMap(([x, y, w2, h2]) => [["M", x / n, y / n], ["L", (x + w2) / n, y / n], ["L", (x + w2) / n, (y + h2) / n], ["L", x / n, (y + h2) / n], ["Z"]]), width: S, height: S, stroke: GROUND, lineWidth: 3 }), pz.clues.map((q, j) => badge(q.a, ...at(q.c), D, j === st.sel)));
};
const key = (icon, label, action, args, hidden, h) => Button({ action, args, hidden }, Icon(icon, { label, font: 17, weight: "bold", color: INK, maxWidth: "infinity", height: h, background: KEYBG, cornerRadius: 10 }));
const keysOf = (g, st, h) => { const k = (icon, label, action, args, hidden) => key(icon, label, action, args, hidden, h);
  const arrows = [k("arrow-left", "Izquierda", "move", { d: "left" }), k("arrow-down", "Abajo", "move", { d: "down" }), k("arrow-right", "Derecha", "move", { d: "right" })], reset = k("arrow-counter-clockwise", "Reiniciar", "reset");
  return g === 0 ? [[k("arrow-bend-up-left", "Deshacer", "undo", undefined, st.p.length < 2), k("arrow-up", "Arriba", "move", { d: "up" }), reset], arrows]
    : g === 1 ? [[reset, k("arrow-clockwise", "Girar", "rot"), k("arrow-line-down", "Soltar", "drop")], arrows]
    : [[reset, k("eraser", "Quitar forma", "erase", undefined, !st.pick[st.sel])], [k("caret-left", "Número anterior", "sel", { d: -1 }), k("selection", "Cambiar forma", "cycle"), k("caret-right", "Número siguiente", "sel", { d: 1 })]]; };
const padOf = (g, st, h, end, won, oneRow) => {
  const again = w => Button({ action: "reset" }, t("Repetir", 15, "semibold", { maxWidth: w, height: h, background: KEYBG, cornerRadius: 10 }));
  const say = HStack({ spacing: 6, height: h }, Icon(won ? "trophy" : "warning-circle", { font: 17, color: ACC, style: "fill" }), t(won ? "¡Resuelta!" : "Sin espacio", 17, "semibold"));
  if (oneRow) return end ? HStack({ spacing: 8, maxWidth: "infinity", height: h }, say, Spacer({ minLength: 0 }), again(140)) : HStack({ spacing: 8, maxWidth: "infinity" }, keysOf(g, st, h).flat());
  if (end) return VStack({ spacing: 6, maxWidth: "infinity", height: 2 * h + 6 }, say, again("infinity"));
  return VStack({ spacing: 6, maxWidth: "infinity" }, keysOf(g, st, h).map(r => HStack({ spacing: 6, maxWidth: "infinity" }, r)));
};

widget = {
  layout: 2,
  initialState: { g: {}, won: {}, ru: null, ca: null, pa: null },
  refreshMinutes: 240,
  timeline(ctx) { const H = hIdx(ctx.now); return Array.from({ length: 8 }, (_, i) => ({ at: (H + i + 1) * HOUR + 1000, state: {} })); },
  leftOut: { small: ["undo"] },   // in small a step back onto the last cell undoes it
  actions: {
    tab(ctx, a) { ctx.state.g = { ...(ctx.state.g || {}), [ctx.family]: a.g }; },
    reset(ctx) { const g = tabOf(ctx), H = hIdx(ctx.now); ctx.state[KEYS[g]] = fresh(g, H, PUZ[g](H, level(ctx))); },
    undo(ctx) { play(ctx, (g, pz, st) => { if (g === 0 && st.p.length > 1) st.p.pop(); }); },
    move(ctx, a) { play(ctx, (g, pz, st, H) => { const d = DIRS[a.d];
      if (g === 0) return rutaMove(pz, st, d);
      if (g !== 1) return;
      const q = { ...st.p, x: st.p.x + d[0], y: st.p.y + Math.max(0, d[1]) };
      if (fits(st.b, q)) st.p = q; else if (a.d === "down") lock(H, st); }); },
    rot(ctx) { play(ctx, (g, pz, st) => { if (g !== 1) return; for (const dx of [0, -1, 1, -2, 2]) { const q = { ...st.p, r: (st.p.r + 1) % 4, x: st.p.x + dx }; if (fits(st.b, q)) return void (st.p = q); } }); },
    drop(ctx) { play(ctx, (g, pz, st, H) => { if (g !== 1) return; while (fits(st.b, { ...st.p, y: st.p.y + 1 })) st.p = { ...st.p, y: st.p.y + 1 }; lock(H, st); }); },
    sel(ctx, a) { play(ctx, (g, pz, st) => { if (g === 2) st.sel = (st.sel + a.d + pz.clues.length) % pz.clues.length; }); },
    erase(ctx) { play(ctx, (g, pz, st) => { if (g === 2) delete st.pick[st.sel]; }); },
    cycle(ctx) { play(ctx, (g, pz, st) => { if (g !== 2) return; const opts = options(pz, st.sel), now = st.pick[st.sel], at = now ? opts.findIndex(o => o.join() === now.join()) : -1;
      for (let j = at + 1; j <= opts.length; j++) { if (j === opts.length) { delete st.pick[st.sel]; return; }
        if (Object.keys(st.pick).every(k => +k === st.sel || !overlap(st.pick[k], opts[j]))) { st.pick[st.sel] = opts[j]; return; } } }); },
  },
  render(ctx) {
    const f = ctx.family, g = tabOf(ctx), [pz, st, H] = cur(ctx, g, false), won = isWon(g, pz, st), end = won || (g === 1 && !!st.over);
    const lv = level(ctx), next = clock(ctx, (H + 1) * HOUR), W = ctx.width - 40, Hh = ctx.height - 40, root = { ...base, design: "rounded" };
    const prog = g === 0 ? st.p.length + " de " + pz.L + " casillas" : g === 1 ? Math.min(st.lines, pz.goal) + " de " + pz.goal + " líneas" : Object.keys(st.pick).length + " de " + pz.clues.length + " piezas";
    const tabs = (h, words) => HStack({ spacing: 6, maxWidth: "infinity" }, [0, 1, 2].map(i => { const on = i === g, look = { color: on ? GROUND : INK, maxWidth: "infinity", height: h, background: on ? INK : KEYBG, cornerRadius: 10, border: on ? { color: ACC, width: 2 } : undefined };
      return Button({ action: "tab", args: { g: i } }, words ? t(NAMES[i], 15, "semibold", { ...look, label: NAMES[i] + (on ? ", elegido" : "") }) : Icon(ICONS[i], { label: NAMES[i] + (on ? ", elegido" : ""), font: 17, weight: "bold", ...look })); }));
    const board = (h, w, bare) => ZStack({ width: w, height: h }, boardOf(g, pz, st, h, w, bare));
    if (f === "small") { const B = Hh - 36, k = (icon, label, action, args, hidden) => key(icon, label, action, args, hidden, 32);
      const swap = k(ICONS[g], NAMES[g] + ", cambiar de juego", "tab", { g: (g + 1) % 3 });
      const side = end ? [k("arrow-up", "Arriba", "move", { d: "up" }, true), k("arrow-down", "Abajo", "move", { d: "down" }, true)]
        : g === 0 ? [k("arrow-up", "Arriba", "move", { d: "up" }), k("arrow-down", "Abajo", "move", { d: "down" })]
        : g === 1 ? [k("arrow-clockwise", "Girar", "rot"), k("arrow-line-down", "Soltar", "drop")]
        : [k("selection", "Cambiar forma", "cycle"), k("eraser", "Quitar forma", "erase", undefined, !st.pick[st.sel])];
      const low = end ? [Button({ action: "reset" }, t("Repetir", 15, "semibold", { maxWidth: "infinity", height: 32, background: KEYBG, cornerRadius: 10, label: (won ? "Resuelta. " : "Sin espacio. ") + "Repetir" }))]
        : g === 2 ? [k("caret-left", "Número anterior", "sel", { d: -1 }), k("caret-right", "Número siguiente", "sel", { d: 1 })]
        : [k("arrow-left", "Izquierda", "move", { d: "left" }), k("arrow-right", "Derecha", "move", { d: "right" })];
      return HStack({ ...root, align: "top", spacing: 8 },
        VStack({ spacing: 8, width: B + 4, margin: { leading: -4, bottom: -4 } }, ZStack({ width: B + 4, height: B, padding: { leading: 4 } }, board(B, B, true)), HStack({ spacing: 8, maxWidth: "infinity", height: 32 }, low)),
        VStack({ spacing: (Hh + 8 - 96) / 2, width: 32, margin: { vertical: -4, trailing: -4 } }, swap, side)); }
    if (f === "medium")
      return HStack({ ...root, spacing: 12 }, board(Hh, Hh),
        VStack({ spacing: 4, ...FULL, margin: { vertical: -4, trailing: -4 } }, tabs(32, false), second(end ? "Nueva a las " + next : "Nivel " + lv + " · " + prog, 13, { height: 16, minScale: 0.8, ...LEFT }), padOf(g, st, 32, end, won)));
    const col = (w) => VStack({ align: "leading", spacing: 6, width: w, maxHeight: "infinity" }, t(NAMES[g], 20, "bold"), second("Nivel " + lv + " de 24", 15, { minScale: 0.8 }),
      t(prog, 15, "semibold", { lineLimit: 2 }), second("Nueva a las " + next, 15, { lineLimit: 2 }), Spacer({ minLength: 0 }), padOf(g, st, 40, end, won));
    const today = H - hourOf(ctx), history = w => VStack({ align: "leading", spacing: 8, width: w },
      HStack({ maxWidth: "infinity" }, t("Resueltas hoy", 15, "semibold", LEFT), second(String(KEYS.reduce((s, k) => s + ((ctx.state.won || {})[k] || []).filter(h => h >= today).length, 0)), 15)),
      [0, 1, 2].map(i => HStack({ spacing: 8, height: 16 }, second(NAMES[i], 13, { width: 64 }), Dots({ data: Array.from({ length: 24 }, (_, k) => (((ctx.state.won || {})[KEYS[i]] || []).includes(today + k) ? 1 : 0)), columns: 24, gap: 0.3, shape: "circle", color: ACC, today: hourOf(ctx), width: w - 72, height: (w - 72) / 24 }))));
    if (f === "large") { const bodyH = Hh - 44, cw = 120, bw = Math.min(g === 1 ? bodyH * C / R : bodyH, W - cw - 12);
      return VStack({ ...root, spacing: 12 }, tabs(32, true), HStack({ align: "top", spacing: 12, height: bodyH, maxWidth: "infinity" }, board(g === 1 ? bodyH : bw, bw), col(cw))); }
    if (f === "extraWide") { const half = (W - 32) / 2;
      return HStack({ ...root, spacing: 32 }, board(Hh, half),
        VStack({ align: "leading", spacing: 12, width: half, maxHeight: "infinity" }, tabs(32, true),
          HStack({ maxWidth: "infinity" }, VStack({ align: "leading", spacing: 6, ...LEFT }, t(NAMES[g] + " · nivel " + lv, 20, "bold"), second("Nueva a las " + next, 15)), t(prog, 15, "semibold")),
          Spacer({ minLength: 0 }), padOf(g, st, 40, end, won), history(half))); }
    const bh = Hh - 32 - 44 - 40 - 90 - 48;   // extraLarge
    return VStack({ ...root, spacing: 12 }, tabs(32, true),
      HStack({ height: 44, maxWidth: "infinity" }, VStack({ align: "leading", spacing: 6, ...LEFT }, t(NAMES[g] + " · nivel " + lv, 20, "bold"), second("Nueva a las " + next, 15)), t(prog, 15, "semibold")),
      board(bh, W), padOf(g, st, 40, end, won, true), history(W));
  },
  extraWide: ctx => widget.render(ctx),
};
