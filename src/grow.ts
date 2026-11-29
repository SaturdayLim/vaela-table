// Free text shows in full at a glance (UAT: "Reason you left" and every other box). A textarea grows to fit its
// text however the text got there: typed, restored from an earlier answer, filled from the inbox or a random
// character. It is measured again whenever it comes into view (a hidden tab opening), changes width, or the
// text size changes. data-grow-max="0.6" caps a box at that share of the screen (Your move, Private chat).

const widths = new WeakMap<HTMLTextAreaElement, number>();

export function fit(t: HTMLTextAreaElement) {
  if (!t.offsetParent) { widths.delete(t); return; } // hidden: measured when it is shown
  const share = Number(t.dataset.growMax);
  const max = share > 0 ? innerHeight * share : Infinity;
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight + 2, max) + "px";
  widths.set(t, t.clientWidth);
}

export function fitAll(root: ParentNode = document) {
  root.querySelectorAll<HTMLTextAreaElement>("textarea").forEach(fit);
}

export function initGrow() {
  const ro = "ResizeObserver" in window
    ? new ResizeObserver((entries) => {
        for (const e of entries) {
          const t = e.target as HTMLTextAreaElement;
          if (t.clientWidth !== widths.get(t)) fit(t); // only width changes: our own height change never loops
        }
      })
    : null;
  document.querySelectorAll<HTMLTextAreaElement>("textarea").forEach((t) => ro?.observe(t));
  document.addEventListener("input", (e) => { if (e.target instanceof HTMLTextAreaElement) fit(e.target); });
  // Text size lives on <html style="font-size">: refit everything shown when it changes.
  new MutationObserver(() => requestAnimationFrame(() => fitAll())).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
}
