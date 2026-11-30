// Portfolio interactions: ambient signal-ripple canvas, theme toggle,
// contact shortcut menu, terminal tree, 3D coverflow stage + metallic slider,
// depth-of-field case study modal with blur-to-sharp scroll reveal,
// diagram inspector, toolkit filter, and contact form. No dependencies.
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 3D Retro Workstation Onload Intro ---------- */
  (function () {
    var loader = document.getElementById('intro-loader');
    var skipBtn = document.getElementById('intro-skip');
    if (!loader || reducedMotion) {
      root.setAttribute('data-intro', 'off');
      return;
    }
    var finished = false;
    function finishIntro() {
      if (finished) return;
      finished = true;
      if (window.__intro3dSkip) {
        window.__intro3dSkip();
        return;
      }
      root.setAttribute('data-intro', 'done');
      setTimeout(function () { root.setAttribute('data-intro', 'off'); }, 420);
    }
    // Fallback only if 3D WebGL fails to initialize within 900ms
    setTimeout(function () {
      if (!window.__intro3dActive && !finished) root.setAttribute('data-intro-fallback', 'on');
    }, 900);
    var timer = setTimeout(function () {
      if (!window.__intro3dActive) finishIntro();
    }, 2600);
    if (skipBtn) skipBtn.addEventListener('click', function (e) { e.stopPropagation(); clearTimeout(timer); finishIntro(); });
    loader.addEventListener('click', function () { clearTimeout(timer); finishIntro(); });
    document.addEventListener('keydown', function onIntroKey(e) {
      if (finished || root.getAttribute('data-intro') !== 'on') {
        document.removeEventListener('keydown', onIntroKey);
        return;
      }
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        clearTimeout(timer);
        finishIntro();
      }
    });
  })();

  /* ---------- Brand logo: fountain pen writes the signature ---------- */
  // After the intro, a clip rect reveals the signature logo left to right while
  // the pen's nib rides the leading edge with a natural up-and-down writing bob.
  (function () {
    var svg = document.querySelector('.brand-logo');
    var text = svg && svg.querySelector('.sig-text');
    var reveal = svg && svg.querySelector('.sig-reveal');
    var pen = svg && svg.querySelector('.sig-pen');
    if (!svg || !text || !reveal || !text.getBBox) return;

    var box = null;
    // Measure the lettering (the logo's viewBox is already exact, so don't change it)
    function fit() {
      try { box = text.getBBox(); } catch (e) { box = null; }
    }
    // The signature is outlined vector art (#logo-signature), so no font to wait for
    var fontReady = Promise.resolve();

    if (reducedMotion || !pen) { fontReady.then(fit); return; }
    reveal.setAttribute('width', '0'); // hidden until signed

    function run() {
      fit();
      if (!box) { reveal.setAttribute('width', '520'); return; }
      var x0 = box.x - 4, x1 = box.x + box.width + 6;
      var top = box.y + box.height * 0.22, bottom = box.y + box.height * 0.78;
      var D = 2300, start = performance.now();
      function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
      function frame(now) {
        var t = Math.min(1, (now - start) / D);
        var e = ease(t);
        var x = x0 + (x1 - x0) * e;
        reveal.setAttribute('x', (x0 - 40).toFixed(1));
        reveal.setAttribute('width', (x - x0 + 40).toFixed(1));
        // Bob between x-height and baseline ~11 times across the name, like letters being formed
        var bob = 0.5 + 0.5 * Math.sin(e * Math.PI * 22);
        var y = top + (bottom - top) * bob;
        var wobble = Math.sin(now / 80) * 2;
        pen.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + wobble.toFixed(1) + ')');
        pen.style.opacity = String(Math.min(1, t * 8));
        if (t < 1) { requestAnimationFrame(frame); return; }
        // Lift away and fade
        var liftStart = performance.now();
        (function lift(n) {
          var u = Math.min(1, (n - liftStart) / 500), le = ease(u);
          pen.setAttribute('transform', 'translate(' + (x + 30 * le).toFixed(1) + ' ' + (y - 34 * le).toFixed(1) + ') rotate(' + (8 * le).toFixed(1) + ')');
          pen.style.opacity = String(1 - le);
          if (u < 1) requestAnimationFrame(lift);
          else { reveal.setAttribute('x', '-40'); reveal.setAttribute('width', '9999'); }
        })(liftStart);
      }
      requestAnimationFrame(frame);
    }

    function startWhenReady() { fontReady.then(function () { setTimeout(run, 150); }); }
    if (root.getAttribute('data-intro') === 'on') {
      var mo = new MutationObserver(function () {
        if (root.getAttribute('data-intro') !== 'on') { mo.disconnect(); startWhenReady(); }
      });
      mo.observe(root, { attributes: true, attributeFilter: ['data-intro'] });
    } else {
      startWhenReady();
    }
  })();

  /* ---------- Theme toggle ---------- */
  var themeBtn = document.getElementById('theme-toggle');
  function currentTheme() {
    return root.getAttribute('data-theme') || 'dark';
  }
  function labelThemeButton() {
    if (themeBtn) themeBtn.setAttribute('aria-label', currentTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  if (themeBtn) {
    labelThemeButton();
    themeBtn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      labelThemeButton();
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ---------- Ambient Signal-Ripple Canvas ---------- */
  (function () {
    var canvas = document.getElementById('ambient-canvas');
    if (!canvas || reducedMotion) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var particles = [];
    var ripples = [];
    var colors = ['69, 211, 160', '242, 180, 78', '154, 159, 255'];

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    for (var i = 0; i < 18; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1.5 + Math.random() * 1.5,
        c: colors[i % colors.length]
      });
    }

    document.addEventListener('click', function (e) {
      ripples.push({ x: e.clientX, y: e.clientY, r: 4, max: 140, a: 0.38, c: colors[Math.floor(Math.random() * colors.length)] });
    });

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = w; else if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; else if (p.y > h) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.c + ', 0.25)';
        ctx.fill();
      }
      for (var j = ripples.length - 1; j >= 0; j--) {
        var rp = ripples[j];
        rp.r += 2.6;
        rp.a *= 0.96;
        if (rp.r >= rp.max || rp.a < 0.02) { ripples.splice(j, 1); continue; }
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + rp.c + ', ' + rp.a.toFixed(3) + ')';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ---------- Tactile Contact Menu + Keyboard Shortcuts ---------- */
  var cmBtn = document.getElementById('contact-menu-btn');
  var cmMenu = document.getElementById('contact-menu');
  var cmCloseTimer = null;
  function cmItems() { return Array.prototype.slice.call(cmMenu.querySelectorAll('.cm-item')); }
  // Animated open/close: unhide, then add .is-open next frame; reverse on close
  function setContactMenu(open, focusFirst) {
    if (!cmBtn || !cmMenu) return;
    clearTimeout(cmCloseTimer);
    cmBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      cmMenu.hidden = false;
      requestAnimationFrame(function () {
        cmMenu.classList.add('is-open');
        if (focusFirst) { var first = cmItems()[0]; if (first) first.focus(); }
      });
    } else {
      cmMenu.classList.remove('is-open');
      cmCloseTimer = setTimeout(function () { cmMenu.hidden = true; }, reducedMotion ? 0 : 200);
    }
  }
  if (cmBtn && cmMenu) {
    cmBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      // detail === 0 means keyboard activation: move focus into the menu
      setContactMenu(cmBtn.getAttribute('aria-expanded') !== 'true', e.detail === 0);
    });
    document.addEventListener('click', function (e) {
      if (!cmMenu.hidden && !cmMenu.contains(e.target) && !cmBtn.contains(e.target)) setContactMenu(false);
    });
    cmMenu.addEventListener('click', function (e) {
      // Keep the menu open briefly so the "Copied" confirmation is visible
      var copyBtn = e.target.closest('.copy-email-btn');
      if (copyBtn) {
        copyBtn.classList.add('is-copied');
        setTimeout(function () { copyBtn.classList.remove('is-copied'); setContactMenu(false); }, 1100);
        return;
      }
      if (e.target.closest('.cm-item')) setContactMenu(false);
    });
    // Arrow-key navigation inside the menu
    cmMenu.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      var items = cmItems();
      var idx = items.indexOf(document.activeElement);
      var next = e.key === 'ArrowDown' ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length;
      items[next].focus();
    });
  }

  /* ---------- Mobile Menu ---------- */
  var menuBtn = document.getElementById('menu-toggle');
  var nav = document.getElementById('site-nav');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  /* ---------- Header Border + Reading Progress ---------- */
  var progressBar = document.getElementById('read-progress-bar');
  function onScroll() {
    var y = window.scrollY;
    root.classList.toggle('scrolled', y > 8);
    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
      progressBar.style.width = pct.toFixed(1) + '%';
    }
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Interactive ~/experience Terminal Tree ---------- */
  document.querySelectorAll('.tree-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      var kids = btn.parentElement.querySelector('.tree-children');
      if (kids) kids.hidden = open;
    });
  });

  /* ---------- Active Nav Spy + Scroll Blur-to-Sharp Reveal ---------- */
  var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + entry.target.id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { spy.observe(s); });

    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });

    document.querySelectorAll('.principles li, .tl-item, .core-card, .eco-group').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('pv-reveal');
      revealObs.observe(el);
    });
  }

  /* ---------- 3D Coverflow Stage & Tactile Metallic Slider (Work only) ---------- */
  var cfWrap = document.getElementById('coverflow-wrap');
  var cfStage = document.getElementById('coverflow-stage');
  var cfCards = Array.prototype.slice.call(document.querySelectorAll('.cf-card'));
  var cfTicks = Array.prototype.slice.call(document.querySelectorAll('.cf-tick'));
  var cfThumb = document.getElementById('cf-thumb');
  var cfSlider = document.getElementById('cf-slider');
  var activeIdx = 0;

  function renderCoverflow(idx, dragging) {
    var clamped = Math.max(0, Math.min(cfCards.length - 1, idx));
    if (!dragging) activeIdx = clamped;
    var mobile = window.innerWidth <= 720;
    var stepX = mobile ? 260 : 350;

    cfCards.forEach(function (card, i) {
      var diff = i - clamped;
      var abs = Math.abs(diff);
      var tx = diff * stepX;
      var tz = -abs * (mobile ? 80 : 110);
      var ry = diff === 0 ? 0 : Math.max(-28, Math.min(28, -diff * 22));
      var blur = abs < 0.05 ? 0 : Math.min(3.5, abs * 1.8);
      var op = abs > 2.2 ? 0 : Math.max(0.45, 1 - abs * 0.28);

      card.classList.toggle('is-dragging', !!dragging);
      if (!dragging && abs < 0.01) {
        card.style.transform = 'none';
        card.style.willChange = 'auto';
      } else {
        card.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, 0, ' + tz.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg)';
        card.style.willChange = 'transform, filter, opacity';
      }
      card.style.filter = blur ? 'blur(' + blur.toFixed(2) + 'px)' : 'none';
      card.style.opacity = op.toFixed(2);
      card.style.zIndex = String(10 - Math.round(abs));
      card.classList.toggle('is-center', abs < 0.35);
    });

    var nearest = Math.round(clamped);
    cfTicks.forEach(function (t, i) { t.classList.toggle('is-active', i === nearest); });
    if (cfThumb) {
      cfThumb.classList.toggle('is-dragging', !!dragging);
      var w = cfTicks[0] ? cfTicks[0].getBoundingClientRect().width || 52 : 52;
      cfThumb.style.transform = 'translateX(' + (clamped * w).toFixed(1) + 'px)';
    }
    if (cfSlider) cfSlider.setAttribute('aria-valuenow', String(nearest));
    if (cfWrap && cfCards[nearest]) {
      var activeCase = cfCards[nearest].getAttribute('data-case');
      if (activeCase) cfWrap.setAttribute('data-active-case', activeCase);
    }
  }

  if (cfWrap && cfCards.length) {
    cfWrap.hidden = false;
    renderCoverflow(0, false);
    window.addEventListener('resize', function () { renderCoverflow(activeIdx, false); }, { passive: true });

    // Scroll focus: zoom the showcase in as it nears mid-screen, out as it leaves.
    // Writes --focus (0..1); CSS turns it into scale, opacity and a spotlight.
    if (!reducedMotion) {
      var focusTicking = false;
      var updateFocus = function () {
        focusTicking = false;
        var r = cfWrap.getBoundingClientRect();
        var vh = window.innerHeight || 1;
        var dist = Math.abs((r.top + r.height / 2) - vh / 2);
        var t = Math.max(0, Math.min(1, 1 - dist / (vh * 0.62)));
        var eased = t * t * (3 - 2 * t); // smoothstep
        cfWrap.style.setProperty('--focus', eased.toFixed(3));
      };
      var requestFocus = function () {
        if (!focusTicking) { focusTicking = true; requestAnimationFrame(updateFocus); }
      };
      window.addEventListener('scroll', requestFocus, { passive: true });
      window.addEventListener('resize', requestFocus, { passive: true });
      updateFocus();
    }

    var didDrag = false;

    cfCards.forEach(function (card, i) {
      var body = card.querySelector('.cf-card-body');
      card.addEventListener('mousemove', function (e) {
        if (i !== activeIdx || !body) return;
        var rect = body.getBoundingClientRect();
        body.style.setProperty('--gx', ((e.clientX - rect.left) / rect.width * 100).toFixed(1) + '%');
        body.style.setProperty('--gy', ((e.clientY - rect.top) / rect.height * 100).toFixed(1) + '%');
      });
      card.addEventListener('click', function (e) {
        if (didDrag) { e.preventDefault(); return; }
        if (i !== activeIdx) {
          e.preventDefault();
          renderCoverflow(i, false);
          return;
        }
        var caseId = card.getAttribute('data-case');
        if (caseId) openCaseModal(caseId);
      });
    });

    cfTicks.forEach(function (t) {
      t.addEventListener('click', function () {
        if (!didDrag) renderCoverflow(parseInt(t.getAttribute('data-goto'), 10), false);
      });
    });
    var prevBtn = document.getElementById('cf-prev');
    var nextBtn = document.getElementById('cf-next');
    if (prevBtn) prevBtn.addEventListener('click', function () { renderCoverflow(activeIdx - 1, false); });
    if (nextBtn) nextBtn.addEventListener('click', function () { renderCoverflow(activeIdx + 1, false); });

    if (cfStage) {
      var startX = null;
      var liveIdx = 0;
      cfStage.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        if (!e.target.closest('button, a')) e.preventDefault();
        startX = e.clientX;
        liveIdx = activeIdx;
        didDrag = false;
      });
      window.addEventListener('pointermove', function (e) {
        if (startX === null) return;
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 6) didDrag = true;
        var stepX = window.innerWidth <= 720 ? 220 : 300;
        liveIdx = Math.max(0, Math.min(cfCards.length - 1, activeIdx - (dx / stepX)));
        renderCoverflow(liveIdx, true);
      });
      function finishStageDrag() {
        if (startX === null) return;
        startX = null;
        if (didDrag) {
          renderCoverflow(Math.round(liveIdx), false);
          setTimeout(function () { didDrag = false; }, 50);
        }
      }
      window.addEventListener('pointerup', finishStageDrag);
      window.addEventListener('pointercancel', finishStageDrag);

      // Horizontal trackpad / mouse-pad two-finger swipe (leaves vertical page scroll intact)
      var cfWheelSnap = null;
      cfStage.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 1) return;
        e.preventDefault();
        activeIdx = Math.max(0, Math.min(cfCards.length - 1, activeIdx + e.deltaX * 0.0045));
        renderCoverflow(activeIdx, true);
        clearTimeout(cfWheelSnap);
        cfWheelSnap = setTimeout(function () { renderCoverflow(Math.round(activeIdx), false); }, 140);
      }, { passive: false });

      cfStage.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); renderCoverflow(activeIdx + 1, false); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); renderCoverflow(activeIdx - 1, false); }
        else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          var id = cfCards[activeIdx].getAttribute('data-case');
          if (id) openCaseModal(id);
        }
      });
    }

    if (cfSlider) {
      var sliderActive = false;
      var sliderStartX = 0;
      function scrubSlider(clientX, snap) {
        var rect = cfSlider.getBoundingClientRect();
        var pad = 4;
        var tickW = cfTicks[0] ? cfTicks[0].getBoundingClientRect().width : 52;
        var usable = rect.width - pad * 2 - tickW;
        var rel = usable > 0 ? (clientX - rect.left - pad - tickW / 2) / usable : 0;
        var vIdx = Math.max(0, Math.min(cfCards.length - 1, rel * (cfCards.length - 1)));
        renderCoverflow(snap ? Math.round(vIdx) : vIdx, !snap);
      }
      cfSlider.addEventListener('pointerdown', function (e) {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        sliderActive = true;
        sliderStartX = e.clientX;
        didDrag = false;
      });
      cfSlider.addEventListener('pointermove', function (e) {
        if (!sliderActive) return;
        if (!didDrag && Math.abs(e.clientX - sliderStartX) > 4) {
          didDrag = true;
          if (cfSlider.setPointerCapture) cfSlider.setPointerCapture(e.pointerId);
        }
        if (didDrag) scrubSlider(e.clientX, false);
      });
      function finishSlider(e) {
        if (!sliderActive) return;
        sliderActive = false;
        if (didDrag) scrubSlider(e.clientX, true);
        setTimeout(function () { didDrag = false; }, 50);
      }
      cfSlider.addEventListener('pointerup', finishSlider);
      cfSlider.addEventListener('pointercancel', finishSlider);
      cfSlider.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); renderCoverflow(activeIdx + 1, false); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); renderCoverflow(activeIdx - 1, false); }
        else if (e.key === 'Home') { e.preventDefault(); renderCoverflow(0, false); }
        else if (e.key === 'End') { e.preventDefault(); renderCoverflow(cfCards.length - 1, false); }
      });
    }
  }

  /* ---------- Interactive Architecture Diagram Inspector ---------- */
  function wireDiagrams(scope) {
    (scope || document).querySelectorAll('.diagram').forEach(function (diagram) {
      var nodes = Array.prototype.slice.call(diagram.querySelectorAll('.dg-node[data-spec]'));
      var inspector = diagram.querySelector('.dg-inspector');
      if (!nodes.length || !inspector) return;
      nodes.forEach(function (node) {
        node.addEventListener('click', function () {
          var wasSelected = node.classList.contains('is-selected');
          nodes.forEach(function (n) { n.classList.remove('is-selected'); });
          if (wasSelected) {
            inspector.textContent = 'Select any layer above to inspect its responsibility.';
            inspector.classList.remove('has-spec');
          } else {
            node.classList.add('is-selected');
            inspector.textContent = node.getAttribute('data-spec');
            inspector.classList.add('has-spec');
          }
        });
      });
    });
  }
  wireDiagrams(document);

  /* ---------- Depth-of-Field Case Study Modal (.pv) ---------- */
  var pv = document.getElementById('pv');
  var pvBody = document.getElementById('pv-body');
  var pvScroll = document.getElementById('pv-scroll');
  var pvCrumbs = document.getElementById('pv-crumbs');
  var pvClose = document.getElementById('pv-close');
  var pvBackdrop = document.getElementById('pv-backdrop');
  var pageShell = document.getElementById('page-shell');
  var lastTrigger = null;

  var movedNode = null;
  var movedPlaceholder = null;

  function openCaseModal(caseId) {
    if (!pv || !pvBody) return;
    lastTrigger = document.activeElement;
    pvBody.innerHTML = '';

    if (caseId === 'approach') {
      var app = document.getElementById('approach');
      var skl = document.getElementById('skills');
      if (app) { var c1 = app.cloneNode(true); c1.removeAttribute('id'); pvBody.appendChild(c1); }
      if (skl) { var c2 = skl.cloneNode(true); c2.removeAttribute('id'); pvBody.appendChild(c2); wireToolkit(c2); }
      if (pvCrumbs) pvCrumbs.textContent = '~/approach-and-toolkit';
    } else if (caseId === 'contact') {
      var cnt = document.getElementById('contact');
      if (cnt) {
        movedPlaceholder = document.createComment('contact-placeholder');
        cnt.parentNode.insertBefore(movedPlaceholder, cnt);
        movedNode = cnt;
        pvBody.appendChild(cnt);
      }
      if (pvCrumbs) pvCrumbs.textContent = '~/contact';
    } else {
      var src = document.getElementById(caseId);
      if (!src) return;
      var clone = src.cloneNode(true);
      clone.removeAttribute('id');
      pvBody.appendChild(clone);
      wireDiagrams(pvBody);
      var h3 = clone.querySelector('h3');
      if (pvCrumbs) pvCrumbs.textContent = '~/work/' + (h3 ? h3.textContent.trim().toLowerCase().replace(/\s+/g, '-') : caseId);
    }

    if (pageShell) pageShell.classList.add('is-blurred');
    pv.hidden = false;
    document.body.style.overflow = 'hidden';
    if (pvScroll) pvScroll.scrollTop = 0;

    // Staggered blur-to-sharp reveal inside modal
    var blocks = pvBody.querySelectorAll('.case-head, .psr > div, .decisions li, .diagram, .ws-features li, .case-foot, .earlier-list li, .principles li, .core-card, .eco-group, .contact-card');
    if ('IntersectionObserver' in window && !reducedMotion) {
      var modalObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            modalObs.unobserve(en.target);
          }
        });
      }, { root: pvScroll, threshold: 0.06 });
      blocks.forEach(function (b, idx) {
        b.classList.add('pv-reveal');
        b.style.transitionDelay = Math.min(idx * 40, 260) + 'ms';
        modalObs.observe(b);
      });
    }
    if (pvClose) pvClose.focus();
  }

  function closeCaseModal() {
    if (!pv || pv.hidden) return;
    if (movedNode && movedPlaceholder && movedPlaceholder.parentNode) {
      movedPlaceholder.parentNode.insertBefore(movedNode, movedPlaceholder);
      movedPlaceholder.parentNode.removeChild(movedPlaceholder);
      movedNode = null;
      movedPlaceholder = null;
    }
    pv.hidden = true;
    if (pageShell) pageShell.classList.remove('is-blurred');
    document.body.style.overflow = '';
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
  }

  if (pvClose) pvClose.addEventListener('click', closeCaseModal);
  if (pvBackdrop) pvBackdrop.addEventListener('click', closeCaseModal);
  if (pvScroll) {
    pvScroll.addEventListener('click', function (e) {
      if (!e.target.closest('.pv-body, .pv-topbar')) closeCaseModal();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (pv && !pv.hidden) closeCaseModal();
      else if (cmMenu && !cmMenu.hidden) { setContactMenu(false); if (cmBtn) cmBtn.focus(); }
      else if (root.classList.contains('menu-open')) { setMenu(false); if (menuBtn) menuBtn.focus(); }
      return;
    }
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      var k = e.key.toLowerCase();
      var shortcutItem = cmMenu && cmMenu.querySelector('[data-shortcut="' + k + '"]');
      if (shortcutItem && (!pv || pv.hidden)) shortcutItem.click();
    }
  });

  /* ---------- Copy Email (hero + contact menu + contact card) ---------- */
  var copyButtons = Array.prototype.slice.call(document.querySelectorAll('.copy-email-btn'));
  var copyStatus = document.getElementById('copy-status');
  copyButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email');
      var label = btn.querySelector('.copy-label');
      function done(ok) {
        if (copyStatus) copyStatus.textContent = ok ? 'Email address copied.' : 'Couldn’t copy. The address is ' + email + '.';
        if (ok && label) {
          var prev = label.textContent;
          label.textContent = 'Copied';
          setTimeout(function () { label.textContent = prev; }, 2000);
        }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  });

  /* ---------- Toolkit: filter tools by project ---------- */
  function wireToolkit(scope) {
    var rootEl = scope || document;
    var tkFilter = rootEl.querySelector('.tk-filter');
    if (!tkFilter) return;
    var tkItems = Array.prototype.slice.call(rootEl.querySelectorAll('[data-projects]'));
    var tkButtons = Array.prototype.slice.call(tkFilter.querySelectorAll('.tk-btn'));
    var tkStatus = rootEl.querySelector('.tk-status');
    tkFilter.hidden = false;

    var applyFilter = function (key) {
      var count = 0;
      tkItems.forEach(function (el) {
        var match = key === 'all' || el.getAttribute('data-projects').split(' ').indexOf(key) !== -1;
        el.classList.toggle('is-dim', !match);
        el.classList.toggle('is-match', match && key !== 'all');
        if (match) count++;
      });
      tkButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === key)); });
      if (tkStatus) {
        var btn = tkFilter.querySelector('[data-filter="' + key + '"]');
        tkStatus.textContent = key === 'all'
          ? tkItems.length + ' tools'
          : count + ' of ' + tkItems.length + ' tools used in ' + btn.textContent.trim();
      }
    };

    tkButtons.forEach(function (b) {
      b.addEventListener('click', function () { applyFilter(b.getAttribute('data-filter')); });
    });
    applyFilter('all');
  }
  wireToolkit(document.getElementById('skills'));

  /* ---------- Contact form (PHP endpoint on Hostinger; mailto fallback) ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var cfStatus = document.getElementById('cf-status');
    var submitBtn = form.querySelector('.cf-submit');
    var submitLabel = form.querySelector('.cf-submit-label');
    var endpoint = (form.getAttribute('data-endpoint') || '').trim();
    var hasEndpoint = /^https:\/\//.test(endpoint);
    var mailto = form.getAttribute('data-mailto');
    var fields = {
      name: form.elements.name,
      email: form.elements.email,
      message: form.elements.message
    };

    var setError = function (input, msg) {
      var err = document.getElementById(input.id + '-err');
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
    };
    var check = function (input) {
      var v = input.value.trim();
      if (!v) return input === fields.name ? 'Please enter your name.' : input === fields.email ? 'Please enter your email.' : 'Please write a short message.';
      if (input === fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'That email doesn’t look right.';
      if (input === fields.message && v.length < 10) return 'A little more detail, please (10 characters or more).';
      return '';
    };
    Object.keys(fields).forEach(function (k) {
      var input = fields[k];
      input.addEventListener('blur', function () { if (input.value) setError(input, check(input)); });
      input.addEventListener('input', function () { if (input.getAttribute('aria-invalid') === 'true') setError(input, check(input)); });
    });

    var mailtoHref = function () {
      var body = fields.message.value.trim() + '\n\n— ' + fields.name.value.trim() + ' (' + fields.email.value.trim() + ')';
      return 'mailto:' + mailto + '?subject=' + encodeURIComponent(form.elements.topic.value + ' — from your portfolio') + '&body=' + encodeURIComponent(body);
    };
    var status = function (kind, text, withMailLink) {
      cfStatus.className = 'cf-status' + (kind ? ' is-' + kind : '');
      cfStatus.textContent = text || '';
      if (withMailLink) {
        var a = document.createElement('a');
        a.href = mailtoHref();
        a.textContent = 'Send it from your email app';
        cfStatus.appendChild(document.createTextNode(' '));
        cfStatus.appendChild(a);
        cfStatus.appendChild(document.createTextNode(' instead, or write to ' + mailto + '.'));
      }
    };
    var busy = function (on) {
      submitBtn.disabled = on;
      submitLabel.textContent = on ? 'Sending…' : 'Send message';
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      Object.keys(fields).forEach(function (k) {
        var msg = check(fields[k]);
        setError(fields[k], msg);
        if (msg && !first) first = fields[k];
      });
      if (first) { first.focus(); status(null, ''); return; }
      if (form.elements.botcheck.checked) return;
      if (!hasEndpoint) {
        window.location.href = mailtoHref();
        status('ok', 'Your email app should open with the message filled in. If it doesn’t, write to ' + mailto + '.');
        return;
      }

      var ctrl = 'AbortController' in window ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
      busy(true);
      status(null, '');

      fetch(endpoint, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'strict-origin',
        signal: ctrl ? ctrl.signal : undefined
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (j) { return { status: res.status, j: j }; });
        })
        .then(function (r) {
          if (r.j.ok) {
            form.reset();
            Object.keys(fields).forEach(function (k) { setError(fields[k], ''); });
            status('ok', 'Thanks, your message is on its way. I’ll reply to the address you gave.');
          } else if (r.j.error === 'invalid' && r.j.fields) {
            var firstBad = null;
            Object.keys(r.j.fields).forEach(function (k) {
              if (fields[k]) { setError(fields[k], r.j.fields[k]); firstBad = firstBad || fields[k]; }
            });
            if (firstBad) firstBad.focus();
            status('err', 'Please check the highlighted fields.');
          } else if (r.j.error === 'rate_limited') {
            status('err', 'You’ve sent several messages in the last hour.', true);
          } else {
            throw new Error(r.j.error || 'http_' + r.status);
          }
        })
        .catch(function () {
          status('err', 'Sorry, the message didn’t send.', true);
        })
        .then(function () { if (timer) clearTimeout(timer); busy(false); });
    });
  }

  /* ---------- Footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
