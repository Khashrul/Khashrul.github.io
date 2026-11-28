// Portfolio interactions: theme toggle, mobile menu, scroll progress,
// active-section nav, sticky case-study jump bar, interactive diagram
// inspector, toolkit filter, reveal-on-scroll and copy-email. No dependencies.
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  /* ---------- Theme toggle ---------- */
  var themeBtn = document.getElementById('theme-toggle');
  function currentTheme() {
    var set = root.getAttribute('data-theme');
    if (set) return set;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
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
      try { localStorage.setItem('theme', next); } catch (e) { /* no storage: theme lasts this visit */ }
    });
  }

  /* ---------- Mobile menu ---------- */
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
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  /* ---------- Header border + reading progress ---------- */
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

  /* ---------- Active nav link + case jump spy + reveal ---------- */
  var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  var jumpLinks = Array.prototype.slice.call(document.querySelectorAll('.case-jump .cjump'));
  var caseArticles = jumpLinks
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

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

    if (jumpLinks.length) {
      var caseSpy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          jumpLinks.forEach(function (a) {
            a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
          });
        });
      }, { rootMargin: '-35% 0px -55% 0px' });
      caseArticles.forEach(function (c) { caseSpy.observe(c); });
    }

    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.case, .principles li, .tl-item, .core-card, .eco-group').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('reveal');
      revealer.observe(el);
    });
  }

  /* ---------- Copy email (hero + contact card) ---------- */
  var copyButtons = Array.prototype.slice.call(document.querySelectorAll('.copy-email-btn'));
  var copyStatus = document.getElementById('copy-status');
  copyButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var email = btn.getAttribute('data-email');
      var label = btn.querySelector('.copy-label');
      function done(ok) {
        if (copyStatus) copyStatus.textContent = ok ? 'Email address copied.' : 'Couldn’t copy. The address is ' + email + '.';
        if (ok && label) {
          label.textContent = 'Copied';
          setTimeout(function () { label.textContent = 'Copy email'; }, 2000);
        }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  });

  /* ---------- Interactive architecture diagram inspector ---------- */
  document.querySelectorAll('.diagram').forEach(function (diagram) {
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

  /* ---------- Toolkit: filter tools by project (dims, never reflows) ---------- */
  var tkFilter = document.querySelector('.tk-filter');
  if (tkFilter) {
    var tkItems = Array.prototype.slice.call(document.querySelectorAll('#skills [data-projects]'));
    var tkButtons = Array.prototype.slice.call(tkFilter.querySelectorAll('.tk-btn'));
    var tkStatus = document.getElementById('tk-status');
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

  /* ---------- Footer year ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
