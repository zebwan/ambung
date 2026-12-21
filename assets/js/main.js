/* Ambung hero: the film plays by scroll, from the cave to the closed box.
   The film comes in small files of H.264 pictures (build/pack.py). This page decodes them itself, sixteen at a time, and keeps only a small window around
   the reader; browsers that cannot do that get WebP pictures. The nearest stretch loads first, then the rest of the film, ahead of the reader.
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
  let AHEAD = 22, BEHIND = 6; const PAR = 4, N = PK.total, G = PK.gop, C = PK.chunk, DIR = 'assets/reel/';
  let set, S, at0, mode, files, small, bmps, tiny, gops, decoder, jobs = 0, busy = 0, gen = 0, cur = 0, dir = 1, shown = -1, near = true, top = 0, span = 1, drawn = false, still = -99, strikes = 0, lost = 0, pace = 0, took = .3, tick = 0, last = 0, rest = false;      // pace: film frames a second under the reader's hand; took: seconds a file needs to arrive

  const free = (l, i) => { const b = l[i]; if (b && b.close) b.close(); l[i] = null; };
  const ok = b => b && typeof b !== 'string';
  const sums = l => { let o = 0; return l.map(n => (o += n) - n); };
  const video = async () => { try { return !!window.VideoDecoder && !strikes && (await VideoDecoder.isConfigSupported(setup())).supported; } catch (e) { return false; } };
  const setup = () => ({ codec: S.codec, description: Uint8Array.from(S.avcc.match(/../g), h => parseInt(h, 16)), codedWidth: S.w, codedHeight: S.h, optimizeForLatency: true });
  const start = async () => {
    const g = ++gen; if (bmps) { bmps.forEach((b, i) => free(bmps, i)); tiny.forEach((b, i) => free(tiny, i)); }
    if (decoder && decoder.state !== 'closed') decoder.close();
    set = upright.matches ? 'm' : 'd'; S = PK[set]; [AHEAD, BEHIND] = set === 'm' ? [16, 4] : [22, 6]; decoder = null; jobs = busy = 0; shown = -1; still = -99; files = null;
    bmps = new Array(N).fill(null); tiny = new Array(S.small.length).fill(null); gops = {};
    cv.width = S.w; cv.height = S.h;                // the canvas has the film's own size, the browser fits it; only set here, because setting it wipes the picture
    const v = await video(); if (g !== gen) return; mode = v ? 'v' : 'w';
    const per = v ? C : 16 * PK.wstep, len = v ? S.len : S.web, step = v ? 1 : PK.wstep; at0 = sums(len);
    files = { per, len, step, small: { name: 'j', st: 0, tries: 0 }, c: Array.from({ length: Math.ceil(N / per) }, (_, i) => ({ name: (v ? '' : 'f') + String(i).padStart(2, '0'), st: 0, tries: 0 })) };
    pump();
  };
  const here = () => files.c[Math.floor(cur / files.per)];
  const next = () => {                              // what to fetch: where the reader is, the next stretch, the small pictures, then on and on until the whole film is in
    const l = files.c, open = f => f && !f.st, late = Math.min(3, Math.floor(pace * took / files.per)), c = Math.floor(cur / files.per) + (late > 0 ? late * dir : 0);      // on a slow line, aim where the reader will be when it arrives
    for (const f of [l[c], l[c + dir], files.small]) if (open(f)) return f;
    for (let d = 2; d < l.length; d++) if (open(l[c + d * dir])) return l[c + d * dir]; else if (d % 2 === 0 && open(l[c - d / 2 * dir])) return l[c - d / 2 * dir];
    return l.find(open);
  };
  const pump = () => {
    const g = gen; if (!files || !near) return;
    while (busy < (here().st === 2 ? PAR : 2)) {
      const f = next(); if (!f) return;
      f.st = 1; busy++; const t0 = performance.now();
      fetch(`${DIR}${set}-${f.name}.bin`, { priority: f === here() ? 'high' : 'auto' }).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { if (g !== gen) return; busy--; f.st = 2; f.data = b; took = took * .6 + (performance.now() - t0) / 1000 * .4; warm(); pump(); },
        () => { if (g !== gen) return; busy--; f.tries++; f.st = f.tries < 5 ? 0 : 3; setTimeout(() => g === gen && pump(), 800 * f.tries); });
    }
  };
  const bytes = i => { const f = files.c[Math.floor(i / files.per)], k = i / files.step, k0 = Math.floor(i / files.per) * files.per / files.step; return f && f.st === 2 ? new Uint8Array(f.data, at0[k] - at0[k0], files.len[k]) : null; };
  const keep = (g, i, b) => { if (g !== gen || !near || Math.abs(i - cur) > AHEAD + 3 * G) return b.close(); free(bmps, i); bmps[i] = b; if (Math.abs(i - shown) < G || !drawn) shown = -1; };
  const copy = f => createImageBitmap(f).catch(() => { const c = new OffscreenCanvas(S.w, S.h); c.getContext('2d').drawImage(f, 0, 0, S.w, S.h); return c.transferToImageBitmap(); });
  const fail = g => { if (g !== gen) return; decoder = null; jobs = 0; gops = {}; lost++; if (lost > 4) { strikes = 1; start(); } else setTimeout(() => g === gen && warm(), 60); };      // a phone may take the decoder away in the background: make a new one, and after a few times use the pictures
  const decode = k => {                             // one group: a key picture and the ones that build on it
    const g = gen, a = k * G, z = Math.min(N, a + G), wait = [];
    if (!decoder || decoder.state !== 'configured') {
      decoder = new VideoDecoder({ output: f => { const i = f.timestamp / 1000, p = copy(f).then(b => keep(g, i, b)).finally(() => f.close()); decode.wait.push(p); }, error: () => fail(g) });
      decoder.configure(setup());
    }
    decode.wait = wait; jobs++; gops[k] = 1;
    try {
      for (let i = a; i < z; i++) decoder.decode(new EncodedVideoChunk({ type: i === a ? 'key' : 'delta', timestamp: i * 1000, data: bytes(i) }));
      decoder.flush().then(() => Promise.all(wait)).then(() => { if (g !== gen) return; jobs--; if (near) gops[k] = 2; else delete gops[k]; warm(); }, () => { if (g === gen && gops[k] === 1) { gops[k] = 0; } });
    } catch (e) { fail(g); }
  };
  const warm = () => {
    if (!near || !files) return;
    const g = gen, lo = Math.max(0, cur - (dir > 0 ? BEHIND : AHEAD)), hi = Math.min(N - 1, cur + (dir > 0 ? AHEAD : BEHIND));
    if (mode === 'v') {
      const k0 = Math.floor(lo / G), k1 = Math.floor(hi / G), k = Math.floor(cur / G);
      for (const q in gops) if (gops[q] === 2 && (q < Math.floor((lo - 5) / G) || q > Math.floor((hi + 5) / G))) { for (let i = q * G; i < q * G + G && i < N; i++) free(bmps, i); delete gops[q]; }
      if (!jobs) for (let d = 0; d <= k1 - k0; d++) { const q = [k + d * dir, k - d * dir].find(q => q >= k0 && q <= k1 && !gops[q] && bytes(q * G)); if (q !== undefined) { decode(q); break; } }
    } else {
      const s = files.step, c = Math.round(cur / s) * s;
      for (let i = 0; i < N; i += s) if (ok(bmps[i]) && (i < lo - 24 || i > hi + 24)) free(bmps, i);
      for (let d = 0; d <= AHEAD + 8; d += s) for (const i of [c + d, c - d]) if (i >= 0 && i < N && !bmps[i] && bytes(i)) { bmps[i] = 'making'; createImageBitmap(new Blob([bytes(i)], { type: 'image/webp' })).then(b => { bmps[i] = null; keep(g, i, b); }, () => {}); }
    }
    const f = files.small; if (f.st === 2) {        // small pictures around us, for straight after a jump
      const c = Math.round(cur / 32); f.at = f.at || sums(S.small);
      tiny.forEach((b, i) => { if (ok(b) && Math.abs(i - c) > 2) free(tiny, i); });
      for (const i of [c, c + dir, c - dir]) if (i >= 0 && i < tiny.length && !tiny[i]) { tiny[i] = 'making'; createImageBitmap(new Blob([new Uint8Array(f.data, f.at[i], S.small[i])], { type: 'image/webp' })).then(b => { if (g !== gen) return b.close(); tiny[i] = b; }, () => {}); }
    }
  };
  const seek = (i, s, reach) => { for (let k = i, c = 0; k >= 0 && k < N && c < reach; k += s, c++) if (ok(bmps[k])) return k; return -1; };
  const put = (im, a) => { ctx.globalAlpha = a; ctx.drawImage(im, 0, 0, cv.width, cv.height); };
  const seen = pos => { shown = pos; if (!drawn) { drawn = true; film.classList.add('ready'); } };
  const draw = pos => {
    if (!files) return;
    let a = seek(Math.floor(pos), -1, 12), b = seek(Math.ceil(pos), 1, 12);
    if (a < 0 && b < 0) {                           // nothing sharp here yet: the nearest small picture, if it is nearer than what is on screen
      const j = Math.round(pos / 32); if (ok(tiny[j]) && Math.abs(pos - still) > Math.abs(pos - j * 32) + 6) { put(tiny[j], 1); ctx.globalAlpha = 1; still = j * 32; if (!drawn) seen(-1); }
      return;
    }
    if (a < 0) a = b; if (b < 0) b = a;
    let t = b > a ? (pos - a) / (b - a) : 0;
    if (b - a > files.step || (shown >= 0 && Math.abs(pos - shown) > 1.5)) { if (t < .5) b = a; else a = b; t = 0; }     // fast, or a gap: one clean picture, never a double one
    put(bmps[a], 1); if (b !== a && t > .004) put(bmps[b], t); ctx.globalAlpha = 1; still = t < .5 ? a : b; seen(pos);
  };
  const size = () => {                              // a phone calls this each time its address bar slides: only measure, never touch the picture
    if (upright.matches !== (set === 'm')) start();
    top = film.getBoundingClientRect().top + scrollY; span = Math.max(1, film.offsetHeight - film.firstElementChild.offsetHeight);
  };
  let was = -1, wide = 38;
  const frame = now => {
    const y = lenis ? lenis.animatedScroll : scrollY, p = Math.min(1, Math.max(0, (y - top) / span)), q = Math.min(1, p / END);
    if (near) {
      const at = filmAt(q), pos = Math.min(N - 1, at), f = Math.round(pos);
      const dt = now - tick; tick = now; if (dt > 0 && dt < 200 && was >= 0) pace = pace * .94 + Math.abs(pos - last) / dt * 1000 * .06; last = pos;
      if (f !== cur) { dir = f > cur ? 1 : -1; cur = f; warm(); pump(); }
      if (Math.abs(pos - shown) > .002) draw(pos);
      if (p !== was) { was = p; const s = at / FPS; const say = says.filter(e => s >= +e.dataset.from).pop();      // upright: the words sit under the film, so each one stays until the next
        says.forEach(e => e.classList.toggle('on', set === 'm' ? e === say : s >= +e.dataset.from && s <= +e.dataset.to)); if (set === 'd') flys.forEach(([e, f0, f1]) => { if (s > f0 - .6 && s < f1 + .8) e.style.transform = `translate3d(0,${((.5 - (s - f0) / (f1 - f0)) * 9).toFixed(2)}svh,0)`; }); film.classList.toggle('done', p > .985); film.classList.toggle('moved', at > 40); if (!rest && at > PK.total * .55) { rest = true; document.querySelectorAll('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); }
        const m = Math.min(1, Math.max(0, (at - P.show[0]) / (P.show[1] - P.show[0]))), x = 38 + 11.65 * m * m * (3 - 2 * m); if (set === 'd' && x !== wide) { wide = x; cv.style.objectPosition = x.toFixed(2) + '% 50%'; } else if (set === 'm' && wide) { wide = 0; cv.style.objectPosition = ''; } }
    }
    requestAnimationFrame(frame);
  };
  start(); size();
  addEventListener('resize', size); addEventListener('load', size);
  new IntersectionObserver(es => { near = es[0].isIntersecting; if (near) { warm(); pump(); } else { bmps.forEach((b, i) => free(bmps, i)); for (const q in gops) if (gops[q] === 2) delete gops[q]; shown = -1; } }, { rootMargin: '60% 0px' }).observe(film);
  requestAnimationFrame(frame);
  window.__film = { at: () => [shown, cur, bmps.filter(ok).length, files ? files.c.filter(f => f.st === 2).length + '/' + files.c.length : '', mode, still],
    go: sec => { const f = sec * FPS; let i = 1; while (i < road.length - 1 && road[i][0] < f) i++; const [a, x] = road[i - 1], [b, y] = road[i]; scrollTo(0, top + (x + (y - x) * (f - a) / (b - a)) / sum * END * span); } };
})();
