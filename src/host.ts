// Host screen (#host): the DM's view of one table with several players on their own devices.
// It watches; it never posts turns (the DM still posts with tools/table.py). Everything it shows is already
// visible to every player (answers, end-session requests) plus who is here now. Nothing sealed is opened here.
//
// Presence: every open app says "here" on the relay about every 45 s while it is on screen, and "bye" when it is
// hidden or closed. These messages are sent with ntfy's cache=no: live listeners get them, the 12-hour replay
// never holds them, so table.py and a late joiner never see old presence. Opening the Host screen sends one
// roll call; every app answers within 3 s, so the list fills at once instead of after the next 45 s tick.
import qrcode from "qrcode-generator";

export type Here = { v: 1; kind: "here"; who: string | null; tab: string; at: number; bye?: boolean; phone?: boolean; ver?: string };
type Roll = { v: 1; kind: "rollcall"; at: number };
type Player = { slug: string; name: string };
type Answer = { who: string; text: string; at: number };
type CloseInfo = { by: string; agreed: string[]; waiting: string[]; ready: boolean } | null;

type Ctx = {
  relayUrl: () => string | null;
  players: () => Player[];
  me: () => string | null;
  turn: () => { n: number; title: string } | null;
  answers: () => Answer[];
  close: () => CloseInfo;
  closed: () => boolean;
  live: () => "open" | "connecting" | "closed" | "none";
  version: string;
  esc: (s: string) => string;
};

const HERE_MS = 45_000;
const ONLINE_MS = 100_000; // two missed ticks and a bit: then "away"
const tabId = (() => {
  try {
    const k = "vaela-table-tab";
    const v = sessionStorage.getItem(k) ?? Math.random().toString(36).slice(2, 10);
    sessionStorage.setItem(k, v);
    return v;
  } catch { return Math.random().toString(36).slice(2, 10); }
})();

let ctx: Ctx | null = null;
/** tab id -> newest presence from that tab. */
const seen = new Map<string, Here>();
let lastWho: string | null | undefined;
let timer = 0;
let rollAnswer = 0;

const phone = () => matchMedia("(pointer: coarse)").matches;
const fmt = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function post(body: object, beacon = false) {
  const url = ctx?.relayUrl();
  if (!url) return;
  const to = `${url}?cache=no`;
  const data = JSON.stringify(body);
  if (beacon && navigator.sendBeacon) { navigator.sendBeacon(to, data); return; }
  void fetch(to, { method: "POST", body: data, keepalive: beacon }).catch(() => { /* next tick tries again */ });
}

function sayHere(bye = false) {
  if (!ctx) return;
  const who = ctx.me();
  lastWho = who;
  const msg: Here = { v: 1, kind: "here", who, tab: tabId, at: Date.now(), ...(bye ? { bye: true } : {}), ...(phone() ? { phone: true } : {}), ver: ctx.version };
  seen.set(tabId, msg); // the host sees its own tab without waiting for the echo
  post(msg, bye);
}

/** A relay message that is not stored (presence, roll call). Returns true when it was one of ours. */
export function onLive(a: any): boolean {
  if (a?.kind === "here" && typeof a.tab === "string" && typeof a.at === "number") {
    const prev = seen.get(a.tab);
    if (!prev || prev.at <= a.at) seen.set(a.tab, a as Here);
    drawSoon();
    return true;
  }
  if (a?.kind === "rollcall") {
    // Answer a roll call after a short random wait, so ten devices do not all post in the same second.
    if (document.visibilityState === "visible" && !rollAnswer) {
      rollAnswer = window.setTimeout(() => { rollAnswer = 0; sayHere(); }, 300 + Math.random() * 2700);
    }
    return true;
  }
  return false;
}

/** The player in this tab changed (signed in, switched, locked): say so now. */
export function hostWhoChanged() {
  if (ctx && ctx.me() !== lastWho && document.visibilityState === "visible") sayHere();
}

export function initHost(next: Ctx) {
  ctx = next;
  const tick = () => { if (document.visibilityState === "visible") sayHere(); };
  timer = window.setInterval(tick, HERE_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") sayHere(); else sayHere(true);
  });
  window.addEventListener("pagehide", () => sayHere(true));
  // Redraw the "seen at" times while the Host screen is open.
  window.setInterval(() => { if (isOpen()) draw(); }, 15_000);

  document.getElementById("host-rollcall")!.addEventListener("click", () => rollCall("Asked every open app to answer."));
  document.getElementById("host-copy")!.addEventListener("click", async () => {
    const s = document.getElementById("host-link-status")!;
    try { await navigator.clipboard.writeText(joinUrl()); s.textContent = "Link copied."; }
    catch { s.textContent = "Copy blocked. Press and hold the link to copy it."; }
  });
  const share = document.getElementById("host-share") as HTMLButtonElement;
  share.hidden = typeof navigator.share !== "function";
  share.addEventListener("click", () => { void navigator.share?.({ title: "Join the table", url: joinUrl() }).catch(() => { /* closed */ }); });
  void timer;
}

const isOpen = () => !document.querySelector<HTMLElement>('[data-view="host"]')?.hidden;

function joinUrl() {
  return `${location.origin}${location.pathname}#table`;
}

