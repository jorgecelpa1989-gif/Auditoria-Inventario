// ICONS. `Icon(name, {style, fill})` draws Phosphor Icons by their names ("arrow-up-right"), in a square of 1.2 x the font. No SF Symbols, no logos. The drawing is smaller than its square: font 17 beside words and in buttons, 20 in a tile. Find a name: `check.mjs --icons coffee rain`.
// STYLES. No `style`: lines, for controls and beside words; bold at weight semibold or more, also an inherited one ("bold" and "regular" force it). "fill": solid, for the on state, tiny sizes and busy ground. "duotone": thin lines over a pale shape, for things (sun, cup, pet) from font 17 on: take it where icons tell rows or cells apart, and for an empty state. The prop `fill` gives that shape a second color: the thing's own or the accent. Keep it far from the lines' color in both modes, as in `Icon("sun", {font: 28, style: "duotone", color: "#3A2A00", fill: "#FFC53D"})`; under white lines take a middle or deep tone. A tinted or clear Home Screen drops that color: never show a state by it. 1 style for the things of a widget, plus "fill" for on. plus, minus, x, check, checks and dots-three keep lines: fill and duotone put them in a box. fill does so with waves, chart-line and list-checks too, and puts snowflake on a disc.
// AN IDEA that you may use, not a rule: if the widget is about 1 thing that an icon shows well (a cat, a plant, a coffee, a race, a target), 1 duotone icon of it in 2 colors, font 40 to 56, can name the subject in the FIRST picture. Pick its place by the direction: beside the title, beside the number, in a corner, in a ring, on a badge or a stamp. Look the thing up with `--icons`. Leave it out where you draw the thing, or where the number or the manner needs the room.
// Actions: plus minus x check checks plus-circle x-circle check-circle circle play pause stop shuffle arrow-clockwise (refresh) arrow-counter-clockwise (reset) arrow-bend-up-left (undo) arrows-clockwise pencil-simple trash copy export (share) magnifying-glass gear-six dots-three
// Arrows: arrow-up arrow-down arrow-left arrow-right arrow-up-right arrow-square-out caret-up caret-down caret-left caret-right trend-up trend-down
// State: warning warning-circle info question prohibit seal-check lock lock-open eye eye-slash bell bell-slash cloud-slash (offline) star heart flag push-pin thumbs-up smiley crown target trophy lightning lightbulb fire sparkle
// Time, sky, place: clock timer alarm hourglass calendar sun sun-horizon moon moon-stars cloud cloud-sun cloud-rain cloud-snow cloud-fog cloud-lightning drop wind snowflake umbrella thermometer globe map-pin house buildings tree leaf mountains waves
// Things: envelope chat phone user users book-open note file folder list-checks gift ticket key coffee fork-knife pill barbell bed bicycle car train airplane person-simple-run paw-print plant credit-card wallet coins chart-bar chart-line gauge camera music-note headphones game-controller dice-five cake wrench broom brain
// 4 names draw another thing than in Phosphor: memory a brain, notification a bell, share an arrow out of a box, book an open book. Names in older widgets (add, starFilled) still work. Weather in 2 or 3 colors: `skyGlyph` of parts.js, not mixed with the cloud icons. If no icon shows the thing: draw it, say it in a word, or leave it out: no icon of another meaning, no emoji in its place. A thin icon over 40 pt is no hero: take duotone or fill, or draw it.

