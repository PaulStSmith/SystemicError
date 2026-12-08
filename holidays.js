/* Shared seasonal decoration. Calendar dates always use US Eastern Time. */
(function (root) {
  'use strict';
  const eastern = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric'
  });
  function nthWeekday(year, month, weekday, nth) {
    const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    return 1 + (weekday - first + 7) % 7 + (nth - 1) * 7;
  }
  // UTC arithmetic here represents calendar days, not instants in Eastern Time.
  function calendarDay(year, month, day) { return Date.UTC(year, month - 1, day); }
  // Gregorian computus: Western Easter Sunday, recalculated for each year.
  function easterDay(year) {
    const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4;
    const f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30;
    const i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
    const month=Math.floor((h+l-7*m+114)/31),date=(h+l-7*m+114)%31+1;
    return calendarDay(year,month,date);
  }
  function holidayAt(instant = new Date()) {
    const parts = Object.fromEntries(eastern.formatToParts(instant).map(p => [p.type, p.value]));
    const y = Number(parts.year), m = Number(parts.month), d = Number(parts.day);
    const today = calendarDay(y, m, d), day = 86400000;
    const mlk = calendarDay(y, 1, nthWeekday(y, 1, 1, 3));
    const presidents = calendarDay(y, 2, nthWeekday(y, 2, 1, 3));
    const memorial = calendarDay(y, 5, 31 - (new Date(Date.UTC(y, 4, 31)).getUTCDay() + 6) % 7);
    const labor = calendarDay(y, 9, nthWeekday(y, 9, 1, 1));
    const october = calendarDay(y, 10, nthWeekday(y, 10, 1, 2));
    const thanksgiving = calendarDay(y, 11, nthWeekday(y, 11, 4, 4));
    const easter = easterDay(y);
    const windows = [
      ['new-year', calendarDay(y, 1, 1), calendarDay(y, 1, 2)],
      ['mlk', mlk - 3 * day, mlk],
      ['presidents', presidents - 3 * day, presidents],
      ['easter', easter - 14 * day, easter],
      ['memorial', memorial - 3 * day, memorial],
      ['juneteenth', calendarDay(y, 6, 12), calendarDay(y, 6, 19)],
      ['independence', calendarDay(y, 6, 27), calendarDay(y, 7, 4)],
      ['labor', labor - 3 * day, labor],
      // This shorter observance takes precedence over the Halloween season.
      ['october', october - 3 * day, october],
      ['halloween', calendarDay(y, 10, 1), calendarDay(y, 10, 31)],
      ['veterans', calendarDay(y, 11, 8), calendarDay(y, 11, 11)],
      ['thanksgiving', calendarDay(y, 11, 12), thanksgiving],
      ['christmas', thanksgiving + day, calendarDay(y, 12, 25)],
      ['new-year', calendarDay(y, 12, 28), calendarDay(y, 12, 31)]
    ];
    return windows.find(([, start, end]) => today >= start && today <= end)?.[0] || null;
  }
  // Port of Paulo Santos's "Snowflakes in a Flash": independent flakes,
  // random image/scale/speed, sinusoidal drift, and rotation about the center.
  // Use seconds rather than Flash frame counts so refresh rate cannot change speed.
  function createSnowflake(random = Math.random) {
    return { image: 1 + Math.floor(random() * 10), anchor: random(),
      size: 18 + random() * 18, speed: 25 + random() * 35,
      amplitude: 12 + random() * 30, phase: random() * Math.PI * 2,
      swaySpeed: .35 + random() * .5, rotationSpeed: 10 + random() * 14,
      rotation: random() * 360, y: -45 };
  }
  function advanceSnowflake(flake, seconds, width, height) {
    flake.y += flake.speed * seconds;
    flake.phase = (flake.phase + flake.swaySpeed * seconds) % (2 * Math.PI);
    flake.rotation = (flake.rotation + flake.rotationSpeed * seconds) % 360;
    if (flake.y > height + flake.size) flake.y = -flake.size;
    return { x: flake.anchor * width + flake.amplitude * Math.sin(flake.phase),
      y: flake.y, rotation: flake.rotation };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { holidayAt, easterDay, createSnowflake, advanceSnowflake };
  if (!root.document) return;

  const names = { easter: 'Easter',
    'new-year': 'New Year’s', mlk: 'Martin Luther King Jr. Day', presidents: 'Presidents’ Day',
    memorial: 'Memorial Day', juneteenth: 'Juneteenth', independence: 'Independence Day',
    labor: 'Labor Day', october: 'Columbus Day / Indigenous Peoples’ Day', halloween: 'Halloween',
    veterans: 'Veterans Day', thanksgiving: 'Thanksgiving', christmas: 'Christmas'
  };
  // Small vectors stay sharp at every screen size; no GIFs or external requests.
  const drawings = {
    star: '<path d="m20 2 5 12 13 1-10 9 3 13-11-7-11 7 3-13L2 15l13-1Z"/>',
    leaf: '<path d="m20 2 4 10 8-4-2 10 8 3-13 8-5 8-2-11L4 22l8-5-3-9 9 4Z"/><path d="m20 15-1 22" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    bat: '<path d="m1 8 8 4 7 5 1-7 3 3 3-3 1 7 7-5 8-4-4 18-8-5-7 8-7-8-8 5Z"/>',
    pumpkin: '<path d="M20 9Q10 2 5 14q-8 19 9 23h12q17-4 9-23Q30 2 20 9" fill="#c45d1f"/><path d="m19 10 1-8 5 1-3 8" fill="#557244"/><g class="holiday-pumpkin-face" fill="#ffde75"><path d="m9 20 7-5 1 7Zm14 2 1-7 7 5ZM10 27l5 2 3-2 3 3 4-3 6-1-5 7H16Z"/></g>',
    branch: '<path d="M8 37Q25 20 29 3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 29Q0 27 5 17q12 0 10 12m5-8Q8 17 13 9q12 3 7 12m4-8Q19 2 27 1q7 7-3 12m-8 15q2-14 14-12 1 12-14 12m6-9q2-12 13-10 0 10-13 10"/>',
    poppy: '<path d="M20 24v15" stroke="#658052" stroke-width="2"/><g fill="#bd493d"><ellipse cx="14" cy="14" rx="10" ry="9"/><ellipse cx="26" cy="14" rx="10" ry="9"/><ellipse cx="14" cy="24" rx="9" ry="9"/><ellipse cx="26" cy="24" rx="9" ry="9"/></g><circle cx="20" cy="20" r="5" fill="#28231e"/>',
    tool: '<path d="m8 4 12 2 5 8-6 5-6-8-5 1ZM17 18l5-4 15 20-6 4Z"/>',
    ornament: '<path d="M20 0v11" stroke="currentColor" fill="none"/><path d="M16 10h8v5h-8Z"/><circle cx="20" cy="26" r="12" fill="#b83e32"/><path d="m12 23 14 9m-12-16 15 9" stroke="#efcc87" fill="none" stroke-width="2"/>'
  };
  function icon(type, className = '') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 40 40');
    svg.setAttribute('class', `holiday-icon ${className}`);
    svg.innerHTML = drawings[type];
    return svg;
  }
  const messages={
    'new-year':'A new year. A clearer view.',
    mlk:'Honoring a legacy of justice and equality.',
    presidents:'Reflecting on leadership and public service.',
    easter:'Happy Easter. A season of hope and renewal.',
    memorial:'Remembering those who gave their lives.',
    juneteenth:'Celebrating freedom. Continuing the work.',
    independence:'Celebrating liberty. Questioning power.',
    labor:'Honoring the people who keep us moving.',
    october:'Reflecting on history. Honoring Indigenous peoples.',
    halloween:'Happy Halloween. Mind the bugs.',
    veterans:'With gratitude to those who served.',
    thanksgiving:'Grateful for our readers and the questions we share.',
    christmas:'Merry Christmas. Peace, joy, and goodwill.'
  };
  const readingPage=document.body.classList.contains('holiday-reading');
  const mastheadNote=document.querySelector('.masthead-note');
  const ordinaryNote=mastheadNote?.innerHTML;
  let current, layer, control, snow, frame;
  let paused = false;
  try { paused = localStorage.getItem('holiday-motion-paused') === 'true'; } catch (_) {}
  /** Run one bounded animation loop, stopping entirely while hidden or paused. */
  function startSnow(container) {
    const reduced = root.matchMedia('(prefers-reduced-motion: reduce)');
    let flakes = [], frameId = 0, previousTime = null, stopped = false;
    function place(flake, seconds) {
      const width = root.innerWidth;
      const position = advanceSnowflake(flake, seconds, width, root.innerHeight);
      flake.element.style.transform = `translate3d(${position.x}px,${position.y}px,0) rotate(${position.rotation}deg)`;
      // Keep flakes faint over the reading column, including a paused first load.
      flake.element.style.opacity = position.x > width * .12 && position.x < width * .88 ? '.28' : '.72';
    }
    function populate() {
      flakes.forEach(flake => flake.element.remove()); flakes = [];
      if (reduced.matches) return;
      const count = root.innerWidth <= 640 ? 16 : 32;
      for (let i = 0; i < count; i++) {
        const flake = createSnowflake();
        flake.y = Math.random() * root.innerHeight;
        const element = document.createElement('img');
        element.src = `assets/holiday-snow/snowflake${flake.image}.png`;
        element.alt = ''; element.draggable = false; element.className = 'holiday-snowflake';
        element.style.width = `${flake.size}px`; element.style.height = `${flake.size}px`;
        const entry = { ...flake, element };
        place(entry, 0); container.append(element); flakes.push(entry);
      }
    }
    function draw(time) {
      // Reset time after suspension; never fast-forward a hidden tab's flakes.
      const seconds = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, .05);
      previousTime = time;
      for (const flake of flakes) place(flake, seconds);
      frameId = root.requestAnimationFrame(draw);
    }
    function sync() {
      root.cancelAnimationFrame(frameId); previousTime = null;
      if (!stopped && !paused && !document.hidden && !reduced.matches) frameId = root.requestAnimationFrame(draw);
    }
    function rebuild() { populate(); sync(); }
    reduced.addEventListener('change', rebuild);
    root.addEventListener('resize', rebuild);
    rebuild();
    return { sync, dispose() {
      stopped = true; root.cancelAnimationFrame(frameId);
      reduced.removeEventListener('change', rebuild); root.removeEventListener('resize', rebuild);
      flakes.forEach(flake => flake.element.remove()); flakes = [];
    } };
  }
  function render() {
    const selected = holidayAt();
    if (selected === current) return;
    current = selected;
    frame?.dispose(); frame=null;
    snow?.dispose(); snow = null;
    layer?.remove(); control?.remove();
    document.body.classList.toggle('has-holiday', Boolean(selected));
    if(mastheadNote){
      if(selected)mastheadNote.textContent=messages[selected];else mastheadNote.innerHTML=ordinaryNote;
      mastheadNote.classList.toggle('holiday-message',Boolean(selected));
    }
    if (!selected) return;
    layer = document.createElement('div');
    layer.className = `holiday-decor holiday-${selected}`;
    layer.setAttribute('aria-hidden', 'true');
    const festive = ['presidents', 'independence', 'juneteenth', 'veterans'].includes(selected);
    if (festive || selected === 'christmas') {
      const trim = document.createElement('div');
      trim.className = selected === 'christmas' ? 'holiday-garland' : 'holiday-ribbon';
      layer.append(trim);
    }
    const motif = { easter: 'branch', mlk: 'branch', presidents: 'star', memorial: 'poppy', juneteenth: 'star',
      independence: 'star', labor: 'tool', october: 'branch', halloween: 'pumpkin',
      veterans: 'branch', thanksgiving: 'leaf', christmas: 'ornament', 'new-year': 'star' }[selected];
    for (const side of ['left', 'right']) layer.append(icon(motif, `holiday-corner holiday-${side}`));
    if (selected === 'christmas') {
      for (let i = 0; i < 28; i++) {
        const bulb = document.createElement('span'); bulb.className = 'holiday-bulb';
        bulb.style.setProperty('--x', `${2 + i * 3.55}%`);
        bulb.style.setProperty('--delay', `${-(i % 3) * 1.33}s`); layer.append(bulb);
      }
    }
    const particleType = { halloween: 'bat' }[selected];
    if (particleType && !readingPage) {
      const mobile = root.matchMedia('(max-width: 640px)').matches;
      const count = particleType === 'bat' ? 2 : mobile ? 10 : 22;
      for (let i = 0; i < count; i++) {
        const particle = ['leaf', 'bat'].includes(particleType) ? icon(particleType) : document.createElement('span');
        particle.classList.add('holiday-particle', `holiday-${particleType}`);
        particle.style.setProperty('--x', `${i % 2 ? 97 - i % 3 : 1 + i % 3}%`);
        particle.style.setProperty('--delay', `${-i * 2.7}s`);
        particle.style.setProperty('--duration', `${particleType === 'bat' ? 19 + i * 7 : 16 + i % 9}s`);
        particle.style.setProperty('--size', `${3 + i % 4}px`);
        layer.append(particle);
      }
    }
    if (selected === 'independence') {
      for (const side of ['left', 'right']) {
        const firework = document.createElement('span'); firework.className = `holiday-firework holiday-${side}`;
        layer.append(firework);
      }
    }
    document.body.prepend(layer);
    frame=root.mountHolidayFrame(layer,selected);
    if (!readingPage && selected === 'christmas') snow = startSnow(layer);
    if (!readingPage && selected === 'thanksgiving') snow = root.startHolidayLeaves(layer,()=>paused);
    if (!readingPage && selected === 'new-year') snow = root.startHolidayLeaves(layer,()=>paused,'confetti');
    if (!readingPage && selected === 'independence') snow = root.startHolidayFireworks(layer,()=>paused);
    control = document.createElement('button'); control.type = 'button'; control.className = 'holiday-motion-control';
    function updateMotion() {
      layer.classList.toggle('holiday-paused', paused);
      control.textContent = `${paused ? 'Resume' : 'Pause'} seasonal motion`;
      control.setAttribute('aria-pressed', String(paused));
      control.title = names[selected];
      snow?.sync();
    }
    control.addEventListener('click', () => {
      paused = !paused; updateMotion();
      try { localStorage.setItem('holiday-motion-paused', String(paused)); } catch (_) {}
    });
    document.querySelector('.footer-inner')?.append(control);
    updateMotion();
    layer.classList.toggle('holiday-inactive', document.hidden);
  }
  document.addEventListener('visibilitychange', () => {
    render(); layer?.classList.toggle('holiday-inactive', document.hidden); snow?.sync();
  });
  render(); root.setInterval(render, 30000);
})(typeof window !== 'undefined' ? window : globalThis);