function rollCall(note?: string) {
  post({ v: 1, kind: "rollcall", at: Date.now() } satisfies Roll);
  sayHere();
  if (note) document.getElementById("host-roll-status")!.textContent = note;
}

/** The live line just opened: say "here" now (on the Host screen, ask everyone too). */
export function onLineOpen() {
  if (!ctx || document.visibilityState !== "visible") return;
  if (isOpen()) rollCall(); else sayHere();
}

/** Called when the Host screen opens. */
export function enterHost() {
  if (!ctx) return;
  drawJoin();
  rollCall();
  draw();
}

let drawPending = 0;
export function drawSoon() {
  if (!isOpen()) return;
  window.clearTimeout(drawPending);
  drawPending = window.setTimeout(draw, 150);
}

function drawJoin() {
  const url = joinUrl();
  const a = document.getElementById("host-link") as HTMLAnchorElement;
  a.href = url;
  a.textContent = url.replace(/^https?:\/\//, "");
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const box = document.getElementById("host-qr")!;
  box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  const svg = box.querySelector("svg");
  svg?.setAttribute("role", "img");
  svg?.setAttribute("aria-label", "QR code for the table link");
}

/** Online tabs per player, plus watchers (open apps with nobody signed in). */
function presence() {
  const now = Date.now();
  const by = new Map<string | null, { online: Here[]; last: number }>();
  for (const h of seen.values()) {
    if (h.tab === tabId && !h.who) continue; // the Host screen itself is not a watcher
    const k = h.who ?? null;
    const e = by.get(k) ?? { online: [], last: 0 };
    if (!h.bye && now - h.at < ONLINE_MS) e.online.push(h);
    if (h.at > e.last) e.last = h.at;
    by.set(k, e);
  }
  return by;
}

export function draw() {
  if (!ctx || !isOpen()) return;
  const esc = ctx.esc;
  const live = ctx.live();
  const conn = document.getElementById("host-conn")!;
  conn.dataset.state = live;
  conn.textContent = live === "open" ? "Live connection open" : live === "connecting" ? "Connecting" : live === "none" ? "No live connection set up" : "Connection lost. Trying again in 30 s.";

  const turn = ctx.turn();
  document.getElementById("host-turn")!.textContent = turn ? turn.title : "No turn posted yet";
  const players = ctx.players();
  const answers = ctx.answers();
  const answered = new Map(answers.map((a) => [a.who, a]));
  const close = ctx.close();
  const by = presence();

  // ---- At the table: one row per player ----
  const list = document.getElementById("host-players")!;
  list.innerHTML = "";
  let onlineCount = 0;
  for (const p of players) {
    const e = by.get(p.slug);
    const n = e?.online.length ?? 0;
    if (n) onlineCount++;
    const where = n ? `Here now${n > 1 ? ` on ${n} screens` : ""}${e!.online.some((h) => h.phone) ? " (phone)" : ""}`
      : e?.last ? `Away since ${fmt(e.last)}` : "Not seen since this screen opened";
    const a = answered.get(p.slug);
    const turnState = ctx.closed() ? "" : close
      ? (p.slug === close.by ? "Asked to end" : close.agreed.includes(p.slug) ? "Agreed to end" : "Deciding")
      : a ? `Answered ${fmt(a.at)}` : turn ? "Not answered" : "";
    const li = document.createElement("li");
    li.className = "host-row";
    li.innerHTML = `<span class="light" data-on="${n > 0}"><span class="light-dot" aria-hidden="true"></span><strong>${esc(p.name)}</strong></span>`
      + `<span class="sat-small sat-muted">${esc(where)}</span>`
      + (turnState ? `<span class="sat-badge${a && !close ? " badge-ok" : ""}">${esc(turnState)}</span>` : "");
    list.appendChild(li);
  }
  if (!players.length) list.innerHTML = `<li class="sat-muted">No players yet. Each player needs an inbox before they can answer.</li>`;
  const watchers = by.get(null)?.online.length ?? 0;
  document.getElementById("host-count")!.textContent = `${onlineCount} of ${players.length} players here`
    + (watchers ? `, ${watchers} screen${watchers > 1 ? "s" : ""} watching without signing in` : "");

  // ---- This turn: answers in reading order, and the end-session request ----
  const ans = document.getElementById("host-answers")!;
  ans.innerHTML = answers.length
    ? answers.map((a) => `<li><strong>${esc(players.find((p) => p.slug === a.who)?.name.split(" ")[0] ?? a.who)}:</strong> ${esc(a.text || "(sent a roll)")}</li>`).join("")
    : `<li class="sat-muted">${turn ? "No answers yet." : "Answers show here once a turn is posted."}</li>`;
  document.getElementById("host-answered")!.textContent = turn ? `${answers.length} of ${players.length} answered` : "";
  const banner = document.getElementById("host-close")!;
  banner.hidden = !close && !ctx.closed();
  banner.textContent = ctx.closed() ? "Session closed. Answers reopen when the next session's first turn is posted."
    : close ? (close.ready ? "Everyone agreed to end the session. Post the recap next."
      : `End of session asked. Waiting for ${close.waiting.length} more to agree.`) : "";
}
