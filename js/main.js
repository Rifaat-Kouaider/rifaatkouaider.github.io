(function () {

  // ── Navbar scroll effect ──
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  // ── Mobile nav ──
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.querySelector('.nav-links');
  const lockScroll = (lock) => {
    // iOS Safari ignores overflow:hidden on body alone, so html needs it too
    document.body.style.overflow = lock ? 'hidden' : '';
    document.documentElement.style.overflow = lock ? 'hidden' : '';
  };
  hamburger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.classList.toggle('open', open);
    lockScroll(open);
  });
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      lockScroll(false);
    });
  });

  // ── Active nav link on scroll ──
  const sections    = document.querySelectorAll('section[id]');
  const allNavLinks = document.querySelectorAll('.nav-links a');
  window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(s => {
      if (window.scrollY >= s.offsetTop - 220) current = s.id;
    });
    allNavLinks.forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }, { passive: true });

  // ── Intersection Observer (fade-up, service cards) ──
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

  // Stagger siblings within each grid/section, capped so nothing feels slow
  document.querySelectorAll('.tools-grid,.services-grid,.proof-grid,.wf-panel-grid,.stats-band').forEach(group => {
    group.querySelectorAll('.fade-up,.service-card,.stat').forEach((el, i) => {
      el.style.setProperty('--reveal-delay', Math.min(i, 5) * 80 + 'ms');
    });
  });
  document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));

  // Marquee runs only on screen
  const marquee = document.querySelector('.marquee');
  if (marquee && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    new IntersectionObserver(entries => {
      entries.forEach(e => marquee.classList.toggle('is-live', e.isIntersecting));
    }, { threshold: 0.05 }).observe(marquee);
  } else if (marquee) {
    marquee.classList.add('is-live');
  }

  // Staggered service cards: delay is cleared after the entrance so hover never lags
  document.querySelectorAll('.service-card').forEach((card) => {
    const siblings = Array.from(card.parentElement.querySelectorAll('.service-card'));
    const delay = Math.min(siblings.indexOf(card), 5) * 70;
    card.style.transitionDelay = delay + 'ms';
    card.addEventListener('transitionend', function clearDelay(e) {
      if (e.propertyName === 'opacity') {
        card.style.transitionDelay = '';
        card.removeEventListener('transitionend', clearDelay);
      }
    });
    observer.observe(card);
  });

  // ── Formspree AJAX submission ──
  // ── GA4 conversion events (booking / tool clicks) ──
  document.querySelectorAll('[data-ga-event]').forEach(el => {
    el.addEventListener('click', () => {
      if (typeof gtag === 'function') {
        gtag('event', el.dataset.gaEvent, {
          event_category: 'conversion',
          location: el.dataset.gaLocation || '',
          tool: el.dataset.gaTool || ''
        });
      }
    });
  });

  // Tool submission events: form id only, never form contents.
  document.addEventListener('submit', (e) => {
    const tools = { qaForm: 'quote_analyzer', leadForm: 'ransomware_sheet', quizEmailForm: 'it_health_check' };
    const tool = tools[e.target && e.target.id];
    if (tool && typeof gtag === 'function' && !window.__kouaiderPrivacyOptOut) {
      gtag('event', 'tool_submit', { event_category: 'conversion', tool: tool });
    }
  });

  const form    = document.getElementById('contact-form');
  const success = document.getElementById('form-success');
  const formError = document.getElementById('form-error');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      btn.textContent = 'Sending…';
      btn.disabled = true;
      if (formError) formError.hidden = true;
      try {
        const res = await fetch(form.action, {
          method:  'POST',
          body:    new FormData(form),
          headers: { 'Accept': 'application/json' }
        });
        if (res.ok) {
          form.style.display    = 'none';
          success.style.display = 'block';
          if (typeof gtag === 'function') gtag('event', 'contact_submit', { event_category: 'conversion' });
        } else {
          btn.textContent = 'Try Again';
          btn.disabled    = false;
          if (formError) formError.hidden = false;
        }
      } catch {
        btn.textContent = 'Try Again';
        btn.disabled    = false;
        if (formError) formError.hidden = false;
      }
    });
  }

  // ── Scroll progress bar ──
  const progress = document.getElementById('scrollProgress');
  if (progress) {
    const updateProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.setProperty('--p', ratio);
      const marker = progress.querySelector('.sp-marker');
      if (marker) marker.style.transform = 'translate3d(0,' + (ratio * (progress.clientHeight - 7)) + 'px,0)';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }


  // ── Hero wave: dotted lines converge to node, handoff to scroll rail ──
  const waveCanvas = document.getElementById('heroWave');
  if (waveCanvas) {
    const wctx = waveCanvas.getContext('2d');
    const heroSection = waveCanvas.closest('.hero');
    const handoffCanvas = document.getElementById('heroHandoff');
    const hctx = handoffCanvas ? handoffCanvas.getContext('2d') : null;
    let hp = 0, hFade = 1, railPos = null, bp = 0, bp2 = 0, branchActive = false;
    const stackGrid = document.querySelector('.stack-grid');
    const stackRoute = document.querySelector('.stack-route');
    // Rail branches: one labeled node per section, Gradient Labs grammar in
    // brand blue. Line grows inboard from the rail across the section divider
    // to the container edge; solid/dot-stream behind the frontier, dotted
    // ahead; node + label light when the frontier arrives. Scroll-scrubbed
    // 1:1 and reversible. Footer branch terminates as the footer divider.
    const branchDefs = [
      ['tools', '01 · LIVE TOOLS'], ['ai', '02 · HEALTHCARE AI'],
      ['workflow', '03 · WORKFLOW'], ['proof', '04 · PROOF'],
      ['services', '05 · SERVICES'], ['trust', '06 · HOW WE WORK'],
      ['about', '07 · ABOUT'], ['faq', '08 · FAQ'], ['contact', '09 · CONTACT']
    ].map(([id, label]) => ({ el: document.getElementById(id), label })).filter(b => b.el);
    const footerEl = document.querySelector('footer');
    const reducedWave = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let WW = 0, WH = 0, wt = 0, waveVisible = true;
    const node = { x: 0, y: 0 };
    const sizeWave = () => {
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = heroSection.getBoundingClientRect();
      WW = r.width; WH = r.height;
      waveCanvas.width = WW * d; waveCanvas.height = WH * d;
      wctx.setTransform(d, 0, 0, d, 0, 0);
      node.x = WW * (WW < 1020 ? 0.72 : 0.80);
      node.y = WH * (WW < 1020 ? 0.94 : 0.855);
    };
    const drawWave = () => {
      wctx.clearRect(0, 0, WW, WH);
      const lines = WW < 1020 ? 4 : 7, step = WW < 1020 ? 16 : 13;
      for (let l = 0; l < lines; l++) {
        const baseY = WH * (0.52 + l * 0.075), amp = 26 + l * 13, phase = wt * 0.38 + l * 1.15;
        for (let x = 0; x <= WW; x += step) {
          const waveY = baseY + Math.sin(x * 0.006 + phase) * amp + Math.sin(x * 0.013 - phase * 1.4) * amp * 0.35;
          const dx = (x - node.x) / (WW * 0.30);
          const pull = Math.exp(-dx * dx);
          const y = waveY + (node.y - waveY) * pull * (0.92 + 0.07 * hp);
          const near = Math.exp(-Math.pow((x - node.x) / (WW * 0.16), 2));
          const a = 0.22 + 0.5 * near + 0.16 * pull;
          wctx.beginPath(); wctx.arc(x, y, 1 + 1.7 * near, 0, 7);
          wctx.fillStyle = near > 0.45 ? 'rgba(120,165,255,' + a + ')' : 'rgba(140,155,185,' + (a * 0.75) + ')';
          wctx.fill();
        }
      }
      const glowR = 70 + 46 * hp;
      const g = wctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, glowR);
      g.addColorStop(0, 'rgba(27,79,255,.55)'); g.addColorStop(1, 'rgba(27,79,255,0)');
      wctx.fillStyle = g; wctx.beginPath(); wctx.arc(node.x, node.y, glowR, 0, 7); wctx.fill();
      wctx.strokeStyle = 'rgba(27,79,255,.9)'; wctx.lineWidth = 1.4;
      wctx.beginPath(); wctx.arc(node.x, node.y, 7 + Math.sin(wt * 2.2) * 1.2, 0, 7); wctx.stroke();
      wctx.fillStyle = '#7aa5ff'; wctx.beginPath(); wctx.arc(node.x, node.y, 3.4, 0, 7); wctx.fill();
    };

    // Handoff stream: dots emerge from the node and extend along a curve to
    // the rail marker, revealed progressively with scroll. No line appears
    // mid-air: the frontier grows out of the wave, then a faint line settles
    // underneath the dots that have already passed.
    const drawStream = () => {
      if (!hctx) return;
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      if (handoffCanvas.width !== Math.round(window.innerWidth * d)) {
        handoffCanvas.width = window.innerWidth * d;
        handoffCanvas.height = window.innerHeight * d;
      }
      hctx.setTransform(d, 0, 0, d, 0, 0);
      hctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      if (reducedWave) { drawSectionBranches(true); return; }
      if (hp > 0.001 && railPos) {
      const hr = heroSection.getBoundingClientRect();
      const p0 = { x: node.x, y: hr.top + node.y };
      const p3 = railPos;
      const p1 = { x: p0.x + 190, y: p0.y + 14 };          // leaves node along wave flow
      const p2 = { x: p3.x, y: p3.y + 190 };               // arrives vertically into marker
      const pt = (t) => {
        const u = 1 - t;
        return {
          x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x,
          y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y
        };
      };
      const tMax = hp; // frontier position along curve
      // settled line under revealed dots, alpha grows toward frontier
      const segs = 48;
      for (let i = 0; i < segs; i++) {
        const ta = (i / segs) * tMax, tb = ((i + 1) / segs) * tMax;
        const a = pt(ta), b = pt(tb);
        hctx.beginPath(); hctx.moveTo(a.x, a.y); hctx.lineTo(b.x, b.y);
        hctx.strokeStyle = 'rgba(27,79,255,' + (0.42 * hFade * Math.pow(tb, 0.6)) + ')';
        hctx.lineWidth = 1; hctx.stroke();
      }
      // dots: dense near node, tapering, gentle flow pulse toward marker
      for (let t = 0.004; t <= tMax; t += 0.011) {
        const q = pt(t);
        const flow = 0.75 + 0.25 * Math.sin(wt * 3.2 - t * 22);
        const alpha = (0.25 + 0.65 * Math.pow(t, 0.5)) * flow * hFade;
        const r = 2.5 - 1.3 * t;
        hctx.beginPath(); hctx.arc(q.x, q.y, r, 0, 7);
        hctx.fillStyle = 'rgba(122,165,255,' + alpha + ')'; hctx.fill();
      }
      // glowing frontier dot = the expanding tip
      const tip = pt(tMax);
      const tg = hctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 26);
      tg.addColorStop(0, 'rgba(27,79,255,' + (0.5 * hFade) + ')');
      tg.addColorStop(1, 'rgba(27,79,255,0)');
      hctx.fillStyle = tg; hctx.beginPath(); hctx.arc(tip.x, tip.y, 26, 0, 7); hctx.fill();
      hctx.fillStyle = 'rgba(190,212,255,' + (0.95 * hFade) + ')';
      hctx.beginPath(); hctx.arc(tip.x, tip.y, 2.6, 0, 7); hctx.fill();
      }
      drawBranches();
      drawSectionBranches(false);
    };
    // Stack branches: rail expands left into the grid route as the section
    // arrives, and the route returns to the rail at its end. Same dot-stream
    // language as the hero: frontier grows organically, line settles under it.
    const drawBranch = (p0, p3, prog, fade) => {
      if (prog <= 0.001 || fade <= 0.01) return;
      const dir = Math.sign(p3.x - p0.x) || 1;
      const p1 = { x: p0.x + dir * 150, y: p0.y };
      const p2 = { x: p3.x - dir * 170, y: p3.y };
      const pt = (t) => { const u = 1 - t; return {
        x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x,
        y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y }; };
      const segs = 40;
      for (let i = 0; i < segs; i++) {
        const ta = (i / segs) * prog, tb = ((i + 1) / segs) * prog;
        const a = pt(ta), b = pt(tb);
        hctx.beginPath(); hctx.moveTo(a.x, a.y); hctx.lineTo(b.x, b.y);
        hctx.strokeStyle = 'rgba(27,79,255,' + (0.4 * fade * Math.pow(tb, 0.6)) + ')';
        hctx.lineWidth = 1; hctx.stroke();
      }
      for (let t = 0.004; t <= prog; t += 0.013) {
        const q = pt(t);
        const flow = 0.75 + 0.25 * Math.sin(wt * 3.2 - t * 22);
        hctx.beginPath(); hctx.arc(q.x, q.y, 2.4 - 1.2 * t, 0, 7);
        hctx.fillStyle = 'rgba(122,165,255,' + ((0.25 + 0.65 * Math.pow(t, 0.5)) * flow * fade) + ')';
        hctx.fill();
      }
      const tip = pt(prog);
      const tg = hctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, 24);
      tg.addColorStop(0, 'rgba(27,79,255,' + (0.5 * fade) + ')');
      tg.addColorStop(1, 'rgba(27,79,255,0)');
      hctx.fillStyle = tg; hctx.beginPath(); hctx.arc(tip.x, tip.y, 24, 0, 7); hctx.fill();
      hctx.fillStyle = 'rgba(190,212,255,' + (0.95 * fade) + ')';
      hctx.beginPath(); hctx.arc(tip.x, tip.y, 2.5, 0, 7); hctx.fill();
      // junction node where branch leaves the rail / grid
      hctx.fillStyle = 'rgba(122,165,255,' + (0.9 * fade) + ')';
      hctx.beginPath(); hctx.arc(p0.x, p0.y, 3, 0, 7); hctx.fill();
    };
    const drawBranches = () => {
      if (!hctx || !stackGrid || window.innerWidth <= 720) return;
      const gr = stackGrid.getBoundingClientRect();
      if (gr.bottom < -80 || gr.top > window.innerHeight + 80) return;
      const rail = document.getElementById('scrollProgress');
      const rx = rail ? rail.getBoundingClientRect().left + 3.5 : window.innerWidth - 16;
      const route = stackRoute ? stackRoute.getBoundingClientRect() : gr;
      const entry = { x: route.left + route.width * (150 / 900), y: route.top + route.height * (60 / 360) };
      const exitP = { x: route.left + route.width * (750 / 900), y: route.top + route.height * (300 / 360) };
      const fadeFor = (y) => Math.min(1, Math.max(0, (y + 60) / 140)) *
                             Math.min(1, Math.max(0, (window.innerHeight - y + 60) / 140));
      drawBranch({ x: rx, y: entry.y }, entry, bp, fadeFor(entry.y));
      drawBranch(exitP, { x: rx, y: exitP.y }, bp2, fadeFor(exitP.y));
    };

    const drawSectionBranches = (staticMode) => {
      if (!hctx) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      const rail = document.getElementById('scrollProgress');
      const rx = rail ? rail.getBoundingClientRect().left + 3.5 : vw - 16;
      const mobile = vw <= 560;
      let anyVisible = false;
      const drawOne = (y, xEnd, label, light, rawOverride) => {
        if (y < -30 || y > vh + 30) return;
        anyVisible = true;
        const raw = staticMode ? 1 : (rawOverride !== undefined ? rawOverride : Math.min(1, Math.max(0, (vh * 0.88 - y) / (vh * 0.38))));
        const prog = raw * raw * (3 - 2 * raw); // smoothstep, reversible
        const xFront = rx + (xEnd - rx) * prog;
        // dotted ahead: faint dots along the full branch
        for (let x = rx; x >= xEnd; x -= 13) {
          hctx.beginPath(); hctx.arc(x, y, 1.1, 0, 7);
          hctx.fillStyle = light ? 'rgba(27,79,255,.20)' : 'rgba(140,155,185,.20)';
          hctx.fill();
        }
        if (prog > 0.001) {
          // solid settled line behind frontier
          hctx.beginPath(); hctx.moveTo(rx, y); hctx.lineTo(xFront, y);
          hctx.strokeStyle = 'rgba(27,79,255,.55)'; hctx.lineWidth = 1; hctx.stroke();
          // flowing dot-stream on the revealed segment
          if (!staticMode) for (let x = rx; x >= xFront; x -= 13) {
            const t = (rx - x) / Math.max(1, rx - xEnd);
            const flow = 0.75 + 0.25 * Math.sin(wt * 3.2 - t * 22);
            hctx.beginPath(); hctx.arc(x, y, 2.2 - 0.9 * t, 0, 7);
            hctx.fillStyle = 'rgba(122,165,255,' + ((0.3 + 0.6 * t) * flow) + ')'; hctx.fill();
          }
          // junction node on the rail
          hctx.fillStyle = 'rgba(122,165,255,.9)';
          hctx.beginPath(); hctx.arc(rx, y, 3, 0, 7); hctx.fill();
          // frontier glow while expanding
          if (!staticMode && prog < 0.999) {
            const tg = hctx.createRadialGradient(xFront, y, 0, xFront, y, 22);
            tg.addColorStop(0, 'rgba(27,79,255,.5)'); tg.addColorStop(1, 'rgba(27,79,255,0)');
            hctx.fillStyle = tg; hctx.beginPath(); hctx.arc(xFront, y, 22, 0, 7); hctx.fill();
            hctx.fillStyle = 'rgba(190,212,255,.95)';
            hctx.beginPath(); hctx.arc(xFront, y, 2.5, 0, 7); hctx.fill();
          }
        }
        // inboard diamond node + label: dim until frontier arrives, then lit
        const lit = prog >= 0.999;
        const nodeA = lit ? 1 : 0.3 + 0.4 * prog;
        hctx.save(); hctx.translate(xEnd, y); hctx.rotate(Math.PI / 4);
        if (lit) { hctx.shadowColor = 'rgba(27,79,255,.8)'; hctx.shadowBlur = 10; }
        hctx.fillStyle = 'rgba(27,79,255,' + nodeA + ')';
        hctx.fillRect(-4, -4, 8, 8); hctx.restore();
        if (label) {
          hctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
          try { hctx.letterSpacing = '2px'; } catch (e) {}
          hctx.textBaseline = 'middle';
          if (mobile) { // label sits left of the short branch, right-aligned
            hctx.textAlign = 'right';
            hctx.fillStyle = light ? 'rgba(20,40,120,' + (lit ? .9 : .45) + ')'
                                   : 'rgba(160,180,220,' + (lit ? .95 : .45) + ')';
            hctx.fillText(label, xEnd - 14, y);
          } else {
            hctx.textAlign = 'left';
            hctx.fillStyle = light ? 'rgba(20,40,120,' + (lit ? .9 : .45) + ')'
                                   : 'rgba(160,180,220,' + (lit ? .95 : .45) + ')';
            hctx.fillText(label, xEnd + 16, y - 15);
          }
          try { hctx.letterSpacing = '0px'; } catch (e) {}
        }
      };
      branchDefs.forEach(b => {
        const r = b.el.getBoundingClientRect();
        const y = r.top + (mobile ? 34 : 52);
        let xEnd;
        if (mobile) xEnd = rx - 64; // short branch; label carries the meaning
        else {
          const c = b.el.querySelector('.container');
          xEnd = c ? c.getBoundingClientRect().left + 40 : vw * 0.08;
        }
        drawOne(y, xEnd, b.label, b.el.classList.contains('proof-light'));
      });
      if (footerEl) { // terminus: rail turns horizontal as the footer divider
        const fr = footerEl.getBoundingClientRect();
        const rem = document.documentElement.scrollHeight - vh - window.scrollY;
        drawOne(fr.top + 2, mobile ? 20 : 40, '', false,
                Math.min(1, Math.max(0, 1 - rem / (vh * 0.55))));
      }
      branchActive = anyVisible;
    };
    const waveLoop = () => {
      if (!document.hidden && (waveVisible || hp > 0.001 || bp > 0.001 || bp2 > 0.001 || branchActive)) { wt += 0.016; if (waveVisible) drawWave(); drawStream(); }
      requestAnimationFrame(waveLoop);
    };
    sizeWave(); drawWave();
    if (!reducedWave) requestAnimationFrame(waveLoop);
    new IntersectionObserver(e => { waveVisible = e[0].isIntersecting; }).observe(waveCanvas);
    const updateHandoff = () => {
      if (reducedWave) { drawStream(); return; }
      const hr = heroSection.getBoundingClientRect();
      const exit = -hr.top / (hr.height * 0.55);
      const rawHp = Math.min(1, Math.max(0, (exit - 0.08) / 0.87));
      hp = rawHp * rawHp * (3 - 2 * rawHp); // smoothstep: frontier eases out of node
      hFade = 1 - Math.min(1, Math.max(0, (exit - 1.02) / 0.33)); // rail takes over
      const rail = document.getElementById('scrollProgress');
      const marker = rail ? rail.querySelector('.sp-marker') : null;
      if (marker) { const mr = marker.getBoundingClientRect(); railPos = { x: mr.left + 3.5, y: mr.top + 3.5 }; }
      waveCanvas.style.opacity = 1 - hp * 0.55;
      if (stackGrid) {
        const gr = stackGrid.getBoundingClientRect(), vh = window.innerHeight;
        const raw = Math.min(1, Math.max(0, (vh * 0.88 - gr.top) / (vh * 0.42)));
        bp = raw * raw * (3 - 2 * raw);
        const raw2 = Math.min(1, Math.max(0, (vh * 0.72 - gr.top) / (vh * 0.42)));
        bp2 = raw2 * raw2 * (3 - 2 * raw2);
        if (stackRoute) stackRoute.style.opacity = 0.3 + 0.7 * bp;
      }
      drawStream();
    };
    window.addEventListener('scroll', updateHandoff, { passive: true });
    window.addEventListener('resize', () => { sizeWave(); drawWave(); updateHandoff(); }, { passive: true });
    updateHandoff();
  }

  // ── Animated stat counters ──
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animateCount = (el) => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion || isNaN(target)) { el.textContent = target + suffix; return; }
    const dur = 1400;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const statObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCount(entry.target);
        statObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.stat-number[data-count],.stat strong[data-count]').forEach(el => statObserver.observe(el));


  // ── Prefill contact form from tool results (?from=quiz|calc) ──
  (function prefillContact() {
    var params = new URLSearchParams(window.location.search);
    var from = params.get('from');
    if (!from) return;
    var msgBox = document.querySelector('#contact-form textarea[name="message"]');
    if (!msgBox) return;
    var money = function (v) { return '$' + Number(v).toLocaleString('en-US'); };
    var msg = '';
    if (from === 'quiz') {
      var recs = (params.get('recs') || '').split(' | ').filter(Boolean);
      msg = 'Hi, I took the IT Health Check on your site and scored ' +
        params.get('score') + ' out of ' + params.get('max') + ' (' + params.get('tier') + ').';
      if (recs.length) {
        msg += '\n\nSuggested next steps from my results:\n' +
          recs.map(function (r) { return '\u2022 ' + r; }).join('\n');
      }
      msg += "\n\nI'd like to discuss what this means for my practice.";
    } else if (from === 'calc') {
      var total = parseFloat(params.get('total')) || 0;
      msg = 'Hi, I ran the Cost of Doing Nothing calculator on your site. ' +
        'My estimated annual cost: ' + money(total) +
        ' (about ' + money(Math.round(total / 12)) + '/month).' +
        '\n\nBreakdown:' +
        '\n\u2022 Productivity drain: ' + money(params.get('drag')) +
        '\n\u2022 Downtime losses: ' + money(params.get('down')) +
        '\n\u2022 Estimated recoverable: ' + money(params.get('save')) +
        '\n\nMy inputs: ' + params.get('staff') + ' staff \u00b7 ' + money(params.get('rate')) + '/hr \u00b7 ' +
        params.get('hrs') + ' hrs lost per employee/month \u00b7 ' + params.get('events') + ' downtime events/yr \u00b7 ' +
        params.get('evhrs') + ' hrs/event \u00b7 ' + money(params.get('revhr')) + ' revenue lost per downtime hour.' +
        "\n\nI'd like to talk it through.";
    }
    if (msg) msgBox.value = msg;
  })();


  // ── Blog: article audio player ──
  (function () {
    var player = document.getElementById('audioPlayer');
    if (!player) return;
    var audio = document.getElementById('articleAudio');
    var playBtn = document.getElementById('audioPlay');
    var track = document.getElementById('audioTrack');
    var fill = document.getElementById('audioFill');
    var time = document.getElementById('audioTime');
    var icon = playBtn.querySelector('.fa');
    function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function update() { icon.className = 'fa ' + (audio.paused ? 'fa-play' : 'fa-pause'); }
    playBtn.addEventListener('click', function () { if (audio.paused) audio.play(); else audio.pause(); });
    audio.addEventListener('play', update);
    audio.addEventListener('pause', update);
    audio.addEventListener('ended', update);
    audio.addEventListener('loadedmetadata', function () { time.textContent = '0:00 / ' + fmt(audio.duration); });
    audio.addEventListener('timeupdate', function () {
      if (audio.duration) fill.style.width = (audio.currentTime / audio.duration * 100) + '%';
      time.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
    });
    audio.addEventListener('error', function () {
      time.textContent = 'Audio unavailable';
      playBtn.disabled = true;
      playBtn.style.opacity = '0.4';
      playBtn.style.cursor = 'default';
    });
    track.addEventListener('click', function (e) {
      var r = track.getBoundingClientRect();
      if (audio.duration) audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration;
    });
    update();
  })();


  // ── Hero rotating practice tasks ──
  (function () {
    var panel = document.getElementById('heroPanel');
    if (!panel) return;
    var tasks = panel.querySelectorAll('.wf-task');
    var bars = panel.querySelectorAll('.wf-bar');
    var stage = document.getElementById('heroStage');
    var toggle = document.getElementById('wfToggle');
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var i = 0, timer = null, paused = reduced;
    function show(n) {
      i = (n + tasks.length) % tasks.length;
      tasks.forEach(function (el, k) { el.classList.toggle('is-active', k === i); });
      bars.forEach(function (el, k) { el.classList.toggle('is-on', k <= i); });
      if (stage) stage.textContent = tasks[i].getAttribute('data-stage');
    }
    function start() { if (!paused && !timer) timer = setInterval(function () { show(i + 1); }, 2800); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function syncToggle() {
      toggle.textContent = paused ? 'Play' : 'Pause';
      toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
    }
    toggle.addEventListener('click', function () { paused = !paused; syncToggle(); paused ? stop() : start(); });
    panel.addEventListener('mouseenter', stop);
    panel.addEventListener('mouseleave', start);
    panel.addEventListener('focusin', stop);
    panel.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    syncToggle(); show(0); start();
  })();


  // ── Workflow panels animate continuously (CSS loops, no on-screen gate) ──


  // ── Closing typewriter: rotating workflow phrase ──
  (function () {
    var el = document.getElementById('twPhrase');
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // static first phrase
    var phrases = ['front desk', 'scheduling', 'prior auth', 'claims'];
    var pi = 0, ci = phrases[0].length, deleting = true;
    function tick() {
      var word = phrases[pi];
      if (deleting) {
        ci--;
        el.textContent = word.slice(0, ci);
        if (ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; setTimeout(tick, 380); return; }
        setTimeout(tick, 34);
      } else {
        word = phrases[pi]; ci++;
        el.textContent = word.slice(0, ci);
        if (ci === word.length) { deleting = true; setTimeout(tick, 1750); return; }
        setTimeout(tick, 62);
      }
    }
    setTimeout(tick, 1750);
  })();

  // ── California privacy choices: Do Not Sell/Share + GPC ──
  (function () {
    var key = 'kouaider_privacy_optout';
    var stored = false;
    try { stored = localStorage.getItem(key) === '1'; } catch (e) {}
    var gpc = navigator.globalPrivacyControl === true;
    var optedOut = stored || gpc;
    document.querySelectorAll('[data-privacy-status]').forEach(function (el) {
      if (!optedOut) return;
      el.hidden = false;
      el.textContent = 'Opt-Out Request Honored';
    });
    var detail = document.querySelector('[data-privacy-status-detail]');
    var outBtn = document.querySelector('[data-privacy-optout]');
    var inBtn = document.querySelector('[data-privacy-optin]');
    if (detail) {
      detail.textContent = gpc
        ? 'Opt-Out Request Honored. Your browser sent a Global Privacy Control signal, so Google Analytics is blocked on this browser.'
        : stored
          ? 'Opt-Out Request Honored. Google Analytics is blocked on this browser.'
          : 'You have not opted out on this browser. Google Analytics may run on this site.';
    }
    if (outBtn) {
      outBtn.hidden = optedOut;
      outBtn.addEventListener('click', function () {
        try { localStorage.setItem(key, '1'); } catch (e) {}
        window.location.reload();
      });
    }
    if (inBtn) {
      inBtn.hidden = !stored || gpc;
      inBtn.addEventListener('click', function () {
        try { localStorage.removeItem(key); } catch (e) {}
        window.location.reload();
      });
    }
  })();

  // ── Footer year ──
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

})();