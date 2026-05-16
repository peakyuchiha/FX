/* =========================================================
   FX ONYX — Shared front-end logic
   - Theme toggle (persisted)
   - Mobile nav
   - Active link highlighting
   - Scroll-based reveal animations
   - Animated candlestick chart (Web Animations / SVG)
   - Live-feel ticker generation
   - Live signals simulation (signals.html)
   - Course tier filtering (learn.html)
   - Booking slot selection (mentorship.html)
   ========================================================= */

(() => {
  'use strict';

  /* ---------- Theme ---------- */
  const THEME_KEY = 'fxonyx-theme';
  const root = document.documentElement;

  const applyTheme = (t) => {
    root.setAttribute('data-theme', t);
    const btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(b => {
      b.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
      b.querySelector('[data-icon-dark]')?.classList.toggle('hidden', t === 'light');
      b.querySelector('[data-icon-light]')?.classList.toggle('hidden', t !== 'light');
    });
  };

  const stored = localStorage.getItem(THEME_KEY);
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  applyTheme(stored || (prefersLight ? 'light' : 'dark'));

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-theme-toggle]');
    if (!t) return;
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });

  /* ---------- Mobile nav ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-nav-toggle]');
    if (!t) return;
    const links = document.querySelector('.nav__links');
    links?.classList.toggle('is-open');
  });
  // Close nav when clicking a link
  document.addEventListener('click', (e) => {
    if (e.target.closest('.nav__link')) {
      document.querySelector('.nav__links')?.classList.remove('is-open');
    }
  });

  /* ---------- Active nav link ---------- */
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav__link').forEach(a => {
    const href = a.getAttribute('href');
    if (href && (href === path || (path === '' && href === 'index.html'))) {
      a.classList.add('is-active');
    }
  });

  /* ---------- Scroll reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('is-visible');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---------- Animate progress bars on view ---------- */
  const pio = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        const bar = en.target.querySelector('.progress__bar');
        const v = en.target.dataset.progress || '0';
        if (bar) requestAnimationFrame(() => { bar.style.width = v + '%'; });
        pio.unobserve(en.target);
      }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-progress]').forEach(el => pio.observe(el));

  /* ---------- Animated candlestick chart (Hero) ----------
     Renders a stylized OHLC chart inside an <svg data-chart="hero">.
     The "last candle" gently breathes and the price ticks live.
  */
  const heroSvg = document.querySelector('[data-chart="hero"]');
  if (heroSvg) {
    const W = 640, H = 280, P = 28;
    heroSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    heroSvg.setAttribute('preserveAspectRatio', 'none');

    // Generate seeded random walk OHLC
    const N = 48;
    let price = 1.0850;
    const candles = [];
    for (let i = 0; i < N; i++) {
      const open = price;
      const drift = (Math.sin(i / 6) * 0.0015) + (Math.random() - 0.5) * 0.0022;
      const close = open + drift;
      const high = Math.max(open, close) + Math.random() * 0.0012;
      const low  = Math.min(open, close) - Math.random() * 0.0012;
      candles.push({ open, close, high, low });
      price = close;
    }
    const all = candles.flatMap(c => [c.high, c.low]);
    const min = Math.min(...all);
    const max = Math.max(...all);
    const range = max - min || 1;
    const yScale = (v) => P + (1 - (v - min) / range) * (H - P * 2);
    const cw = (W - P * 2) / N;
    const bodyW = Math.max(3, cw * 0.55);

    // Grid
    const gridLines = [];
    for (let i = 0; i < 5; i++) {
      const y = P + (H - P * 2) * (i / 4);
      gridLines.push(`<line x1="${P}" x2="${W - P}" y1="${y}" y2="${y}" />`);
    }

    // Candles
    const candleEls = candles.map((c, i) => {
      const x = P + i * cw + (cw - bodyW) / 2;
      const xMid = P + i * cw + cw / 2;
      const up = c.close >= c.open;
      const top = yScale(Math.max(c.open, c.close));
      const bot = yScale(Math.min(c.open, c.close));
      const color = up ? 'var(--emerald)' : 'var(--crimson)';
      const last = i === candles.length - 1 ? ' last' : '';
      return `
        <g class="candle${last}">
          <line x1="${xMid}" x2="${xMid}" y1="${yScale(c.high)}" y2="${yScale(c.low)}" stroke="${color}" stroke-width="1" opacity=".7"/>
          <rect x="${x}" y="${top}" width="${bodyW}" height="${Math.max(2, bot - top)}"
                fill="${color}" rx="1" opacity="${up ? .95 : .9}"/>
        </g>`;
    }).join('');

    // Price line (close path)
    const linePts = candles.map((c, i) => {
      const x = P + i * cw + cw / 2;
      const y = yScale(c.close);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');

    // Area fill
    const areaPts = `${linePts} L ${W - P} ${H - P} L ${P} ${H - P} Z`;

    heroSvg.innerHTML = `
      <defs>
        <linearGradient id="fxAreaGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="var(--emerald)" stop-opacity=".25"/>
          <stop offset="100%" stop-color="var(--emerald)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <g class="grid">${gridLines.join('')}</g>
      <path d="${areaPts}" fill="url(#fxAreaGrad)" />
      <path d="${linePts}" fill="none" stroke="var(--emerald)" stroke-width="1.4" opacity=".9"/>
      ${candleEls}
    `;

    // Price ticker on the hero header
    const priceEl = document.querySelector('[data-hero-price]');
    const deltaEl = document.querySelector('[data-hero-delta]');
    if (priceEl && deltaEl) {
      let p = candles[candles.length - 1].close;
      const base = p;
      setInterval(() => {
        p += (Math.random() - 0.5) * 0.0008;
        priceEl.textContent = p.toFixed(4);
        const d = ((p - base) / base) * 100;
        deltaEl.textContent = (d >= 0 ? '+' : '') + d.toFixed(2) + '%';
        deltaEl.classList.toggle('is-down', d < 0);
      }, 1500);
    }
  }

  /* ---------- Mini chart (signals dashboard side panel) ---------- */
  document.querySelectorAll('[data-chart="mini"]').forEach((svg) => {
    const W = 360, H = 120, P = 6;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'none');
    const N = 60;
    let v = 50;
    const pts = [];
    for (let i = 0; i < N; i++) {
      v += (Math.random() - 0.45) * 6;
      v = Math.max(10, Math.min(90, v));
      pts.push(v);
    }
    const path = pts.map((y, i) => {
      const x = P + (i / (N - 1)) * (W - P * 2);
      const py = P + (1 - y / 100) * (H - P * 2);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${py.toFixed(1)}`;
    }).join(' ');
    const area = `${path} L ${W - P} ${H - P} L ${P} ${H - P} Z`;
    svg.innerHTML = `
      <defs>
        <linearGradient id="miniGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="var(--emerald)" stop-opacity=".4"/>
          <stop offset="100%" stop-color="var(--emerald)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${area}" fill="url(#miniGrad)"/>
      <path d="${path}" fill="none" stroke="var(--emerald)" stroke-width="1.6"/>
    `;
  });

  /* ---------- Ticker generation ---------- */
  const tickerEl = document.querySelector('[data-ticker]');
  if (tickerEl) {
    const pairs = [
      ['EUR/USD', 1.0852, 0.12], ['GBP/USD', 1.2734, -0.05],
      ['USD/JPY', 156.81, 0.31], ['XAU/USD', 2392.40, 0.78],
      ['BTC/USD', 67320, -1.02], ['AUD/USD', 0.6612, 0.04],
      ['USD/CAD', 1.3645, -0.18], ['NZD/USD', 0.6088, 0.21],
      ['USD/CHF', 0.9012, -0.07], ['ETH/USD', 3185.20, 0.95],
    ];
    const renderItem = (p) => {
      const cls = p[2] >= 0 ? 'up' : 'down';
      const arrow = p[2] >= 0 ? '▲' : '▼';
      return `<span class="ticker__item">
        <span class="sym">${p[0]}</span>
        <span>${p[1].toFixed(p[1] > 100 ? 2 : 4)}</span>
        <span class="${cls}">${arrow} ${Math.abs(p[2]).toFixed(2)}%</span>
      </span>`;
    };
    const items = pairs.map(renderItem).join('');
    // duplicate for seamless loop
    tickerEl.innerHTML = items + items;
  }

  /* ---------- Course tier filtering ---------- */
  const tierTabs = document.querySelectorAll('[data-tier-tab]');
  if (tierTabs.length) {
    tierTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const tier = tab.dataset.tierTab;
        tierTabs.forEach(t => t.classList.toggle('is-active', t === tab));
        document.querySelectorAll('[data-tier]').forEach(card => {
          const show = tier === 'all' || card.dataset.tier === tier;
          card.style.display = show ? '' : 'none';
        });
      });
    });
  }

  /* ---------- Booking slot selection ---------- */
  document.querySelectorAll('[data-slots]').forEach(group => {
    group.addEventListener('click', (e) => {
      const s = e.target.closest('.slot');
      if (!s) return;
      group.querySelectorAll('.slot').forEach(x => x.classList.remove('is-active'));
      s.classList.add('is-active');
      const out = document.querySelector('[data-selected-slot]');
      if (out) out.textContent = s.textContent.trim();
    });
  });

  // Booking form (placeholder)
  const bookingForm = document.querySelector('[data-booking-form]');
  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const status = document.querySelector('[data-booking-status]');
      if (status) {
        status.textContent = 'Request received. A mentor will confirm within 24h.';
        status.style.color = 'var(--emerald)';
      }
      bookingForm.reset();
      document.querySelectorAll('[data-slots] .slot').forEach(x => x.classList.remove('is-active'));
    });
  }

  /* ---------- Live signals simulation ---------- */
  const signalsRoot = document.querySelector('[data-signals]');
  if (signalsRoot) {
    const seed = [
      { pair: 'EUR/USD', side: 'buy',  entry: 1.0820, sl: 1.0780, tp: 1.0900, price: 1.0848 },
      { pair: 'GBP/JPY', side: 'sell', entry: 199.40, sl: 200.10, tp: 197.80, price: 198.92 },
      { pair: 'XAU/USD', side: 'buy',  entry: 2370.0, sl: 2348.0, tp: 2412.0, price: 2389.4 },
      { pair: 'USD/JPY', side: 'sell', entry: 157.20, sl: 157.90, tp: 155.40, price: 156.78 },
      { pair: 'BTC/USD', side: 'buy',  entry: 65800,  sl: 64500,  tp: 69400,  price: 67120 },
    ];

    const fmt = (v) => v >= 100 ? v.toFixed(2) : v.toFixed(4);

    const card = (s, idx) => {
      const dir = s.side === 'buy' ? 1 : -1;
      const dist = Math.abs(s.tp - s.entry);
      const moved = (s.price - s.entry) * dir;
      const pct = Math.max(-1, Math.min(1, moved / dist));
      const pnl = (pct * 100).toFixed(2);
      const pnlCls = pnl >= 0 ? 'up' : 'down';
      const lvlPct = Math.max(0, Math.min(100, 50 + pct * 50));
      return `
        <article class="signal reveal" data-idx="${idx}">
          <span class="signal__side ${s.side}">${s.side.toUpperCase()}</span>
          <div>
            <div class="signal__pair">
              <span class="live-dot" aria-hidden="true"></span>
              <strong>${s.pair}</strong>
              <span class="text-mute" style="margin-left:4px">@ <span data-price>${fmt(s.price)}</span></span>
            </div>
            <div class="signal__levels mt-8">
              <span>Entry <b>${fmt(s.entry)}</b></span>
              <span>SL <b style="color:var(--crimson)">${fmt(s.sl)}</b></span>
              <span>TP <b style="color:var(--emerald)">${fmt(s.tp)}</b></span>
            </div>
            <div class="lvls" aria-hidden="true">
              <span class="lvls__price" data-lvl style="left:${lvlPct}%"></span>
            </div>
          </div>
          <div class="signal__pnl ${pnlCls}" data-pnl>${pnl >= 0 ? '+' : ''}${pnl}%</div>
        </article>
      `;
    };

    signalsRoot.innerHTML = seed.map(card).join('');
    // Re-observe new reveals
    signalsRoot.querySelectorAll('.reveal').forEach(el => io.observe(el));

    // Live tick simulation
    setInterval(() => {
      seed.forEach((s, i) => {
        const vol = s.pair === 'BTC/USD' ? 80 : (s.pair === 'XAU/USD' ? 1.2 : 0.0008);
        s.price += (Math.random() - 0.5) * vol;
        const root = signalsRoot.querySelector(`[data-idx="${i}"]`);
        if (!root) return;
        const dir = s.side === 'buy' ? 1 : -1;
        const dist = Math.abs(s.tp - s.entry);
        const moved = (s.price - s.entry) * dir;
        const pct = Math.max(-1, Math.min(1, moved / dist));
        const pnl = (pct * 100);
        const pnlEl = root.querySelector('[data-pnl]');
        const priceEl = root.querySelector('[data-price]');
        const lvlEl = root.querySelector('[data-lvl]');
        if (priceEl) priceEl.textContent = fmt(s.price);
        if (pnlEl) {
          pnlEl.textContent = (pnl >= 0 ? '+' : '') + pnl.toFixed(2) + '%';
          pnlEl.classList.toggle('up', pnl >= 0);
          pnlEl.classList.toggle('down', pnl < 0);
        }
        if (lvlEl) lvlEl.style.left = Math.max(0, Math.min(100, 50 + pct * 50)) + '%';
      });
    }, 1400);

    // KPI win-rate animation
    const kpis = document.querySelectorAll('[data-kpi]');
    kpis.forEach(k => {
      const target = parseFloat(k.dataset.kpi);
      const suffix = k.dataset.suffix || '';
      const dec = parseInt(k.dataset.dec || '0', 10);
      let cur = 0;
      const start = performance.now();
      const dur = 1400;
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        cur = target * eased;
        k.textContent = cur.toFixed(dec) + suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- Year ---------- */
  const yEl = document.querySelector('[data-year]');
  if (yEl) yEl.textContent = new Date().getFullYear();
})();
