/* neerajprabhu.com — small amount of JS for menu, theme, scroll effects. No libraries. */
(function () {
  var root = document.documentElement;

  /* ---- Lenis smooth scrolling (mouse wheel / trackpad; touch stays native) ---- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true, autoRaf: true });
    window.lenis = lenis;
    // keep page still while the password screen or the phone menu is open
    var syncStop = function () {
      var phoneMenu = root.classList.contains('menu-open') && matchMedia('(max-width: 809px)').matches;
      if (root.classList.contains('locked') || phoneMenu) lenis.stop(); else lenis.start();
    };
    // same-page links (#projects, #info) glide there too; runs after the menu has closed
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="#"]');
      if (!a || e.defaultPrevented || a.target === '_blank') return;
      var url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || !url.hash) return;
      var el = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      lenis.start();
      lenis.scrollTo(el, { offset: -90 });
      history.replaceState(null, '', url.hash);
    });
    new MutationObserver(syncStop).observe(root, { attributes: true, attributeFilter: ['class'] });
    syncStop();
  }

  /* ---- theme: follows the OS, the menu button overrides it ---- */
  var stored = null;
  try { stored = localStorage.getItem('theme'); } catch (e) {}
  if (stored === 'light' || stored === 'dark') root.setAttribute('data-theme', stored);
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.theme-toggle');
    if (!b) return;
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e2) {}
  });

  /* ---- page transition (wipe up) ---- */
  function revealPage() {
    if (!root.classList.contains('pt-enter')) return;
    try { sessionStorage.removeItem('pt'); } catch (e) {}
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('pt-reveal'); }); });
    setTimeout(function () { root.classList.remove('pt-enter', 'pt-reveal'); }, 900);
  }
  revealPage();
  addEventListener('pageshow', function (e) { // coming back via the back button: drop the cover
    if (e.persisted) { var old = document.querySelector('.pt-panel'); if (old) old.remove(); }
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download')) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // same page (anchors)
    e.preventDefault();
    try { sessionStorage.setItem('pt', '1'); } catch (e2) {}
    var panel = document.createElement('div'); panel.className = 'pt-panel'; document.body.appendChild(panel);
    panel.getBoundingClientRect();
    panel.classList.add('in');
    var go = function () { location.href = url.href; };
    panel.addEventListener('transitionend', go, { once: true });
    setTimeout(go, 800);
  });

  /* ---- menu ---- */
  var menu = document.querySelector('.menu');
  if (menu) {
    var toggle = menu.querySelector('.menu-toggle');
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
      root.classList.toggle('menu-open', open);
    });
    document.addEventListener('click', function (e) {
      if (e.isTrusted && !menu.contains(e.target)) close(); // ignore the archive stack's auto-clicks
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    menu.querySelectorAll('.menu-links a').forEach(function (a) { a.addEventListener('click', close); });
    function close() { menu.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open'); }
  }

  /* ---- back button: previous page on this site, otherwise home ---- */
  var back = document.querySelector('.back');
  if (back) back.addEventListener('click', function (e) {
    if (document.referrer && document.referrer.indexOf(location.host) !== -1 && history.length > 1) { e.preventDefault(); history.back(); }
  });

  /* ---- scroll progress bar ---- */
  var bar = document.querySelector('.progress span');
  function onScroll() {
    if (!bar) return;
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', h > 0 ? Math.min(1, scrollY / h) : 0);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---- reveal on scroll ---- */
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  /* ---- home cards: arrow button follows the cursor ---- */
  document.querySelectorAll('.card').forEach(function (card) {
    var go = card.querySelector('.go');
    if (!go) return;
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      go.style.left = (e.clientX - r.left) + 'px';
      go.style.top = (e.clientY - r.top) + 'px';
    });
  });

  /* ---- about photo: 3D tilt toward the cursor (smoothed, with moving glare and shadow) ---- */
  document.querySelectorAll('.polaroid').forEach(function (p) {
    var MAX = 8, cur = { x: .5, y: .5, h: 0 }, tgt = { x: .5, y: .5, h: 0 }, raf = 0;
    function frame() {
      var k = .12;
      cur.x += (tgt.x - cur.x) * k; cur.y += (tgt.y - cur.y) * k; cur.h += (tgt.h - cur.h) * k;
      var ry = (cur.x - .5) * 2 * MAX, rx = (.5 - cur.y) * 2 * MAX;
      p.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      p.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      p.style.setProperty('--sc', (1 + .03 * cur.h).toFixed(4));
      p.style.setProperty('--gx', (cur.x * 100).toFixed(1) + '%');
      p.style.setProperty('--gy', (cur.y * 100).toFixed(1) + '%');
      p.style.setProperty('--glare', (cur.h).toFixed(3));
      p.style.setProperty('--shx', (-ry * 1.6).toFixed(1) + 'px');
      p.style.setProperty('--shy', (14 + rx * 1.6 + 16 * cur.h).toFixed(1) + 'px');
      p.style.setProperty('--sha', (.12 + .22 * cur.h).toFixed(3));
      var moving = Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) + Math.abs(tgt.h - cur.h) > .001;
      raf = moving ? requestAnimationFrame(frame) : 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    p.addEventListener('mousemove', function (e) {
      var r = p.getBoundingClientRect();
      tgt.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      tgt.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      tgt.h = 1; kick();
    });
    p.addEventListener('mouseleave', function () { tgt.x = .5; tgt.y = .5; tgt.h = 0; kick(); });
  });

  /* ---- gallery reels: auto-scroll, slow down on hover, drag/flick to move faster ---- */
  document.querySelectorAll('.reel').forEach(function (reel) {
    var track = reel.querySelector('.reel-track'); if (!track) return;
    var dur = parseFloat(getComputedStyle(track).getPropertyValue('--dur')) || 60;
    var loop = 0, base = 0, x = 0, v = 0, hover = false, drag = null, last = 0, visible = true;
    function measure() { loop = (track.scrollWidth + 10) / 2; base = loop / dur; if (!v) v = base; }
    reel.classList.add('js'); measure();
    addEventListener('resize', measure);
    track.querySelectorAll('img').forEach(function (im) { if (!im.complete) im.addEventListener('load', measure); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(reel);
    reel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    reel.addEventListener('pointerleave', function () { hover = false; });
    reel.addEventListener('pointerdown', function (e) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      v = 0;
    });
    addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, now = performance.now();
      if (!drag.moved) {
        if (Math.abs(dx) < 4) return;
        if (e.pointerType !== 'mouse' && Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; } // vertical scroll on touch
        drag.moved = true; reel.classList.add('dragging');
        try { reel.setPointerCapture(e.pointerId); } catch (err) {}
      }
      x -= dx; // content follows the finger
      var dt = Math.max(1, now - drag.t) / 1000;
      v = v * .6 + (-dx / dt) * .4; // flick speed in px/s
      drag.x = e.clientX; drag.t = now;
    });
    function end() { if (!drag) return; drag = null; reel.classList.remove('dragging'); }
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    function frame(t) {
      var dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t;
      if (loop && visible && !document.hidden) {
        if (!drag) {
          var target = hover ? base * .25 : base;
          v += (target - v) * Math.min(1, dt * (Math.abs(v) > base * 1.5 ? 1.8 : 4)); // flicks glide back to cruising speed
          x += v * dt;
        }
        x = ((x % loop) + loop) % loop;
        track.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  /* ---- archives: click a stack to bring the next image to the front ---- */
  document.querySelectorAll('.stack').forEach(function (stack) {
    var paused = false;
    stack.addEventListener('mouseenter', function () { paused = true; });
    stack.addEventListener('mouseleave', function () { paused = false; });
    stack.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stack.click(); } });
    setInterval(function () { if (!paused && !document.hidden) stack.click(); }, 2600);
    stack.addEventListener('click', function () {
      var items = Array.prototype.slice.call(stack.children);
      var top = items[items.length - 1];
      var styles = items.map(function (el) { return el.getAttribute('style'); });
      // shift every element's slot one place: the front one goes to the back
      stack.insertBefore(top, items[0]);
      var now = Array.prototype.slice.call(stack.children);
      now.forEach(function (el, i) { el.setAttribute('style', styles[i]); });
    });
  });

  /* ---- YouTube: load the player only when clicked ---- */
  document.querySelectorAll('.yt').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.id + '?autoplay=1&rel=0';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.title = b.getAttribute('aria-label') || 'YouTube video';
      var holder = document.createElement('div');
      holder.className = 'yt';
      holder.appendChild(f);
      b.replaceWith(holder);
    });
  });

  /* ---- videos: only play while on screen ---- */
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      });
    });
    document.querySelectorAll('video[data-autoplay]').forEach(function (v) { vio.observe(v); });
  }
})();
