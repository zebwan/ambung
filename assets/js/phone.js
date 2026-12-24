/* Ambung on a phone: groups of cards that would be one still column get their own movement, driven by the normal page scroll.
   deck, ladder, focus = the cards stay in the page and stick; walk, pile, peel, flip, years = a tall track holds one screen still;
   wheel = the list scrolls and turns. site.js calls these under 768px. Each one returns a function that puts the page back. */
window.PHONE = (() => {
  const D = document, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), TOP = 78;
  // one step per card, with a rest on each so it can be read
  const rest = (p, r = .2) => { const i = Math.floor(p), f = p - i; return i + ease(clamp((f - r) / (1 - 2 * r))); };
  let vh = innerHeight; const small = () => { const e = D.createElement('div'); e.style.cssText = 'position:fixed;visibility:hidden;height:100vh;height:100svh'; D.body.append(e); vh = e.offsetHeight || innerHeight; e.remove(); return vh; };

  // draws only while the group is near the screen, and once more as it leaves
  const live = (el, draw) => {
    let on = false; const f = () => { const r = el.getBoundingClientRect(), n = r.bottom > -vh * .5 && r.top < vh * 1.6; if (n) draw(false); else if (on) draw(true); on = n; };
    gsap.ticker.add(f); draw(true); return () => gsap.ticker.remove(f);
  };
  const clean = els => els.forEach(e => { e.style.cssText = ''; });
  const widths = f => { let w = innerWidth; const g = () => { if (innerWidth !== w) { w = innerWidth; f(); ScrollTrigger.refresh(); } }; addEventListener('resize', g); return () => removeEventListener('resize', g); };

  // ---------- cards that stick in the page ----------
  const sticky = (box, cards, cls, seat, look) => {
    let y = [], t = []; const n = cards.length; box.classList.add('ph', cls);
    const set = () => { small(); clean(cards); const h = cards.map(c => c.offsetHeight); t = seat(h, vh, cards); const end = Math.max(...t.map((v, i) => v + h[i]));
      cards.forEach((c, i) => { c.style.top = t[i] + 'px'; c.style.marginBottom = end - t[i] - h[i] + 'px'; }); const gap = parseFloat(getComputedStyle(box).rowGap) || 0; let s = 0; y = cards.map((c, i) => { const v = s; s += h[i] + (end - t[i] - h[i]) + gap; return v; }); };
    set(); const off = live(box, () => { const r = box.getBoundingClientRect().top, a = cards.map((c, i) => 1 - clamp((r + y[i] - t[i]) / (vh - t[i]))); let d = 0; for (let i = n - 1; i >= 0; i--) { look(cards[i], i, a[i], d); d += a[i]; } }), un = widths(set);
    return () => { off(); un(); box.classList.remove('ph', cls); clean(cards); };
  };
  const deck = (box, cards) => sticky(box, cards, 'ph-deck', (h, v, c) => { const m = Math.max(...h), p = 14, t = Math.max(TOP, (v - m - p * (c.length - 1)) / 2); return c.map((_, i) => t + i * p); }, (c, i, a, d) => {
    c.style.transform = `rotate(${i ? ((1 - a) * (i % 2 ? 5 : -5)).toFixed(2) : 0}deg) scale(${(1 - .06 * d).toFixed(4)})`; c.style.filter = d > .01 ? `brightness(${(1 - .28 * Math.min(d, 2)).toFixed(3)})` : '';
    const v = c.querySelector('video'); if (v && !v.dataset.src) { if (d > .98) { if (!v.paused) v.pause(); } else if (v.paused && a > .05) v.play().catch(() => {}); } });
  const ladder = (box, cards, strip, roll) => sticky(box, cards, 'ph-ladder', (h, v, c) => { const n = c.length, s = Math.min(strip, (v - TOP - 14 - h[n - 1]) / (n - 1)), t = Math.max(TOP, (v - s * (n - 1) - h[n - 1]) / 2); return c.map((_, i) => t + i * s); }, (c, i, a, d) => {
    c.style.transform = `translateY(${i ? ((1 - a) * 60).toFixed(1) : 0}px) scale(${(.9 + .1 * ease(a)).toFixed(4)})`; const s = roll && c.querySelector(roll); if (s) { const k = 1 - ease(clamp((a - .55) / .4)), u = ease(clamp((d - .66) / .28)), L = c.querySelector('.hh span'), z = 1 - .56 * u;      // the number rolls in; as the next card covers it, it moves up beside its label
      const x = (c.clientWidth - 2 * s.offsetLeft - s.offsetWidth * .44) * u, y = (L.offsetTop + L.offsetHeight / 2 - s.offsetTop - s.offsetHeight * .22) * u;
      s.style.transform = `translate(${x.toFixed(1)}px,${(y + k * s.offsetHeight).toFixed(1)}px) scale(${z.toFixed(4)})`; s.style.clipPath = k ? `inset(0 0 ${(k * 100).toFixed(1)}% 0)` : ''; } });
  const focus = (box, cards) => sticky(box, cards, 'ph-focus', (h, v, c) => { const m = Math.max(...h); return c.map((_, i) => Math.max(TOP, (v - h[i]) / 2)); }, (c, i, a, d) => {
    c.style.transform = `translateY(${(-46 * Math.min(d, 1)).toFixed(1)}px) scale(${(1 - .14 * Math.min(d, 1)).toFixed(4)})`; c.style.opacity = clamp(1 - d * 1.25).toFixed(3); });

  // ---------- one screen held still while the page scrolls ----------
  const hold = (nodes, cls, cards, per, draw, pull = 0) => {
    const n = cards.length, tr = D.createElement('div'), st = D.createElement('div'); tr.className = 'ph-track'; st.className = 'ph-stage ' + cls; nodes[0].before(tr); tr.append(st); st.append(...nodes);
    tr.style.height = `calc(100svh + ${(n - 1) * per}svh)`; const set = () => { small(); const m = Math.max(...cards.map(c => c.offsetHeight)), sp = pull ? Math.max(0, Math.min((vh - m) / 2 - 20, vh * pull)) : 0; tr.style.marginTop = tr.style.marginBottom = -sp + 'px'; }; set();
    let cur = null; const off = live(tr, now => { const r = tr.getBoundingClientRect(), p = clamp(-r.top / (r.height - st.offsetHeight)) * (n - 1); cur = now || cur === null ? p : cur + (p - cur) * (1 - Math.pow(.8, gsap.ticker.deltaRatio(60))); if (Math.abs(p - cur) < .0005) cur = p; draw(cur, st); });
    const go = i => { const y = tr.getBoundingClientRect().top + scrollY + i / (n - 1) * (tr.offsetHeight - st.offsetHeight); window.lenis ? lenis.scrollTo(y, { duration: .8 }) : scrollTo(0, y); };
    const fi = e => { const i = cards.findIndex(c => c.contains(e.target)); if (i > -1 && e.target.matches(':focus-visible')) go(i); }; tr.addEventListener('focusin', fi); const un = widths(set);
    return () => { off(); un(); tr.before(...nodes); tr.remove(); clean(cards); };
  };
  const line = st => { let l = st.querySelector('.ph-line'); if (!l) { l = D.createElement('div'); l.className = 'ph-line'; l.setAttribute('aria-hidden', 'true'); l.innerHTML = '<i></i>'; st.append(l); } return l.firstChild; };
  const under = k => `translateY(${(Math.min(k, 3) * 16).toFixed(1)}px) scale(${(1 - .06 * Math.min(k, 3)).toFixed(4)})`;

  const walk = (row, cards) => hold([row], 'ph-walk', cards, 62, (p, st) => { const q = rest(p, .16), w = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 0; row.style.transform = `translate3d(${(-q * w).toFixed(1)}px,0,0)`;
    cards.forEach((c, i) => { const k = clamp(i - q, -1.4, 1.4); c.style.transform = `translateY(${(Math.abs(k) * 26).toFixed(1)}px) rotate(${(k * 3).toFixed(2)}deg) scale(${(1 - .08 * Math.min(1, Math.abs(k))).toFixed(4)})`; c.lastElementChild.style.opacity = clamp(1.15 - Math.abs(k) * 1.3).toFixed(3); const m = c.querySelector('img'); if (m) m.style.transform = `translateX(${(-k * 9).toFixed(2)}%) scale(1.2)`; }); line(st).style.transform = `scaleX(${((p + .35) / (cards.length - .65)).toFixed(4)})`; }, .12);
  const pile = (nodes, cards) => { const A = [-3, 4, -5, 2.5, -2, 5, -4, 1.5], X = [0, 10, -8, 4, -10, 8, -4, 0], Y = [0, -14, 12, -8, 10, -12, 8, 0];
    return hold(nodes, 'ph-pile', cards, 46, p => { const q = rest(p, .1); cards.forEach((c, i) => { const t = i ? clamp(q - i + 1) : 1, e = 1 - Math.pow(1 - t, 2), d = Math.max(0, q - i), s = i % 2 ? 1 : -1; c.style.visibility = t > 0 ? '' : 'hidden';
      c.style.transform = `translate(-50%,-50%) translate(${(X[i % 8] + (1 - e) * s * 90).toFixed(1)}px,${(Y[i % 8] + (1 - e) * vh * .95).toFixed(1)}px) rotate(${(A[i % 8] + (1 - e) * s * 22).toFixed(2)}deg) scale(${(1 - .035 * Math.min(d, 4)).toFixed(4)})`; c.style.filter = d > .01 ? `brightness(${(1 - .1 * Math.min(d, 3)).toFixed(3)})` : ''; }); }, .1); };
  const peel = (box, cards) => hold([box], 'ph-peel', cards, 66, p => { const q = rest(p); cards.forEach((c, i) => { const k = i - q, t = clamp(-k), s = i % 2 ? 1 : -1; c.style.zIndex = cards.length - i; c.style.pointerEvents = Math.abs(k) < .5 ? 'auto' : 'none'; c.style.visibility = t >= 1 ? 'hidden' : '';
    c.style.transform = k > 0 ? under(k) : `translate(${(s * t * 125).toFixed(1)}%,${(-t * 9).toFixed(1)}%) rotate(${(s * t * 20).toFixed(2)}deg)`; c.style.filter = k > .01 ? `brightness(${(1 - (c.matches('a') ? .12 : .035) * Math.min(k, 2)).toFixed(3)})` : ''; }); }, .14);
  const flip = (box, cards) => hold([box], 'ph-flip', cards, 48, p => { const q = rest(p); cards.forEach((c, i) => { const k = i - q, t = clamp(-k); c.style.zIndex = cards.length - i; c.style.visibility = t >= 1 || k > 3.2 ? 'hidden' : '';
    c.style.transformOrigin = k > 0 ? '50% 100%' : '50% 0'; c.style.transform = k > 0 ? under(k) : `perspective(1500px) rotateX(${(t * 100).toFixed(2)}deg)`; c.style.opacity = k > 2 ? clamp(3 - k) : clamp((1 - t) * 6); c.style.filter = k <= 0 && t > 0 ? `brightness(${(1 - .12 * t).toFixed(3)})` : ''; }); }, .14);
  const years = (nodes, cards) => hold(nodes, 'ph-years', cards, 44, (p, st) => { const q = rest(p, .16); cards.forEach((c, i) => { const k = i - q, [pic, yr, tx] = c.children, a = clamp(1 - k), o = clamp(-k), m = pic.firstElementChild; c.style.visibility = Math.abs(k) < 1 || k === 0 ? '' : 'hidden';
      pic.style.clipPath = `inset(${((1 - a) * 100).toFixed(2)}% 0 0 0 round 10px)`; m.style.transform = `translateY(${((1 - a) * 18 - o * 12).toFixed(2)}%) scale(1.25)`; const v = k > 0 ? k : -o; yr.style.transform = `translateY(${(v * 100).toFixed(1)}%)`; yr.style.clipPath = v > 0 ? `inset(0 0 ${(v * 100).toFixed(1)}% 0)` : `inset(${(-v * 100).toFixed(1)}% 0 0 0)`;
      tx.style.opacity = clamp(1 - Math.abs(k) * 2.4); tx.style.transform = `translateY(${(k * 26).toFixed(1)}px)`; }); line(st).style.transform = `scaleX(${(p / (cards.length - 1)).toFixed(4)})`; });

  // ---------- the list turns like a wheel ----------
  const wheel = (box, cards) => { box.classList.add('ph', 'ph-wheel'); let y = [], h = []; const set = () => { small(); const b = box.offsetTop; y = cards.map(c => c.offsetTop - b); h = cards.map(c => c.offsetHeight); }; set();
    const off = live(box, () => { const r = box.getBoundingClientRect().top, H = innerHeight; let best = 0, bd = 9; const k = cards.map((c, i) => { const d = (r + y[i] + h[i] / 2 - H * .5) / (H * .5); if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; } return d; });
      cards.forEach((c, i) => { const d = clamp(k[i], -1.25, 1.25), a = Math.abs(d), s = Math.sign(d); c.style.transform = `perspective(700px) translateY(${(-s * a * a * a * 34).toFixed(1)}px) rotateX(${(-s * Math.pow(a, 1.6) * 58).toFixed(2)}deg) scale(${(1.03 - .14 * a * a).toFixed(4)})`; c.style.opacity = clamp(1.12 - a * a * .8).toFixed(3); c.classList.toggle('on', i === best); }); }), un = widths(set);
    return () => { off(); un(); box.classList.remove('ph', 'ph-wheel'); clean(cards); cards.forEach(c => c.classList.remove('on')); }; };
  return { deck, ladder, focus, walk, pile, peel, flip, years, wheel };
})();
