/**
 * الحركات اللي مبتخلصش (موج، فقاقيع، تلج) بترتاح لما متبقاش قدام عين الطالب، ولحظة ما يعمل اسكرول.
 * من غير كده المتصفح بيفضل يرسمها ستين مرة في الثانية وهي تحت خالص، والاسكرول بيهنّج على الموبايل.
 * بتشتغل لوحدها على أي حركة CSS جديدة، مش محتاجة حاجة في المكونات.
 */
const REST = "data-rest";
if (typeof window !== "undefined" && "IntersectionObserver" in window) {
  const css = document.createElement("style");
  css.textContent = `[${REST}], [${REST}] * { animation-play-state: paused !important; }`;
  document.head.append(css);
  const seen = new Set<Element>(), known = new WeakSet<Element>();
  let moving = false, t = 0;
  const io = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) seen.add(target); else { seen.delete(target); if (!target.isConnected) io.unobserve(target); }
    target.toggleAttribute(REST, !isIntersecting || moving);
  }), { rootMargin: "80px" });
  document.addEventListener("animationstart", (e) => {
    const el = e.target as Element;
    if (!el.getAnimations?.().some((a) => a.effect?.getComputedTiming().iterations === Infinity)) return;
    // الرسمة كلها أو الصندوق اللي بيتحرك جواه: العنصر نفسه ممكن يخرج بره حدوده وهو بيتحرك
    let box: Element | null = el.closest("svg");
    while (box?.parentElement?.closest("svg")) box = box.parentElement.closest("svg");
    box ??= el.parentElement;
    if (!box || box === document.body || known.has(box)) return;
    known.add(box); io.observe(box);
  });
  document.addEventListener("scroll", () => {
    if (!moving) { moving = true; seen.forEach((b) => b.setAttribute(REST, "")); }
    clearTimeout(t);
    t = window.setTimeout(() => { moving = false; seen.forEach((b) => b.removeAttribute(REST)); }, 140);
  }, { capture: true, passive: true });
}
export {};
