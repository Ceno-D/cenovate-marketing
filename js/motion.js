// Cenovate Marketing: motion.js
// Motion-graphics layer added 2026-12, on top of animations.js (which still
// owns the section entrance reveals). This file owns:
//   1. scroll progress bar
//   2. hero "Searching on ..." rotator + accent underline
//   3. word-rise section headings
//   4. scroll-scrubbed word light-up on the Real Problem closing line
//   5. cursor spotlight on the three service cards
//   6. the three looping service visuals (search, reel edit, website build)
//   7. brand layer (css/brand.css): gradient-aware word reveals, the two-row
//      ticker, the "Get My Free Marketing Audit" buttons, both audit panels
//      and the systems band
//
// Every visual's default CSS is its finished state, so if GSAP fails to load
// or the visitor prefers reduced motion, nothing is left hidden or half-drawn.

(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const animate = hasGsap && !reduce;

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (animate) document.documentElement.classList.add('js-motion');

  // ===================== 1. Scroll progress bar =====================
  const bar = document.querySelector('.scroll-progress');
  if (bar) {
    let queued = false;
    const paint = () => {
      queued = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
    };
    window.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    }, { passive: true });
    window.addEventListener('resize', paint);
    paint();
  }

  // ===================== 2. Hero rotator + underline =====================
  const wordsWrap = document.querySelector('.hs-words');
  if (wordsWrap) {
    const words = Array.from(wordsWrap.querySelectorAll('.hs-word'));
    let i = 0;
    wordsWrap.classList.add('hs-ready');
    const fit = () => { wordsWrap.style.width = words[i].offsetWidth + 'px'; };
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);

    if (!reduce && words.length > 1) {
      const heroEl = document.querySelector('.hero');
      setInterval(() => {
        if (document.hidden) return;
        // .hero gets .is-live from section 7 while it is on screen; skip the
        // swap (and the width measuring in fit) once the visitor scrolls past.
        if (animate && heroEl && !heroEl.classList.contains('is-live')) return;
        const prev = words[i];
        i = (i + 1) % words.length;
        prev.classList.remove('is-active');
        prev.classList.add('is-leaving');
        setTimeout(() => prev.classList.remove('is-leaving'), 520);
        words[i].classList.add('is-active');
        fit();
      }, 2300);
    }
  }

  const heroAccent = document.querySelector('.hero-accent');
  if (heroAccent && animate) {
    // Lands just after the headline finishes rising in animations.js.
    setTimeout(() => heroAccent.classList.add('is-drawn'), 1700);
  }

  if (!animate) return; // everything below is pure motion

  // Wrap each word in .wr-word > .wr-inner, walking into child elements
  // (e.g. the italic .accent-word spans) so their styling is kept. Only
  // regular whitespace splits: &nbsp; stays inside a word, which preserves
  // the site's "no one-word last line" glue.
  function splitWords(el) {
    const inners = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/([ \t\n\r]+)/).forEach((part) => {
            if (!part) return;
            if (/^[ \t\n\r]+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
              return;
            }
            const outer = document.createElement('span');
            outer.className = 'wr-word';
            const inner = document.createElement('span');
            inner.className = 'wr-inner';
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
            inners.push(inner);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
    return inners;
  }

  // Headline line one (.t-main) is filled with a gradient via
  // background-clip:text, which does not paint through transformed children.
  // After splitting, each word carries the gradient sized to the whole line
  // and shifted to its own position, so the sweep still reads as one piece.
  // offsetLeft/offsetTop ignore transforms, so this is safe mid-animation.
  const splitTitles = [];
  function alignGradient(title) {
    title.querySelectorAll('.t-main').forEach((main) => {
      const r = main.getBoundingClientRect();
      if (!r.width) return;
      main.style.setProperty('--gw', r.width + 'px');
      main.style.setProperty('--gh', r.height + 'px');
      main.querySelectorAll('.wr-word').forEach((word) => {
        const inner = word.firstElementChild;
        if (!inner) return;
        const w = word.getBoundingClientRect();
        const x = r.left - (w.left + inner.offsetLeft);
        const y = r.top - (w.top + inner.offsetTop);
        inner.style.backgroundPosition = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      });
    });
  }
  const realign = () => splitTitles.forEach(alignGradient);
  ScrollTrigger.addEventListener('refresh', realign);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(realign);

  // ===================== 3. Word-rise headings =====================
  document.querySelectorAll(
    '.section-title-dark, .section-title-light, .rp-headline, .startup-headline, .final-cta-headline, .systems-title, .ap-title'
  ).forEach((title) => {
    const inners = splitWords(title);
    if (!inners.length) return;
    title.classList.add('is-split');
    splitTitles.push(title);
    alignGradient(title);
    gsap.set(inners, { yPercent: 110 });
    gsap.to(inners, {
      yPercent: 0,
      duration: 0.9,
      ease: 'power4.out',
      stagger: 0.04,
      scrollTrigger: { trigger: title, start: 'top 86%', once: true },
    });
  });

  // ===================== 4. Real Problem closing line: scrubbed light-up =====================
  const closing = document.querySelector('.rp-closing');
  if (closing) {
    const inners = splitWords(closing);
    gsap.fromTo(inners, { opacity: 0.16 }, {
      opacity: 1,
      ease: 'none',
      stagger: 0.12,
      scrollTrigger: { trigger: closing, start: 'top 85%', end: 'top 45%', scrub: 0.4 },
    });
  }

  // ===================== 5. Service card spotlight =====================
  // Pointer events can fire faster than frames; coalesce to one layout read
  // and one style write per frame.
  document.querySelectorAll('.service-card-primary').forEach((card) => {
    let px = 0, py = 0, queued = false;
    card.addEventListener('pointermove', (e) => {
      px = e.clientX; py = e.clientY;
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (px - r.left) + 'px');
        card.style.setProperty('--my', (py - r.top) + 'px');
      });
    });
  });

  // ===================== 6. Service visuals =====================
  // Each loop only runs while its card is on screen. The timeline is built on
  // first view, not at load: a paused timeline applies its starting .set()s
  // immediately, which would leave the visual blank until it scrolled in.
  function runWhenVisible(root, build) {
    let tl = null;
    ScrollTrigger.create({
      trigger: root,
      start: 'top 92%',
      end: 'bottom 8%',
      onToggle: (self) => {
        root.classList.toggle('is-live', self.isActive);
        if (self.isActive) {
          if (!tl) tl = build();
          tl.play();
        } else if (tl) {
          tl.pause();
        }
      },
    });
  }

  // --- Search: type a local query, results load, you climb to #1, AI names you ---
  const seo = document.querySelector('.viz-seo');
  if (seo) {
    const q = seo.querySelector('.vs-query');
    const rowA = seo.querySelector('.vs-row-a');
    const rowB = seo.querySelector('.vs-row-b');
    const you = seo.querySelector('.vs-row-you');
    const rows = [rowA, rowB, you];
    const ai = seo.querySelector('.vs-ai');
    const queries = ['window tint near me', 'car stereo install near me', 'landscape lighting near me'];
    let qi = 0;
    const typed = { n: 0 };

    runWhenVisible(seo, () => gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.4 })
      .set(typed, { n: 0 })
      .call(() => { q.textContent = ''; })
      .set(rowA, { top: 0 })
      .set(rowB, { top: 32 })
      .set(you, { top: 64 })
      .set(rows, { autoAlpha: 0, x: -12 })
      .set(ai, { autoAlpha: 0, y: 8, scale: 0.85 })
      .to(typed, {
        n: 1,
        duration: 1.2,
        ease: 'none',
        onUpdate: () => {
          const full = queries[qi % queries.length];
          q.textContent = full.slice(0, Math.round(typed.n * full.length));
        },
      }, 0.3)
      .to(rows, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'power3.out', stagger: 0.12 }, '+=0.25')
      .to(you, { top: 0, duration: 0.85, ease: 'power3.inOut' }, '+=0.6')
      .to(rowA, { top: 32, duration: 0.85, ease: 'power3.inOut' }, '<')
      .to(rowB, { top: 64, duration: 0.85, ease: 'power3.inOut' }, '<')
      .to(ai, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: 'back.out(2)' }, '+=0.2')
      .to({}, { duration: 2.2 })
      .to([rows, ai], { autoAlpha: 0, duration: 0.35 })
      .call(() => { qi += 1; }));
  }

  // --- Reel: clips drop onto the timeline, playhead sweeps, footage goes raw to graded ---
  const reel = document.querySelector('.viz-reel');
  if (reel) {
    const shot = reel.querySelector('.vr-shot');
    const raw = reel.querySelector('.vr-tag-raw');
    const fin = reel.querySelector('.vr-tag-final');
    const caps = reel.querySelectorAll('.vr-cap');
    const clips = reel.querySelectorAll('.vr-clip');
    const head = reel.querySelector('.vr-playhead');

    runWhenVisible(reel, () => gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.3 })
      .set(shot, { filter: 'grayscale(1) brightness(0.6) contrast(0.85)', scale: 1.12 })
      .set(raw, { autoAlpha: 1 })
      .set(fin, { autoAlpha: 0 })
      .set(caps, { autoAlpha: 0, scale: 0.4 })
      .set(clips, { scaleX: 0, autoAlpha: 1 })
      .set(head, { left: '0%' })
      .to(clips, { scaleX: 1, duration: 0.45, ease: 'power3.out', stagger: 0.12 }, 0.2)
      .to(head, { left: '98%', duration: 2.6, ease: 'none' }, '+=0.1')
      .to(shot, { filter: 'grayscale(0) brightness(1) contrast(1)', scale: 1, duration: 1.1, ease: 'power2.out' }, '<0.7')
      .to(raw, { autoAlpha: 0, duration: 0.2 }, '<0.3')
      .to(fin, { autoAlpha: 1, duration: 0.2 }, '<')
      .to(caps, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2.4)', stagger: 0.25 }, '<0.2')
      .to({}, { duration: 1.8 })
      .to([caps, clips], { autoAlpha: 0, duration: 0.3 }));
  }

  // --- Website: page assembles, cursor clicks "Call Now", a lead comes in ---
  const web = document.querySelector('.viz-web');
  if (web) {
    const parts = web.querySelectorAll('.vw-nav, .vw-hero, .vw-btn, .vw-cards i');
    const btn = web.querySelector('.vw-btn');
    const cursor = web.querySelector('.vw-cursor');
    const toast = web.querySelector('.vw-toast');
    const url = web.querySelector('.vw-url');

    runWhenVisible(web, () => gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.3 })
      .set(parts, { autoAlpha: 0, y: 8 })
      .set(url, { autoAlpha: 0 })
      .set(cursor, { autoAlpha: 0, x: 46, y: 34 })
      .set(toast, { autoAlpha: 0, y: -12, scale: 0.9 })
      .to(url, { autoAlpha: 1, duration: 0.3 }, 0.2)
      .to(parts, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.09 }, '+=0.1')
      .to(cursor, { autoAlpha: 1, duration: 0.2 }, '+=0.2')
      .to(cursor, { x: 0, y: 0, duration: 0.8, ease: 'power2.inOut' }, '<')
      .to(cursor, { scale: 0.8, duration: 0.1, yoyo: true, repeat: 1 })
      .to(btn, { scale: 0.92, duration: 0.1, yoyo: true, repeat: 1 }, '<')
      .fromTo(btn, { boxShadow: '0 0 0 0 rgba(188,208,68,0.7)' }, { boxShadow: '0 0 0 12px rgba(188,208,68,0)', duration: 0.6 }, '<')
      .to(toast, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(2)' }, '+=0.15')
      .to(cursor, { autoAlpha: 0, duration: 0.3 }, '<0.3')
      .to({}, { duration: 2 })
      .to([parts, toast, url], { autoAlpha: 0, duration: 0.35 }));
  }

  // ===================== 7. Brand layer =====================
  // Loops in brand.css pause while their element is off screen.
  function liveWhileVisible(el) {
    ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', toggleClass: 'is-live' });
  }
  document.querySelectorAll('.hero, .btn-mega, .cta-pill, .audit-panel').forEach(liveWhileVisible);

  // --- Mega CTA: the pill leans a few pixels toward the cursor ---
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.btn-mega').forEach((btn) => {
      const face = btn.querySelector('.bm-face');
      if (!face) return;
      const xTo = gsap.quickTo(face, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(face, 'y', { duration: 0.6, ease: 'power3' });
      let px = 0, py = 0, queued = false, inside = false;
      btn.addEventListener('pointermove', (e) => {
        px = e.clientX; py = e.clientY; inside = true;
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          if (!inside) return; // pointer left before this frame; stay centred
          const r = btn.getBoundingClientRect();
          xTo(((px - r.left) / r.width - 0.5) * 12);
          yTo(((py - r.top) / r.height - 0.5) * 8);
        });
      });
      btn.addEventListener('pointerleave', () => { inside = false; xTo(0); yTo(0); });
    });
  }

  // --- Ticker: two rows, speed follows scroll velocity, direction follows scroll ---
  const ticker = document.querySelector('.ticker-bar');
  if (ticker) {
    const loops = Array.from(ticker.querySelectorAll('.tk-track')).map((track, i) => {
      const t = i % 2
        ? gsap.fromTo(track, { xPercent: -50 }, { xPercent: 0, duration: 54, ease: 'none', repeat: -1, paused: true })
        : gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: 44, ease: 'none', repeat: -1, paused: true });
      // start far into the repeat so a reversed (scrolling up) loop never runs out of room
      t.totalTime(t.duration() * 400);
      return t;
    });
    ticker.classList.add('tk-js');
    const speed = { v: 1 };
    const apply = () => loops.forEach((t) => t.timeScale(speed.v));
    ScrollTrigger.create({
      trigger: ticker,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => loops.forEach((t) => (self.isActive ? t.play() : t.pause())),
      onUpdate: (self) => {
        const dir = self.direction || 1;
        const boost = Math.min(Math.abs(self.getVelocity()) / 220, 6);
        gsap.killTweensOf(speed);
        speed.v = (1 + boost) * dir;
        apply();
        gsap.to(speed, { v: dir, duration: 1.2, ease: 'power2.out', delay: 0.12, onUpdate: apply });
      },
    });
  }

  // --- Audit panel A: each check scans in, then ticks ---
  const scan = document.querySelector('.ap-scan');
  if (scan) {
    const rows = Array.from(scan.querySelectorAll('.ap-row'));
    const bars = scan.querySelectorAll('.ap-bar i');
    const checks = scan.querySelectorAll('.ap-check');
    const reset = () => rows.forEach((r) => r.classList.remove('is-done', 'is-scanning'));
    runWhenVisible(scan, () => {
      const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.3 })
        .call(reset)
        .set(bars, { scaleX: 0 })
        .set(checks, { scale: 0.3, autoAlpha: 0 });
      rows.forEach((row) => {
        tl.call(() => row.classList.add('is-scanning'), null, '+=0.15')
          .to(row.querySelector('.ap-bar i'), { scaleX: 1, duration: 0.85, ease: 'power2.inOut' })
          .call(() => { row.classList.remove('is-scanning'); row.classList.add('is-done'); })
          .to(row.querySelector('.ap-check'), { scale: 1, autoAlpha: 1, duration: 0.45, ease: 'back.out(2.6)' }, '<');
      });
      return tl
        .to({}, { duration: 2.8 })
        .to(checks, { autoAlpha: 0, scale: 0.3, duration: 0.3 })
        .to(bars, { scaleX: 0, duration: 0.45, ease: 'power2.in' }, '<')
        .call(reset);
    });
  }

  // --- Audit panel B: report window settles as it scrolls in, callouts pop ---
  const report = document.querySelector('.ap-report');
  if (report) {
    const win = report.querySelector('.ap-report-window');
    gsap.from(report.querySelectorAll('.ap-callout'), {
      autoAlpha: 0,
      scale: 0.6,
      y: 14,
      duration: 0.6,
      ease: 'back.out(2)',
      stagger: 0.22,
      scrollTrigger: { trigger: report, start: 'top 78%', once: true },
    });
    if (window.matchMedia('(min-width: 601px)').matches) {
      gsap.fromTo(win,
        { rotationY: -20, rotationX: 11, rotationZ: 1.4 },
        { rotationY: -6, rotationX: 3, rotationZ: 0, ease: 'none',
          scrollTrigger: { trigger: report, start: 'top bottom', end: 'center 50%', scrub: 0.6 } });
    }
  }

  // --- Systems band: "ads" gets struck, then a pulse runs the five-step system ---
  const sys = document.querySelector('.systems-band');
  if (sys) {
    const wrap = sys.querySelector('.systems-flow-wrap');
    const nodes = Array.from(sys.querySelectorAll('.sf-node'));
    const marks = nodes.map((_, i) => (nodes.length > 1 ? i / (nodes.length - 1) : 0));
    const st = { p: 0, fill: 0, o: 1 };
    let lastP = -0.01;
    let loop = null;
    const ping = (n) => { n.classList.remove('is-ping'); void n.offsetWidth; n.classList.add('is-ping'); };
    const paint = () => {
      wrap.style.setProperty('--p', st.p.toFixed(4));
      wrap.style.setProperty('--fill', st.fill.toFixed(4));
      wrap.style.setProperty('--pulse-o', st.o.toFixed(3));
      if (st.p < lastP) lastP = -0.01; // pulse went back to the start
      nodes.forEach((n, i) => {
        if (marks[i] > lastP && marks[i] <= st.p + 0.0001) {
          n.classList.add('is-on');
          ping(n);
        }
      });
      lastP = st.p;
    };
    wrap.style.setProperty('--p', 0);
    wrap.style.setProperty('--fill', 0);

    ScrollTrigger.create({
      trigger: sys,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => {
        sys.classList.toggle('is-live', self.isActive);
        if (loop) (self.isActive ? loop.play() : loop.pause());
      },
    });
    ScrollTrigger.create({
      trigger: sys,
      start: 'top 68%',
      once: true,
      onEnter: () => {
        gsap.timeline()
          .call(() => sys.classList.add('is-struck'), null, 0.35)
          .to(st, { p: 1, fill: 1, duration: 2.6, ease: 'power1.inOut', onUpdate: paint }, 0.9)
          .call(() => {
            loop = gsap.timeline({ repeat: -1, repeatDelay: 1.1, paused: !sys.classList.contains('is-live') })
              .set(st, { p: 0, o: 0 })
              .to(st, { o: 1, duration: 0.3, onUpdate: paint })
              .to(st, { p: 1, duration: 2.8, ease: 'sine.inOut', onUpdate: paint }, '<')
              .to(st, { o: 0, duration: 0.4, onUpdate: paint });
          }, null, '+=0.8');
      },
    });
  }
})();
