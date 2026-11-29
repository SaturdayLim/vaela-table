// The Codex (Player Knowledge Rule, vault/00 Meta/Player Knowledge Rule.md): the in-world book, page by page.
// A player sees only the pages their character knows: the open pages every character starts with, the pages
// their sheet unlocks, and the pages they met in play (the DM reveals them with `table.py codex`, or the player
// types a discovery code found on an item). Locked pages never reach this device: inbox pages come sealed with the
// player's code, and a code page comes sealed with its own code.
//
// Links: a page links to another as #codex/<id>. The link works only when that page is unlocked; otherwise its
// text shows with no link, so a locked page's existence leaks nothing more than its name in the sentence.
import { codexId, openCodexPage, WrongCode } from "./lib/crypto.js";

export type CodexPage = { id: string; kind: "codex"; title: string; body: string; chapter?: string; by?: string };
type Ctx = {
  slug: string;
  relayUrl: () => string | null;
  md: (text: string) => string;
  esc: (text: string) => string;
  fetchFresh: (path: string) => Promise<Response>;
};

const store = {
  get(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* blocked */ } },
};
const foundKey = (slug: string) => `vaela-table-codex-found:${slug}`;
const seenKey = (slug: string) => `vaela-table-codex-seen:${slug}`;
const pageId = (p: CodexPage) => p.id.replace(/^codex:/, "");
const CHAPTERS = ["The World", "History", "Peoples", "Magic", "Faiths", "Powers", "Places", "Creatures", "Heritage", "Secrets", "Handouts", "Other"];

let ctx: Ctx | null = null;
let inboxPages: CodexPage[] = [];

/** Pages found with a code on this device and not yet in the sealed inbox (the DM's next send adds them). */
function found(slug: string): CodexPage[] {
  try { return JSON.parse(store.get(foundKey(slug)) ?? "[]") as CodexPage[]; } catch { return []; }
}
function seen(slug: string): Set<string> {
  try { return new Set(JSON.parse(store.get(seenKey(slug)) ?? "[]") as string[]); } catch { return new Set(); }
}

function allPages(): CodexPage[] {
  if (!ctx) return [];
  const have = new Set(inboxPages.map(pageId));
  return [...inboxPages, ...found(ctx.slug).filter((p) => !have.has(pageId(p)))];
}

/** Draw the Codex. Returns the number of pages (0 hides the tab). */
export function renderCodex(next: Ctx, pages: CodexPage[]): number {
  ctx = next;
  inboxPages = pages;
  draw();
  return allPages().length;
}

function draw(openId?: string) {
  if (!ctx) return;
  const pages = allPages();
  const ids = new Set(pages.map(pageId));
  const old = seen(ctx.slug);
  const firstVisit = old.size === 0;
  const list = document.getElementById("codex-list")!;
  const count = document.getElementById("codex-count")!;
  const fresh = pages.filter((p) => !old.has(pageId(p)) && p.by !== "start").length;
  count.textContent = `${pages.length} page${pages.length === 1 ? "" : "s"} known${!firstVisit && fresh ? ` · ${fresh} new` : ""}`;
  list.innerHTML = "";
  const byChapter = new Map<string, CodexPage[]>();
  for (const p of pages) {
    const c = CHAPTERS.includes(p.chapter ?? "") ? p.chapter! : "Other";
    byChapter.set(c, [...(byChapter.get(c) ?? []), p]);
  }
  for (const c of CHAPTERS) {
    const group = byChapter.get(c);
    if (!group) continue;
    const sec = document.createElement("section");
    sec.className = "sat-stack codex-chapter";
    sec.innerHTML = `<h2 class="sat-h3">${ctx.esc(c)}</h2>`;
    for (const p of group.sort((a, b) => a.title.localeCompare(b.title))) {
      const id = pageId(p);
      const d = document.createElement("details");
      d.className = "sat-glass-2 sat-card letter codex-page";
      d.id = `codex-${id}`;
      d.open = id === openId;
      const isNew = !firstVisit && !old.has(id) && p.by !== "start";
      d.innerHTML = `<summary><span class="letter-title">${ctx.esc(p.title)}</span>${isNew ? `<span class="sat-badge">New</span>` : ""}</summary><div class="prose">${ctx.md(p.body)}</div>`;
      // Links to pages this character does not know become plain text.
      d.querySelectorAll<HTMLAnchorElement>('a[href^="#codex/"]').forEach((a) => {
        const target = a.getAttribute("href")!.slice("#codex/".length);
        if (!ids.has(target)) a.replaceWith(document.createTextNode(a.textContent ?? ""));
        else a.dataset.codex = target;
      });
      sec.appendChild(d);
    }
    list.appendChild(sec);
  }
}

/** Mark every page seen (called when the player opens the Codex tab). */
export function markCodexSeen() {
  if (!ctx) return;
  store.set(seenKey(ctx.slug), JSON.stringify(allPages().map(pageId)));
}

function openPage(id: string) {
  const d = document.getElementById(`codex-${id}`) as HTMLDetailsElement | null;
  if (!d) return;
  d.open = true;
  d.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

export function initCodex() {
  // A Codex link opens that page in place; it never changes the app's route.
  document.getElementById("codex-list")!.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-codex]");
    if (!a) return;
    e.preventDefault();
    openPage(a.dataset.codex!);
  });

  const form = document.getElementById("codex-code-form") as HTMLFormElement;
  const input = document.getElementById("codex-code") as HTMLInputElement;
  const msg = document.getElementById("codex-code-msg")!;
  const go = document.getElementById("codex-code-go") as HTMLButtonElement;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!ctx || go.getAttribute("aria-disabled") === "true") return;
    const code = input.value.trim();
    if (code.replace(/[^a-z0-9]/gi, "").length < 4) { msg.textContent = "Type the whole code first."; return; }
    go.setAttribute("aria-disabled", "true");
    msg.textContent = "Checking";
    try {
      const res = await ctx.fetchFresh(`content/sealed/codex/${await codexId(code)}.json`);
      if (!res.ok) throw new WrongCode();
      const page = (await openCodexPage(await res.json(), code)) as CodexPage;
      const id = pageId(page);
      const known = allPages().some((p) => pageId(p) === id);
      if (!known) {
        store.set(foundKey(ctx.slug), JSON.stringify([...found(ctx.slug), { ...page, by: "code" }]));
        // Tell the DM, so the page joins this player's sealed inbox on every device. The code itself is not sent.
        const url = ctx.relayUrl();
        if (url) void fetch(url, { method: "POST", body: JSON.stringify({ v: 1, kind: "codex", who: ctx.slug, page: id, at: Date.now() }) }).catch(() => {});
      }
      input.value = "";
      msg.textContent = known ? `You already know “${page.title}”.` : `New page: “${page.title}”.`;
      draw(id);
      openPage(id);
    } catch (err) {
      msg.textContent = err instanceof WrongCode || (err as Error)?.name === "SyntaxError"
        ? "That code opens nothing. Check the letters and try again."
        : "Unable to check the code. Check internet connection and try again.";
    } finally {
      go.removeAttribute("aria-disabled");
    }
  });
}
