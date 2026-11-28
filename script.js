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

  /* ---------- Contact form (PHP endpoint on Hostinger; mailto fallback) ---------- */
  var form = document.getElementById('contact-form');
  if (form) {
    var cfStatus = document.getElementById('cf-status');
    var submitBtn = form.querySelector('.cf-submit');
    var submitLabel = form.querySelector('.cf-submit-label');
    var endpoint = (form.getAttribute('data-endpoint') || '').trim();
    var hasEndpoint = /^https:\/\//.test(endpoint);  // "[CONTACT_API_URL]" means not configured yet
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
    // Status text is built with DOM nodes, never innerHTML, so nothing typed into the form can become markup.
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

      if (form.elements.botcheck.checked) return;  // bot: drop silently

      if (!hasEndpoint) {
        // Endpoint not configured yet: hand the message to the visitor's email app.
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