// 1. FUNCTIONS. Copy into widget.js only those that you use, as they are, with those that they call. x, y, w, h, d, r are points from the top left. A part with x and y goes into pin(...).
// PARTS. Copy the ones that you need, as they are. x, y, w, h, d are points from the top left of the widget. A part with x and y goes into pin(...).
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const pin = (...kids) => ZStack({ align: "topLeading", ...FULL, frameAlign: "topLeading" }, kids);
const box = (x, y, w, h, ...kids) => ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", offset: { x, y } }, kids);   // a part with its own 0...1 room for Paths
const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;                                       // the same chance at each render
const draw = (d, w, h, paint) => Path({ d, width: w, height: h, ...paint });
const line = (color, lineWidth = 2) => ({ stroke: color, lineWidth, lineCap: "round" });
// system(): the parts of TYPE AND GRID in 1 palette, each color a {light, dark} pair or 1 value. With no argument: the white card. root: the props of the root. t: a text in the ink, second: in gray. hero: a value under its label. pair: a title over its gray line. chip: a value on a flat sign. tile: an icon on a plate. box: a group on the well color. main and quiet take o.icon and o.font. round: a button with only an icon. Its code is in the example.
// DATES AND COUNTS. Do not work out a date, a count of days, a streak or the moon anew: copy these, as they are. The first 5 (DAY, dayAt, FORMATS and formatOf, dayOf, partsOf) go with each of the others.
// A day is a whole number here: the count of calendar days since Jan 1 1970. Days add and subtract as numbers, with no hours, no zone and no change of the clocks between them. dayAt, dayOf, nextOccurrence and nextWeekday give such a day.
// now is ctx.now and zone is ctx.timeZone, each time. when: ms, seconds (as many APIs send them), a Date, a day, or a text of an API ("2026-11-30", "2026-11-30T18:00": the day as it stands there. With "Z" or "+01:00" at its end: that moment, in the zone).
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;                                           // month: 1 to 12. dayAt(2026, 11, 31) is Dec 1
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };   // each format is made 1 time: to make one is slow
const dayOf = (when, zone) => {   // NaN when there is no date: null, "", a text that is no date. Guard it, and show a dash
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;   // a day already
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};   // 1e9 to 4e9 are the seconds of 2001 to 2096. As ms they would be 5 weeks of 1970
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };   // weekday: 0 is Sunday
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));   // the weekday and the date from 1 number: "Sat, Nov 14"
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);                                        // calendar days: 0 is today, 1 is tomorrow, below 0 is past
const sayIn = n => (n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : -n + " days ago");
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);                                       // "1 day", "2 days", "0 days"
const nextOccurrence = (month, n, now, zone) => { const today = dayOf(now, zone), year = partsOf(today).year; for (let y = year; y <= year + 8; y++) { const day = dayAt(y, +month, +n); if (day >= today && partsOf(day).n === +n) return day; } return undefined; };   // a birthday, a holiday: today counts. Feb 29 waits for a leap year. Feb 30: undefined
const nextWeekday = (weekday, now, zone) => { const today = dayOf(now, zone); return today + (weekday - partsOf(today).weekday + 7) % 7; };   // today counts
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);                                      // a forecast: daysFrom(dayOf(now, zone), 5)
// For `timeline`: 1 picture ahead at the start of each of the next n days, by the iPhone's own clock and zone. No code runs by itself at midnight. With `refreshMinutes: 720` the list is made anew long before it ends, and each entry costs memory and time, so 3 are enough: timeline(ctx) { return midnights(ctx.now); }
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);         // the 7 days of the week that holds the day. firstWeekday: 0 Sunday, 1 Monday
const weekNumber = day => { const thursday = day - (partsOf(day).weekday + 6) % 7 + 3; return 1 + Math.floor((thursday - dayAt(partsOf(thursday).year, 1, 1)) / 7); };   // ISO 8601
const dayOfYear = day => day - dayAt(partsOf(day).year, 1, 1) + 1;
const daysInMonth = (year, month) => partsOf(dayAt(year, month + 1, 0)).n;
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };   // rows of 7 cells. Leave a cell empty, or faint, when inMonth is false
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));   // the head of the grid, in the same order
// markOf(day): true (or 1, or a time) when the day is done, false when it has failed, undefined when it has no mark. Today with no mark is still open and does not end the streak. Today failed gives 0. The count stops at the first day that is not done, and after 10 years.
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const bestStreak = (markOf, first, today) => { let best = 0, run = 0; for (let day = first; day <= today; day++) { run = markOf(day) ? run + 1 : 0; best = Math.max(best, run); } return best; };
const share = (part, whole) => (!(whole > 0) || !(part > 0) ? 0 : part >= whole ? 100 : Math.min(Math.max(Math.round(part / whole * 100), 1), 99));   // the % for the words, rounded. 100 only when all is done, 0 only when nothing is. The bar takes part / whole

