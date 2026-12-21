/* Ambung hero: the film plays by scroll, from the cave to the closed box.
   Frames come packed (build/pack.py) in stretches: a first look (every 32nd frame), a coarse pass (every 8th), then 32-frame
   files nearest the reader. Only what lies near the reader is downloaded, and only a small window is kept decoded.
   The picture is drawn BETWEEN two frames, so a slow scroll never steps. The glide itself is Lenis; the film reads its
   fractional position. `legs` gives parts of the film more or less scroll: the black pauses get a lot, so there is time to read. */
(() => {
  const film = document.querySelector('[data-film]'), END = .982;   // the last frame holds for the final stretch
  if (document.documentElement.classList.contains('calm')) return;
  const lenis = window.lenis || null;      // made and driven by site.js
  const PK = JSON.parse(document.getElementById('pack').textContent);
  const FPS = PK.fps, P = PK.parts, FALL = 22, HOLD = 44;
  const pauses = [P.black1, P.black2].flatMap(([a]) => [[a, .6], [a + FALL, 2.6], [a + FALL + HOLD, .6]]);
  const legs = [[0, .8], [P.show[0], .6], ...pauses.slice(0, 3), [P.sort[0], .55], ...pauses.slice(3), [P.pack[0], .55], [PK.total - 1, 0]];      // [from film frame, screen-heights x100 per frame]
  let sum = 0; const road = legs.map(([f, w], i) => { const at = sum; if (i < legs.length - 1) sum += (legs[i + 1][0] - f) * w; return [f, at]; });
  film.style.setProperty('--len', Math.round(sum / END + 100)); if (window.ScrollTrigger && window.__ready) ScrollTrigger.refresh();
  const filmAt = q => { const d = q * sum; let i = 1; while (i < road.length - 1 && road[i][1] < d) i++; const [f0, a] = road[i - 1], [f1, b] = road[i]; return f0 + (f1 - f0) * (d - a) / (b - a); };      // scroll share -> film frame
  const cv = film.querySelector('canvas'), ctx = cv.getContext('2d', { alpha: false }), says = [...film.querySelectorAll('.say')];
  const spots = { black1: [P.black1[0] + 14, P.black1[0] + FALL + HOLD + 2], black2: [P.black2[0] + 14, P.black2[0] + FALL + HOLD + 2], end: [P.pack[0] + 205, PK.total + 99] };      // when each pause text shows, in film frames
  says.forEach(e => { const r = spots[e.dataset.in]; if (r) { e.dataset.from = r[0] / FPS; e.dataset.to = r[1] / FPS; } });
  const flys = says.filter(e => e.classList.contains('lux')).map(e => [e.firstElementChild, +e.dataset.from, +e.dataset.to]);      // the lines over the film drift slowly upwards with the scroll
  const upright = matchMedia('(max-aspect-ratio: 9999/10000)');
  const AHEAD = 22, BEHIND = 8, PAR = 3;
  let set, L, n, blobs, bmps, files, gen = 0, cur = 0, dir = 1, shown = -1, busy = 0, near = true, top = 0, span = 1, drawn = false;

  const range = (a, b, s = 1) => { const o = []; for (let i = a; i < b; i += s) o.push(i); return o; };
  const free = i => { const b = bmps[i]; if (b && b.close) b.close(); bmps[i] = null; };
  const start = () => {
    if (bmps) bmps.forEach((b, i) => free(i));
    set = upright.matches ? 'm' : 'd'; L = PK[set].len; n = L.length; gen++; busy = 0; shown = -1;
    blobs = new Array(n); bmps = new Array(n);
    const K = PK.part, file = (name, idx) => ({ name, idx, st: 0, tries: 0 }), q = range(0, Math.ceil(n / K));
    files = {
      j: q.map(i => file('j' + i, range(i * K, Math.min(n, (i + 1) * K), 32))),
      k: q.map(i => file('k' + i, range(i * K, Math.min(n, (i + 1) * K), PK.stride))),
      c: range(0, Math.ceil(n / PK.chunk)).map(c => file(String(c).padStart(2, '0'), range(c * PK.chunk, Math.min(n, (c + 1) * PK.chunk))))
    };
    pump();
  };
  const coarse = () => files.k[Math.floor(cur / PK.part)].st === 2;
  const next = () => {
    const q = Math.floor(cur / PK.part), c = Math.floor(cur / PK.chunk), open = f => f && !f.st;
    for (const f of [files.j[q], files.k[q], files.j[q + 1]]) if (open(f)) return f;
    for (let d = 0; d < 11; d++) {
      if (d === 3 && open(files.k[q + 1])) return files.k[q + 1];
      for (const i of [c + d * dir, ...(d < 4 ? [c - d * dir] : [])]) if (open(files.c[i])) return files.c[i];
    }
    return null;
  };
  const pump = () => {
    const g = gen;
    while (busy < (coarse() ? PAR : 1)) {
      const f = next(); if (!f) return;
      f.st = 1; busy++;
      fetch(`assets/film/${set}-${f.name}.bin`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(buf => {
        if (g !== gen) return; busy--; f.st = 2; let o = 0;
        for (const i of f.idx) { if (!blobs[i]) blobs[i] = new Blob([new Uint8Array(buf, o, L[i])], { type: 'image/webp' }); o += L[i]; }
        warm(); pump();
      }, () => { if (g !== gen) return; busy--; f.tries++; f.st = f.tries < 4 ? 0 : 2; setTimeout(() => g === gen && pump(), 1000 * f.tries); });
    }
  };
  const warm = () => {
    if (!near) return;
    const g = gen, lo = cur - (dir > 0 ? BEHIND : AHEAD), hi = cur + (dir > 0 ? AHEAD : BEHIND);
    const make = i => {
      if (i < 0 || i >= n || !blobs[i] || bmps[i]) return;
      bmps[i] = 'making';
      createImageBitmap(blobs[i]).then(b => { if (g !== gen || bmps[i] !== 'making') return b.close(); bmps[i] = b; if (Math.abs(i - cur) <= 32) shown = -1; }, () => { if (g === gen) bmps[i] = null; });
    };
    for (let d = 0; d <= AHEAD; d++) { if (cur + d * dir >= lo && cur + d * dir <= hi) make(cur + d * dir); if (d && cur - d * dir >= lo && cur - d * dir <= hi) make(cur - d * dir); }
    const c1 = Math.floor(cur / 32) * 32, c2 = c1 + 32; const rough = !coarse(); if (rough) { make(c1); make(c2); }      // only the first look is in: its two pictures around us
    for (let i = 0; i < n; i++) if (bmps[i] && (i < lo - 8 || i > hi + 8) && !(rough && (i === c1 || i === c2))) free(i);
  };
  const ok = i => bmps[i] && typeof bmps[i] !== 'string';
  const seek = (i, s, reach) => { for (let k = i, c = 0; k >= 0 && k < n && c < reach; k += s, c++) if (ok(k)) return k; return -1; };
  const put = (im, a) => { ctx.globalAlpha = a; ctx.drawImage(im, 0, 0, cv.width, cv.height); };
  const draw = pos => {
    const reach = coarse() ? 2 * PK.stride : 33;
    let a = seek(Math.floor(pos), -1, reach), b = seek(Math.ceil(pos), 1, reach);
    if (a < 0 && b < 0) return;                       // nothing decoded here yet: keep the last picture
    if (a < 0) a = b; if (b < 0) b = a;
    let t = b > a ? (pos - a) / (b - a) : 0;
    if (shown >= 0 && Math.abs(pos - shown) > 1.5) { if (t < .5) b = a; else a = b; t = 0; }     // fast: one clean frame, no double image
    put(bmps[a], 1); if (b !== a && t > .004) put(bmps[b], t); ctx.globalAlpha = 1;
    shown = pos; if (!drawn) { drawn = true; film.classList.add('ready'); }
  };
  const size = () => {
    if (upright.matches !== (set === 'm')) start();
    cv.width = PK[set].w; cv.height = PK[set].h; shown = -1;      // canvas at the film's own size, the browser fits it (object-fit)
    top = film.getBoundingClientRect().top + scrollY; span = Math.max(1, film.offsetHeight - film.firstElementChild.offsetHeight);
  };
  let was = -1, wide = 38;
  const frame = now => {
    const y = lenis ? lenis.animatedScroll : scrollY, p = Math.min(1, Math.max(0, (y - top) / span)), q = Math.min(1, p / END);
    if (near) {
      const at = filmAt(q), pos = Math.min(n - 1, at / (PK.total - 1) * (n - 1)), f = Math.round(pos);
      if (f !== cur) { dir = f > cur ? 1 : -1; cur = f; warm(); pump(); }
      if (Math.abs(pos - shown) > .002) draw(pos);
      if (p !== was) { was = p; const s = at / FPS; const last = says.filter(e => s >= +e.dataset.from).pop();      // upright: the words sit under the film, so each one stays until the next
        says.forEach(e => e.classList.toggle('on', set === 'm' ? e === last : s >= +e.dataset.from && s <= +e.dataset.to)); if (set === 'd') flys.forEach(([e, f0, f1]) => { if (s > f0 - .6 && s < f1 + .8) e.style.transform = `translate3d(0,${((.5 - (s - f0) / (f1 - f0)) * 9).toFixed(2)}svh,0)`; }); film.classList.toggle('done', p > .985); film.classList.toggle('moved', at > 40);
        const m = Math.min(1, Math.max(0, (at - P.show[0]) / (P.show[1] - P.show[0]))), x = 38 + 11.65 * m * m * (3 - 2 * m); if (set === 'd' && x !== wide) { wide = x; cv.style.objectPosition = x.toFixed(2) + '% 50%'; } else if (set === 'm' && wide) { wide = 0; cv.style.objectPosition = ''; } }
    }
    requestAnimationFrame(frame);
  };
  start(); size();
  addEventListener('resize', size); addEventListener('load', size);
  new IntersectionObserver(es => { near = es[0].isIntersecting; if (near) warm(); else bmps.forEach((b, i) => free(i)), shown = -1; }, { rootMargin: '60% 0px' }).observe(film);
  requestAnimationFrame(frame);
  window.__film = { at: () => [shown, cur, bmps.filter(b => b && b !== 'making').length, Object.values(files).flat().filter(f => f.st === 2).length + '/' + Object.values(files).flat().length],
    go: sec => { const f = sec * FPS; let i = 1; while (i < road.length - 1 && road[i][0] < f) i++; const [a, x] = road[i - 1], [b, y] = road[i]; scrollTo(0, top + (x + (y - x) * (f - a) / (b - a)) / sum * END * span); } };
})();
