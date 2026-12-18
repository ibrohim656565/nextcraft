/* NextCraft — progressive enhancement. The site is readable without this file. */
(function () {
  'use strict';

  /* ---------- Header border on scroll ---------- */
  var header = document.querySelector('[data-header]');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 24) header.setAttribute('data-scrolled', '');
      else header.removeAttribute('data-scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  if (toggle && nav) {
    var label = toggle.querySelector('[data-nav-toggle-label]');
    var mq = window.matchMedia('(max-width: 900px)');

    var focusables = function () {
      return [toggle].concat(Array.prototype.slice.call(nav.querySelectorAll('a[href], button:not([disabled])')));
    };

    var setOpen = function (open, restoreFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      label.textContent = open ? toggle.dataset.labelClose : toggle.dataset.labelOpen;
      if (open) {
        nav.setAttribute('data-open', '');
        document.body.setAttribute('data-nav-open', '');
        var first = nav.querySelector('a[href]');
        if (first) first.focus();
      } else {
        nav.removeAttribute('data-open');
        document.body.removeAttribute('data-nav-open');
        if (restoreFocus) toggle.focus();
      }
    };

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true', false);
    });

    document.addEventListener('keydown', function (e) {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      if (e.key === 'Escape') {
        setOpen(false, true);
        return;
      }
      // Keep keyboard focus inside the open menu.
      if (e.key === 'Tab') {
        var items = focusables();
        var firstEl = items[0];
        var lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false, false);
    });

    // Click outside the bar and the dropdown closes the menu.
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.header-bar')) setOpen(false, false);
    });

    var onChange = function () {
      if (!mq.matches) setOpen(false, false);
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
  }

  /* ---------- Scroll effects (shared loop) ---------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktop = window.matchMedia('(min-width: 901px)');
  var clamp = function (v, min, max) {
    return Math.min(max, Math.max(min, v));
  };
  var scrollHandlers = [];
  var resizeHandlers = [];
  var ticking = false;
  var runScroll = function () {
    ticking = false;
    scrollHandlers.forEach(function (fn) {
      fn();
    });
  };
  var requestTick = function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(runScroll);
    }
  };
  var runResize = function () {
    resizeHandlers.forEach(function (fn) {
      fn();
    });
    requestTick();
  };
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', runResize);
  [reduceMotion, desktop].forEach(function (mq) {
    if (mq.addEventListener) mq.addEventListener('change', runResize);
    else mq.addListener(runResize);
  });

  /* ---------- Stacking service cards ---------- */
  var stack = document.querySelector('[data-stack]');
  if (stack) {
    var cards = Array.prototype.slice.call(stack.querySelectorAll('[data-stack-card]'));
    var stacking = false;

    var tops = [];
    var setupStack = function () {
      stacking = false;
      if (!desktop.matches) {
        stack.classList.remove('is-stacking');
        return;
      }
      // Measure real sticky offsets, then keep stacking only if every card
      // fits below its offset; otherwise part of a card's text would be hidden.
      stack.classList.add('is-stacking');
      tops = cards.map(function (c) {
        return parseFloat(getComputedStyle(c).top) || 0;
      });
      stacking = cards.every(function (c, i) {
        return c.offsetHeight + tops[i] + 16 <= window.innerHeight;
      });
      if (!stacking) stack.classList.remove('is-stacking');
    };

    // While the next card slides over a stuck card, the stuck card's
    // content fades (--cover goes 0 → 1). No scaling or moving.
    var updateStack = function () {
      if (!stacking || reduceMotion.matches) return;
      for (var i = 0; i < cards.length - 1; i++) {
        var next = cards[i + 1].getBoundingClientRect().top - tops[i + 1];
        var cover = 1 - next / Math.max(1, cards[i].offsetHeight * 0.85);
        cover = Math.min(1, Math.max(0, cover));
        cards[i].style.setProperty('--cover', cover.toFixed(3));
      }
    };
    var clearStack = function () {
      cards.forEach(function (c) { c.style.removeProperty('--cover'); });
    };


    // Entrance: each card shows its content once it comes into view.
    var svcMotion = !reduceMotion.matches && 'IntersectionObserver' in window;
    if (svcMotion) {
      var svcIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add('is-shown');
          svcIO.unobserve(en.target);
        });
      }, { threshold: 0.25 });
      cards.forEach(function (c) { svcIO.observe(c); });
    }
    // The mockup leans a little toward the mouse.
    if (svcMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      cards.forEach(function (c) {
        var tilt = c.querySelector('[data-tilt]');
        if (!tilt) return;
        c.addEventListener('pointermove', function (e) {
          var r = tilt.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          tilt.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
          tilt.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
        });
        c.addEventListener('pointerleave', function () {
          tilt.style.removeProperty('--ry'); tilt.style.removeProperty('--rx');
        });
      });
    }
    setupStack();
    resizeHandlers.push(setupStack);
    resizeHandlers.push(function () { if (!stacking) clearStack(); else updateStack(); });
    scrollHandlers.push(updateStack);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(runResize);
  }

  /* ---------- Horizontal projects carousel ---------- */
  var hs = document.querySelector('[data-hscroll]');
  if (hs) {
    var viewport = hs.querySelector('[data-hscroll-viewport]');
    var track = hs.querySelector('[data-hscroll-track]');
    var hcards = Array.prototype.slice.call(hs.querySelectorAll('[data-hcard]'));
    var pinned = false;
    var distance = 0;

    var setupH = function () {
      pinned = desktop.matches && !reduceMotion.matches;
      hs.classList.toggle('is-pinned', pinned);
      track.style.transform = '';
      hs.style.height = '';
      viewport.scrollLeft = 0;
      if (!pinned) return;
      distance = Math.max(0, track.scrollWidth - viewport.clientWidth);
      hs.style.height = window.innerHeight + distance + 'px';
    };

    var updateH = function () {
      if (!pinned) return;
      var p = distance ? clamp(-hs.getBoundingClientRect().top / distance, 0, 1) : 0;
      track.style.transform = 'translate3d(' + (-p * distance).toFixed(1) + 'px,0,0)';
    };

    // Keyboard: when a link inside an off-screen card gets focus, scroll the
    // page so that card slides into view instead of the hidden viewport jumping.
    hs.addEventListener('focusin', function (e) {
      if (!pinned) return;
      var card = e.target.closest('[data-hcard]');
      if (!card) return;
      // Run after the browser's own focus scrolling, which would fight ours.
      window.requestAnimationFrame(function () {
        viewport.scrollLeft = 0;
        var target = clamp(card.offsetLeft - (viewport.clientWidth - card.offsetWidth) / 2, 0, distance);
        var top = window.scrollY + hs.getBoundingClientRect().top + target;
        window.scrollTo({ top: top, behavior: 'instant' });
        requestTick();
      });
    });

    // Each card plays its entrance (text first, then the picture) once it
    // has slid far enough into view, both when pinned and when swiped.
    var showCards = function () {
      var edge = window.innerWidth * 0.82;
      var vh = window.innerHeight;
      hcards.forEach(function (c) {
        if (c.classList.contains('is-shown')) return;
        var r = c.getBoundingClientRect();
        if (r.left < edge && r.right > 0 && r.top < vh * 0.85 && r.bottom > 0) c.classList.add('is-shown');
      });
    };

    setupH();
    resizeHandlers.push(setupH);
    scrollHandlers.push(updateH);
    scrollHandlers.push(showCards);
    viewport.addEventListener('scroll', showCards, { passive: true });
    showCards();
  }

  /* ---------- Services board: picture parallax + cursor light ---------- */
  var scards = Array.prototype.slice.call(document.querySelectorAll('.scard'));
  if (scards.length && !reduceMotion.matches) {
    var simgs = scards.map(function (c) { return c.querySelector('.scard__media img'); }).filter(Boolean);
    // Each picture drifts a little against the scroll, inside its frame.
    var parallax = function () {
      var vh = window.innerHeight;
      simgs.forEach(function (img) {
        var r = img.parentNode.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var k = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        img.style.setProperty('--py', (k * -5).toFixed(2) + '%');
      });
    };
    scrollHandlers.push(parallax);
    parallax();
    // A soft lime light follows the cursor across the card.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      scards.forEach(function (c) {
        c.addEventListener('pointermove', function (e) {
          var r = c.getBoundingClientRect();
          c.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
          c.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
        });
      });
    }
  }

  /* ---------- Portfolio page: same entrance for project cards ---------- */
  var projects = document.querySelectorAll('.project, .scard');
  if (projects.length && 'IntersectionObserver' in window) {
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-shown'); pio.unobserve(e.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px -15% 0px' }); // ratio thresholds fail on cards taller than the screen
    Array.prototype.forEach.call(projects, function (el) { pio.observe(el); });
  } else {
    Array.prototype.forEach.call(projects, function (el) { el.classList.add('is-shown'); });
  }

  runResize();

  /* ---------- Motion details (skipped for reduced motion) ---------- */
  var motionOK = !reduceMotion.matches && 'IntersectionObserver' in window;

  // Headline words rise one by one out of a mask. Plain-text headings only,
  // and the words stay ordinary inline text for screen readers and copying.
  function splitWords(el) {
    if (!el || el.children.length || el.hasAttribute('data-split')) return;
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach(function (word, i) {
      var outer = document.createElement('span');
      outer.className = 'w';
      var inner = document.createElement('span');
      inner.className = 'w__i';
      inner.style.setProperty('--wi', String(Math.min(i, 14)));
      inner.textContent = word;
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.setAttribute('data-split', '');
  }

  if (motionOK) {
    document.documentElement.classList.add('js-motion');
    var heroTitle = document.querySelector('.hero__title, .page-hero__title');
    if (heroTitle) {
      splitWords(heroTitle);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { heroTitle.classList.add('is-in'); });
      });
    }

    // Link buttons: on hover the label rolls up and a copy rolls in.
    document.querySelectorAll('a.btn').forEach(function (btn) {
      if (btn.children.length) return;
      var label = btn.textContent;
      btn.textContent = '';
      var roll = document.createElement('span');
      roll.className = 'btn__roll';
      var a = document.createElement('span');
      a.textContent = label;
      var b = document.createElement('span');
      b.textContent = label;
      b.setAttribute('aria-hidden', 'true');
      roll.appendChild(a);
      roll.appendChild(b);
      btn.appendChild(roll);
    });
  }

  /* ---------- Pointer details (mouse only) ---------- */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (motionOK && finePointer.matches) {
    // Primary buttons lean toward the cursor a little.
    document.querySelectorAll('.btn--primary, .btn--dark').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.22;
        var y = (e.clientY - r.top - r.height / 2) * 0.3;
        btn.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      });
      btn.addEventListener('pointerleave', function () { btn.style.translate = ''; });
    });

  }

  /* ---------- Hero: 3D city quarter (canvas 2D, no libraries) ----------
     An imaginary, seeded city (not a real map): avenues and side streets,
     a diagonal boulevard, a river, parks with trees, and blocks split into
     lots of different sizes. One district is built in lime. Seen through a
     perspective camera with heavy, soft haze. Like a slow flyover, it turns
     by itself (about 30 fps, paused off screen and in hidden tabs); it is
     decorative and takes no input. Reduced motion: a still picture. */
  (function () {
    var canvas = document.querySelector('[data-city]');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var still = reduceMotion.matches;
    var small = window.matchMedia('(max-width: 860px)').matches;

    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    function between(a, b) { return a + (b - a) * rnd(); }

    var R = small ? 40 : 60;           // half size of the city, in units
    var BG = [241, 243, 236];          // haze colour (matches the hero)
    var PAL = {
      soft: { top: [222, 223, 209], side: [203, 204, 187] },
      lime: { top: [146, 198, 46], side: [106, 156, 22] }
    };
    var GREEN = [{ x: 10, z: 6, r: 10 }, { x: -18, z: -12, r: 7 }, { x: -8, z: 22, r: 6 }, { x: 26, z: -18, r: 7 }, { x: 30, z: 24, r: 6 }, { x: -30, z: 14, r: 6 }, { x: 4, z: -30, r: 6 }]; // lime districts

    /* --- Street network --- */
    function lines() {
      var out = [], p = -R, k = 0;
      while (p < R) {
        var major = k % 3 === 0;
        out.push({ at: p, w: major ? 2 : 0.8 });
        p += between(7, 11); k++;
      }
      out.push({ at: R, w: 1.5 });
      return out;
    }
    var xs = lines(), zs = lines();
    var DIAG = { a: Math.cos(0.62), b: Math.sin(0.62), w: 2.2 };          // boulevard through the centre
    function diagDist(x, z) { return Math.abs(-DIAG.b * x + DIAG.a * z); }
    function riverZ(x) { return -R * 0.62 + Math.sin(x * 0.07) * 5 + Math.sin(x * 0.023) * 4; }
    var RIVER_W = 4.2;

    var plates = [], parks = [], trees = [], boxes = [];

    function lotFree(x0, z0, x1, z1) {
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rad = Math.hypot(x1 - x0, z1 - z0) / 2;
      if (diagDist(cx, cz) < DIAG.w / 2 + rad * 0.9) return false;
      if (Math.abs(cz - riverZ(cx)) < RIVER_W / 2 + 0.8 + rad * 0.7) return false;
      return true;
    }

    function greenAt(x, z) {
      var g = 0;
      GREEN.forEach(function (d) { g = Math.max(g, Math.exp(-Math.pow(Math.hypot(x - d.x, z - d.z) / d.r, 2))); });
      return g;
    }
    var SUN = [-0.5, -0.86];           // direction the light travels on the ground (also used for shading)
    var SHADOW = 0.75;                 // shadow length per unit of height
    // Convex hull (2D, counter-clockwise) of points [x, z, isTop]
    function hull(pts) {
      pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      var cross = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
      var lo = [], up = [], i;
      for (i = 0; i < pts.length; i++) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
      for (i = pts.length - 1; i >= 0; i--) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
      lo.pop(); up.pop();
      return lo.concat(up);
    }
    function addBox(x0, z0, x1, z1, h, lime, y0) {
      y0 = y0 || 0;
      if (x1 - x0 < 0.2 || z1 - z0 < 0.2 || (!y0 && !lotFree(x0, z0, x1, z1))) return null;
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      var box = { x0: x0, z0: z0, x1: x1, z1: z1, h: h, y0: y0, c: lime ? PAL.lime : PAL.soft, lime: lime, cx: cx, cz: cz,
        delay: Math.hypot(cx, cz) * 22 + rnd() * 250 + (y0 ? 1000 : 0) };
      if (!y0) {
        // ground shadow: hull of the footprint and the footprint pushed along the sun (unit height)
        var c4 = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], pts = [];
        c4.forEach(function (c) { pts.push([c[0], c[1], 0]); pts.push([c[0] + SUN[0] * SHADOW, c[1] + SUN[1] * SHADOW, 1]); });
        box.shadow = hull(pts);
      }
      boxes.push(box);
      // Taller blocks get a small rooftop unit (stair or lift housing)
      if (!y0 && h > 1.1 && x1 - x0 > 1 && z1 - z0 > 0.8 && rnd() < 0.55) {
        var w = Math.min(0.8, (x1 - x0) * 0.35), d = Math.min(0.65, (z1 - z0) * 0.5);
        var ux = between(x0 + 0.15, x1 - w - 0.15), uz = between(z0 + 0.15, z1 - d - 0.15);
        var unit = addBox(ux, uz, ux + w, uz + d, 0.3, lime, h);
        if (unit) { unit.scx = cx; unit.scz = cz; }   // sort with its building so it is drawn right after it
      }
      return box;
    }

    // Rows of long apartment blocks, some with a short wing (L shape).
    function rows(x0, z0, x1, z1, limeChance, hMin, hMax) {
      var along = (x1 - x0) >= (z1 - z0);
      var len0 = along ? x0 : z0, len1 = along ? x1 : z1, cr0 = along ? z0 : x0, cr1 = along ? z1 : x1;
      for (var c = cr0 + 0.3; c + 1 < cr1; c += between(2.4, 3.2)) {
        var thick = between(0.85, 1.15), p = len0 + between(0.2, 0.8);
        while (p + 1.5 < len1) {
          var L = Math.min(between(2.5, 6.5), len1 - p - 0.2), lime = rnd() < limeChance, h = between(hMin, hMax);
          if (along) addBox(p, c, p + L, c + thick, h, lime); else addBox(c, p, c + thick, p + L, h, lime);
          if (rnd() < 0.3 && c + thick + 1.6 < cr1) {   // wing
            var wl = between(1.2, 2);
            if (along) addBox(p, c + thick, p + thick, c + thick + wl, h, lime); else addBox(c + thick, p, c + thick + wl, p + thick, h, lime);
          }
          p += L + between(0.6, 1.4);
        }
      }
    }

    // Courtyard block: buildings along the edges, sometimes a tower inside.
    function perimeter(x0, z0, x1, z1) {
      var t = between(0.9, 1.2), h = between(0.8, 1.7);
      var seg = function (a0, b0, a1, b1) { if (rnd() > 0.12) addBox(a0, b0, a1, b1, h * between(0.85, 1.15), rnd() < 0.04); };
      seg(x0, z0, x1, z0 + t); seg(x0, z1 - t, x1, z1);
      seg(x0, z0 + t + 0.5, x0 + t, z1 - t - 0.5); seg(x1 - t, z0 + t + 0.5, x1, z1 - t - 0.5);
      if (rnd() < 0.35) {
        var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, r = between(0.7, 1.1);
        addBox(cx - r, cz - r, cx + r, cz + r, between(2.2, 4.2), rnd() < 0.15);
      }
    }

    // Private houses: a loose grid of small low homes.
    function houses(x0, z0, x1, z1, limeChance) {
      var cell = between(1.0, 1.25);
      for (var x = x0; x + cell <= x1 + 0.01; x += cell) {
        for (var z = z0; z + cell <= z1 + 0.01; z += cell) {
          if (rnd() < 0.16) continue;
          var s = between(0.6, 0.95), ox = x + rnd() * (cell - s), oz = z + rnd() * (cell - s);
          addBox(ox, oz, ox + s * between(0.8, 1.25), oz + s, between(0.2, 0.45), rnd() < limeChance);
        }
      }
    }

    function fillBlock(x0, z0, x1, z1) {
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      var g = greenAt(cx, cz), dist = Math.hypot(cx - 4, cz) / R;
      if (g > 0.25) { rows(x0, z0, x1, z1, 0.45 + g * 0.55, 1.3, 2.8); return; }
      if (dist < 0.3) { rnd() < 0.5 ? perimeter(x0, z0, x1, z1) : rows(x0, z0, x1, z1, 0.03, 0.9, 2.2); return; }
      var r = rnd();
      if (r < 0.1) {   // warehouses / workshops
        addBox(x0 + 0.3, z0 + 0.3, x0 + (x1 - x0) * between(0.45, 0.7), z1 - 0.3, between(0.3, 0.55), false);
        houses(x0 + (x1 - x0) * 0.75, z0, x1, z1, 0.02);
        return;
      }
      if (dist < 0.5 && r < 0.45) { rows(x0, z0, x1, z1, 0.04, 0.7, 1.6); return; }
      houses(x0, z0, x1, z1, 0.015);
    }

    for (var i = 0; i < xs.length - 1; i++) {
      for (var j = 0; j < zs.length - 1; j++) {
        var bx0 = xs[i].at + xs[i].w / 2, bx1 = xs[i + 1].at - xs[i + 1].w / 2;
        var bz0 = zs[j].at + zs[j].w / 2, bz1 = zs[j + 1].at - zs[j + 1].w / 2;
        if (bx1 - bx0 < 1 || bz1 - bz0 < 1) continue;
        var plate = { x0: bx0, z0: bz0, x1: bx1, z1: bz1 };
        plates.push(plate);
        var mx = (bx0 + bx1) / 2, mz = (bz0 + bz1) / 2;
        if (rnd() < 0.07 && Math.hypot(mx, mz) > 8) {   // park with trees
          parks.push(plate);
          var count = Math.round((bx1 - bx0) * (bz1 - bz0) * 0.5);
          for (var tr = 0; tr < count; tr++) {
            var tx = between(bx0 + 0.4, bx1 - 0.4), tz = between(bz0 + 0.4, bz1 - 0.4);
            if (lotFree(tx - 0.3, tz - 0.3, tx + 0.3, tz + 0.3)) trees.push({ x: tx, z: tz, r: between(0.3, 0.55) });
          }
          continue;
        }
        fillBlock(bx0 + 0.25, bz0 + 0.25, bx1 - 0.25, bz1 - 0.25);
      }
    }

    /* --- Camera --- */
    var W = 0, H = 0, dpr = 1, focal = 1, OX = 0, OY = 0;
    var yaw = -0.5, pitch = 0.66;
    var DIST = small ? 100 : 150;
    var LIGHT = SUN;
    var start = 0, lastDraw = 0, running = false, frame = 0, visible = true;

    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      focal = (Math.max(W, H * 1.4) / (small ? 46 : 76)) * DIST; // px per unit at the target, times distance
      OX = W * 0.5; OY = H * 0.62;
      draw(performance.now());
    }

    var colourCache = {};
    function mix(rgb, k, fog) {
      var r = rgb[0] * k, g = rgb[1] * k, b = rgb[2] * k;
      r = Math.round(r + (BG[0] - r) * fog); g = Math.round(g + (BG[1] - g) * fog); b = Math.round(b + (BG[2] - b) * fog);
      var key = (r << 16) | (g << 8) | b;
      return colourCache[key] || (colourCache[key] = 'rgb(' + r + ',' + g + ',' + b + ')');
    }

    function draw(now) {
      var cos = Math.cos(yaw), sin = Math.sin(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
      var camY = DIST * sp, camZ = DIST * cp;
      var t = now - start;
      var nearD = camZ - R * 0.2, farD = camZ + R * 1.15;

      // world (x, y, z) -> screen [sx, sy, depth]
      function P(x, z, y) {
        var xr = x * cos - z * sin, zr = x * sin + z * cos;
        var vy = y - camY, vz = zr - camZ;
        var d = -(vy * sp + vz * cp);
        if (d < 2) d = 2;
        var u = vy * cp - vz * sp;
        return [OX + focal * xr / d, OY - focal * u / d, d];
      }
      function quad(a, b, c, e) {
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(e[0], e[1]); ctx.closePath(); ctx.fill();
      }
      function fogAt(x, z) {
        var xr = x * cos - z * sin, zr = x * sin + z * cos;
        var dd = Math.hypot(xr, camZ - zr);
        var k = Math.min(1, Math.max(0, (dd - nearD) / (farD - nearD)));
        return 0.1 + Math.pow(k, 1.25) * 0.78;
      }
      function rect(q, colour) {
        ctx.fillStyle = colour;
        quad(P(q.x0, q.z0, 0), P(q.x1, q.z0, 0), P(q.x1, q.z1, 0), P(q.x0, q.z1, 0));
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Ground (streets colour), then block plates and parks on top
      rect({ x0: -R - 4, z0: -R - 4, x1: R + 4, z1: R + 4 }, mix([247, 248, 243], 1, 0.2));
      for (var p = 0; p < plates.length; p++) {
        var pl = plates[p], fp = fogAt((pl.x0 + pl.x1) / 2, (pl.z0 + pl.z1) / 2);
        rect(pl, mix(parks.indexOf(pl) >= 0 ? [212, 222, 194] : [229, 230, 219], 1, fp));
      }

      // Boulevard and river cut across the blocks
      var L = R * 1.5;
      ctx.fillStyle = mix([247, 248, 243], 1, 0.1);
      var dw = DIAG.w / 2;
      quad(P(-L * DIAG.a + DIAG.b * dw, -L * DIAG.b - DIAG.a * dw, 0), P(L * DIAG.a + DIAG.b * dw, L * DIAG.b - DIAG.a * dw, 0),
           P(L * DIAG.a - DIAG.b * dw, L * DIAG.b + DIAG.a * dw, 0), P(-L * DIAG.a - DIAG.b * dw, -L * DIAG.b + DIAG.a * dw, 0));
      ctx.beginPath();
      var steps = 40, rx, pt;
      for (var s = 0; s <= steps; s++) { rx = -R - 4 + (2 * R + 8) * s / steps; pt = P(rx, riverZ(rx) - RIVER_W / 2, 0); s ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1]); }
      for (s = steps; s >= 0; s--) { rx = -R - 4 + (2 * R + 8) * s / steps; pt = P(rx, riverZ(rx) + RIVER_W / 2, 0); ctx.lineTo(pt[0], pt[1]); }
      ctx.closePath();
      ctx.fillStyle = mix([206, 219, 218], 1, fogAt(0, riverZ(0)) * 0.8);
      ctx.fill();

      // Buildings and trees, far to near
      var list = [];
      for (var b = 0; b < boxes.length; b++) {
        var q = boxes[b];
        var g = still ? 1 : Math.min(1, Math.max(0, (t - q.delay) / 900));
        if (g <= 0) continue;
        var scx = q.y0 ? q.scx : q.cx, scz = q.y0 ? q.scz : q.cz;
        var xr = scx * cos - scz * sin, zr = scx * sin + scz * cos;
        list.push({ q: q, h: q.h * (1 - Math.pow(1 - g, 3)), dist: xr * xr + (camZ - zr) * (camZ - zr) - (q.y0 ? 0.001 : 0), xr: xr, zr: zr });
      }
      for (var tr = 0; tr < trees.length; tr++) {
        var tt = trees[tr];
        var txr = tt.x * cos - tt.z * sin, tzr = tt.x * sin + tt.z * cos;
        list.push({ tree: tt, dist: txr * txr + (camZ - tzr) * (camZ - tzr) });
      }
      list.sort(function (a, c) { return c.dist - a.dist; });

      // Soft ground shadows (sun fixed in the world, so they turn with the city)
      for (var sh = 0; sh < list.length; sh++) {
        var sq = list[sh].q;
        if (!sq || !sq.shadow) continue;
        var sc = P(sq.cx, sq.cz, 0);
        if (sc[0] < (small ? -80 : W * 0.06) || sc[0] > W + 80 || sc[1] < -80 || sc[1] > H + 80) continue;
        var sf = fogAt(sq.cx, sq.cz);
        ctx.fillStyle = 'rgba(60,66,40,' + (0.16 * (1 - sf)).toFixed(3) + ')';
        ctx.beginPath();
        for (var hp = 0; hp < sq.shadow.length; hp++) {
          var hv = sq.shadow[hp], hh = hv[2] ? list[sh].h : 0;
          var sp2 = P(hv[0] + (hv[2] ? SUN[0] * SHADOW * (hh - 1) : 0), hv[1] + (hv[2] ? SUN[1] * SHADOW * (hh - 1) : 0), 0);
          hp ? ctx.lineTo(sp2[0], sp2[1]) : ctx.moveTo(sp2[0], sp2[1]);
        }
        ctx.closePath(); ctx.fill();
      }

      var NORMALS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var n = 0; n < list.length; n++) {
        var it = list[n];
        if (it.tree) {
          var tp = P(it.tree.x, it.tree.z, it.tree.r * 1.4);
          var rad = focal * it.tree.r / tp[2];
          if (tp[0] < -rad || tp[0] > W + rad || tp[1] < -rad || tp[1] > H + rad) continue;
          ctx.fillStyle = mix([168, 194, 128], 1, fogAt(it.tree.x, it.tree.z));
          ctx.beginPath(); ctx.arc(tp[0], tp[1], rad, 0, 6.2832); ctx.fill();
          continue;
        }
        var k = it.q, y0 = k.y0, h = y0 + it.h, fog = fogAt(k.cx, k.cz) * (k.lime ? 0.6 : 1);
        var top = [P(k.x0, k.z0, h), P(k.x1, k.z0, h), P(k.x1, k.z1, h), P(k.x0, k.z1, h)];
        var c0 = top[2];
        if (c0[0] < (small ? -60 : W * 0.08) || c0[0] > W + 60 || c0[1] < -80 || c0[1] > H + 120) continue;   // off screen or under the left fade
        var base = [P(k.x0, k.z0, y0), P(k.x1, k.z0, y0), P(k.x1, k.z1, y0), P(k.x0, k.z1, y0)];
        // corners per face (indices into base/top), outward normal in world space
        var FACES = [[1, 2], [3, 0], [2, 3], [0, 1]];
        for (var f = 0; f < 4; f++) {
          var nx = NORMALS[f][0], nz = NORMALS[f][1];
          var nxr = nx * cos - nz * sin, nzr = nx * sin + nz * cos;
          var fx = f === 0 ? k.x1 : f === 1 ? k.x0 : k.cx, fz = f === 2 ? k.z1 : f === 3 ? k.z0 : k.cz;
          var fxr = fx * cos - fz * sin, fzr = fx * sin + fz * cos;
          if (nxr * (0 - fxr) + nzr * (camZ - fzr) <= 0) continue;   // faces away from the camera
          var lit = -(nx * LIGHT[0] + nz * LIGHT[1]);
          ctx.fillStyle = mix(k.c.side, (k.lime ? 0.86 : 0.9) + lit * 0.1, fog);
          var e = FACES[f];
          quad(base[e[0]], base[e[1]], top[e[1]], top[e[0]]);
          // Floor lines on taller blocks, only when the face is big enough on screen
          if (!y0 && it.h > 0.9 && base[e[0]][1] - top[e[0]][1] > 20) {
            ctx.strokeStyle = 'rgba(17,18,15,' + (0.05 * (1 - fog)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (var fl = 0.32; fl < it.h - 0.15; fl += 0.32) {
              var t0 = fl / it.h;
              var a0 = base[e[0]], a1 = top[e[0]], b0 = base[e[1]], b1 = top[e[1]];
              ctx.moveTo(a0[0] + (a1[0] - a0[0]) * t0, a0[1] + (a1[1] - a0[1]) * t0);
              ctx.lineTo(b0[0] + (b1[0] - b0[0]) * t0, b0[1] + (b1[1] - b0[1]) * t0);
            }
            ctx.stroke();
          }
        }
        ctx.fillStyle = mix(k.c.top, 1, fog);
        quad(top[0], top[1], top[2], top[3]);
      }
    }

    var AUTO = 0.03; // radians per second
    function loop(now) {
      frame = 0;
      if (now - lastDraw >= 32 || now - start < growEnd) {   // ~30 fps is enough for a slow turn
        var dt = lastDraw ? Math.min(0.1, (now - lastDraw) / 1000) : 0;
        if (!still) yaw += AUTO * dt;
        draw(now);
        lastDraw = now;
      }
      if (running && visible && !still) frame = requestAnimationFrame(loop);
    }
    function kick() { if (!frame && running && visible) { lastDraw = 0; frame = requestAnimationFrame(loop); } }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; if (visible) kick(); }).observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) kick(); });
    window.addEventListener('resize', resize);
    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', function (e) { still = e.matches; draw(performance.now()); kick(); });
    }

    var growEnd = 0;
    boxes.forEach(function (q) { growEnd = Math.max(growEnd, q.delay + 950); });
    start = performance.now();
    running = true;
    resize();
    kick();
  })();

  /* ---------- Gentle reveal on scroll ----------
     Blocks rise and fade in once when they first enter the screen. Groups
     (cards, steps, contacts) appear one after another. Skipped entirely for
     reduced motion or old browsers, so content is never left hidden. */
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    var single = '.pic, .section-head, .home-about__intro, .home-about__body .prose, .home-contact__info, .contact-form-wrap, .page-hero__lead, .notice, .faq, .local, .split__body';
    var groups = ['.home-about__grid', '.steps', '.principles', '.why', '.project-grid', '.clist', '.footer__top'];
    var targets = [];
    var wordTargets = [];
    document.querySelectorAll(single).forEach(function (el) {
      targets.push(el);
    });
    groups.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (group) {
        Array.prototype.forEach.call(group.children, function (child, i) {
          child.style.setProperty('--rd', String(Math.min(i, 6)));
          targets.push(child);
        });
      });
    });

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }
    );
    // Section headings get the same word-by-word rise when scrolled to.
    document.querySelectorAll('.section-title, .home-about__title, .home-contact__title, .cta__title').forEach(function (h) {
      splitWords(h);
      if (h.hasAttribute('data-split')) wordTargets.push(h);
    });
    // The footer word starts pushed down (clipped), so watch its row instead.
    var giant = document.querySelector('.footer__giant');
    if (giant) {
      var gio = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        giant.classList.add('is-in');
        gio.disconnect();
      }, { threshold: 0.5 });
      gio.observe(giant.parentNode);
    }
    wordTargets.forEach(function (el) { io.observe(el); });

    targets.forEach(function (el) {
      el.setAttribute('data-reveal', '');
      io.observe(el);
    });
  }

  /* ---------- FAQ: smooth open / close ----------
     <details> still works natively without JS; here the answer slides
     open and closed instead of jumping. Interruptible mid-animation. */
  document.querySelectorAll('.faq__item').forEach(function (item) {
    var summary = item.querySelector('summary');
    var panel = item.querySelector('.faq__a');
    if (!summary || !panel || !panel.animate) return;
    var anim = null;

    summary.addEventListener('click', function (e) {
      if (reduceMotion.matches) return; // native instant toggle
      e.preventDefault();
      var opening = !item.open || item.classList.contains('is-closing');
      // A closed <details> can still report its full height, so start from 0.
      var from = item.open ? panel.offsetHeight : 0;
      if (anim) anim.cancel();

      if (opening) {
        item.classList.remove('is-closing');
        item.open = true;
        var to = panel.scrollHeight;
        anim = panel.animate(
          [{ height: from + 'px', opacity: from ? 1 : 0 }, { height: to + 'px', opacity: 1 }],
          { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
        );
      } else {
        item.classList.add('is-closing');
        anim = panel.animate(
          [{ height: from + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
          { duration: 300, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
        );
      }
      anim.onfinish = function () {
        if (item.classList.contains('is-closing')) {
          item.open = false;
          item.classList.remove('is-closing');
        }
        anim = null;
      };
    });
  });

  /* ---------- Portfolio filters ---------- */
  var filters = document.querySelector('[data-filters]');
  if (filters) {
    var buttons = filters.querySelectorAll('[data-filter]');
    var projects = document.querySelectorAll('[data-type]');
    var status = document.querySelector('[data-filter-status]');
    filters.hidden = false;

    filters.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-filter]');
      if (!btn) return;
      var value = btn.dataset.filter;
      var shown = 0;
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      projects.forEach(function (p) {
        var match = value === 'all' || p.dataset.type === value;
        p.hidden = !match;
        if (match) shown++;
      });
      if (status) status.textContent = btn.textContent.trim() + ': ' + shown;
    });
  }

  /* ---------- Contact form ---------- */
  var form = document.querySelector('[data-contact-form]');
  var textEl = document.getElementById('form-text');
  if (form && textEl) {
    var T = JSON.parse(textEl.textContent);
    var summary = form.querySelector('[data-form-summary]');
    var result = form.querySelector('[data-form-result]');

    // "Обсудить" on the Services page links here with ?service=<id>:
    // preselect that service so the visitor doesn't have to pick it again.
    try {
      var wanted = new URLSearchParams(window.location.search).get('service');
      var opt = wanted && form.querySelector('#f-service option[data-id="' + wanted.replace(/[^a-z0-9-]/gi, '') + '"]');
      if (opt) opt.selected = true;
    } catch (err) { /* old browser: leave the default */ }
    var submit = form.querySelector('[data-submit]');
    var email = (form.dataset.email || '').trim();

    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var PHONE_RE = /^\+?[\d\s()-]{7,20}$/;
    var TG_RE = /^@?[A-Za-z][A-Za-z0-9_]{4,31}$/;

    var fieldOf = function (input) {
      return input.closest('.field');
    };

    var setError = function (input, message) {
      var field = fieldOf(input);
      var err = document.getElementById(input.id + '-error');
      if (message) {
        field.setAttribute('data-invalid', '');
        input.setAttribute('aria-invalid', 'true');
        err.textContent = message;
        err.hidden = false;
      } else {
        field.removeAttribute('data-invalid');
        input.removeAttribute('aria-invalid');
        err.textContent = '';
        err.hidden = true;
      }
    };

    var validators = {
      name: function (v) {
        return v.trim().length >= 2 ? '' : T.errors.name;
      },
      contact: function (v) {
        v = v.trim();
        if (!v) return T.errors.contact;
        var digits = v.replace(/\D/g, '');
        if (EMAIL_RE.test(v) || TG_RE.test(v) || (PHONE_RE.test(v) && digits.length >= 7)) return '';
        return T.errors.contactFormat;
      },
      message: function (v) {
        return v.trim().length >= 10 ? '' : T.errors.message;
      },
      consent: function (_, input) {
        return input.checked ? '' : T.errors.consent;
      },
    };

    var validateInput = function (input) {
      var fn = validators[input.name];
      if (!fn) return true;
      var msg = fn(input.value, input);
      setError(input, msg);
      return !msg;
    };

    // Validate a field after the person leaves it, then live while they fix it.
    Object.keys(validators).forEach(function (name) {
      var input = form.elements[name];
      input.addEventListener('blur', function () {
        if (input.value || input.type === 'checkbox') input.dataset.touched = '1';
        if (input.dataset.touched) validateInput(input);
      });
      input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', function () {
        if (input.dataset.touched || fieldOf(input).hasAttribute('data-invalid')) validateInput(input);
      });
    });

    var el = function (tag, attrs, text) {
      var node = document.createElement(tag);
      Object.keys(attrs || {}).forEach(function (k) {
        node.setAttribute(k, attrs[k]);
      });
      if (text) node.textContent = text;
      return node;
    };

    var showResult = function (kind, data, extra) {
      result.innerHTML = '';
      result.dataset.kind = kind;
      result.appendChild(el('h3', {}, data.title));
      result.appendChild(el('p', {}, data.text));
      if (extra) result.appendChild(extra);
      result.hidden = false;
      result.focus();
    };

    var composeText = function (data) {
      var lines = [data.name, data.contact];
      if (data.service) lines.push(data.service);
      lines.push('', data.message);
      return lines.join('\n');
    };

    var offlineActions = function (data) {
      var wrap = el('div', {});
      var actions = el('div', { class: 'form__result-actions' });
      var status = el('p', { class: 'form__copy-status', 'aria-live': 'polite' });
      var copyBtn = el('button', { type: 'button', class: 'btn btn--primary' }, T.offline.copy);
      var text = composeText(data);

      copyBtn.addEventListener('click', function () {
        var done = function () {
          status.textContent = T.offline.copied;
        };
        var fail = function () {
          status.textContent = T.offline.copyFailed;
        };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fail);
        else {
          try {
            var ta = el('textarea', { readonly: '', style: 'position:fixed;opacity:0' });
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy') ? done() : fail();
            ta.remove();
          } catch (err) {
            fail();
          }
        }
      });
      actions.appendChild(copyBtn);

      if (email) {
        var subject = encodeURIComponent('NextCraft: ' + (data.service || data.name));
        var mail = el('a', { class: 'btn btn--ghost', href: 'mailto:' + email + '?subject=' + subject + '&body=' + encodeURIComponent(text) }, T.offline.mail);
        actions.appendChild(mail);
      }
      wrap.appendChild(actions);
      wrap.appendChild(status);
      return wrap;
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      result.hidden = true;

      var inputs = Object.keys(validators).map(function (n) {
        return form.elements[n];
      });
      var invalid = inputs.filter(function (input) {
        input.dataset.touched = '1';
        return !validateInput(input);
      });

      if (invalid.length) {
        summary.textContent = T.errors.summary;
        summary.hidden = false;
        invalid[0].focus();
        return;
      }
      summary.hidden = true;

      // Honeypot filled → silently stop (likely a bot).
      if (form.elements.company && form.elements.company.value) return;

      var data = {
        name: form.elements.name.value.trim(),
        contact: form.elements.contact.value.trim(),
        service: form.elements.service.value,
        message: form.elements.message.value.trim(),
        page: location.pathname,
        locale: form.dataset.locale,
      };

      // No backend configured: be honest — nothing was sent.
      var endpoint = (form.dataset.endpoint || '').trim();
      if (!endpoint) {
        showResult('offline', T.offline, offlineActions(data));
        return;
      }

      submit.disabled = true;
      submit.setAttribute('aria-busy', 'true');
      submit.textContent = T.sending;
      var controller = 'AbortController' in window ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (controller) controller.abort();
      }, 15000);

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        signal: controller ? controller.signal : undefined,
      })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          form.reset();
          inputs.forEach(function (i) {
            delete i.dataset.touched;
          });
          showResult('success', T.success);
        })
        .catch(function () {
          showResult('error', T.failure);
        })
        .finally(function () {
          clearTimeout(timer);
          submit.disabled = false;
          submit.removeAttribute('aria-busy');
          submit.textContent = T.submit;
        });
    });
  }
})();