// 2. THE EXAMPLE for your build. Take its build and its finish (type, gaps, parts, calm), not its colors. For the very same subject keep its motif too.
// EXAMPLE, level 5. Build: a creature or a toy with moods and a diary. The request: "Home Screen widget: make a tamagotchi kind of pet that gets hungry if i dont feed it, make it cute"
// Level 5, wild, and still flat: a creature of pixels as ONE Dots with 5 faces, large on rose, pixel hearts, plain buttons. Learn: the character carries the fun, not the material; hunger from ctx.now against the state, timeline for the next moods; the diary is a List, and small reaches it by a key.
// widget.json: "updates": [{"kind": "clock", "origin": "inferred", "every": 120}]
// look: {"idea":"A small pet that lives on the Home Screen and wants food","hero":"the pet as large pixels, its face shows its hunger","verdict":"Happy / Fine / Hungry / Sulking / Asleep","archetype":"level","palette":"flat rose with wine ink and red hearts, wine with pale ink in dark mode","type":"rounded"}
// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };
const P = (light, dark) => ({ light, dark }), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = P("#FFCCDB", "#460E25"), INK = P("#470A21", "#FFEAF0"), HEART = P("#B00E38", "#FF8FB0");
const { t, second, main, quiet, box, root: base } = system({ ground: GROUND, well: P("#FFB8CD", "#5E1433"), ink: INK, gray: P("#470A21B3", "#FFEAF0B3"), accent: HEART });
const HEART_H = 3 * 3600000;   // 1 heart lasts 3 hours, 4 hearts half a day
const grid = (rows, cell, color = INK) => Dots({ data: rows.join("").split("").map(c => (c === "#" ? 1 : 0)), columns: rows[0].length, gap: 0.08, shape: "square", color, empty: "clear", width: rows[0].length * cell, height: rows.length * cell });   // a picture from strings, ONE Dots
const FACES = { happy: ["..#....#..", ".#.#..#.#.", "...#..#...", "....##...."], fine: ["..#....#..", "..#....#..", "..........", "....##...."], hungry: [".##....##.", ".##....##.", "....##....", "...#..#..."], sulk: ["..........", ".###..###.", "....##....", "...#..#..."], sleep: ["..........", ".##....##.", "..........", "....##...."] };
const TOPS = { sleep: ["...........###", ".....#..#...#.", "......##...###", "....######...."], sulk: ["............#.", ".....#..#...#.", "......##......", "....######..#."] };   // z for sleep, ! for a sulk
const pet = (mood, hop, cell) => { const rows = [...(TOPS[mood] || ["..............", ".....#..#.....", "......##......", "....######...."]), "..##......##..", ".#..........#.", ...FACES[mood].map(r => ".#" + r + "#."), "..#........#..", "...########...", "...##....##..."];
  return grid(hop ? [...rows.slice(1), "....######...."] : rows, cell); };   // 14 x 13. A hop: 1 row up, over its shadow
const MARK = { full: [".#.#.", "#####", "#####", ".###.", "..#.."], empty: [".#.#.", "#.#.#", "#...#", ".#.#.", "..#.."], play: [".###.", "#...#", "#.#.#", "#...#", ".###."], egg: ["..#..", ".###.", "#####", "#####", ".###."] };
const hearts = (n, cell) => grid([0, 1, 2, 3, 4].map(r => [0, 1, 2, 3].map(i => MARK[i < n ? "full" : "empty"][r]).join(".")), cell, HEART);
const hourOf = ctx => Number(new Intl.DateTimeFormat("en-US", { timeZone: ctx.timeZone, hour: "numeric", hourCycle: "h23" }).format(new Date(ctx.now)));
const midnight = at => new Date(at).setHours(0, 0, 0, 0);   // the age counts midnights, as `timeline` does
const level = ctx => Math.max(0, Math.min(4, ctx.state.food - (ctx.now - (ctx.state.at || ctx.now)) / HEART_H));
const hatch = ctx => { const s = ctx.state; if (!s.born) { s.born = ctx.now; s.at = ctx.now; s.food = 1; s.log = [{ k: "meal", t: "First snack", at: ctx.now }, { k: "egg", t: "Hatched", at: ctx.now }, { k: "egg", t: "Egg came", at: ctx.now }]; } };
const note = (ctx, k, t, say) => { const s = ctx.state; if (k) s.log = [{ k, t, at: ctx.now }, ...s.log].slice(0, 12); s.say = say; s.sayAt = ctx.now; };

