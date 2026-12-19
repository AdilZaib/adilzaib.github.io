// Extras: the signature on the first slide, the voyage line (section guide) and clean in-page links.
// Plain script, loaded after main.js. Styles live at the end of styles.css.
(function () {
  'use strict';

  var doc = document, win = window, root = doc.documentElement;
  var reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // same test portrait.js and the stylesheet use for "phone or touch screen"
  var steady = win.matchMedia('(max-width:900px),(hover:none) and (pointer:coarse)');
  var EASE = 'cubic-bezier(.16,1,.3,1)';

  function el(tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- travel: one way to move to a section, shared by links, the hash on load and the guide ---------- */
  function cleanUrl() {
    if (!win.location.hash || !win.history || !win.history.replaceState) return;
    try { win.history.replaceState(win.history.state, '', win.location.pathname + win.location.search); } catch (e) {}
  }
  function goTo(target, opts) {
    if (!target) return;
    opts = opts || {};
    var first = target.id === 'top' || target.id === 'main';
    var y = first ? 0 : target.getBoundingClientRect().top + win.scrollY;
    if (opts.instant) win.scrollTo({ top: y, behavior: 'instant' });
    else if (typeof win.__glideTo === 'function') win.__glideTo(y);            // mouse and trackpad: main.js owns the scroll
    else if (first) win.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' }); // touch: native, snaps by itself
    if (opts.focus) {
      if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) target.setAttribute('tabindex', '-1');
      try { target.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  doc.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? doc.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    goTo(target, { focus: true });
  });

  // opened with a hash: land on that section, then tidy the address bar
  if (win.location.hash.length > 1) {
    var landed = null;
    try { landed = doc.getElementById(decodeURIComponent(win.location.hash.slice(1))); } catch (e) {}
    var land = function () { if (landed) goTo(landed, { instant: true }); cleanUrl(); }; // an unknown hash is tidied away too
    if (doc.readyState === 'complete') land(); else win.addEventListener('load', land, { once: true });
  }

  // a hash typed or pasted into the address bar later: go there, then tidy up again
  win.addEventListener('hashchange', function () {
    if (win.location.hash.length < 2) return;
    var t = null;
    try { t = doc.getElementById(decodeURIComponent(win.location.hash.slice(1))); } catch (e) {}
    if (t) goTo(t, { instant: true });
    cleanUrl();
  });

  /* ---------- signature: the name signs itself beside the portrait on the first slide ---------- */
  (function signature() {
    var top = doc.getElementById('top');
    if (!top) return;

    var layer = el('div', 'sig-layer sig-away');
    layer.setAttribute('aria-hidden', 'true');
    if (reduce) layer.classList.add('sig-still');
    var probe = el('div', 'sig-probe');
    var sig = el('div', 'sig');
    var tilt = el('div', 'sig-tilt');
    var mask = el('span', 'sig-mask');
    var clip = el('span', 'sig-clip');
    var txt = el('span', 'sig-txt', 'Adil Zaib');
    var pen = el('span', 'sig-pen');
    var line = el('span', 'sig-line');
    line.innerHTML = '<svg viewBox="0 0 100 12" preserveAspectRatio="none"><path d="M0 8 C22 3 44 10 66 5 S92 3 100 1"/></svg>';
    clip.appendChild(txt); mask.appendChild(clip);
    tilt.appendChild(mask); tilt.appendChild(pen); tilt.appendChild(line);
    sig.appendChild(tilt); layer.appendChild(probe); layer.appendChild(sig);
    doc.body.appendChild(layer);

    // the same sums portrait.js uses for the first slide, so we know where the dot portrait sits
    function place() {
      var vw = root.clientWidth, narrow = vw <= 900, vh = win.innerHeight;
      if (steady.matches && probe.offsetHeight) vh = probe.offsetHeight;
      var col = top.querySelector('.col');
      var colH = col ? col.getBoundingClientRect().height : 0;
      var room = vh - (narrow ? 96 : 112) - colH - (narrow ? 48 : 34);
      var box = narrow ? Math.max(140, Math.min(vw * 0.74, vh * 0.42, room)) : Math.max(240, Math.min(vh * 0.66, vw * 0.5, room));
      var bx = (vw - box) / 2, by = vh - box - 14;
      var w = tilt.offsetWidth || (narrow ? 130 : 200), h = tilt.offsetHeight || 60, x, y;
      var side = vw - (bx + box) - 16 >= w * 0.95;
      if (!narrow) {
        // lower right, beside the shoulder; the canvas note lives on the upper left
        x = Math.min(vw - w - 24, bx + box * 0.93); y = by + box * 0.76;
        if (steady.matches) y = Math.min(y, vh - h - 84); // touch tablets: the dock sits along the bottom
        y = Math.min(y, vh - h - 22);
      } else if (side) {
        // tablets and phones on their side: still beside the shoulder, kept above the guide docked below
        x = Math.min(vw - w - 12, bx + box * 0.93); y = Math.min(by + box * 0.76, vh - h - 66);
      } else {
        // upright phones: signed over the right shoulder, clear of the face, the waving hand and the dock
        x = Math.min(vw - w - 8, bx + box * 0.5); y = by + box - h - 50;
      }
      sig.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    }
    place();
    if (win.ResizeObserver) new win.ResizeObserver(place).observe(doc.body);

    var played = false;
    function write() {
      place();
      if (reduce || !clip.animate) { layer.classList.add('sig-still'); return; }
      var W = mask.offsetWidth, D = 1150, opt = { duration: D, easing: 'linear', fill: 'forwards' };
      clip.animate([{ transform: 'translateX(-101%)' }, { transform: 'none' }], opt);
      txt.animate([{ transform: 'translateX(101%)' }, { transform: 'none' }], opt);
      // the pen tip leads the ink, bobbing as it writes
      var kf = [], n = 12;
      for (var i = 0; i <= n; i++) kf.push({ opacity: i === 0 ? 0 : 1, transform: 'translate(' + Math.round(W * i / n) + 'px,' + (i % 2 ? -7 : 6) + 'px)' });
      pen.animate(kf, opt);
      pen.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: D + 430, fill: 'forwards', composite: 'replace' });
      line.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 380, delay: D + 60, easing: EASE, fill: 'forwards' });
    }
    function show() {
      layer.classList.remove('sig-away');
      if (played) return; played = true;
      var go = function () { win.setTimeout(write, reduce ? 0 : 900); };
      if (doc.fonts && doc.fonts.load) doc.fonts.load('600 40px Caveat').then(go, go); else go();
    }
    if (!win.IntersectionObserver) { show(); return; }
    var state = null;
    new win.IntersectionObserver(function (es) {
      var e = es[es.length - 1], vis = e.intersectionRect.height / Math.max(1, win.innerHeight) >= 0.55;
      if (vis === state) return; state = vis;
      if (vis) show(); else layer.classList.add('sig-away');
    }, { threshold: [0, 0.2, 0.4, 0.5, 0.55, 0.6, 0.8, 1] }).observe(top);
  })();

  /* ---------- voyage line: a dashed route with one stop per section; the marker is the current section's icon ---------- */
  (function voyage() {
    if (!win.IntersectionObserver) return;
    var els = Array.prototype.slice.call(doc.querySelectorAll('section.screen[data-scene], section.panel, footer#footer'));
    var n = els.length;
    if (n < 2) return;

    var LABELS = {
      'top': 'Hello', 'scene-1': 'Degree', 'scene-2': 'Operations', 'scene-3': 'Freelance', 'scene-4': 'Senior engineer',
      'scene-5': 'Team lead', 'engineering': 'Eng notes', 'scene-6': 'Booking flow', 'rentals': 'Direct booking',
      'scene-7': 'AI safely', 'scene-8': 'Small teams', 'contact': 'Compare notes', 'footer': 'Time zones'
    };
    // the two panels and the footer have no chapter of their own: code editor, house, straw hat
    var PANEL_ICON = { engineering: '4', rentals: '5' };
    var slides = els.map(function (s, i) {
      var scene = s.getAttribute('data-scene'), h = s.querySelector('h1,h2,h3');
      var label = LABELS[s.id] || (scene != null && LABELS['scene-' + scene]) || (h ? h.textContent.trim().split(/\s+/).slice(0, 2).join(' ') : 'Section');
      // same picture the pointer companion in main.js shows on that slide
      var icon = scene != null ? (scene === '0' ? 'hat' : scene) : (PANEL_ICON[s.id] || 'hat');
      return { el: s, label: label, num: i + 1, icon: icon };
    });
    var footIdx = els[n - 1].id === 'footer' ? n - 1 : -1;

    var CHECK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.4l2.4 2.4 4.6-5.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    // ----- the route -----
    var nav = el('nav', 'voy');
    nav.setAttribute('aria-label', 'Sections of this page');
    var dock = el('div', 'voy-dock');
    var track = el('div', 'voy-track');
    var ol = el('ol', 'voy-stops');
    ol.setAttribute('aria-label', 'Jump to a section');
    var stops = slides.map(function (s, i) {
      var li = el('li'), b = el('button', 'voy-stop');
      b.type = 'button';
      b.setAttribute('aria-label', s.num + ' of ' + n + ', ' + s.label);
      var lab = el('span', 'voy-label', s.label); lab.setAttribute('aria-hidden', 'true');
      b.appendChild(el('span', 'voy-dot')); b.appendChild(lab);
      // a mouse click hands focus to the section, so the arrow keys keep moving slide by slide; a keyboard press stays on the stop
      b.addEventListener('click', function (e) { goTo(s.el, { focus: e.detail > 0 }); });
      li.appendChild(b); ol.appendChild(li);
      return b;
    });
    var ship = el('div', 'voy-ship'); ship.setAttribute('aria-hidden', 'true');
    var mark = el('span', 'voy-mark');
    var img = el('img');
    img.alt = ''; img.decoding = 'async';
    mark.appendChild(img);
    var count = el('span', 'voy-count'), countB = el('b'), countT = el('span');
    count.appendChild(countB); count.appendChild(countT);
    ship.appendChild(mark); ship.appendChild(count);
    track.appendChild(ol); track.appendChild(ship);
    var count2 = el('span', 'voy-count2'); count2.setAttribute('aria-hidden', 'true');
    var opener = el('button', 'voy-open');
    opener.type = 'button';
    opener.setAttribute('aria-haspopup', 'true');
    opener.setAttribute('aria-expanded', 'false');
    opener.setAttribute('aria-controls', 'voy-sheet');
    dock.appendChild(track); dock.appendChild(count2); dock.appendChild(opener);
    nav.appendChild(dock);

    // ----- phones: the same stops as a sheet -----
    var sheet = el('div', 'voy-sheet');
    sheet.id = 'voy-sheet';
    var list = el('ol', 'voy-list');
    list.setAttribute('aria-label', 'Jump to a section');
    list.style.setProperty('--voy-rows', String(Math.ceil(n / 2)));
    var items = slides.map(function (s) {
      var li = el('li'), b = el('button', 'voy-item');
      b.type = 'button';
      var tick = el('span', 'voy-tick'); tick.innerHTML = CHECK; tick.setAttribute('aria-hidden', 'true');
      b.appendChild(tick); b.appendChild(el('span', 'voy-num', String(s.num))); b.appendChild(el('span', 'voy-lab', s.label));
      b.addEventListener('click', function () { setOpen(false, false); goTo(s.el, { focus: true }); });
      li.appendChild(b); list.appendChild(li);
      return b;
    });
    sheet.appendChild(list);
    nav.appendChild(sheet);
    doc.body.appendChild(nav);

    var open = false;
    function setOpen(v, refocus) {
      if (v === open) return;
      open = v;
      sheet.classList.toggle('voy-on', v);
      opener.setAttribute('aria-expanded', String(v));
      if (v) { var c = sheet.querySelector('[aria-current]') || items[0]; c.focus({ preventScroll: true }); }
      else if (refocus) opener.focus({ preventScroll: true });
    }
    opener.addEventListener('click', function () { setOpen(!open, true); });
    doc.addEventListener('pointerdown', function (e) {
      if (open && !sheet.contains(e.target) && !opener.contains(e.target)) setOpen(false, false);
    });
    doc.addEventListener('keydown', function (e) {
      if (!open) return;
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false, true); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var at = items.indexOf(doc.activeElement);
      if (at < 0) return;
      e.preventDefault();
      items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus({ preventScroll: true });
    });

    // ----- the marker: swap to the current section's icon with a quick scale and fade -----
    var shown = null, swapping = null;
    function src(icon) { return icon === 'hat' ? 'photo/hat-icon-sm.png' : 'photo/icon-' + icon + '.png'; }
    function dress(icon) {
      var hat = icon === 'hat';
      img.width = hat ? 38 : 44; img.height = hat ? 22 : 44;
      img.src = src(icon);
      mark.classList.toggle('voy-sq', !hat);
    }
    function setIcon(icon) {
      if (icon === shown) return;
      var first = shown === null;
      shown = icon;
      if (first || reduce || !mark.animate) { dress(icon); return; }
      if (swapping) swapping.cancel();
      var out = swapping = mark.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.4) rotate(-18deg)' }], { duration: 130, easing: 'ease-in', fill: 'forwards' });
      out.onfinish = function () {
        dress(shown);
        var show = function () {
          out.cancel();
          swapping = mark.animate([{ opacity: 0, transform: 'scale(.4) rotate(-18deg)' }, { opacity: 1, transform: 'scale(1.14) rotate(5deg)', offset: 0.6 }, { opacity: 1, transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
        };
        if (img.decode) img.decode().then(show, show); else show();
      };
    }

    // ----- which section is on screen -----
    var cur = 0, vis = els.map(function () { return 0; });
    var vh = win.innerHeight, footTop = Infinity, footRatio = 0;

    function render() {
      var mobile = steady.matches, left = n - 1 - cur, s = slides[cur];
      stops.concat(items).forEach(function (b, k) {
        var i = k % n;
        b.classList.toggle('voy-done', i < cur);
        b.classList.toggle('voy-now', i === cur);
        if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      nav.style.setProperty('--voy-p', String((cur / (n - 1)) * 100));
      setIcon(s.icon);
      countB.textContent = left ? String(left) : 'last';
      countT.textContent = left ? 'to go' : 'stop';
      count2.textContent = left ? left + ' to go' : 'last stop';
      opener.setAttribute('aria-label', 'Section ' + (cur + 1) + ' of ' + n + ', ' + s.label + '. Show all sections');
      // the blue footer. Desktop: fade while it only half covers the line, turn white once it is fully behind it.
      // Phones: the dock steps away as soon as the footer comes up, so its clocks and buttons stay clear.
      var covered = !mobile && footTop < vh * 0.16;
      var part = !mobile && !covered && footTop < vh * 0.84;
      var away = mobile && (cur === footIdx || footTop < vh - 76);
      nav.classList.toggle('voy-blue', covered);
      nav.classList.toggle('voy-part', part);
      nav.classList.toggle('voy-away', away);
      if (away && open) setOpen(false, false);
      opener.tabIndex = mobile && !away ? 0 : -1;
      stops.forEach(function (b) { b.tabIndex = mobile || part ? -1 : 0; });
    }

    var steps = [];
    for (var t = 0; t <= 50; t++) steps.push(t / 50);
    var io = new win.IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var i = els.indexOf(e.target);
        if (i < 0) return;
        vis[i] = e.isIntersecting ? e.intersectionRect.height : 0;
        if (e.rootBounds) vh = e.rootBounds.height;
        if (i === footIdx) {
          footTop = e.isIntersecting ? e.boundingClientRect.top : Infinity;
          footRatio = e.isIntersecting ? e.intersectionRatio : 0;
        }
      });
      var best = cur, h = vis[cur] || 0;
      vis.forEach(function (v, i) { if (v > h + 1) { h = v; best = i; } });
      if (footIdx >= 0 && (footRatio >= 0.95 || footTop < vh * 0.16)) best = footIdx;
      cur = best;
      render();
    }, { threshold: steps });
    els.forEach(function (s) { io.observe(s); });
    if (steady.addEventListener) steady.addEventListener('change', function () { setOpen(false, false); render(); });
    render();
  })();
})();
