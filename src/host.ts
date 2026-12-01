// Host screen (#host): the DM's view of one table with several players on their own devices.
// It watches; it never posts turns (the DM still posts with tools/table.py). Everything it shows is already
// visible to every player (answers, end-session requests) plus who is here now. Nothing sealed is opened here.
//
// Presence: every open app says "here" on the relay about every 45 s while it is on screen, and "bye" when it is
// hidden or closed. These messages are sent with ntfy's cache=no: live listeners get them, the 12-hour replay
// never holds them, so table.py and a late joiner never see old presence. Opening the Host screen sends one
// roll call; every app answers within 3 s, so the list fills at once instead of after the next 45 s tick.
//
// Built from panels (HostPanel): each one draws one box. Option B (a full DM console) adds panels such as
// "Post a turn", "Call a roll" and "Private chats" with addHostPanel(), sending through relay.ts `send`, without
// touching the panels here. See table/DESIGN.md, "Host screen", for what B still needs.
import qrcode from "qrcode-generator";
import { send, type HereMsg as Here } from "./relay";

type Player = { slug: string; name: string };
type Answer = { who: string; text: string; at: number };
type CloseInfo = { by: string; agreed: string[]; waiting: string[]; ready: boolean } | null;

/** What a panel can read. Everything here is already visible to every player. */
export type HostCtx = {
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
/** One box on the Host screen. `init` runs once at start, `enter` each time the screen opens, `draw` on every change. */
export type HostPanel = { id: string; init?: (c: HostCtx) => void; enter?: (c: HostCtx) => void; draw: (c: HostCtx) => void };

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

let ctx: HostCtx | null = null;
const panels: HostPanel[] = [];
/** tab id -> newest presence from that tab. */
const seen = new Map<string, Here>();
let lastWho: string | null | undefined;
let rollAnswer = 0;

const phone = () => matchMedia("(pointer: coarse)").matches;
const fmt = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const isOpen = () => !document.querySelector<HTMLElement>('[data-view="host"]')?.hidden;
const joinUrl = () => `${location.origin}${location.pathname}#table`;

/** Add a box to the Host screen (option B adds its DM tools this way). */
export function addHostPanel(p: HostPanel) {
  panels.push(p);
  if (ctx) p.init?.(ctx);
}

// ======================= presence =======================
function sayHere(bye = false) {
  if (!ctx) return;
  const who = ctx.me();
  lastWho = who;
  const msg: Here = { v: 1, kind: "here", who, tab: tabId, at: Date.now(), ...(bye ? { bye: true } : {}),
    ...(phone() ? { phone: true } : {}), ...(isOpen() ? { host: true } : {}), ver: ctx.version };
  seen.set(tabId, msg); // the host sees its own tab without waiting for the echo
  void send(msg, { beacon: bye }).catch(() => { /* no relay yet, or offline: the next tick tries again */ });
}

function rollCall(note?: string) {
  void send({ v: 1, kind: "rollcall", at: Date.now() }).catch(() => { /* offline: the 45 s ticks still fill the list */ });
  sayHere();
  if (note) document.getElementById("host-roll-status")!.textContent = note;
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

/** The live line just opened: say "here" now (on the Host screen, ask everyone too). */
export function onLineOpen() {
  if (!ctx || document.visibilityState !== "visible") return;
  if (isOpen()) rollCall(); else sayHere();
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

// ======================= lifecycle =======================
export function initHost(next: HostCtx) {
  ctx = next;
  panels.forEach((p) => p.init?.(next));
  window.setInterval(() => { if (document.visibilityState === "visible") sayHere(); }, HERE_MS);
  document.addEventListener("visibilitychange", () => sayHere(document.visibilityState !== "visible"));
  window.addEventListener("pagehide", () => sayHere(true));
  // Redraw the "seen at" times while the Host screen is open.
  window.setInterval(() => { if (isOpen()) draw(); }, 15_000);
}

/** Called when the Host screen opens. */
export function enterHost() {
  if (!ctx) return;
  panels.forEach((p) => p.enter?.(ctx!));
  rollCall();
  draw();
}

let drawPending = 0;
export function drawSoon() {
  if (!isOpen()) return;
  window.clearTimeout(drawPending);
  drawPending = window.setTimeout(draw, 150);
}

/** Redraw every panel. */
export function draw() {
  if (!ctx || !isOpen()) return;
  for (const p of panels) p.draw(ctx);
}

// ======================= panels (option A: watch only) =======================

/** Header: is the live line up? */
addHostPanel({
  id: "connection",
  draw(c) {
    const live = c.live();
    const conn = document.getElementById("host-conn")!;
    conn.dataset.state = live;
    conn.textContent = live === "open" ? "Live connection open" : live === "connecting" ? "Connecting"
      : live === "none" ? "No live connection set up" : "Connection lost. Trying again in 30 s.";
  },
});

/** At the table: one row per player, here or away, answered or not. */
addHostPanel({
  id: "table",
  init() { document.getElementById("host-rollcall")!.addEventListener("click", () => rollCall("Asked every open app to answer.")); },
  draw(c) {
    const esc = c.esc;
    const turn = c.turn();
    const players = c.players();
    const answered = new Map(c.answers().map((a) => [a.who, a]));
    const close = c.close();
    const by = presence();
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
      const turnState = c.closed() ? "" : close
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
  },
});

/** This turn: answers in reading order, and the end-session request. */
addHostPanel({
  id: "turn",
  draw(c) {
    const esc = c.esc;
    const turn = c.turn();
    const players = c.players();
    const answers = c.answers();
    const close = c.close();
    document.getElementById("host-turn")!.textContent = turn ? turn.title : "No turn posted yet";
    const ans = document.getElementById("host-answers")!;
    ans.innerHTML = answers.length
      ? answers.map((a) => `<li><strong>${esc(players.find((p) => p.slug === a.who)?.name.split(" ")[0] ?? a.who)}:</strong> ${esc(a.text || "(sent a roll)")}</li>`).join("")
      : `<li class="sat-muted">${turn ? "No answers yet." : "Answers show here once a turn is posted."}</li>`;
    document.getElementById("host-answered")!.textContent = turn ? `${answers.length} of ${players.length} answered` : "";
    const banner = document.getElementById("host-close")!;
    banner.hidden = !close && !c.closed();
    banner.textContent = c.closed() ? "Session closed. Answers reopen when the next session's first turn is posted."
      : close ? (close.ready ? "Everyone agreed to end the session. Post the recap next."
        : `End of session asked. Waiting for ${close.waiting.length} more to agree.`) : "";
  },
});

/** Invite players: QR code, Copy link, Share. */
addHostPanel({
  id: "join",
  init() {
    document.getElementById("host-copy")!.addEventListener("click", async () => {
      const s = document.getElementById("host-link-status")!;
      try { await navigator.clipboard.writeText(joinUrl()); s.textContent = "Link copied."; }
      catch { s.textContent = "Copy blocked. Press and hold the link to copy it."; }
    });
    const share = document.getElementById("host-share") as HTMLButtonElement;
    share.hidden = typeof navigator.share !== "function";
    share.addEventListener("click", () => { void navigator.share?.({ title: "Join the table", url: joinUrl() }).catch(() => { /* closed */ }); });
  },
  enter() {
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
  },
  draw() { /* the link does not change while the screen is open */ },
});
