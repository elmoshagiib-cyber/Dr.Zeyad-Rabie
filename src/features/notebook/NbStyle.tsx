/** ألوان النوتة وصفحاتها */
export const NbStyle = () => (
  <style>{`
        .nb { --ink: #17112B; } html.dark .nb { --ink: #F5F5F7; }
        .nb-pg { color: #17112B; } html.dark .nb-pg { color: #F5F5F7; }
        .nb-body { background: #FFFFFF; color: #17112B; } html.dark .nb-body { background: #0C0C0E; color: #F5F5F7; }
        .nb-h { color: #6323E6; } html.dark .nb-h { color: #FFFFFF; } .nb-m { color: #65656E; } html.dark .nb-m { color: #A3A3AD; }
        .nb-line { border-top: 1.5px solid #E4E4E8; } html.dark .nb-line { border-top-color: #26262B; }
        @media (min-width: 768px) { .nb-lid { width: calc((100dvh - 52px) * .8); max-width: 100%; } }
        @media (min-width: 1024px) { html .nb .nb-line { border-top: 0; border-right: 1.5px solid #E4E4E8; } html.dark .nb .nb-line { border-right-color: #26262B; } }
        .nb-tab { background: #6323E6; color: #FFFFFF; } html.dark .nb-tab { background: #EACD2C; color: #17112B; } .nb-slot { border-top: 1.5px solid #E4E4E8; } html.dark .nb-slot { border-top-color: #26262B; }
        @media (min-width: 1024px) and (max-height: 800px) { .nb-tabs { display: grid; grid-template-columns: 1fr 1fr; } .nb-tabs > button { height: 44px; padding: 0 12px; font-size: 15px; } .nb-slot { margin-top: 12px; padding-top: 12px; } }
        .nb-newp { background: #FFFFFF; } html.dark .nb-newp { background: #0C0C0E; }
        .nb-spread > * + * { border-right: 1.5px solid #D5D5DB; } html.dark .nb-spread > * + * { border-right-color: #34343B; }
        .nb-key { background: #F2F2F3; color: #17112B; } html.dark .nb-key { background: #1F1F24; color: #F5F5F7; }
        .nb-on { background: #6323E6; color: #FFFFFF; } html.dark .nb-on { background: #EACD2C; color: #17112B; }
        .nb-t { color: #3F3F47; } html.dark .nb-t { color: #C9C9D1; } .nb-tools { background: #F2F2F3; } html.dark .nb-tools { background: #1F1F24; }
        .nb-ring { box-shadow: 0 0 0 3px #FFFFFF, 0 0 0 6px var(--ink); } html.dark .nb-ring { box-shadow: 0 0 0 3px #0C0C0E, 0 0 0 6px var(--ink); }
        .nb-bar { border-top: 1.5px solid #E4E4E8; background: #FFFFFF; } html.dark .nb-bar { border-top-color: #26262B; background: #0C0C0E; }
        .nb-card, .nb-in { background: #F6F6F7; } html.dark :is(.nb-card, .nb-in) { background: #17171B; } .nb-in::placeholder, .nb-in input::placeholder { color: #7A7A83; }
        .nb-row + .nb-row { border-top: 1.5px solid #ECECEF; } html.dark .nb-row + .nb-row { border-top-color: #232327; }
        .nb-check { box-shadow: inset 0 0 0 2.5px #B9B9C1; } html.dark .nb-check { box-shadow: inset 0 0 0 2.5px #55555E; }
        .nb-track { background: #E4E4E8; } html.dark .nb-track { background: #2B2B31; } .nb-dot { box-shadow: 0 0 0 3.5px #FFFFFF; } html.dark .nb-dot { box-shadow: 0 0 0 3.5px #0C0C0E; }
        .nb-paper { background-color: #FFFFFF; --l: #E6E6EA; } html.dark .nb-paper { background-color: #0C0C0E; --l: #232328; }
        .nb-paper textarea { color: inherit; } .nb-paper textarea::placeholder { color: #8A8A93; }
        .nb-lines { background-image: repeating-linear-gradient(to bottom, transparent 0 calc(var(--u) - 1.5px), var(--l) calc(var(--u) - 1.5px) var(--u)); }
        .nb-grid { background-image: repeating-linear-gradient(to bottom, transparent 0 calc(var(--u) - 1.5px), var(--l) calc(var(--u) - 1.5px) var(--u)), repeating-linear-gradient(to right, transparent 0 calc(var(--u) - 1.5px), var(--l) calc(var(--u) - 1.5px) var(--u)); }
        .nb button:focus-visible { outline: 2.5px solid #EACD2C; outline-offset: 2px; } .nb button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
        @media (prefers-reduced-motion: no-preference) { .nb-up { animation: nb-up 1.5s ease-in-out infinite; } } @keyframes nb-up { 50% { transform: translateY(-8px); } }
      `}</style>
);
