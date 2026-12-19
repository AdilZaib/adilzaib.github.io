// Page behaviour. The 3D story lives in story.js.

document.documentElement.classList.add('js');

/* ---------- page behaviour ---------- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Motion (vendor/motion.js) drives entrances and feedback. Without it, or with reduced motion, the CSS fallbacks below apply.
const M = !reduce && window.Motion && window.Motion.animate ? window.Motion : null;
if (M) document.documentElement.classList.add('mo');
const SPRING = { type: 'spring', stiffness: 130, damping: 20 };
// run fn once, the first time el scrolls into view
const once = (el, fn, amount = 0.15) => { if (!M) return; const stop = M.inView(el, () => { fn(); stop(); }, { amount }); };

const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.reveal').forEach((el, i) => {
  if (M) { once(el, () => { el.classList.add('in'); M.animate(el, { opacity: [0, 1], transform: ['translateY(26px)', 'translateY(0px)'] }, { ...SPRING, delay: (i % 4) * 0.07 }); }); return; }
  el.style.transitionDelay = (i % 4) * 60 + 'ms';
  io.observe(el);
});

// split headings into words so they can rise from behind a mask
document.querySelectorAll('.split').forEach((el) => {
  let n = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part.trim()) { frag.append(part); return; }
          const w = document.createElement('span'), inner = document.createElement('span');
          w.className = 'w'; inner.textContent = part; inner.style.setProperty('--i', n++);
          w.append(inner); frag.append(w);
        });
        c.replaceWith(frag);
      } else walk(c);
    });
  };
  walk(el);
  if (M) once(el, () => { el.classList.add('in'); M.animate(el.querySelectorAll('.w > span'), { transform: ['translateY(112%)', 'translateY(0%)'] }, { type: 'spring', stiffness: 150, damping: 22, delay: M.stagger(0.045) }); });
  else io.observe(el);
});

const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab, focus) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) tab.focus();
  if (M) { const p = document.getElementById(tab.getAttribute('aria-controls')); M.animate(p.children.length ? [...p.children] : p, { opacity: [0, 1], transform: ['translateY(14px)', 'translateY(0px)'] }, { ...SPRING, delay: M.stagger(0.05) }); }
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length], true); }
  });
});

// the picker is off the page for now; this wakes up again when its markup returns

const copyBtn = document.getElementById('copy');
copyBtn.addEventListener('click', async () => {
  const text = copyBtn.dataset.address;
  let ok = true;
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    document.body.append(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
  }
  copyBtn.textContent = ok ? 'Copied' : 'Copy failed, select it above';
  setTimeout(() => { copyBtn.textContent = 'Copy address'; }, 2200);
});



/* ---------- timeline scrolling: one scroll gesture moves one full screen ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const stops = [...document.querySelectorAll('.screen, .panel')];
  let moving = false, rested = 0, run = 0;
  const glide = (to) => {
    moving = true;
    const from = scrollY, t0 = performance.now(), dur = reduce ? 0 : 950, id = ++run;
    const step = (now) => {
      if (id !== run) return; // a newer glide took over
      const p = dur ? Math.min(1, (now - t0) / dur) : 1, e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      scrollTo({ top: from + (to - from) * e, behavior: 'instant' });
      if (p < 1) requestAnimationFrame(step); else { moving = false; rested = performance.now(); }
    };
    requestAnimationFrame(step);
  };
  // returns true when it took over the scroll; false leaves it to the browser (inside a long content section)
  const move = (dir) => {
    const y = scrollY, vh = innerHeight, top = (el) => el.getBoundingClientRect().top + y;
    let i = stops.findLastIndex((el) => top(el) <= y + 2); if (i < 0) i = 0;
    const el = stops[i], t = top(el), tall = el.offsetHeight > vh + 4;
    // inside a section taller than the screen the browser scrolls normally, unless only a short stretch is left:
    // then one move glides to that section's edge instead of stopping part-way
    const below = t + el.offsetHeight - (y + vh), above = y - t, near = vh * 0.5;
    if (tall && dir > 0 && below > 4) { if (below > near) return false; glide(y + below); return true; }
    if (tall && dir < 0 && above > 4) { if (above > near) return false; glide(t); return true; }
    let to;
    if (dir > 0) { if (i + 1 >= stops.length) return false; to = top(stops[i + 1]); }
    else if (!tall && y - t > 4) to = t;
    else { if (i === 0) return false; const p = stops[i - 1]; to = p.offsetHeight > vh + 4 ? top(p) + p.offsetHeight - vh : top(p); }
    glide(Math.max(0, Math.min(to, document.documentElement.scrollHeight - vh)));
    return true;
  };
  // in-page links and the section guide (extras.js) travel with the same glide, so they never fight the wheel
  window.__glideTo = (y) => glide(Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)));
  addEventListener('wheel', (e) => {
    if (e.ctrlKey) return; // pinch zoom
    // while gliding, and for a moment after, swallow the tail of the same gesture
    if (moving || performance.now() - rested < 450) { e.preventDefault(); return; }
    if (Math.abs(e.deltaY) < 4 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (move(Math.sign(e.deltaY))) e.preventDefault();
  }, { passive: false });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, textarea, select, button, a, summary, [role="tab"]')) return;
    const dir = ['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey ? 1 : ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (!dir) return;
    if (moving) { e.preventDefault(); return; }
    if (move(dir)) e.preventDefault();
  });
}


/* ---------- footer clocks: local time, the working day, and where the days overlap ---------- */
{
  const list = document.getElementById('clocks');
  if (list) {
    const PLACES = [['Pakistan', 'Asia/Karachi', 'pk', true], ['United Kingdom', 'Europe/London', 'gb'], ['Central Europe', 'Europe/Paris', 'eu'], ['US East', 'America/New_York', 'us']];
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const rows = PLACES.map(([name, zone, flag, home]) => {
      const li = el('li', 'clock' + (home ? ' home' : ''));
      const head = el('div', 'clock-head'); const f = el('img', 'flag'); f.src = 'flags/' + flag + '.svg'; f.alt = ''; f.width = 24; f.height = 16; head.append(el('b', '', name), f);
      const t = el('time'), day = el('div', 'sky'), now = el('span', 'orb'), c = el('span', 'chip');
      day.setAttribute('aria-hidden', 'true'); day.append(now);
      li.append(head, t, day, c);
      if (home) li.append(el('i', '', 'home'));
      list.append(li);
      return { t, c, now, fmt: new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hour12: false }) };
    });
    const note = el('p', 'overlap'); list.after(note);
    const pad = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const tick = () => {
      const d = new Date(), utc = d.getUTCHours() * 60 + d.getUTCMinutes();
      const offs = rows.map((r) => {
        const text = r.fmt.format(d), h = +text.slice(0, 2) % 24, mins = h * 60 + +text.slice(3, 5);
        r.t.textContent = text;
        // the sun crosses the arc from 06:00 to 18:00, the moon from 18:00 to 06:00
        const sun = mins >= 360 && mins < 1080, a = ((sun ? mins - 360 : (mins + 360) % 1440) / 720) * Math.PI;
        r.now.className = 'orb ' + (sun ? 'sun' : 'moon');
        r.now.style.left = 50 - 44 * Math.cos(a) + '%'; r.now.style.bottom = 4 + 22 * Math.sin(a) + 'px';
        r.c.textContent = h >= 9 && h < 18 ? 'working hours' : h >= 18 && h < 23 ? 'evening' : h >= 6 && h < 9 ? 'morning' : 'asleep';
        let off = mins - utc; if (off > 720) off -= 1440; if (off < -720) off += 1440; return off;
      });
      // 09:00 to 18:00 in each place, on one shared clock: where Pakistan, the UK and Europe all overlap
      const from = Math.max(...offs.slice(0, 3).map((o) => 540 - o)), to = Math.min(...offs.slice(0, 3).map((o) => 1080 - o));
      note.textContent = to > from ? `Pakistan, the UK and Europe share ${pad(from + offs[0])} to ${pad(to + offs[0])} my time. The US wakes up as I wind down.` : '';
    };
    tick(); setInterval(tick, 20000);
  }
}


