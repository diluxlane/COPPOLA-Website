/* COPPOLA — concept site by Zyberlane */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';

  /* ---------------- smooth scroll (Lenis) ---------------- */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined' && !reduced) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true, touchMultiplier: 1.6 });
    if (hasGsap && window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(0);
    }
  }
  function lockScroll(on) {
    if (lenis) { on ? lenis.stop() : lenis.start(); }
    document.body.style.overflow = on ? 'hidden' : '';
  }

  /* ---------------- hero intro (timings from the original slider) ---------------- */
  var heroTl = null;
  function heroIntro() {
    var hero = document.querySelector('.hero');
    if (!hero || !hasGsap) return;
    if (reduced) return;
    var tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    tl.from('.hero__eyebrow', { y: -50, duration: 1 }, 0.1)
      .from('.hero__car img', { x: 50, duration: 1 }, 0.1)
      .from('.ltr', { y: -50, duration: 1.1, stagger: 0.1 }, 0.3)
      .from('.hero__effect img', { y: -50, duration: 1 }, 0.6)
      .from('.hero__quote', { y: 50, duration: 1 }, 0.4)
      .from('.hero__attr', { y: 50, duration: 1 }, 0.6)
      .from('.hero__laurels li', { y: 50, duration: 1, stagger: 0.1 }, 0.8);
    heroTl = tl;
    return tl;
  }

  /* release the page in one step, once start states exist */
  var bootEl = document.getElementById('boot');
  function release() {
    window.__copBooted = true;
    document.documentElement.classList.remove('js-anim');
    if (bootEl && !bootEl.hidden) {
      bootEl.classList.add('boot--out');
      window.setTimeout(function () { bootEl.hidden = true; }, 260);
    }
    if (heroTl) heroTl.play(0);
  }
  function whenReady(cb) {
    var done = false;
    var go = function () { if (!done) { done = true; cb(); } };
    var cap = window.setTimeout(go, 1400);
    var waits = [];
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    var bg = document.querySelector('.hero__bg img');
    if (bg && !bg.complete) {
      waits.push(new Promise(function (r) {
        bg.addEventListener('load', r, { once: true });
        bg.addEventListener('error', r, { once: true });
      }));
    }
    if (!waits.length) { window.clearTimeout(cap); go(); return; }
    Promise.all(waits).then(function () { window.clearTimeout(cap); go(); });
  }

  /* ---------------- sticky header ---------------- */
  var sticky = document.getElementById('sticky');
  var hdr = document.getElementById('hdr');
  function stickyToggle(y) {
    if (!sticky || !hdr) return;
    var on = y > hdr.offsetHeight + 40;
    if (on !== sticky.classList.contains('is-on')) {
      sticky.classList.toggle('is-on', on);
      sticky.setAttribute('aria-hidden', on ? 'false' : 'true');
      Array.prototype.forEach.call(sticky.querySelectorAll('a,button'), function (el) {
        el.setAttribute('tabindex', on ? '0' : '-1');
      });
    }
  }
  if (lenis) {
    lenis.on('scroll', function (e) { stickyToggle(e.scroll); });
  } else {
    window.addEventListener('scroll', function () { stickyToggle(window.scrollY); }, { passive: true });
  }

  /* ---------------- film rail ---------------- */
  var track = document.getElementById('railTrack');
  var rail = track ? track.parentElement : null;
  var idx = 3, timer = null, step = 0;

  function railMetrics() {
    var first = track.children[0];
    var w = first.getBoundingClientRect().width;
    var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || 30) || 0;
    var view = rail.getBoundingClientRect().width;
    step = w + gap;
    return { x: (view - w) / 2 - idx * step };
  }
  function railPlace(animate) {
    if (!track) return;
    var m = railMetrics();
    if (animate && hasGsap && !reduced) {
      gsap.to(track, { x: m.x, duration: 0.8, ease: 'power1.inOut', overwrite: true });
    } else {
      if (hasGsap) gsap.set(track, { x: m.x }); else track.style.transform = 'translate3d(' + m.x + 'px,0,0)';
    }
  }
  function railNext() {
    idx += 1;
    railPlace(true);
    if (idx >= 6) {
      window.setTimeout(function () {
        idx -= 3;
        railPlace(false);
      }, 850);
    }
  }
  if (track) {
    var originals = Array.prototype.slice.call(track.children);
    var before = document.createDocumentFragment();
    var after = document.createDocumentFragment();
    originals.forEach(function (node) {
      var a = node.cloneNode(true);
      var b = node.cloneNode(true);
      [a, b].forEach(function (c) {
        c.setAttribute('aria-hidden', 'true');
        Array.prototype.forEach.call(c.querySelectorAll('a,button'), function (el) {
          el.setAttribute('tabindex', '-1');
        });
      });
      before.appendChild(a);
      after.appendChild(b);
    });
    track.insertBefore(before, track.firstChild);
    track.appendChild(after);
    railPlace(false);
    window.addEventListener('resize', function () { railPlace(false); });
    if (!reduced) timer = window.setInterval(railNext, 3000);
    document.addEventListener('visibilitychange', function () {
      if (!timer) return;
      if (document.hidden) { window.clearInterval(timer); timer = null; }
      else { timer = window.setInterval(railNext, 3000); }
    });
  }

  /* ---------------- sheets ---------------- */
  var scrim = document.getElementById('scrim');
  var current = null;
  function openSheet(id) {
    var sheet = document.getElementById(id);
    if (!sheet) return;
    if (current) closeSheets(true);
    current = sheet;
    scrim.hidden = false;
    sheet.setAttribute('aria-hidden', 'false');
    sheet.classList.add('is-on');
    window.requestAnimationFrame(function () { scrim.classList.add('is-on'); });
    lockScroll(true);
    var btn = sheet.querySelector('[data-close]');
    if (btn) btn.focus({ preventScroll: true });
  }
  function closeSheets(instant) {
    if (!current) return;
    var sheet = current;
    current = null;
    sheet.classList.remove('is-on');
    sheet.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('is-on');
    lockScroll(false);
    window.setTimeout(function () {
      if (!current) scrim.hidden = true;
    }, instant ? 0 : 450);
  }

  /* ---------------- video lightbox ---------------- */
  var lb = document.getElementById('lightbox');
  var lbVideo = document.getElementById('lbVideo');
  function openVideo(src) {
    if (!lb || !lbVideo) return;
    lb.hidden = false;
    lbVideo.src = src;
    var p = lbVideo.play();
    if (p && p.catch) p.catch(function () {});
    lockScroll(true);
    var btn = lb.querySelector('[data-close]');
    if (btn) btn.focus({ preventScroll: true });
  }
  function closeVideo() {
    if (!lb || lb.hidden) return;
    lbVideo.pause();
    lbVideo.removeAttribute('src');
    lbVideo.load();
    lb.hidden = true;
    lockScroll(false);
  }

  /* ---------------- delegated events ---------------- */
  document.addEventListener('click', function (e) {
    var dead = e.target.closest('[data-dead]');
    if (dead) {
      e.preventDefault();
      openSheet('credits');
      return;
    }
    var credit = e.target.closest('[data-credit]');
    if (credit) { openSheet('credits'); return; }

    var play = e.target.closest('.film__play');
    if (play) {
      e.preventDefault();
      var film = play.closest('.film');
      if (film && film.getAttribute('data-video')) openVideo(film.getAttribute('data-video'));
      return;
    }
    var menuOpen = e.target.closest('#burger, [data-menu-open]');
    if (menuOpen) { openSheet('menu'); return; }

    if (e.target.closest('[data-close]') || e.target === scrim) {
      closeVideo();
      closeSheets(false);
      return;
    }
    var anchor = e.target.closest('a[href="#top"]');
    if (anchor) {
      e.preventDefault();
      if (lenis) lenis.scrollTo(0, { duration: 1.2 }); else window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeVideo(); closeSheets(false); }
  });

  /* ---------------- boot ---------------- */
  function boot() {
    heroIntro();
    if (!lenis) stickyToggle(window.scrollY);
    whenReady(function () {
      release();
      if (hasGsap && window.ScrollTrigger) ScrollTrigger.refresh();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
