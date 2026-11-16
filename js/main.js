/* =========================================================
   ShadowLeRawr — "Ember Den" interactions
   (tabs, lurking eyes, embers, avatar boop, easter egg)
   ========================================================= */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Footer year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Wiggly title letters ---------- */
  const titleText = $('.title_text');
  if (titleText) {
    const word = titleText.textContent;
    titleText.textContent = '';
    [...word].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i);
      s.textContent = c;
      s.setAttribute('aria-hidden', 'true');
      titleText.appendChild(s);
    });
  }

  /* ---------- Stagger the link buttons ---------- */
  const stagger = (panel) => {
    $$('.link', panel).forEach((a, n) => {
      a.style.setProperty('--n', n);
      // restart the pop-in animation
      a.style.animation = 'none';
      void a.offsetWidth;
      a.style.animation = '';
    });
  };

  /* ---------- Tabs ---------- */
  const tabs = $$('.tab');
  const tabBar = $('.tabs');
  const fury = $('#fury');

  /* ---------- 18+ gate ----------
     Asks EVERY time the NSFW tab is opened. Nothing is remembered:
     no cookies, no local or session storage. */
  const gate = $('#gate');
  const gated = $('#gated');
  const lockNsfw = () => {
    if (!gate || !gated) return;
    gate.hidden = false;
    gated.hidden = true;
  };
  const unlockNsfw = () => {
    if (!gate || !gated) return;
    gate.hidden = true;
    gated.hidden = false;
    stagger(gated);
  };

  /* ---------- Fury's growl (made with Web Audio, no sound file) ---------- */
  let audio = null;
  function playGrowl() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      audio = audio || new AC();
      if (audio.state === 'suspended') audio.resume();
      const ac = audio;
      const t = ac.currentTime + 0.02;
      const len = 1.0;

      // low rumbling throat: a wobbling sawtooth...
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(62, t);
      osc.frequency.linearRampToValueAtTime(48, t + len);
      const wobble = ac.createOscillator();
      wobble.frequency.value = 7;
      const wobbleAmt = ac.createGain();
      wobbleAmt.gain.value = 6;
      wobble.connect(wobbleAmt).connect(osc.frequency);

      // ...plus breathy noise
      const noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const noise = ac.createBufferSource();
      noise.buffer = noiseBuf;
      const band = ac.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 320;
      band.Q.value = 0.9;
      const noiseGain = ac.createGain();
      noiseGain.gain.value = 0.55;

      // the rattle in a growl
      const rattle = ac.createGain();
      rattle.gain.value = 0.6;
      const rattleLfo = ac.createOscillator();
      rattleLfo.frequency.value = 24;
      const rattleAmt = ac.createGain();
      rattleAmt.gain.value = 0.4;
      rattleLfo.connect(rattleAmt).connect(rattle.gain);

      const shaper = ac.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < curve.length; i++) { const x = (i * 2) / curve.length - 1; curve[i] = Math.tanh(x * 3); }
      shaper.curve = curve;

      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 950;

      // swell in, hold, fade out
      const env = ac.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(0.32, t + 0.12);
      env.gain.setValueAtTime(0.32, t + len * 0.6);
      env.gain.exponentialRampToValueAtTime(0.0001, t + len);

      osc.connect(rattle);
      noise.connect(band).connect(noiseGain).connect(rattle);
      rattle.connect(shaper).connect(lp).connect(env).connect(ac.destination);

      [osc, wobble, rattleLfo, noise].forEach((n) => { n.start(t); n.stop(t + len + 0.05); });
    } catch { /* sound is just a bonus */ }
  }

  function selectTab(tab, { focus = false, fromHash = false } = {}) {
    const idx = tabs.indexOf(tab);
    if (idx < 0) return;
    const already = tab.getAttribute('aria-selected') === 'true';

    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    tabBar.style.setProperty('--tab', idx);
    if (focus) tab.focus();

    const panel = $('#' + tab.getAttribute('aria-controls'));
    const isNsfw = tab.dataset.hash === 'nsfw';
    // opening the NSFW tab (or leaving it) always locks it again
    if (!already) lockNsfw();
    if (!already) {
      stagger(panel);
      // Fury narrows his eyes at you for a moment
      if (fury && !reduceMotion) {
        fury.classList.add('glare');
        clearTimeout(fury._t);
        fury._t = setTimeout(() => fury.classList.remove('glare'), 900);
      }
    }
    // he does not like strangers poking around the NSFW tab
    const growling = isNsfw && !gate.hidden;
    if (fury) {
      if (growling && !already) {
        fury.classList.remove('growl');
        void fury.offsetWidth; // restart the shake
      }
      fury.classList.toggle('growl', growling);
    }
    // growl out loud, but only when someone clicked (browsers block sound otherwise)
    if (growling && !already && !fromHash) playGrowl();
    if (!fromHash) history.replaceState(null, '', '#' + tab.dataset.hash);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(tab);
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, { focus: true }); }
    });
  });

  // open the tab named in the URL (e.g. shadowlerawr.com/#other)
  const fromHash = () => {
    const h = location.hash.replace('#', '');
    const t = tabs.find((x) => x.dataset.hash === h) || tabs[0];
    selectTab(t, { fromHash: true });
  };
  fromHash();
  stagger($('#panel-sfw'));
  window.addEventListener('hashchange', fromHash);

  /* ---------- 18+ gate buttons ---------- */
  $('#gate-yes')?.addEventListener('click', () => {
    unlockNsfw();
    fury?.classList.remove('growl'); // vouched for, he relaxes
  });
  $('#gate-no')?.addEventListener('click', () => selectTab(tabs[0], { focus: true }));

  /* ---------- Fury: the walls have ears ---------- */
  if (fury && !reduceMotion) {
    // eyes follow the cursor, ears swivel toward it
    const look = (x, y) => {
      const r = fury.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.6;
      const dx = Math.max(-1, Math.min(1, (x - cx) / (innerWidth / 2)));
      const dy = Math.max(-1, Math.min(1, (y - cy) / (innerHeight / 2)));
      fury.style.setProperty('--px', (dx * 7).toFixed(1) + 'px');
      fury.style.setProperty('--py', (dy * 2).toFixed(1) + 'px');
      fury.style.setProperty('--ear', (dx * 10).toFixed(1) + 'deg');
    };
    window.addEventListener('pointermove', (e) => look(e.clientX, e.clientY), { passive: true });
    window.addEventListener('pointerdown', (e) => look(e.clientX, e.clientY), { passive: true });

    // on phones (no mouse) he glances around on his own
    if (!window.matchMedia('(hover: hover)').matches) {
      setInterval(() => look(Math.random() * innerWidth, Math.random() * innerHeight), 2200);
    }

    // he perks up and listens when you go near a link
    $$('.link, .tab, .btn').forEach((el) => {
      el.addEventListener('pointerenter', () => fury.classList.add('listen'));
      el.addEventListener('pointerleave', () => fury.classList.remove('listen'));
      el.addEventListener('focus', () => fury.classList.add('listen'));
      el.addEventListener('blur', () => fury.classList.remove('listen'));
    });

    const blink = () => {
      fury.classList.add('blink');
      setTimeout(() => fury.classList.remove('blink'), 140);
      if (Math.random() < 0.25) setTimeout(() => {
        fury.classList.add('blink');
        setTimeout(() => fury.classList.remove('blink'), 140);
      }, 300);
      setTimeout(blink, 2500 + Math.random() * 4500);
    };
    setTimeout(blink, 4000);

    // random ear twitches: something somewhere made a noise
    const twitch = () => {
      const side = Math.random() < 0.5 ? 'twitch-l' : 'twitch-r';
      fury.classList.remove('twitch-l', 'twitch-r');
      void fury.offsetWidth;
      fury.classList.add(side);
      setTimeout(() => fury.classList.remove(side), 400);
      setTimeout(twitch, 3000 + Math.random() * 6000);
    };
    setTimeout(twitch, 2500);
  }

  /* ---------- Avatar boop ---------- */
  const avatar = $('#avatar');
  const bubble = $('#bubble');
  const lines = ['rawr!', 'boop!', 'hi hi!', 'nyeh :3', '*happy dragon noises*', 'mlem', 'RAWR!!', 'hehe', '♥'];
  const sparks = ['❤️', '🔥', '✨', '💖', '🐉'];
  let boops = 0;
  let bubbleTimer;
  let boopReset;

  function burst(x, y, count = 10, set = sparks) {
    if (reduceMotion) return;
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'spark';
      s.textContent = set[Math.floor(Math.random() * set.length)];
      const ang = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 90;
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(ang) * dist - 40 + 'px');
      s.style.setProperty('--r', (Math.random() * 80 - 40) + 'deg');
      document.body.appendChild(s);
      s.addEventListener('animationend', () => s.remove());
    }
  }

  avatar?.addEventListener('click', (e) => {
    boops++;
    clearTimeout(boopReset);
    boopReset = setTimeout(() => { boops = 0; }, 2500);

    avatar.classList.remove('boop');
    void avatar.offsetWidth;
    avatar.classList.add('boop');

    const r = avatar.getBoundingClientRect();
    const x = e.clientX || r.left + r.width / 2;
    const y = e.clientY || r.top + r.height / 2;

    if (boops >= 5) {
      boops = 0;
      fireMode();
      bubble.textContent = 'ok ok I\'m awake 🔥';
      burst(x, y, 24, ['🔥', '🔥', '💥', '✨']);
    } else {
      bubble.textContent = lines[Math.floor(Math.random() * lines.length)];
      burst(x, y);
    }
    bubble.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 1400);
  });

  /* ---------- Embers ---------- */
  const canvas = $('#embers');
  const ctx = canvas?.getContext('2d');
  let embers = [];
  let W = 0, H = 0, dpr = 1;
  let boost = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.width = innerWidth * dpr;
    H = canvas.height = innerHeight * dpr;
    const target = Math.round(Math.min(70, (innerWidth * innerHeight) / 22000));
    while (embers.length < target) embers.push(newEmber(true));
    embers.length = target;
  }

  function newEmber(anywhere = false) {
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 10 * dpr,
      r: (Math.random() * 1.8 + 0.6) * dpr,
      vy: (Math.random() * 0.5 + 0.25) * dpr,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: Math.random() * 0.02 + 0.005,
      life: Math.random() * 0.5 + 0.5,
      hue: 10 + Math.random() * 35,
    };
  }

  function tick() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const speed = 1 + boost;
    for (const p of embers) {
      p.y -= p.vy * speed;
      p.sway += p.swaySpeed;
      p.x += Math.sin(p.sway) * 0.4 * dpr;
      const fade = Math.max(0, Math.min(1, p.y / H)) * p.life;
      if (p.y < -10) Object.assign(p, newEmber());

      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, `hsla(${p.hue + 20}, 100%, 75%, ${fade})`);
      g.addColorStop(0.3, `hsla(${p.hue}, 100%, 55%, ${fade * 0.6})`);
      g.addColorStop(1, `hsla(${p.hue}, 100%, 50%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    boost *= 0.97;
    requestAnimationFrame(tick);
  }

  if (ctx && !reduceMotion) {
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(tick);
  }

  /* ---------- Easter eggs: boop 5x fast, or type "rawr" ---------- */
  function fireMode() {
    document.body.classList.add('fire-mode');
    boost = 8;
    setTimeout(() => document.body.classList.remove('fire-mode'), 1800);
  }

  let typed = '';
  window.addEventListener('keydown', (e) => {
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-4);
    if (typed === 'rawr') {
      fireMode();
      burst(innerWidth / 2, innerHeight / 2, 30, ['🔥', '🐉', '✨']);
    }
  });
})();
