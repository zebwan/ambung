/* Ambung: every movement on the site except the cave film (main.js).
   One function per kind of section, all values from reference/STUDY.md. Everything is rebuilt when a layout width is crossed. */
(() => {
  const D = document, R = D.documentElement, $ = (s, c = D) => c.querySelector(s), $$ = (s, c = D) => [...c.querySelectorAll(s)];
  const calm = R.classList.contains('calm'), W = () => innerWidth, V = () => innerHeight;
  gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin, CustomEase);
  const g = 'power3.out', woop = CustomEase.create('woop', 'M0,0 C0.35,0 0.2,1 1,1');
  gsap.defaults({ ease: g, duration: 1.2 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  const store = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return 1; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const film = $('[data-film]');

  // ---------- the glide ----------
  const lenis = window.lenis = calm ? null : new Lenis(film ? { lerp: .085, wheelMultiplier: .9 } : { duration: 1.2, smoothWheel: true });
  if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  let opening = null;      // a press on a link while the opening still plays ends it first, then goes
  const to = (t, o = {}) => { if (opening) { opening.progress(1); return setTimeout(() => to(t, o), 120); } if (lenis) lenis.scrollTo(t, { duration: 1.6, ...o }); else (typeof t === 'number' ? scrollTo(0, t) : t.scrollIntoView()); };

  // ---------- small films play only while they are on screen ----------
  const load = v => { if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } }, play = v => { load(v); v.play().catch(() => {}); };
  if (!calm) {
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && v.dataset.off === undefined) play(v); else v.pause(); }), { rootMargin: '30% 0px' });
    $$('video').forEach(v => { if (v.closest('.cm-v')) v.dataset.off = ''; io.observe(v); });
  }

  // ---------- page change: rows wipe over, the next page starts covered and wipes away ----------
  const cv = $('.cv'), back = $$('.cv div:nth-child(1) b'), front = $$('.cv div:nth-child(2) b'), sign = $('.cv svg'), shut = 'inset(0% 0% 0% 0%)';
  const uncover = () => {
    if (!R.classList.contains('arriving')) return gsap.set([back, front], { clipPath: 'inset(0% 100% 0% 0%)' });
    gsap.set([back, front], { clipPath: shut }); gsap.set(sign, { opacity: 1 }); R.classList.remove('arriving');
    const o = { clipPath: 'inset(0% 0% 0% 100%)', duration: 1, stagger: { each: .12, from: 'end' } };
    gsap.timeline().to(sign, { opacity: 0, scale: 1.2, duration: .4 }, 0).to(front, o, .2).to(back, o, .4).fromTo('.app', { autoAlpha: 0 }, { autoAlpha: 1, duration: .9, clearProps: 'all' }, .2);
  };
  let leaving = false;
  const leave = url => {
    if (leaving) return; leaving = true; store.set('go', 1); if (lenis) lenis.stop();
    gsap.set([back, front], { clipPath: 'inset(0% 100% 0% 0%)' });
    gsap.timeline({ onComplete: () => { location.href = url; } }).to(back, { clipPath: shut, duration: 1, stagger: .12 }, 0).to(front, { clipPath: shut, duration: 1, stagger: .12 }, .25).fromTo(sign, { opacity: 0, scale: .8, rotation: -45 }, { opacity: 1, scale: 1, rotation: 0, duration: .6 }, .7);
  };
  addEventListener('pageshow', e => { if (e.persisted) { leaving = false; store.set('go', ''); gsap.set([back, front], { clipPath: 'inset(0% 100% 0% 0%)' }); gsap.set(sign, { opacity: 0 }); if (menu.open) menu.close(); if (lenis) lenis.start(); } });
  D.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || !/^http/.test(u.protocol)) return;
    if (u.pathname === location.pathname) { const t = u.hash && D.getElementById(u.hash.slice(1)); e.preventDefault(); if (menu.open) menu.close(); to(t || 0, { onComplete: () => t && t.focus && t.focus({ preventScroll: true }) }); return; }
    if (calm) return; e.preventDefault(); leave(u.href);
  });

  // ---------- menu ----------
  const dr = $('.dr'), tog = $('.tog'), main = $('.dr-main'), items = $$('.dr-n > li'), parents = items.filter(l => $('.sub', l));
  const over = matchMedia('(min-width:992px) and (hover:hover)');
  const inTL = gsap.timeline({ paused: true }).fromTo($$('.dr-n > li > .it'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .74, stagger: .09 }, .1).fromTo('.x svg', { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: .74, transformOrigin: '50% 50%' }, .2);
  const wide = () => matchMedia('(min-width:992px)').matches;
  const show = l => { parents.forEach(p => p !== l && hide(p)); if (l.classList.contains('on')) return; l.classList.add('on'); $('.it', l).setAttribute('aria-expanded', 'true'); dr.classList.add('deep');
    const c = $$('.sub > li', l), s = $('.sub', l); gsap.killTweensOf([s, c]); gsap.set(s, { autoAlpha: 1 });
    if (calm) return; gsap.fromTo(c, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .74, stagger: .09, delay: .05 }); if (wide()) gsap.fromTo(s, { x: -24 }, { x: 0, duration: .75 }); };
  const hide = l => { if (!l.classList.contains('on')) return; const s = $('.sub', l); $('.it', l).setAttribute('aria-expanded', 'false'); if (!parents.some(p => p !== l && p.classList.contains('on'))) dr.classList.remove('deep'); gsap.to(s, { autoAlpha: 0, duration: calm ? 0 : .35, onComplete: () => { l.classList.remove('on'); gsap.set(s, { clearProps: 'all' }); } }); };
  const menu = { open: false,
    show() { if (menu.open) return; menu.open = true; dr.inert = false; tog.setAttribute('aria-expanded', 'true'); if (lenis) lenis.stop(); D.body.classList.add('menu-open'); $$('.sub img').forEach(i => { i.loading = 'eager'; }); if (calm) inTL.progress(1); else inTL.timeScale(1).restart(); setTimeout(() => $('.x').focus({ preventScroll: true }), 60); },
    close() { if (!menu.open) return; menu.open = false; parents.forEach(hide); if (!calm) inTL.timeScale(1.6).reverse(); dr.inert = true; tog.setAttribute('aria-expanded', 'false'); if (lenis) lenis.start(); D.body.classList.remove('menu-open'); tog.focus({ preventScroll: true }); } };
  tog.addEventListener('click', menu.show); $('.x').addEventListener('click', menu.close); $('.dr-bg').addEventListener('click', menu.close);
  D.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { const o = parents.find(p => p.classList.contains('on')); if (o && !wide()) hide(o); else menu.close(); } });
  parents.forEach(l => { let t; const b = $('.it', l);
    l.addEventListener('pointerenter', e => { if (over.matches && e.pointerType === 'mouse') { clearTimeout(t); show(l); } });
    l.addEventListener('pointerleave', e => { if (over.matches && e.pointerType === 'mouse') t = setTimeout(() => hide(l), 150); });
    b.addEventListener('click', e => { if (e.detail && over.matches) return show(l); l.classList.contains('on') ? hide(l) : show(l); });
    $('.back', l).addEventListener('click', () => { hide(l); b.focus(); }); });

  // ---------- credits ----------
  const cr = $('#credits');
  if (cr) { const box = cr.firstElementChild; let from; const tl = gsap.timeline({ paused: true, defaults: { duration: calm ? .01 : .6 }, onReverseComplete: () => cr.setAttribute('aria-hidden', 'true') }).set(cr, { autoAlpha: 1 }).fromTo(box, { clipPath: 'inset(50% 50% round 10px)' }, { clipPath: 'inset(0% 0% round 10px)' }, 0);
    const shutCr = () => { if (cr.getAttribute('aria-hidden') === 'false') { tl.reverse(); from && from.focus({ preventScroll: true }); } };
    $$('[data-credits]').forEach(b => b.addEventListener('click', () => { from = b; cr.setAttribute('aria-hidden', 'false'); tl.play(0); setTimeout(() => $('button', cr).focus({ preventScroll: true }), 80); }));
    $('button', cr).addEventListener('click', shutCr); D.addEventListener('keydown', e => e.key === 'Escape' && shutCr()); D.addEventListener('pointerdown', e => { if (!box.contains(e.target) && !e.target.closest('[data-credits]')) shutCr(); }); }

  // ---------- products: how many in a row ----------
  const grid = $('.pr-g');
  const cols = n => { grid.style.setProperty('--c', n); grid.dataset.c = n; $$('.pr-h button').forEach(b => { b.classList.toggle('on', +b.dataset.n === n); b.setAttribute('aria-pressed', +b.dataset.n === n); }); };
  if (grid) { cols(W() >= 992 ? 3 : 2); $$('.pr-h button').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.n; if (+grid.dataset.c === n) return; if (calm) return cols(n); gsap.to(grid, { autoAlpha: 0, y: 16, duration: .25, ease: 'power1.in', onComplete: () => { cols(n); ScrollTrigger.refresh(); gsap.to(grid, { autoAlpha: 1, y: 0, duration: .8 }); } }); })); }

  dots();
  if (calm) { R.classList.add('ready'); return; }

  // ---------- shared reveals ----------
  const split = (el, on, o = {}) => SplitText.create(el, { type: 'lines,words', linesClass: 'c-line', autoSplit: true, mask: 'lines', onSplit: on, ...o });
  const words = (tl, el, o = {}, at = 0) => { if (!el) return; const { dur = 1.2, stagger = .1 } = o, t = gsap.timeline(); tl.add(t, at); split(el, s => { if (t.progress() === 1 && t.duration()) return gsap.set(s.words, { yPercent: 0, autoAlpha: 1 }); t.fromTo(s.words, { yPercent: 100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: dur, stagger }, 0); }); };
  const up = (tl, el, o = {}, at = 0) => { const l = [].concat(el || []).filter(Boolean); if (l.length) tl.fromTo(l, { autoAlpha: 0, y: o.y ?? 30 }, { autoAlpha: 1, y: 0, duration: o.dur ?? 1.4, stagger: o.stagger || 0 }, at); };
  const media = (tl, els, o = {}, at = 0) => { if (!els.length) return; const st = o.stagger ?? .2; tl.fromTo(els, { clipPath: 'inset(50% 50% round 10px)' }, { clipPath: 'inset(0% 0% round 10px)', duration: 1.4, stagger: st }, at).fromTo(els.map(x => $('img,video', x)), { scale: 1.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.8, stagger: st }, at); };
  const small = () => { const w = 320 / 1440 * W(); return [w, 213 / 320 * w]; };
  const clipOf = el => { const r = { width: el.offsetWidth, height: el.offsetHeight }, [w, h] = small(); return `inset(${Math.max(0, (r.height - h) / 2 / r.height * 100).toFixed(2)}% ${Math.max(0, (r.width - w) / 2 / r.width * 100).toFixed(2)}% round 10px)`; };
  const pull = h => -Math.max(0, (h - small()[1]) / 2);

  // ---------- one free or snapping row you can drag ----------
  const row = (track, view, o = {}) => {
    const cells = [...track.children], pos = () => cells.map(c => c.offsetLeft - cells[0].offsetLeft), max = () => Math.max(0, track.scrollWidth - view()); let at = 0;
    const near = x => { const p = pos(), m = max(); return p.map(v => -Math.min(v, m)).reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a); };
    const tell = () => { const x = -gsap.getProperty(track, 'x'), p = pos(); let i = 0; p.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(p[i] - x)) i = k; }); if (max() - x < 4) i = Math.max(i, o.snap ? cells.length - 1 : i); if (i !== at) { at = i; o.change && o.change(i); } };
    const d = Draggable.create(track, { type: 'x', inertia: true, bounds: { minX: -max(), maxX: 0 }, edgeResistance: .8, allowContextMenu: true, minimumMovement: 6, snap: o.snap ? { x: near } : undefined, onDrag: tell, onThrowUpdate: tell })[0];
    const step = k => { const x = -gsap.getProperty(track, 'x'), p = pos(), m = max(); let t; if (o.loop && k > 0 && x >= m - 4) t = 0; else if (k > 0) t = Math.min(m, p.find(v => v > x + 4) ?? m); else t = [...p].reverse().find(v => v < x - 4) ?? 0; gsap.to(track, { x: -t, duration: .9, onUpdate: tell, onComplete: () => d.update() }); };
    const fit = () => d.applyBounds({ minX: -max(), maxX: 0 }); addEventListener('resize', fit); return { step, kill() { d.kill(); removeEventListener('resize', fit); gsap.set(track, { clearProps: 'transform,cursor,touchAction,userSelect' }); } };
  };

  // ---------- header: turns into a floating bar over the first 500px, hides going down, returns going up ----------
  const hd = $('.hd'), letters = $$('.logo .word path', hd), sigil = $('.logo .mark', hd);
  const headerOn = () => {
    const dark = '#17251c', gut = () => parseFloat(getComputedStyle(R).getPropertyValue('--g')) || parseFloat(getComputedStyle($('.in') || R).paddingLeft) || 20;
    const G = () => parseFloat(getComputedStyle(hd).paddingLeft) || gut(); const pad = G();
    const tl = gsap.timeline({ scrollTrigger: { start: 0, end: 500, scrub: true }, defaults: { ease: 'none', duration: 1 } });
    tl.fromTo(hd, { width: '100%', top: 0, borderRadius: 0, backgroundColor: 'rgba(251,250,241,0)', backdropFilter: 'blur(0px)', paddingLeft: pad, paddingRight: pad, color: hd.classList.contains('dark') ? dark : '#fbfaf1' }, { width: `calc(100% - ${2 * pad}px)`, top: 10, borderRadius: 10, backgroundColor: 'rgba(251,250,241,.8)', backdropFilter: 'blur(20px)', paddingLeft: 20, paddingRight: 20, color: dark }, 0);
    tl.fromTo(letters, { autoAlpha: 1, x: 0 }, { autoAlpha: 0, x: 10, duration: .3, stagger: .08 }, 0).fromTo(sigil, { scale: 0, rotation: -180 }, { scale: 1, rotation: 0, duration: .5 }, .5);
    let last = scrollY, off = false;
    const move = v => { if (off === v) return; off = v; gsap.to(hd, { y: v ? -150 : 0, duration: v ? 1.4 : .5, overwrite: 'auto' }); };
    const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { const y = s.scroll(), max = ScrollTrigger.maxScroll(window); if (menu.open) return; if (W() >= 1200 && y > max - V() * .8) { if (!off) { off = true; gsap.to(hd, { y: -150, duration: .6, overwrite: 'auto' }); } } else if (y < V()) move(false); else if (y > last + 2) move(true); else if (y < last - 2) move(false); last = y; } });
    hd.addEventListener('focusin', () => move(false)); return () => st.kill();
  };

  // ---------- the sections ----------
  const S = {
    Hero(el, q, L) {
      const clip = $('.clip', el), m = $('.m > *', el), duo = $('.duo', el), low = $('.low', el), late = L.first ? .55 : 0;
      if (!clip) return;
      const [a, b] = $$('.duo span', el), gap = 20, half = () => { const w = W() / 2, r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect(); return [w - gap / 2 - r1.right, w + gap / 2 - r2.left]; };
      const tl = gsap.timeline({ delay: late }); tl.fromTo(clip, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.8, clearProps: 'scale' }, 0);
      const [x1, x2] = half(); gsap.set(a, { x: x1 }); gsap.set(b, { x: x2 });
      gsap.set(duo, { autoAlpha: 1 }); words(tl, a, { stagger: .2 }, .4); words(tl, b, { stagger: .2 }, .4);
      tl.to([a, b], { x: 0, duration: 1.4 }, 1);
      if (low) { up(tl, $('p', low), { y: 20 }, .6); const j = $('.jumps', low); if (j) { tl.fromTo(j, { y: 200 }, { y: 0, duration: 1.2 }, 0); up(tl, $$('a', j), { y: 100, stagger: .1 }, 0); } }
      const g2 = () => parseFloat(getComputedStyle(duo).paddingLeft) || 20;
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom center', scrub: true, invalidateOnRefresh: true }, defaults: { ease: 'none' } })
        .fromTo(clip, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: () => `inset(${(g2() / el.offsetHeight * 100).toFixed(2)}% ${(g2() / W() * 100).toFixed(2)}% 0% ${(g2() / W() * 100).toFixed(2)}% round 10px)` }, 0);
      if (L.d) { gsap.to(m, { yPercent: 15, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } }); gsap.to(duo, { y: () => el.offsetHeight * .3, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } }); }
    },
    ScrolledText(el, q, L) {
      const h = $('h2', el), d = $('.d p', el), lab = $$('.lab span', el), top = L.i === 0;
      split(h, s => {
        const a = top ? gsap.fromTo(s.lines, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.4, stagger: .15, delay: .2 + (L.first ? .5 : 0) }) : null;
        const b = gsap.fromTo(s.words, { opacity: .5 }, { opacity: 1, stagger: .15, ease: 'none', duration: .5, scrollTrigger: { trigger: h, start: top ? 0 : 'top 80%', end: top ? () => '+=' + Math.max(200, h.getBoundingClientRect().bottom + scrollY - V() * .5) : 'bottom 65%', scrub: .5 } });
        return gsap.timeline().add(a || gsap.set({}, {}), 0) && b;
      }, { mask: undefined });
      if (lab.length) gsap.fromTo(lab, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, delay: .6 });
      if (d) split(d, s => gsap.fromTo(s.lines, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .15, duration: 1.4, scrollTrigger: { trigger: d, start: 'top 85%' } }), { mask: undefined });
    },
    CollectionsMedia(el, q, L) {
      const box = $('.cm-b', el), kids = $$('.cm-c a', el), tl = q({ trigger: el }); words(tl, $('h2', el), { stagger: .15 }, 0);
      if (L.p) return PHONE.deck($('.cm-c', el), kids);
      if (!L.d) { kids.forEach(a => { const t = $('.cm-t', a); gsap.set(t, { autoAlpha: 0, y: 20 }); gsap.fromTo(a, { clipPath: 'inset(50% 50% round 10px)' }, { clipPath: 'inset(0% 0% round 8px)', ease: 'none', scrollTrigger: { trigger: a, start: 'top 90%', end: 'top 40%', scrub: true, onLeave: () => gsap.to(t, { autoAlpha: 1, y: 0, duration: .6 }), onEnterBack: () => gsap.to(t, { autoAlpha: 0, y: 20, duration: .3 }) } }); }); return; }
      const vs = $$('.cm-v > div', el), vid = i => $('video', vs[i]); let on = 0, z = 10;
      vs.forEach((v, i) => gsap.set(v, { opacity: i ? 0 : 1, zIndex: i ? 0 : 1 })); $$('.cm-v video', el).forEach(load); delete vid(0).dataset.off;
      const eye = new IntersectionObserver(e => { if (e[0].isIntersecting) play(vid(on)); else vs.forEach((v, i) => vid(i).pause()); }); eye.observe(box);
      const n = kids.length, state = (open, dirn) => kids.map((k, i) => { const s = 100 / n * i, t = 100 / n * (i + 1), w = open[dirn > 0 ? i : n - 1 - i]; return `#000 ${s}% ${s + (t - s) * w}%, transparent ${s + (t - s) * w}% ${t}%`; }).join(',');
      const swap = i => { if (i === on) return; const v = vs[i], d = i > on ? 1 : -1, w = kids.map(() => 0); on = i; play(vid(i)); gsap.killTweensOf(v.w || {}); v.w = w;
        const draw = () => { const m = `linear-gradient(${d > 0 ? 90 : 270}deg,${state(d > 0 ? w : [...w].reverse(), d)})`; v.style.webkitMaskImage = v.style.maskImage = m; };
        gsap.set(v, { opacity: 1, zIndex: ++z }); draw(); gsap.fromTo(vid(i), { scale: 1.08, transformOrigin: d > 0 ? 'left center' : 'right center' }, { scale: 1, duration: 1 });
        const t = gsap.timeline({ onUpdate: draw, onComplete: () => { v.style.webkitMaskImage = v.style.maskImage = ''; if (on === i) { vs.forEach((o, k) => { if (k !== i) { gsap.set(o, { opacity: 0, zIndex: 0 }); vid(k).pause(); } }); z = 10; gsap.set(v, { zIndex: 1 }); } } });
        kids.forEach((k, e) => { const key = d > 0 ? e : e; t.to(w, { [key]: 1, duration: .5 + .6 * e / (n - 1) }, e ? .08 * Math.pow(e, 1.6) : 0); }); };
      const hs = kids.map((a, i) => { const f = () => swap(i); a.addEventListener('mouseenter', f); a.addEventListener('focus', f); return () => { a.removeEventListener('mouseenter', f); a.removeEventListener('focus', f); }; });
      gsap.set(box, { marginTop: pull(V()) });
      gsap.timeline({ scrollTrigger: { trigger: box, start: 'top top', end: () => '+=' + 1.75 * V(), pin: true, scrub: true, invalidateOnRefresh: true, onRefreshInit: () => gsap.set(box, { marginTop: pull(V()) }) } })
        .fromTo(box, { clipPath: () => clipOf(box) }, { clipPath: 'inset(0% 0% round 0px)', ease: 'none', duration: .5, onComplete: () => box.classList.add('open') }).to({}, { duration: 400 / V(), onReverseComplete: () => box.classList.remove('open') });
      tl.fromTo(box, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4 }, 0);
      return () => { eye.disconnect(); hs.forEach(f => f()); box.classList.remove('open'); vs.forEach(v => { v.style.webkitMaskImage = v.style.maskImage = ''; }); };
    },
    Infographics(el, q, L) {
      const tt = $('.tt', el), cards = $$('.ig-c .cd', el), lb = $('span', tt), h = $('h2', tt), b = $('.btn', tt);
      split(h, s => { let tl; const inn = () => { tl && tl.kill(); tl = gsap.timeline({ defaults: { duration: 1 } }).to(lb, { autoAlpha: 1, y: 0 }, 0).to(s.words, { yPercent: 0, autoAlpha: 1, stagger: .05 }, .1).to(b, { autoAlpha: 1, y: 0 }, .2); };
        const out = () => { tl && tl.kill(); tl = gsap.timeline({ defaults: { duration: .4 } }).to([lb, b], { autoAlpha: 0, y: 20 }, 0).to(s.words, { yPercent: 100, autoAlpha: 0 }, 0); };
        gsap.set([lb, b], { autoAlpha: 0, y: 20 }); gsap.set(s.words, { yPercent: 100, autoAlpha: 0 }); ScrollTrigger.create({ trigger: tt, start: 'top 85%', onEnter: inn, onLeaveBack: out }); }, { autoSplit: false });
      if (L.p) return PHONE.ladder($('.ig-c', el), cards, 66, 'strong');
      if (!L.l) { gsap.set(cards, { autoAlpha: 0, y: 100 }); ScrollTrigger.batch(cards, { start: 'top bottom', onEnter: c => gsap.to(c, { autoAlpha: 1, y: 0, duration: 1, stagger: .08 }) }); return; }
      const cap = .6 * V(), head = cards.map(c => parseFloat(getComputedStyle(c).paddingTop) + 20 + $('.hh', c).offsetHeight - parseFloat(getComputedStyle($('.hh span', c)).marginBottom) * 0); let s = 0; const n = cards.length;
      const tops = cards.map((c, i) => { const o = Math.min(120 + s, cap); if (i < n - 1) c.style.marginBottom = '200px'; s += head[i]; return o; });
      const lastH = cards[n - 1].offsetHeight, a = Math.min(s - head[n - 1] + 120, cap); el.style.paddingBottom = Math.max(s + lastH, V() - a - lastH + s) + 'px';
      cards.forEach((c, i) => { const o = tops[i];
        gsap.fromTo(c, { autoAlpha: 0, clipPath: 'inset(100% 0 0 0 round 10px)' }, { autoAlpha: 1, clipPath: 'inset(0% 0 0 0 round 10px)', ease: 'none', scrollTrigger: { trigger: c, start: `top ${o + 700}px`, end: `top ${o}px`, scrub: true } });
        ScrollTrigger.create({ trigger: c, pin: true, pinSpacing: false, pinType: 'transform', anticipatePin: 1, start: `top ${o}px`, endTrigger: el, end: 'bottom bottom', invalidateOnRefresh: true }); });
      ScrollTrigger.create({ trigger: tt, pin: true, pinSpacing: false, pinType: 'transform', anticipatePin: 1, start: 'top 120px', endTrigger: el, end: 'bottom bottom', invalidateOnRefresh: true });
      return () => { el.style.paddingBottom = ''; cards.forEach(c => { c.style.marginBottom = ''; }); };
    },
    MediaBackground(el, q, L) {
      const w = $('.w', el), m = $('.m', el), t = $('.tt', el), lb = $('span.t8', t), h = $('h2', t), b = $('.btn', t), parts = [lb, h, b].filter(Boolean);
      if (el.classList.contains('grow')) {
        if (L.d) { gsap.set(parts, { autoAlpha: 0, y: 20 });
          gsap.timeline({ scrollTrigger: { trigger: w, start: 'center center', end: () => '+=' + V(), pin: true, scrub: true, invalidateOnRefresh: true } }).fromTo(w, { clipPath: () => clipOf(w) }, { clipPath: 'inset(0% 0% round 10px)', duration: 1, ease: woop }, 0).fromTo(m, { scale: 1.3 }, { scale: 1, duration: 1, ease: woop }, 0).to(parts, { autoAlpha: 1, y: 0, duration: .4, stagger: .05, ease: 'none' }, .6); return; }
        gsap.fromTo(w, { clipPath: 'inset(50% 50% round 10px)' }, { clipPath: 'inset(0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: w, start: 'top 90%', end: 'top 40%', scrub: true } });
      }
      if (L.d) { const p = el.previousElementSibling; gsap.set(p, { position: 'relative', zIndex: 1 }); gsap.set(el, { zIndex: 0, marginTop: '-100vh' });
        ScrollTrigger.create({ trigger: el, pin: true, start: 'bottom bottom', end: () => '+=' + V(), invalidateOnRefresh: true }); gsap.fromTo(m, { yPercent: -12 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'bottom bottom', end: () => '+=' + V(), scrub: true } }); up(tl, lb, { y: 20, dur: 1 }, 0); words(tl, h, {}, .1); up(tl, b, { y: 20, dur: 1 }, 2.2); return () => gsap.set(p, { clearProps: 'position,zIndex' }); }
      const tl = q({ trigger: el, start: 'top 60%' }); up(tl, lb, { y: 20, dur: 1 }, 0); up(tl, h, { y: 20, dur: 1 }, .1); up(tl, b, { y: 20, dur: 1 }, .2);
    },
    TextWithEvenMedia(el, q, L) {
      const tl = q({ trigger: el }); up(tl, $('.tt span', el), { y: 20, dur: 1 }, 0); words(tl, $('h2', el), {}, .1); up(tl, $('.btn', el), { y: 20, dur: 1 }, .3);
      const f = $$('.f', el), t2 = q({ trigger: $('.ps', el) }); media(t2, $$('.f > div', el)); t2.fromTo($$('figcaption', el), { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: .7, stagger: .08 }, .4);
      if (L.d) f.forEach((x, i) => { const k = i % 2 ? 8 : 14; gsap.fromTo(x, { yPercent: k * (i % 2 ? 1 : -1) * -1 }, { yPercent: k * (i % 2 ? 1 : -1), ease: 'none', scrollTrigger: { trigger: $('.ps', el), start: 'top bottom', end: 'bottom top', scrub: true } }); });
    },
    EventsSlideshow(el, q, L) {
      const tl = q({ trigger: $('.ev-h', el) }); up(tl, $('.ev-h span', el), { y: 20, dur: 1 }, 0); words(tl, $('h2', el), { stagger: .025 }, 0);
      if (L.p) { const t = $('.ev-t', el); return PHONE.walk(t, [...t.children]); }
      const t2 = q({ trigger: $('.ev-w', el) }), nv = $$('.nv', el); media(t2, $$('.ev-i', el), { stagger: .15 });
      const un = $$('.ev-i', el).map(b => { const o = $('.ev-o', b), i = o.firstElementChild, y = gsap.quickTo(i, 'y', { duration: .4 }); const mv = e => { const r = b.getBoundingClientRect(), p = parseFloat(getComputedStyle(o).paddingTop), h = r.height - i.offsetHeight - 2 * p; y(Math.min(Math.max(e.clientY - r.top - p - i.offsetHeight / 2, 0), h)); }, lv = () => y(0); b.addEventListener('mousemove', mv); b.addEventListener('mouseleave', lv); return () => { b.removeEventListener('mousemove', mv); b.removeEventListener('mouseleave', lv); }; });
      if (!L.l) return () => un.forEach(f => f());
      t2.fromTo(nv, { autoAlpha: 0 }, { autoAlpha: 1, duration: .6 }, .2);
      const w = $('.ev-w', el), r = row($('.ev-t', el), () => w.clientWidth - parseFloat(getComputedStyle(w).paddingLeft) * 2), a = () => r.step(-1), b = () => r.step(1); nv[0].addEventListener('click', a); nv[1].addEventListener('click', b);
      return () => { un.forEach(f => f()); r.kill(); nv[0].removeEventListener('click', a); nv[1].removeEventListener('click', b); };
    },
    FullMedia(el, q, L) {
      const w = $('.w', el), m = w.firstElementChild; const tl = L.i < 2 ? gsap.timeline({ delay: .4 + (L.first ? .5 : 0) }) : q({ trigger: el }); media(tl, [w]);
      if (L.d) gsap.fromTo(w, { y: 0 }, { y: () => 0, ease: 'none' }), gsap.fromTo(m, { yPercent: 0 }, { yPercent: 50, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } }); else gsap.fromTo(m, { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    },
    CompanyStructure(el, q, L) { const tl = q({ trigger: el }); up(tl, $('.cs-h span', el), { dur: 1.2 }, 0); words(tl, $('h2', el), { stagger: .07, dur: .7 }, 0); if (L.p) return PHONE.wheel($('.cs-g', el), $$('.cs-g > div', el)); up(tl, $$('.cs-g > div', el), { dur: 1.2, stagger: .08 }, .2); },
    ValuesShowcase(el, q, L) {
      const c = $$('.vs-c > div', el), tl = q({ trigger: el }); words(tl, $('h2', el), { stagger: .05, dur: .6 }, 0);
      if (L.p) return el.classList.contains('beige') ? PHONE.flip($('.vs-c', el), c) : PHONE.ladder($('.vs-c', el), c, 66);
      if (L.l) { c.forEach(x => { x.style.marginBottom = '100px'; x.style.height = 'auto'; }); const h = Math.max(...c.map(x => x.offsetHeight)); c.forEach(x => { x.style.height = h + 'px'; }); }
      const seat = x => { const s = getComputedStyle(x); return s.position === 'sticky' ? parseFloat(s.top) : 0; };
      c.forEach(x => gsap.fromTo(x, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, ease: 'none', scrollTrigger: { trigger: x, start: 'top 85%', end: 'top 40%', scrub: true } })); void seat;
      return () => c.forEach(x => { x.style.marginBottom = x.style.height = ''; });
    },
    MediaGallery(el, q, L) {
      const tl = q({ trigger: el }); up(tl, $('.mg-t span', el), { y: 20, dur: 1 }, 0); words(tl, $('h2', el), {}, .1);
      if (L.p) return PHONE.pile($$('.g', el), $$('.g .f', el));
      $$('.g', el).forEach(r => { const f = $$('.f', r); media(q({ trigger: r }), f, { stagger: .15 }); if (L.d) drift(f, r); });
    },
    HistoryTimeline(el, q, L) {
      const body = $('.ht-b', el), tr = $('.ht-t', el), sl = [...tr.children], ims = $$('.ht-i img', el), th = $$('.ht-n button', el), bar = $('.ht-p', el), dot = $('i', bar), line = $('div', bar), fill = $('b', bar), pin = $('u', bar);
      const tl = q({ trigger: el }); words(tl, $('h2', el), { stagger: .07, dur: .6 }, 0); if (L.p) return PHONE.years([tr], sl); up(tl, bar, { y: 20, dur: .6 }, .2); up(tl, sl, { stagger: .12 }, .2);
      if (!L.t) { gsap.timeline({ scrollTrigger: { trigger: body, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }, defaults: { ease: 'none', duration: 1 } }).fromTo(fill, { scaleY: 0, scaleX: 1 }, { scaleY: 1 }, 0).fromTo(pin, { y: 0 }, { y: () => line.offsetHeight - 5 }, 0).fromTo(dot, { autoAlpha: 1, scale: 1 }, { autoAlpha: 0, scale: .5, duration: .5 }, 0); return; }
      let max, off, wd, main, d; const px = gsap.utils.toArray(ims).map(i => gsap.quickSetter(i, 'xPercent'));
      const sync = () => { const e = main.progress() * max, w = W(); sl.forEach((s, i) => { const c = off[i] + wd[i] / 2; px[i](5 * (c - (e + w / 2)) / w); th[i] && th[i].classList.toggle('on', c >= e && c < e + w); }); };
      const set = () => { const p = main ? main.progress() : 0; d && d.kill(); main && main.kill(); gsap.set(tr, { x: 0 }); const im = $('.ht-i', el); bar.style.top = im.offsetTop + sl[0].offsetTop + im.offsetHeight / 2 - bar.offsetHeight / 2 + 'px';
        max = Math.max(0, tr.scrollWidth - W()); off = sl.map(s => s.offsetLeft - sl[0].offsetLeft); wd = sl.map(s => s.offsetWidth);
        main = gsap.timeline({ paused: true, defaults: { ease: 'none', duration: 1 } }).to(tr, { x: -max }, 0).fromTo(fill, { scaleX: 0 }, { scaleX: 1 }, 0).fromTo(pin, { x: 0 }, { x: line.offsetWidth }, 0).fromTo(dot, { opacity: 1, scale: 1 }, { opacity: 0, scale: .5, duration: .5, immediateRender: false }, 0); main.progress(p);
        const prox = D.createElement('div'), sn = off.map(o => -Math.min(o, max)), go = x => { main.progress(gsap.utils.clamp(0, 1, -x / max)); sync(); };
        d = Draggable.create(prox, { type: 'x', trigger: tr, inertia: true, bounds: { minX: -max, maxX: 0 }, dragResistance: .35, edgeResistance: .65, allowContextMenu: true, snap: { x: v => gsap.utils.snap(sn, v) }, onPress() { gsap.killTweensOf(main); gsap.set(prox, { x: -main.progress() * max }); this.update(); }, onDragStart() { tr.classList.add('drag'); }, onDrag() { go(this.x); }, onThrowUpdate() { go(this.x); }, onRelease() { tr.classList.remove('drag'); } })[0]; sync(); };
      set(); const go = i => { gsap.killTweensOf(main); gsap.to(main, { progress: Math.min(off[i], max) / max, duration: 1.4, onUpdate: sync }); }, hs = th.map((b, i) => { const f = () => go(i); b.addEventListener('click', f); return () => b.removeEventListener('click', f); });
      let t; const rs = () => { clearTimeout(t); t = setTimeout(set, 200); }; addEventListener('resize', rs); return () => { removeEventListener('resize', rs); d.kill(); main.kill(); hs.forEach(f => f()); bar.style.top = ''; gsap.set([tr, fill, pin, dot, ...ims], { clearProps: 'all' }); };
    },
    CollectionsBoxes(el, q, L) { const tl = q({ trigger: el }); up(tl, $('.cb-h span', el), { y: 20, dur: 1 }, 0); words(tl, $('h2', el), { stagger: .05, dur: .7 }, .05); words(tl, $('.cb-h p', el), { stagger: .01, dur: .6 }, .15); if (L.p) return PHONE.peel($('.cb-g', el), $$('.cb-g a', el)); media(tl, $$('.cb-g a', el), { stagger: .12 }, .3); },
    TextWithUnevenMedia(el, q, L) { said(el, q); const f = $$('.f', el); media(q({ trigger: L.t ? $('.sb', el) : f[0] }), f); if (L.p && f[1]) { gsap.set(f[0], { position: 'relative', zIndex: 2 }); gsap.fromTo(f[0], { y: -14 }, { y: () => f[0].offsetHeight * .34, ease: 'none', scrollTrigger: { trigger: f[0], start: 'top 80%', end: () => '+=' + V() * .9, scrub: .3 } }); } if (L.d) gsap.fromTo($$('.pan', el), { y: 0 }, { y: 0 }), f.forEach((x, i) => gsap.fromTo(x, { y: i ? -40 : 40 }, { y: i ? 40 : -40, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })); },
    TextWithEdgesMedia(el, q, L) { said(el, q); const f = $$('.f', el); if (L.p) return PHONE.deck(f[0].parentNode, f); media(q({ trigger: f[0] }), f); if (L.d) drift(f, f[0].parentNode); },
    TextWithCtaMedia(el, q, L) { said(el, q); const f = $$('.f', el); if (L.p) return PHONE.deck(f[0].parentNode, f); media(q({ trigger: f[0] }), f); if (L.d) drift(f, f[0].parentNode);
      const hs = f.map(x => { const i = $('.pan', x), a = () => gsap.to(i, { scale: 1.1, duration: 1.75 }), b = () => gsap.to(i, { scale: 1, duration: 1.75 }); x.addEventListener('mouseenter', a); x.addEventListener('mouseleave', b); return () => { x.removeEventListener('mouseenter', a); x.removeEventListener('mouseleave', b); }; }); return () => hs.forEach(h => h()); },
    TextWithSingleMedia(el, q, L) { said(el, q); const f = $('.f', el); media(q({ trigger: f }), [f]); if (L.d) gsap.fromTo(f, { y: -40 }, { y: 40, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }); },
    Certifications(el, q, L) { const tl = q({ trigger: el }); up(tl, $('.in > span', el), { y: 20, dur: 1 }, 0); if (L.p) return PHONE.peel($('.ce-l', el), $$('.ce-l > div', el)); up(tl, $$('.ce-l > div', el), { y: 40, dur: 1.2, stagger: .1 }, .15); },
    ContentFeatures(el, q, L) {
      const w = $('.cf-w', el), c = $('.cf-c', el), bg = $('.cf-b', el), bm = $('.cf-m', el), inn = $('.cf-i', el), hh = $('.cf-h', el);
      if (hh) { const tl = q({ trigger: el }); up(tl, $('.t7', hh), { y: 20, dur: 1 }, 0); words(tl, $('h2', hh), {}, .1); tl.fromTo($$('.t9', hh), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, .2); }
      if (!L.d) { const gt = () => parseFloat(getComputedStyle(w).paddingLeft);
        gsap.fromTo(bm, { clipPath: () => `inset(0px ${gt()}px 0px ${gt()}px round 10px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'none', scrollTrigger: { trigger: bm, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true } });
        ScrollTrigger.create({ trigger: bm, start: 'top top', endTrigger: c, end: 'bottom bottom', pin: bm, pinSpacing: false, invalidateOnRefresh: true });
        const tl = q({ trigger: w, start: 'top 35%' }); up(tl, [$('.cf-a .t8', el), $('.cf-a .t4', el)], { dur: 1, stagger: .1 }, 0); up(tl, $('.cf-f > h3', el), { y: 20, dur: 1 }, .2); const bx = L.p && $('.cf-f .boxes', el); if (bx) { const un = PHONE.focus(bx, [...bx.children]); return () => { un(); gsap.set(inn, { clearProps: 'all' }); }; } if (L.p) $$('.cf-f li', el).forEach((x, i) => gsap.fromTo(x, { x: i % 2 ? 130 : -130, rotation: i % 2 ? 5 : -5, autoAlpha: 0 }, { x: 0, rotation: 0, autoAlpha: 1, ease: 'power2.out', scrollTrigger: { trigger: x, start: 'top 98%', end: 'top 66%', scrub: .4 } })); else up(tl, $$('.cf-f li', el), { dur: 1, stagger: .08 }, .3); return () => gsap.set(inn, { clearProps: 'all' }); }
      const H = V(), ch = inn.scrollHeight, r = H / (H + ch), a = ch / (H + ch), mt = () => pull(w.offsetHeight);
      gsap.set(w, { marginTop: mt() });
      gsap.timeline({ scrollTrigger: { trigger: w, start: 'center center', end: () => '+=' + (V() + inn.scrollHeight), pin: true, scrub: true, invalidateOnRefresh: true, onRefreshInit: () => gsap.set(w, { marginTop: mt() }) } })
        .fromTo(w, { clipPath: () => clipOf(w), marginTop: mt }, { clipPath: 'inset(0% 0% round 10px)', marginTop: 0, duration: r, ease: woop }, 0).fromTo(bg, { scale: 1.3 }, { scale: 1, duration: r, ease: woop }, 0).fromTo(inn, { y: () => .8 * V() }, { y: () => Math.min(0, c.offsetHeight - inn.scrollHeight), duration: a, ease: 'none' }, '<50%');
    },
    TextWithSlideshowMedia(el, q, L) {
      const tl = q({ trigger: el }), n = $('.ss-c b', el); words(tl, $('.ss-h', el), { stagger: .025 }, 0); up(tl, $('.lb', el), { y: 20, dur: 1 }, .1); words(tl, $('h3', el), { stagger: .025 }, .15); up(tl, $('.ss-x', el), { y: 20, dur: 1 }, .35);
      if (!L.d) { const k = $('.ss-m .k', el), tx = $$('.ss-y p', el), r = row(k, () => k.parentNode.clientWidth, { snap: true, loop: true, change: i => { n.textContent = '0' + (i + 1); tx.forEach((p, j) => p.classList.toggle('on', j === i)); } }), b = $('.ss-m button', el), f = () => r.step(1); b.addEventListener('click', f); return () => { r.kill(); b.removeEventListener('click', f); }; }
      const fg = $$('.ss-p figure', el), tx = $$('.ss-s p', el), c = $('.ss-w', el), N = fg.length; let on = 0; media(tl, [fg[0]], {}, .2);
      gsap.set(fg.slice(1), { yPercent: 100, zIndex: i => i + 2 }); gsap.set(tx.slice(1), { autoAlpha: 0, y: 20 });
      const s = gsap.timeline({ scrollTrigger: { trigger: c, start: 'top top', end: () => '+=' + (N - 1) * V(), pin: true, scrub: true, invalidateOnRefresh: true, onUpdate: e => { const i = Math.min(N - 1, Math.floor(e.progress * (N - 1) + .5)); if (i !== on) { on = i; n.textContent = '0' + (i + 1); } } } });
      for (let e = 1; e < N; e++) { const t = e - 1; s.fromTo(fg[e], { yPercent: 100 }, { yPercent: 0, duration: 1, ease: 'none' }, t).fromTo($('img', fg[e]), { yPercent: -100 }, { yPercent: 0, duration: 1, ease: 'none' }, t).to($('img', fg[t]), { yPercent: -15, duration: 1, ease: 'none' }, t).to(tx[t], { autoAlpha: 0, y: -20, duration: .3 }, t).fromTo(tx[e], { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: .3 }, t + .3); }
    },
    Contact(el, q, L) {
      const tl = gsap.timeline({ delay: L.first ? 1 : .6 }); up(tl, $('.co-0 p', el), {}, 0); up(tl, $('.co-0 span', el), {}, .2);
      const b = $$('.co-s h2, .co-e, .co-l p, .co-r > .t8, .co-r > .co-v, .co-r > a, .co-2 > div', el).filter(x => !x.closest('.co-e') || x.matches('.co-e')); gsap.set(b, { autoAlpha: 0, y: 130 }); ScrollTrigger.batch(b, { start: 'top bottom+=130', once: true, onEnter: x => gsap.to(x, { autoAlpha: 1, y: 0, duration: 1, stagger: .2 }) });
      const p = $('.co-p', el); media(q({ trigger: p }), [p]); if (L.d) gsap.fromTo(p, { y: -40 }, { y: 40, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
    },
    CollectionSwitcher(el, q, L) {
      const b = $('.sw-b', el), pin = $('.sw-p', el); D.body.append(pin); gsap.fromTo([...b.children], { autoAlpha: 0, y: 150 }, { autoAlpha: 1, y: 0, duration: 1, stagger: .04, delay: L.first ? .9 : .5, clearProps: 'transform' });
      const tl = gsap.timeline({ delay: L.first ? 1.1 : .7 }); up(tl, $('.sw-d', el), {}, 0); gsap.set(pin, { yPercent: 100, autoAlpha: 0 });
      const a = v => { pin.setAttribute('aria-hidden', !v); gsap.to(pin, { yPercent: v ? 0 : 100, autoAlpha: v ? 1 : 0, duration: .5 }); }; ScrollTrigger.create({ trigger: b, start: 'bottom top', endTrigger: $('.app'), end: 'bottom bottom', onToggle: s => a(s.isActive) }); return () => el.append(pin);
    },
    CollectionProducts(el, q) {
      const c = $$('.pr-g article', el); gsap.set(c, { autoAlpha: 0, y: 30 }); ScrollTrigger.batch(c, { start: 'top 90%', once: true, batchMax: 3, onEnter: x => { gsap.to(x, { autoAlpha: 1, y: 0, duration: 1, stagger: .2 }); x.forEach((e, i) => gsap.fromTo($('.pr-m', e), { clipPath: 'inset(50% 50% round 10px)' }, { clipPath: 'inset(0% 0% round 0px)', duration: 1.4, delay: i * .2, clearProps: 'clipPath' })); } });
      const tl = q({ trigger: $('.pr-e', el) }); words(tl, $('.pr-e p', el), { stagger: .04 }, 0);
    },
    TextBlock(el, q) { const tl = q({ trigger: el }); up(tl, $('.in', el), {}, .3); },
    ErrorPage(el, q, L) { const tl = gsap.timeline({ delay: L.first ? .5 : 0 }); el.querySelectorAll(':scope > p').forEach(p => words(tl, p, {}, .2)); up(tl, $('canvas', el), {}, 0); words(tl, $('h1', el), { stagger: .05 }, .3); up(tl, [$('.tl', el), $('.btn', el)], { stagger: .1 }, .5); }
  };
  const said = (el, q) => { const tl = q({ trigger: el }); up(tl, $('.lb', el), { y: 20, dur: 1 }, 0); words(tl, $('h2', el), { stagger: .05, dur: .8 }, .1); const p = $('.sb p, .a > p, .tt p', el); up(tl, [p, $('.sb .btn', el)], { stagger: .1 }, .3); };
  const drift = (f, t) => f.forEach((x, i) => { const k = f.length < 2 ? 0 : i % 2 ? 40 : 20; if (k) gsap.fromTo(x, { y: i % 2 ? k : -k }, { y: i % 2 ? -k : k, ease: 'none', scrollTrigger: { trigger: t, start: 'top bottom', end: 'bottom top', scrub: true } }); });

  const footer = L => {
    const ft = $('.ft'); if (!ft) return; const c = $('.ft-c', ft), cols = $$('.ft-n > div, .ft-a', ft), rest = [$('.ft-2 .soc', ft), $('.ft-2 .word', ft), ...$('.ft-g', ft).children, $('.ft-e', ft)];
    const tl = gsap.timeline({ scrollTrigger: L.d ? { trigger: '.app', start: 'bottom 90%' } : { trigger: ft, start: 'top 90%' } }); up(tl, c, {}, 0); up(tl, cols, { y: 25, stagger: .08 }, .1); up(tl, rest, { y: 20, stagger: .1 }, .2);
  };

  // ---------- the opening, once per visit: letters rise, the name shrinks into the header ----------
  const intro = done => {
    const el = $('.intro'), w = $('.logo .word'), bar = $$('.tog, .hd .btn'), h1 = $('.say.first h1');
    if (!el || store.get('seen') || scrollY > 40 || location.hash || R.classList.contains('arriving')) { el && el.remove(); return done(); }
    store.set('seen', 1); lenis.stop(); const r = w.getBoundingClientRect(), k = W() * (W() < 768 ? .7 : .85) / r.width, y = V() / 2 - (r.top + r.height / 2), x = W() / 2 - (r.left + r.width / 2), ps = $$('path', w);
    gsap.set(el, { autoAlpha: 1 }); gsap.set(bar, { autoAlpha: 0 }); gsap.set(w, { scale: k, x, y, transformOrigin: '50% 50%' }); gsap.set(h1, { autoAlpha: 0, y: 40 });
    const tl = opening = gsap.timeline({ onComplete: () => el.remove() }); ps.forEach((p, i) => tl.fromTo(p, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.5 }, .6 + .18 * Math.pow(i, .75)));
    const mid = k * r.height / 2 + 34, [a, b, c] = $$('span', el); gsap.set([a, b], { yPercent: -50, marginTop: W() < 768 ? -mid : 0 }); if (W() >= 768) gsap.set([a, b], { marginTop: -mid });
    tl.fromTo([a, b], { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.4 }, 1.1).fromTo(c, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.4 }, 1.5)
      .to([a, b, c], { autoAlpha: 0, duration: .5 }, 2.9).to(el, { autoAlpha: 0, duration: .8 }, 2.9).to(w, { scale: 1, x: 0, y: 0, duration: 1.5, ease: woop, clearProps: 'transform' }, 2.9).to(bar, { autoAlpha: 1, duration: .6, clearProps: 'opacity,visibility' }, 3.9).to(h1, { autoAlpha: 1, y: 0, duration: 1.2, clearProps: 'all' }, 3.7).add(() => { opening = null; lenis.start(); done(); }, 4.4);
  };

  // ---------- start ----------
  const start = () => {
    const first = R.classList.contains('arriving'); let once = first;
    const mm = gsap.matchMedia();
    mm.add({ d: '(min-width:1200px)', l: '(min-width:992px)', t: '(min-width:768px)', p: '(max-width:767px) and (min-height:480px)', all: 'all' }, ctx => {
      const { d, l, t, p } = ctx.conditions, L0 = { d, l, t, p, first: once }, stops = []; once = false;
      const q = st => gsap.timeline({ scrollTrigger: { start: d ? 'top 82%' : 'top bottom', ...st } });
      if (grid) cols(l ? 3 : Math.min(2, +grid.dataset.c || 2));
      $$('.main > section').forEach((el, i) => { const f = S[el.dataset.part]; if (!f || el.matches('[data-film]')) return; const s = f(el, q, { ...L0, i }); if (typeof s === 'function') stops.push(s); });
      footer(L0); stops.push(headerOn()); ScrollTrigger.refresh();
      return () => stops.forEach(s => s());
    });
    R.classList.add('ready'); uncover();
    if (location.hash) { const t = D.getElementById(location.hash.slice(1)); if (t) setTimeout(() => { ScrollTrigger.refresh(); lenis.scrollTo(t, { immediate: true, force: true }); }, 60); }
    addEventListener('load', () => ScrollTrigger.refresh());
    window.__ready = true;
  };
  Promise.race([D.fonts.ready, new Promise(r => setTimeout(r, 3000))]).then(() => intro(() => {})).then(start);

  // ---------- 404: a field of small squares that moves away from the pointer ----------
  function dots() {
    const c = $('[data-dots]'); if (!c) return; const x = c.getContext('2d'), G = 46, H = 18; let w, u, P = [], mx = -99, my = -99;
    const make = () => { const dp = Math.min(2, devicePixelRatio); w = c.parentNode.clientWidth; u = w / G; c.width = w * dp; c.height = u * H * dp; c.style.width = w + 'px'; c.style.height = u * H + 'px'; x.setTransform(dp, 0, 0, dp, 0, 0);
      const o = D.createElement('canvas'); o.width = G; o.height = H; const t = o.getContext('2d', { willReadFrequently: true }); t.font = '700 21px "Moderat Extended",Arial'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText('404', G / 2, H / 2 + 1); const d = t.getImageData(0, 0, G, H).data; P = [];
      for (let j = 0; j < H; j++) for (let i = 0; i < G; i++) if (d[(j * G + i) * 4 + 3] > 110) P.push({ i, j, x: 0, y: 0, a: 0, b: 0, s: Math.random() * 9 }); };
    const draw = n => { x.clearRect(0, 0, w, u * H); for (const p of P) { const dx = p.i + p.x - mx, dy = p.j + p.y - my, r = Math.hypot(dx, dy); if (r < 9 && r > .01) { const f = (1 - r / 9) * 4.3 * .06; p.a += dx / r * f; p.b += dy / r * f; } p.a = (p.a - p.x * .034) * .85; p.b = (p.b - p.y * .034) * .85; p.x += p.a; p.y += p.b; const k = .82 + .18 * Math.sin(n / 500 + p.s); x.fillStyle = p.s > 7.6 ? `rgba(143,171,57,${k})` : `rgba(23,37,28,${k})`; x.fillRect((p.i + p.x) * u + u * .08, (p.j + p.y) * u + u * .08, u * .84, u * .84); } };
    const pos = e => { const r = c.getBoundingClientRect(); mx = (e.clientX - r.left) / u; my = (e.clientY - r.top) / u; }; addEventListener('pointermove', pos, { passive: true }); addEventListener('pointerleave', () => { mx = my = -99; });
    const go = () => { make(); if (calm) draw(0); }; D.fonts.ready.then(go); addEventListener('resize', go); if (!calm) gsap.ticker.add(t => w && draw(t * 1000));
  }
})();
