// The relay: one ntfy topic (relay.json) that every app and tools/table.py share. Every message kind lives here,
// with who sends it, so a future in-app DM console (Host screen option B) sends the same shapes table.py does.
//
// | kind      | sent by                 | stored (12 h replay) | meaning |
// |-----------|-------------------------|----------------------|---------|
// | action    | player app              | yes | a shared answer for a turn |
// | aside     | player app, DM          | yes | private chat, sealed with the player's inbox code (lib/crypto.js sealNote) |
// | close     | player app              | yes | end-session ask / agree / cancel |
// | codex     | player app              | yes | a page found with a discovery code (the code itself is never sent) |
// | post      | DM (table.py send)      | yes | a new turn, shown before the Pages deploy |
// | here      | every app               | no (cache=no) | presence, about every 45 s while on screen |
// | rollcall  | Host screen             | no (cache=no) | asks every open app to say "here" now |
//
// Option B adds DM sends from the browser: `post` (a turn), `aside` with from "dm" (a reply, sealed with that
// player's code, which the host device must hold), and called checks inside a post or aside as a hidden line
// <!-- checks: [...] --> (see main.ts parseChecks). Use `send` for all of them.

export type CheckCall = { id: string; who: string; label: string; mode?: string; die: string };
export type Action = { v: 1; kind: "action"; turn: number; who: string; text: string; at: number; checks?: Record<string, number>; forMe?: string[] };
export type CloseMsg = { v: 1; kind: "close"; op: "ask" | "agree" | "cancel"; turn: number; who: string; at: number };
export type AsideMsg = { v: 1; kind: "aside"; who: string; from: "player" | "dm"; at: number; salt: string; iter?: number; iv: string; ct: string };
export type CodexMsg = { v: 1; kind: "codex"; who: string; page: string; at: number };
/** `text` is missing when the post is over 4 KB; the Pages deploy then carries it. */
export type PostMsg = { v?: 1; kind: "post"; turn: number; id: string; title: string; text?: string; who?: string };
export type HereMsg = { v: 1; kind: "here"; who: string | null; tab: string; at: number; bye?: boolean; phone?: boolean; ver?: string; host?: boolean };
export type RollcallMsg = { v: 1; kind: "rollcall"; at: number };
export type RelayMsg = Action | CloseMsg | AsideMsg | CodexMsg | PostMsg | HereMsg | RollcallMsg;

/** Kinds that only matter while live: never written into the replay. */
const LIVE_ONLY = new Set<RelayMsg["kind"]>(["here", "rollcall"]);

let urlOf: () => string | null = () => null;
/** main.ts sets where the relay is (from content/index.json). */
export function setRelayUrl(fn: () => string | null) { urlOf = fn; }
export const relayUrl = () => urlOf();

/** Send one message. Throws when there is no relay or the post is refused. `beacon` survives the page closing. */
export async function send(msg: RelayMsg, opts: { beacon?: boolean } = {}): Promise<void> {
  const base = urlOf();
  if (!base) throw new Error("no relay");
  const url = LIVE_ONLY.has(msg.kind) ? `${base}?cache=no` : base;
  const body = JSON.stringify(msg);
  if (opts.beacon && navigator.sendBeacon) { navigator.sendBeacon(url, body); return; }
  const res = await fetch(url, { method: "POST", body, keepalive: !!opts.beacon });
  if (!res.ok) throw new Error(String(res.status));
}