/* ---------- a small companion trails the pointer: the straw hat on the first slide and footer, a line icon per chapter ---------- */
if (matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // 0 and the footer: the straw hat. 1 to 9: one illustrated icon per chapter, photo/icon-N.png
  for (let n = 1; n < 10; n++) new Image().src = `photo/icon-${n}.png`;
  const tail = document.createElement('div'); tail.className = 'tail'; tail.setAttribute('aria-hidden', 'true');
  document.body.append(tail);
  let tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0, shown = null;
  const step = () => {
    const dx = tx - x, dy = ty - y; x += dx * 0.14; y += dy * 0.14;
    tail.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-28, Math.min(28, dx * 0.45)) - 8}deg)`;
    raf = on || Math.abs(dx) + Math.abs(dy) > 0.5 ? requestAnimationFrame(step) : 0;
  };
  addEventListener('pointermove', (e) => {
    const t = e.target.closest ? e.target : null, zone = t && t.closest('.screen[data-scene], #footer'), was = on;
    const key = !zone ? null : zone.id === 'footer' || zone.dataset.scene === '0' ? 'hat' : zone.dataset.scene;
    on = !!key && !t.closest('a, button');
    if (on && key !== shown) {
      shown = key;
      if (M) requestAnimationFrame(() => tail.firstChild && M.animate(tail.firstChild, { scale: [0.3, 1], rotate: [-25, 0] }, { type: 'spring', stiffness: 420, damping: 16 }));
      tail.innerHTML = key === 'hat' ? '<img src="photo/hat-icon-sm.png" alt="">' : `<img class="sq" src="photo/icon-${key}.png" alt="">`;
    }
    tx = e.clientX + 16; ty = e.clientY + 18;
    if (on && !was) { x = tx; y = ty; }
    tail.classList.toggle('on', on);
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { on = false; tail.classList.remove('on'); });
}


/* ---------- Motion: load-in, press feedback and the footer's entrance ---------- */
if (M) {
  // the three nav pills drop in on load
  M.animate('.nav > *', { opacity: [0, 1], y: [-22, 0] }, { type: 'spring', stiffness: 170, damping: 18, delay: M.stagger(0.09, { startDelay: 0.15 }) });
  // a springy push on anything you can press
  document.querySelectorAll('.btn, .nav nav a, .logo, [role="tab"]').forEach((el) => {
    M.press(el, () => {
      M.animate(el, { scale: 0.94 }, { type: 'spring', stiffness: 600, damping: 30 });
      return () => M.animate(el, { scale: 1 }, { type: 'spring', stiffness: 420, damping: 12 });
    });
  });
  // footer: these use the separate CSS `translate` so the cards keep their tilt and hover
  const foot = document.getElementById('footer');
  if (foot) {
    const up = (els, dist, opts) => M.animate(els, { opacity: [0, 1], translate: [`0px ${dist}px`, '0px 0px'] }, opts);
    const h = foot.querySelector('h2'), cards = foot.querySelectorAll('.clock'), rest = foot.querySelectorAll('.overlap, .foot-links > *');
    [h, ...cards, ...rest].forEach((el) => { el.style.opacity = 0; });
    once(foot.querySelector('.foot-top'), () => {
      up(h, 30, SPRING);
      up(cards, 60, { type: 'spring', stiffness: 160, damping: 15, delay: M.stagger(0.09, { startDelay: 0.12 }) });
      up(rest, 20, { ...SPRING, delay: M.stagger(0.06, { startDelay: 0.5 }) });
    }, 0.3);
    // the name rises, then the hat drops onto the A and settles
    const name = foot.querySelector('.foot-name'), hat = foot.querySelector('.cap img');
    name.style.opacity = 0; hat.style.opacity = 0;
    once(name, () => {
      up(name, 70, { type: 'spring', stiffness: 90, damping: 18 });
      M.animate(hat, { opacity: [0, 1], translate: ['0em -1.3em', '0em 0em'] }, { type: 'spring', stiffness: 260, damping: 11, delay: 0.55 });
    }, 0.4);
  }
}


/* ---------- footer name: each letter is its own piece. Hover one and it tilts and takes a colour. ---------- */
{
  const name = document.querySelector('.foot-name');
  if (name) {
    const TINTS = ['#f6c65b', '#a7f3d0', '#ffb4a2', '#bfdbfe'];
    let n = 0;
    const split = (node) => [...node.childNodes].forEach((c) => {
      if (c.nodeType !== 3) { if (c.tagName !== 'IMG') split(c); return; }
      const frag = document.createDocumentFragment();
      [...c.textContent].forEach((chr) => {
        if (!chr.trim()) { frag.append(chr); return; }
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = chr; if (chr === 'i') { s.textContent = '\u0131'; s.classList.add('ch-i'); const d = document.createElement('i'); d.className = 'tittle'; d.style.animationDelay = (name.querySelectorAll('.tittle').length + frag.querySelectorAll('.tittle').length) * 1.45 + 's'; s.append(d); } s.style.setProperty('--tint', TINTS[n % TINTS.length]); s.style.setProperty('--tilt', (n % 2 ? 7 : -8) + 'deg'); n++;
        frag.append(s);
      });
      c.replaceWith(frag);
    });
    split(name);
    // each i keeps its stem; its dot is a separate piece that hops. The dot is placed from the real baseline of the letter.
    const seat = () => name.querySelectorAll('.ch-i').forEach((ch) => {
      const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0'; ch.prepend(p);
      const em = parseFloat(getComputedStyle(ch).fontSize) || 1;
      ch.style.setProperty('--bl', ((p.getBoundingClientRect().bottom - ch.getBoundingClientRect().top) / em).toFixed(4) + 'em'); p.remove();
    });
    seat(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(seat);
    if (M && M.hover) name.querySelectorAll('.ch').forEach((ch, i) => {
      M.hover(ch, () => {
        ch.style.color = TINTS[i % TINTS.length];
        M.animate(ch, { rotate: i % 2 ? 7 : -8, y: '-0.05em', scale: 1.04 }, { type: 'spring', stiffness: 320, damping: 12 });
        return () => { ch.style.color = ''; M.animate(ch, { rotate: 0, y: '0em', scale: 1 }, { type: 'spring', stiffness: 220, damping: 14 }); };
      });
    });
  }
}


/* ---------- nav: one dark pill slides to whichever link is hovered or focused ---------- */
{
  const nav = document.querySelector('.nav nav');
  if (nav && M) {
    const ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); nav.prepend(ind);
    nav.classList.add('slide');
    const links = [...nav.querySelectorAll('a')], spring = { type: 'spring', stiffness: 420, damping: 32 };
    let shown = false;
    const go = (a) => {
      links.forEach((l) => l.classList.toggle('on', l === a));
      const to = { x: a.offsetLeft, width: a.offsetWidth, opacity: 1 };
      if (shown) M.animate(ind, to, spring); else { M.animate(ind, to, { duration: 0 }); M.animate(ind, { scale: [0.6, 1] }, spring); }
      shown = true;
    };
    const hide = () => { shown = false; links.forEach((l) => l.classList.remove('on')); M.animate(ind, { opacity: 0 }, { duration: 0.18 }); };
    links.forEach((a) => { a.addEventListener('pointerenter', () => go(a)); a.addEventListener('focus', () => go(a)); a.addEventListener('blur', () => { if (!a.matches(':hover')) hide(); }); }); // a clicked link hands focus to its section while the pointer is still on it
    nav.addEventListener('pointerleave', hide);
  }
}
