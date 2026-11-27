// Portfolio interactions: theme toggle, mobile menu, header state,
// active-section nav, reveal-on-scroll and copy-email. No dependencies.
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

  /* ---------- Header border once scrolled ---------- */
  function onScroll() { root.classList.toggle('scrolled', window.scrollY > 8); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Active nav link + reveal ---------- */
  var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
  var sections = links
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

    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.case-tabs, .principles li, .tl-item, .core-card').forEach(function (el) {
      // Anything already on screen at load stays visible; only content below the fold animates in.
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add('reveal');
      revealer.observe(el);
    });
  }

  /* ---------- Copy email ---------- */
  var copyBtn = document.getElementById('copy-email');
  var copyStatus = document.getElementById('copy-status');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      var label = copyBtn.querySelector('span');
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
  }

  /* ---------- Work: accessible case-study tabs ---------- */
  // Without JS the tablist stays hidden and all three case studies are shown stacked.
  var tablist = document.querySelector('.case-tabs');
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    tablist.hidden = false;

    var selectTab = function (index, opts) {
      opts = opts || {};
      tabs.forEach(function (t, i) {
        var on = i === index;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[i].hidden = !on;
      });
      if (opts.focus) tabs[index].focus();
      if (opts.updateHash) {
        try { history.replaceState(null, '', '#' + panels[index].id); } catch (e) { /* file:// or sandboxed */ }
      }
    };

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectTab(i, { updateHash: true }); });
      t.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) { e.preventDefault(); selectTab(next, { focus: true, updateHash: true }); }
      });
    });

    // Deep links such as #case-solar open the matching tab.
    var fromHash = function (scroll) {
      var i = panels.findIndex(function (p) { return '#' + p.id === window.location.hash; });
      if (i === -1) return false;
      selectTab(i);
      if (scroll) document.getElementById('work').scrollIntoView();
      return true;
    };
    if (!fromHash(true)) selectTab(0);
    window.addEventListener('hashchange', function () { fromHash(true); });
  }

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
