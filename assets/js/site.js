/* neerajprabhu.com — small amount of JS for menu, theme, scroll effects. No libraries. */
(function () {
  var root = document.documentElement;

  /* lock the screen-height unit at load, so phone address bars showing/hiding never move the intro text */
  var setSvh = function () { root.style.setProperty('--svh', (innerHeight / 100) + 'px'); };
  setSvh();
  var lastW = innerWidth;
  addEventListener('resize', function () { // phones: only on rotation; desktops: any resize
    if (innerWidth !== lastW || !matchMedia('(pointer: coarse)').matches) { lastW = innerWidth; setSvh(); }
  });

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

  /* ---- page transition: pixel wipe up, in the page background colour ---- */
  function pixelWipe(mode, ms, done) { // mode 'cover' fills the screen bottom-up, 'reveal' clears it bottom-up
    var c = document.createElement('canvas'); c.className = 'pt-canvas' + (mode === 'cover' ? ' blocking' : '');
    var cell = innerWidth < 810 ? 8 : 11, band = .42, glow = .22; // small squares; glow = width of the coloured front
    var cols = Math.ceil(innerWidth / cell), rows = Math.ceil(innerHeight / cell);
    c.width = cols; c.height = rows; // one canvas pixel per square, scaled up crisp
    c.style.imageRendering = 'pixelated';
    var ctx = c.getContext('2d'), img = ctx.createImageData(cols, rows), px = img.data, noise = new Float32Array(cols * rows);
    for (var k = 0; k < noise.length; k++) noise[k] = Math.random();
    function rgb(s) {
      var d = document.createElement('div'); d.style.color = s; document.body.appendChild(d);
      var m = getComputedStyle(d).color.match(/[\d.]+/g); d.remove(); return m ? m.slice(0, 3).map(Number) : [248, 248, 248];
    }
    var bg = rgb(getComputedStyle(root).getPropertyValue('--bg').trim() || '#f8f8f8');
    // gradient along the leading edge: brand pink -> violet -> teal, left to right
    var stops = [[255, 0, 77], [124, 77, 255], [16, 145, 124]];
    var grad = new Uint8ClampedArray(cols * 3);
    for (var x = 0; x < cols; x++) {
      var g = x / Math.max(1, cols - 1) * (stops.length - 1), i0 = Math.min(stops.length - 2, Math.floor(g)), f = g - i0;
      for (var ch = 0; ch < 3; ch++) grad[x * 3 + ch] = stops[i0][ch] + (stops[i0 + 1][ch] - stops[i0][ch]) * f;
    }
    document.body.appendChild(c);
    // smooth start and long soft landing (expo in-out, softened)
    var ease = mode === 'cover'
      ? function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
      : function (x) { return x === 1 ? 1 : 1 - Math.pow(2, -9 * x) * (1 - x * .02); };
    var t0 = performance.now();
    function draw(p) {
      var front = p * (1 + band + glow), o = 0;
      for (var r = 0; r < rows; r++) {
        var fromBottom = (rows - 1 - r) / Math.max(1, rows - 1);
        for (var col = 0; col < cols; col++, o += 4) {
          var d = front - (fromBottom + noise[r * cols + col] * band); // > 0: the wave has passed this square
          // cover: squares appear coloured, then settle into the background
          // reveal: squares turn coloured, then vanish
          var a, m; // a = opacity, m = how much of the gradient colour (0..1)
          if (mode === 'cover') { if (d <= 0) { a = 0; m = 0; } else { a = 1; m = Math.max(0, 1 - d / glow); } }
          else { if (d <= 0) { a = 1; m = 0; } else if (d < glow) { a = 1; m = Math.min(1, d / glow * 1.6); } else { a = 0; m = 0; } }
          px[o] = bg[0] + (grad[col * 3] - bg[0]) * m;
          px[o + 1] = bg[1] + (grad[col * 3 + 1] - bg[1]) * m;
          px[o + 2] = bg[2] + (grad[col * 3 + 2] - bg[2]) * m;
          px[o + 3] = a * 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    (function tick(now) {
      var p = Math.min(1, (now - t0) / ms);
      draw(ease(p));
      if (p < 1) requestAnimationFrame(tick);
      else if (mode === 'reveal') { c.remove(); if (done) done(); }
      else if (done) done();
    })(t0);
    return c;
  }
  if (root.classList.contains('pt-enter')) {
    try { sessionStorage.removeItem('pt'); } catch (e) {}
    pixelWipe('reveal', 1050);
    root.classList.remove('pt-enter');
  }
  addEventListener('pageshow', function (e) { // back button: drop any leftover cover
    if (e.persisted) document.querySelectorAll('.pt-canvas').forEach(function (n) { n.remove(); });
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
    var gone = false, go = function () { if (!gone) { gone = true; location.href = url.href; } };
    pixelWipe('cover', 820, go);
    setTimeout(go, 1200);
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
    var slots = Array.prototype.map.call(stack.children, function (el) { return el.getAttribute('style'); }); // slot i = position i
    stack.addEventListener('mouseenter', function () { paused = true; });
    stack.addEventListener('mouseleave', function () { paused = false; });
    stack.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stack.click(); } });
    stack._paused = function () { return paused; };
    // show every image/video at its own aspect ratio, centred in its slot (no cropping)
    function place(el) {
      var i = Array.prototype.indexOf.call(stack.children, el);
      el.setAttribute('style', slots[i]);
      var w = el.naturalWidth || el.videoWidth || +el.getAttribute('width'), h = el.naturalHeight || el.videoHeight || +el.getAttribute('height');
      if (!w || !h) return;
      var sw = parseFloat(el.style.width), sh = parseFloat(el.style.height), sl = parseFloat(el.style.left), st = parseFloat(el.style.top);
      var box = stack.getBoundingClientRect(), ratio = (w / h) * ((box.height / box.width) || 1); // aspect in % units
      var fw = sw, fh = sw / ratio;
      if (fh > sh) { fh = sh; fw = sh * ratio; }
      el.style.left = (sl + (sw - fw) / 2).toFixed(2) + '%'; el.style.top = (st + (sh - fh) / 2).toFixed(2) + '%';
      el.style.width = fw.toFixed(2) + '%'; el.style.height = fh.toFixed(2) + '%';
    }
    Array.prototype.forEach.call(stack.children, function (el) {
      place(el);
      el.addEventListener(el.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', function () { place(el); });
    });
    stack.addEventListener('click', function () {
      stack.insertBefore(stack.lastElementChild, stack.firstElementChild); // front one goes to the back
      Array.prototype.forEach.call(stack.children, place);
    });
  });

  // auto-shuffle only the experiment that fills most of the screen (like Instagram autoplay)
  var stacks = Array.prototype.slice.call(document.querySelectorAll('.stack'));
  if (stacks.length) setInterval(function () {
    if (document.hidden) return;
    var best = null, bestArea = 0;
    stacks.forEach(function (s) {
      var r = s.getBoundingClientRect();
      var w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
      var h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      if (w * h > bestArea) { bestArea = w * h; best = s; }
    });
    if (best && !best._paused()) best.click();
  }, 2600);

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
