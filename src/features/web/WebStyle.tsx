/** ألوان وأساسيات صفحات الموقع (تابلت وكمبيوتر) */
export const WebStyle = () => (
  <style>{`
    .wb { background: #FFFFFF; } html.dark .wb { background: #000000; }
    .wb-h { color: #6323E6; } html.dark .wb-h { color: #FFFFFF; }
    .wb-t, .wb .gh-t { color: #14101F; } html.dark :is(.wb-t, .wb .gh-t) { color: #F5F5F7; }
    .wb-m, .wb .gh-m { color: #63636B; } html.dark :is(.wb-m, .wb .gh-m) { color: #A0A0AA; }
    .wb-cta { background: #6323E6; color: #FFFFFF; } html.dark .wb-cta { background: #EACD2C; color: #17112B; }
    .wb-soft { background: #F2F2F3; color: #14101F; } html.dark .wb-soft { background: #1C1C20; color: #F5F5F7; }
    .wb-btn { cursor: pointer; transition: transform .35s cubic-bezier(.34,1.56,.64,1); } .wb-btn:hover { transform: translateY(-3px) scale(1.02); } .wb-btn:active { transform: scale(.97); }
    .wb :is(button, a):focus-visible { outline: 3px solid #EACD2C; outline-offset: 3px; }
    .wt { background: #FFFFFF; box-shadow: inset 0 0 0 1px #E8E8EB; transition: transform .45s cubic-bezier(.22,.8,.24,1), box-shadow .45s; } html.dark .wt { background: #131316; box-shadow: inset 0 0 0 1px #26262B; }
    .wt:hover { box-shadow: inset 0 0 0 2px #6323E6, 0 26px 50px -34px rgba(20,16,31,.55); } html.dark .wt:hover { box-shadow: inset 0 0 0 2px #EACD2C; }
    .wt-img { background: #F2F2F3; color: #CFCFD5; } html.dark .wt-img { background: #1C1C20; color: #3A3A42; }
    .wt-sub { background: #6323E6; color: #FFFFFF; } html.dark .wt-sub { background: #EACD2C; color: #17112B; }
    .wt-go { background: #F2F2F3; color: #14101F; transition: color .3s; } html.dark .wt-go { background: #232328; color: #F5F5F7; }
    .wt-go::before { content: ""; position: absolute; inset: 0; border-radius: 50%; background: #EACD2C; transform: scale(0); transition: transform .4s cubic-bezier(.22,.8,.24,1); } .wt:hover .wt-go::before { transform: scale(1.05); } .wt:hover .wt-go { color: #17112B; }
    @media (prefers-reduced-motion: reduce) { .wb-btn, .wt, .wt-go::before { transition: none; } }
  `}</style>
);
