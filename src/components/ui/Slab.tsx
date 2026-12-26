/** لوح بأركان مدورة وحرف مايل: اللوح اللي فوق واللي تحته بيركبوا في بعض زي حتتين بازل */
import { useLayoutEffect, useRef } from "react";

/** كل ركن بينزل أو يطلع قد إيه: [فوق شمال، فوق يمين، تحت يمين، تحت شمال]، 1 = الميل كله. الميل --c والتدويرة --r من الـ CSS، أو data-c وdata-r نسبة من العرض */
export type Cut = [number, number, number, number];
function path(w: number, h: number, c: number, r: number, k: Cut) {
  const p = [[0, k[0] * c], [w, k[1] * c], [w, h - k[2] * c], [0, h - k[3] * c]];
  const at = (i: number, j: number) => { const [x, y] = p[(i + 4) % 4], [u, v] = p[(j + 4) % 4], l = Math.hypot(u - x, v - y), t = Math.min(r, l / 2) / l; return `${(x + (u - x) * t).toFixed(1)} ${(y + (v - y) * t).toFixed(1)}`; };
  return `M${p.map(([x, y], i) => `${at(i, i - 1)}Q${x} ${y.toFixed(1)} ${at(i, i + 1)}`).join("L")}Z`;
}
export function useSlab<T extends HTMLElement>(...k: Cut) {
  const ref = useRef<T>(null), [a, b, c, d] = k;
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const draw = () => { const s = getComputedStyle(el), n = (v: string) => parseFloat(s.getPropertyValue(v)) || 0; if (el.offsetWidth) el.style.clipPath = `path("${path(el.offsetWidth, el.offsetHeight, el.dataset.c ? +el.dataset.c * el.offsetWidth : n("--c"), el.dataset.r ? +el.dataset.r * el.offsetWidth : n("--r"), [a, b, c, d])}")`; };
    draw(); const o = new ResizeObserver(draw); o.observe(el); return () => o.disconnect();
  }, [a, b, c, d]);
  return ref;
}