widget = {
  layout: 2,
  initialState: { born: 0, food: 1, at: 0, log: [], hop: 0, say: "", sayAt: 0, book: {} }, refreshMinutes: 360,   // book: which small families show the diary
  leftOut: { large: ["book"], extraLarge: ["book"] },   // there the diary is always open
  async load(ctx) { hatch(ctx); },
  timeline(ctx) { const s = ctx.state, out = [], d = new Date(ctx.now), day = (n, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h).getTime() + 1000;
    for (let k = Math.ceil(level(ctx)) - 1; k >= 0; k--) out.push((s.at || ctx.now) + (s.food - k) * HEART_H + 1000);   // each lost heart
    out.push(s.sayAt + 61000, day(0, 7), day(0, 22), day(1, 0), day(1, 7));   // the word goes, morning, night, 1 day older
    return [...new Set(out)].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: { hop: 0 } })); },
  actions: {
    feed(ctx) { hatch(ctx); const c = level(ctx); ctx.state.book[ctx.family] = 0; if (c > 3) return note(ctx, null, "", ctx.state.say === "Full!" ? "No more!" : "Full!"); ctx.state.food = Math.min(4, c + 1); ctx.state.at = ctx.now; ctx.state.hop = 0; note(ctx, "meal", "Meal", "Yum!"); },
    play(ctx) { hatch(ctx); const c = level(ctx); ctx.state.book[ctx.family] = 0; if (c <= 0) return note(ctx, null, "", ctx.state.say === "Feed me!" ? "Food!" : "Feed me!"); ctx.state.food = Math.max(0, c - 0.25); ctx.state.at = ctx.now; ctx.state.hop = ctx.state.hop ? 0 : 1; note(ctx, "play", "Play", "Whee!"); },
    book(ctx) { hatch(ctx); ctx.state.book[ctx.family] = ctx.state.book[ctx.family] ? 0 : 1; },   // small and medium: the pet or the diary
  },
  render(ctx) { const W = ctx.width, H = ctx.height, f = ctx.family, s = ctx.state, c = level(ctx), n = Math.ceil(c), hr = hourOf(ctx), night = hr >= 22 || hr < 7;
    const fresh = s.say && ctx.now - s.sayAt < 60000, mood = night && !fresh ? "sleep" : n >= 3 ? "happy" : n === 2 ? "fine" : n === 1 ? "hungry" : "sulk";
    const word = fresh ? s.say : { sleep: "Asleep", happy: "Happy", fine: "Fine", hungry: "Hungry", sulk: "Sulking" }[mood], age = Math.round((midnight(ctx.now) - midnight(s.born || ctx.now)) / 86400000);
    const clock = (ms, long) => new Intl.DateTimeFormat(ctx.locale, { ...(long ? { weekday: "short" } : {}), hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
    const last = s.log.find(e => e.k === "meal"), empty = (s.at || ctx.now) + s.food * HEART_H;
    const root = { ...base, design: "rounded" }, w = W - 40, h = H - 40, d = 36, starved = c <= 0;
    const key = (action, icon) => Button({ action, style: "plain" }, Icon(icon, { label: action, font: 17, width: d, height: d, clip: "circle", ...(action === "feed" ? { style: "fill", color: GROUND, background: INK } : { style: "bold", color: INK, border: { color: { color: INK, opacity: 0.2 }, width: 1 } }) }));   // Feed is the main key
    const keys = [key("feed", "bowl-food"), key("play", "tennis-ball"), key("book", "book-open")];
    const mark = e => grid(MARK[e.k === "meal" ? "full" : e.k], 3, e.k === "meal" ? HEART : INK);
    const diary = (rh, title, row) => List({ id: "diary", spacing: 2 }, Header({ height: 24 }, t(title, 17, "semibold", LEFT)), s.log.map(e => row(e, rh)));   // the same List in every family. Only the row differs
    const line = (e, rh) => HStack({ spacing: 8, height: rh, maxWidth: "infinity" }, mark(e), t(e.t, 15, "semibold", LEFT), second(clock(e.at, true), 15, { fixedSize: true }));
    const two = (e, rh) => VStack({ align: "leading", spacing: 4, height: rh, ...LEFT }, HStack({ spacing: 8 }, mark(e), t(e.t, 15, "semibold")), second(clock(e.at, true)));
    if (f === "small") { const top = h + 4 - d - 8;
      return VStack({ ...root, spacing: 8 }, VStack({ spacing: 4, height: top, maxWidth: "infinity" }, s.book.small && s.log.length ? diary(top - 26, "Diary", two)
        : [HStack({ maxWidth: "infinity", height: 18 }, t(word, 15, "semibold", { minScale: 0.87 }), Spacer({ minLength: 4 }), hearts(n, 2.2)), pet(mood, s.hop, (top - 22) / 13)]), HStack({ spacing: (w + 8 - 3 * d) / 2, height: d, margin: { horizontal: -4, bottom: -4 } }, keys)); }
    if (f === "medium")
      return HStack({ ...root, spacing: 16 }, HStack({ spacing: 16, ...FULL }, s.book.medium && s.log.length ? diary((h - 30) / 3, "Diary \u00B7 age " + age + " d", line)
        : [VStack({ margin: { leading: -h / 13 } }, pet(mood, s.hop, h / 13)), VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "leading" }, t(word, 20, "semibold"), hearts(n, 3.6), Spacer({ minLength: 0 }), second("Age " + age + " d"), second(last ? "Ate " + clock(last.at) : "No meal yet"))]),
        VStack({ spacing: (h + 8 - 3 * d) / 2, width: d, margin: { vertical: -4, trailing: -4 } }, keys));
    const xl = f === "extraLarge", top = xl ? 192 : 104, strip = xl ? 82 : 0, room = h + 4 - top - strip - 44 - 32 - 24, rh = room / Math.min(Math.floor(room / 36), Math.max(3, s.log.length)) - 2, wide = { maxWidth: "infinity", height: 44 };   // whole rows fill the room
    const cellOf = (a, b) => VStack({ align: "leading", spacing: 6, ...LEFT }, second(a), t(b, 15, "semibold"));
    const today = s.log.filter(e => e.k === "meal" && new Date(e.at).toDateString() === new Date(ctx.now).toDateString()).length;
    return VStack({ ...root, spacing: 16, padding: { horizontal: 4, top: 4 } },
      xl ? VStack({ spacing: 8, height: top }, HStack(t(word, 28, "bold", LEFT), hearts(n, 4.4)), pet(mood, s.hop, (top - 42) / 13))
        : HStack({ spacing: 16, height: top, maxWidth: "infinity" }, VStack({ margin: { leading: -top / 13 } }, pet(mood, s.hop, top / 13)), VStack({ align: "leading", spacing: 8, ...LEFT }, t(word, 28, "bold"), hearts(n, 4.4), second(starved ? "No food left" : "Food to " + clock(empty)))),
      xl ? box({ height: strip - 16, padding: { horizontal: 12 }, margin: { horizontal: -4 } }, HStack({ spacing: 8 }, cellOf("Meals today", String(today)), cellOf("Last meal", last ? clock(last.at) : "none"), cellOf("Food to", starved ? "gone" : clock(empty)))) : null,
      HStack({ spacing: 8, height: 40, margin: { horizontal: -4 } }, main("Feed", "feed", undefined, wide), quiet("Play", "play", undefined, wide)),
      s.log.length ? diary(rh, "Diary \u00B7 age " + age + " d", line) : VStack({ ...FULL }, t("The egg is on its way", 15, "semibold")));
  },
};
