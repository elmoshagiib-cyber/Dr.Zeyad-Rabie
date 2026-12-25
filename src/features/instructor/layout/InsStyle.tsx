/** ألوان لوحة المستر، فاتح وداكن. باقي الشكل في ui/kit.tsx */
export const InsStyle = () => <style>{`
  .is { --bg: #FFFFFF; --card: #F4F4F5; --in: #FFFFFF; --line: #E2E2E6; --t: #17112B; --m: #5D5D66; --hov: #EBEBED; --pri: #6323E6; --f: var(--card); background: var(--bg); color: var(--t); }
  html.dark .is { --bg: #000000; --card: #151518; --in: #232328; --line: #2B2B31; --t: #F5F5F7; --m: #A3A3AD; --hov: #1E1E23; }
  .is-soft { background: var(--card); color: var(--t); transition: background-color .2s; } button.is-soft:hover { background: var(--hov); } .is-m { color: var(--m); }
  .is-pop input:focus-visible { outline: none !important; } .is-pop label:focus-within { box-shadow: inset 0 0 0 2.5px #6323E6; } html.dark .is-pop label:focus-within { box-shadow: inset 0 0 0 2.5px #EACD2C; } .is-pop { background: var(--bg); color: var(--t); } html.dark .is-pop { background: #17171B; } .is-pop .is-soft { background: var(--card); } html.dark .is-pop .is-soft { background: #26262B; } .is input::placeholder { color: var(--m) !important; opacity: 1; }
  .is button { cursor: pointer; } .is button:disabled { cursor: not-allowed; } .is :is(button, a, input, select, textarea):focus-visible { outline: 3px solid #EACD2C; outline-offset: 2px; }

  @media (prefers-reduced-motion: no-preference) { .is-main > div { animation: is-in .4s cubic-bezier(.22,.8,.24,1) backwards; } @keyframes is-in { from { opacity: 0; transform: translateY(16px); } } }
`}</style>;
