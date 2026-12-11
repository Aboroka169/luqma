/* لُقمة — app logic. Vanilla, no build step. */
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const STORE = 'luqma.v1';
  const DEV = new URLSearchParams(location.search).has('dev');

  let CFG = null, HEALTH = null;
  let state = load();
  let obIndex = 0, obDraft = {};
  let pending = null, lastShot = null, stream = null;

  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
  function save() { localStorage.setItem(STORE, JSON.stringify(state)); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function dayKey(d) { return d.toISOString().slice(0, 10); }
  function entriesFor(k) { return (state.log && state.log[k]) || []; }
  function todayEntries() { return entriesFor(today()); }
  const nf = n => Number(n || 0).toLocaleString('en-US');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function countUp(el, target, ms = 620) {
    if (!el) return;
    const start = performance.now();
    const dur = ms;
    function step(t) {
      const k = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      el.textContent = nf(Math.round(target * eased));
      if (k < 1) requestAnimationFrame(step);
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800);
  }
  function buzz(ms = 12) { if (navigator.vibrate) navigator.vibrate(ms); }
  function openSheet(sel) { $(sel).classList.add('open'); }
  function closeSheets() { $$('.sheet').forEach(s => s.classList.remove('open')); }

  const VIEWS = ['v-welcome', 'v-onboard', 'v-targets', 'v-home', 'v-log', 'v-settings'];
  function show(id) {
    VIEWS.forEach(v => $('#' + v).classList.toggle('active', v === id));
    if (id === 'v-home') renderHome();
    if (id === 'v-log') renderLog();
    if (id === 'v-settings') renderSettings();
  }

  async function boot() {
    CFG = await fetch('config.json').then(r => r.json()).catch(() => null);
    if (!CFG) { $('#startBtn').textContent = 'مش قادر أحمّل التطبيق'; return; }
    HEALTH = { ok: true };
    if (!state.startedAt) show('v-welcome');
    else if (!state.targets) startOnboarding();
    else show('v-home');
    wire();
    if (DEV) {
      const qp = new URLSearchParams(location.search);
      if (qp.get('seed')) {
        const k = new Date().toISOString().slice(0, 10);
        state = {
          profile: { sex: 'm', age: 30, height: 175, weight: 82, goal: 'lose', activity: 'mid' },
          targets: { kcal: 2120, protein: 148, carbs: 238, fat: 64 },
          startedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
          scans: 5, plan: 'egypt',
          log: { [k]: [
            { id: 'a1', name: 'كشري', portion: 'طبق متوسط', grams: 350, kcal: 550, p: 18, c: 100, f: 8, time: '14:20', img: 'test/Egyptian_food_Koshary.jpg' },
            { id: 'a2', name: 'فول مدمس', portion: 'طبق', grams: 250, kcal: 330, p: 18, c: 40, f: 10, time: '09:10', img: 'test/Breakfast_in_Cairo.jpg' }
          ] }
        };
        save();
      }
      if (qp.get('seed')) document.documentElement.classList.add('no-anim');
      loadSamples();
      const sc = qp.get('screen');
      if (sc === 'settings') show('v-settings');
      if (sc === 'paywall') { show('v-settings'); setTimeout(() => openPaywall(true), 300); }
      if (sc === 'home') show('v-home');
      if (sc === 'log') show('v-log');
      if (sc === 'search') { show('v-home'); const qq = new URLSearchParams(location.search).get('q') || ''; setTimeout(() => { openSearch('camera_soon', true, qq); if (qq) doSearch(qq); }, 250); }
      if (sc === 'scan') {
        show('v-home');
        setTimeout(() => {
          lastShot = 'test/Egyptian_food_Koshary.jpg';
          const shot = $('#shot'); shot.src = lastShot; shot.style.display = 'block';
          $('#cam').style.display = 'none';
          $('#scanIdle').classList.add('hidden');
          $('#scanBusy').classList.remove('hidden');
          $('#scanLine').classList.add('on');
          $('#v-scan').classList.add('active');
          $('#busyLine').textContent = 'بشوف الطبق...';
        }, 200);
      }
      if (sc === 'result') { show('v-home'); setTimeout(() => { searchFoods('كشري').then(r=>{ lastShot='test/Egyptian_food_Koshary.jpg'; showPortion(r.results[0]); }); }, 300); }
    }
  }

  /* ---------------- onboarding ---------------- */
  const STEPS = [
    { key: 'sex', q: 'انت ولد ولا بنت؟', hint: 'عشان نحسب احتياجك صح.',
      choices: [{ v: 'm', label: 'ولد' }, { v: 'f', label: 'بنت' }] },
    { key: 'age', q: 'عندك كام سنة؟', num: { min: 14, max: 85, unit: 'سنة', def: 28 } },
    { key: 'height', q: 'طولك كام؟', num: { min: 130, max: 210, unit: 'سم', def: 172 } },
    { key: 'weight', q: 'وزنك كام؟', num: { min: 35, max: 200, unit: 'كجم', def: 80 } },
    { key: 'goal', q: 'عايز إيه؟', hint: 'تقدر تغيّرها بعدين.',
      choices: [
        { v: 'lose', label: 'أخس', small: 'سعرات أقل ٢٠٪' },
        { v: 'keep', label: 'أثبت على وزني', small: 'نفس اللي بتاكله' },
        { v: 'gain', label: 'أزوّد عضل', small: 'سعرات أعلى وبروتين' }] },
    { key: 'activity', q: 'بتتحرك قد إيه في يومك؟',
      choices: [
        { v: 'low', label: 'قاعد أغلب الوقت', small: 'شغل مكتبي' },
        { v: 'mid', label: 'بتحرك متوسط', small: 'مشي وشغل فيه حركة' },
        { v: 'high', label: 'رياضة كتير', small: 'تمرين ٤ أيام+' }] }
  ];

  function startOnboarding() {
    if (state.profile) obDraft = { ...state.profile };
    obIndex = 0; show('v-onboard'); renderStep();
  }

  function renderStep() {
    const s = STEPS[obIndex];
    const val = obDraft[s.key];
    $('#obCount').textContent = `الخطوة ${obIndex + 1} من ${STEPS.length}`;
    $('#obDots').innerHTML = STEPS.map((_, i) => `<i class="${i <= obIndex ? 'on' : ''}"></i>`).join('');
    $('#obBack').style.visibility = obIndex === 0 ? 'hidden' : 'visible';

    let body = `<p class="ob-q">${s.q}</p>`;
    if (s.hint) body += `<p class="ob-hint">${s.hint}</p>`;
    if (s.choices) {
      body += `<div class="choices">` + s.choices.map(c => `
        <button class="choice ${val === c.v ? 'sel' : ''}" data-v="${c.v}">
          <span>${c.label}${c.small ? `<br><small>${c.small}</small>` : ''}</span>
        </button>`).join('') + `</div>`;
    }
    if (s.num) {
      body += `<div class="num-field">
        <input id="numIn" type="number" inputmode="numeric" value="${val || ''}" placeholder="${s.num.def}">
        <span>${s.num.unit}</span></div>`;
    }
    $('#obBody').innerHTML = body;
    $('#obNext').disabled = !val && !s.num;

    if (s.choices) {
      $$('#obBody .choice').forEach(b => b.onclick = () => {
        obDraft[s.key] = b.dataset.v; buzz();
        $$('#obBody .choice').forEach(x => x.classList.toggle('sel', x === b));
        $('#obNext').disabled = false;
      });
    }
    if (s.num) {
      const inp = $('#numIn');
      inp.oninput = () => {
        const n = Number(inp.value);
        obDraft[s.key] = n || null;
        $('#obNext').disabled = !(n >= s.num.min && n <= s.num.max);
      };
      if (val) $('#obNext').disabled = false;
    }
  }

  function nextStep() {
    const s = STEPS[obIndex];
    if (s.num && !obDraft[s.key]) obDraft[s.key] = s.num.def;
    if (obIndex < STEPS.length - 1) { obIndex++; renderStep(); }
    else finishOnboarding();
  }

  function computeTargets(p) {
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
    const mult = { low: 1.35, mid: 1.5, high: 1.65 }[p.activity] || 1.45;
    const gf = { lose: 0.8, keep: 1, gain: 1.12 }[p.goal] || 1;
    const kcal = Math.round(bmr * mult * gf / 10) * 10;
    const pPerKg = p.goal === 'lose' ? 1.8 : p.goal === 'gain' ? 1.9 : 1.6;
    const protein = Math.round(p.weight * pPerKg);
    const fat = Math.round(kcal * 0.27 / 9);
    const carbs = Math.max(40, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { kcal, protein, carbs, fat };
  }

  function finishOnboarding() {
    const t = computeTargets(obDraft);
    state.profile = obDraft;
    state.targets = t;
    state.startedAt = state.startedAt || new Date().toISOString();
    state.scans = state.scans || 0;
    state.plan = state.plan || CFG.defaultPlan;
    save();
    show('v-targets');
    $('#tKcal').textContent = nf(t.kcal);
    $('#tMacros').innerHTML = [['بروتين', t.protein], ['كارب', t.carbs], ['دهون', t.fat]]
      .map(([k, v]) => `<div class="tmacro"><b>${v}</b><span>${k}</span></div>`).join('');
    $('#tNote').textContent = obDraft.goal === 'lose'
      ? 'ده أقل من اللي جسمك بيحرقه، يعني بتخس من غير ما تحس بالجوع.'
      : obDraft.goal === 'gain'
        ? 'ده أعلى شوية عشان تبني عضل، والبروتين مرفوع.'
        : 'ده اللي جسمك بيحرقه في يوم عادي.';
  }

  /* ---------------- home ---------------- */
  function mealPh(name) {
    const ch = (name || '؟').trim().charAt(0);
    return `<div class="meal-ph"><span>${esc(ch)}</span></div>`;
  }

  function renderHome() {
    const t = state.targets || { kcal: 2000, protein: 120, carbs: 200, fat: 60 };
    const list = todayEntries();
    const sum = list.reduce((a, e) => ({ kcal: a.kcal + e.kcal, p: a.p + e.p, c: a.c + e.c, f: a.f + e.f }),
      { kcal: 0, p: 0, c: 0, f: 0 });

    $('#ringLeft').textContent = nf(Math.max(0, t.kcal - sum.kcal));
    $('#ringOf').textContent = `من ${nf(t.kcal)}`;
    const frac = Math.min(1, sum.kcal / t.kcal);
    const arc = $('#ringArc');
    arc.style.strokeDashoffset = String(540.3 * (1 - frac));
    arc.style.stroke = sum.kcal > t.kcal ? 'var(--warm)' : 'url(#g1)';

    $('#macroBars').innerHTML = [['بروتين', sum.p, t.protein], ['كارب', sum.c, t.carbs], ['دهون', sum.f, t.fat]]
      .map(([label, used, target]) => {
        const pct = Math.min(100, Math.round(used / target * 100));
        return `<div class="macro">
          <div class="macro-top"><span>${label}</span><b>${nf(Math.round(used))}/${nf(target)}</b></div>
          <div class="bar"><i class="${used > target ? 'warm' : ''}" style="width:${pct}%"></i></div>
        </div>`;
      }).join('');

    const h = new Date().getHours();
    $('#greeting').textContent = h < 12 ? 'صباح الخير' : h < 18 ? 'مساء الخير' : 'مساء الفل';
    $('#mealCount').textContent = list.length ? `${nf(list.length)} وجبة` : 'لسه فاضي';

    $('#mealList').innerHTML = list.length
      ? list.map(e => `<div class="meal" data-id="${e.id}">
          ${e.img ? `<img src="${e.img}" alt="">` : mealPh(e.name)}
          <div class="meal-txt"><b>${esc(e.name)}</b><span>${esc(e.portion || '')} · ${esc(e.time || '')}</span></div>
          <div class="meal-kcal">${nf(e.kcal)}</div>
        </div>`).join('')
      : `<div class="empty"><b>لسه مسجلتش حاجة النهاردة</b>
          <span>اختار أول طبق من القايمة، والباقي بيتحسب لوحده.</span></div>`;

    $$('#mealList img').forEach(im => { im.onerror = () => { im.outerHTML = mealPh(im.alt || ''); }; });
    $$('#mealList .meal').forEach(el => el.onclick = () => {
      const e = todayEntries().find(x => x.id === el.dataset.id);
      if (e) showSaved(e);
    });
  }

  /* ---------------- scan ---------------- */
  async function openScan() {
    $('#shot').style.display = 'none';
    $('#shot').src = '';
    $('#scanIdle').classList.remove('hidden');
    $('#scanBusy').classList.add('hidden');
    $('#scanLine').classList.remove('on');
    $('#v-scan').classList.add('active');
    if (DEV) $('#devSamples').classList.remove('hidden');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      $('#cam').srcObject = stream;
      $('#cam').style.display = 'block';
      $('#cam').play();
    } catch {
      $('#cam').style.display = 'none';
      const hint = $('#scanIdle').querySelector('.scan-hint');
      if (hint) hint.textContent = 'مفيش كاميرا متاحة هنا. اختار صورة من المعرض.';
    }
  }

  function closeScan() {
    $('#v-scan').classList.remove('active');
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  }

  function capture() {
    if (!stream) { $('#fileInput').click(); return; }
    const cam = $('#cam');
    const c = document.createElement('canvas');
    c.width = cam.videoWidth || 720; c.height = cam.videoHeight || 960;
    c.getContext('2d').drawImage(cam, 0, 0, c.width, c.height);
    c.toBlob(b => { if (b) handleBlob(b); }, 'image/jpeg', 0.9);
  }

  async function handleBlob(blob) {
    const dataUrl = await shrink(blob, CFG.ai.maxImageEdge);
    lastShot = dataUrl;
    $('#cam').style.display = 'none';
    $('#shot').src = dataUrl;
    $('#shot').style.display = 'block';
    $('#scanIdle').classList.add('hidden');
    $('#scanBusy').classList.remove('hidden');
    $('#scanLine').classList.add('on');
    rotateBusy();
    clearTimeout(window._slow);
    window._slow = setTimeout(() => {
      const bl = $('#busyLine');
      if (bl) { bl.textContent = 'لسه بيحسب...'; $('#scanLine') && $('#scanLine').classList.add('calm'); }
    }, 2400);
    const b64 = dataUrl.split(',')[1];
    const mime = (dataUrl.match(/^data:([^;]+)/) || [])[1] || 'image/jpeg';
    try {
      const r = await fetch('/api/analyze', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ image: b64, mimeType: mime })
      }).then(x => x.json());
      handleAnalysis(r);
    } catch { handleAnalysis({ ok: false, degraded: true, reason: 'network' }); }
  }

  function rotateBusy() {
    const lines = ['بندقق في الطبق...', 'بنحسب الكميات...', 'بنطلع السعرات...'];
    let i = 0;
    clearInterval(window._busy);
    window._busy = setInterval(() => {
      i = (i + 1) % lines.length;
      const el = $('#busyLine'); if (el) el.textContent = lines[i];
    }, 1300);
  }

  function shrink(file, maxEdge) {
    return new Promise(resolve => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve('');
      img.src = url;
    });
  }

  function handleAnalysis(r) {
    clearInterval(window._busy);
    clearTimeout(window._slow);
    $('#scanLine').classList.remove('on');
    $('#scanBusy').classList.add('hidden');
    closeScan();
    if (!r || r.ok === false) { openSearch(r && r.reason, true); return; }
    pending = r;
    state.scans = (state.scans || 0) + 1;
    save();
    showResult(r);
    if (state.scans >= (CFG.trial.showOfferAfterScans || 3) && !state.planChosen) {
      setTimeout(() => { if (!state.planChosen) openPaywall(true); }, 2800);
    }
  }

  /* ---------------- result ---------------- */
  function showResult(r) {
    const d = r.dish, n = r.nutrition;
    const conf = Math.round((d.confidence || 0) * 100);
    const low = (d.confidence || 0) < 0.55;
    $('#resultBody').innerHTML = `
      ${lastShot ? `<img class="result-photo" src="${lastShot}" alt="">` : ''}
      <div class="result-name">${esc(d.name)}</div>
      <div class="result-sub">
        <span>${esc(d.portion)}${d.grams ? ` · ${nf(d.grams)} جم` : ''}</span>
        <span class="conf ${low ? 'low' : ''}">${low ? 'مش متأكد' : `متأكد ${conf}٪`}</span>
      </div>
      <div class="result-kcal"><b>${nf(n.kcal)}</b><span>سعر حراري</span></div>
      <div class="result-macros">
        <div class="rmacro"><b>${nf(n.protein)}</b><span>بروتين</span></div>
        <div class="rmacro"><b>${nf(n.carbs)}</b><span>كارب</span></div>
        <div class="rmacro"><b>${nf(n.fat)}</b><span>دهون</span></div>
      </div>
      ${r.note ? `<div class="result-note">${esc(r.note)}</div>` : ''}
      ${r.items && r.items.length > 1 ? `<div class="items">${r.items.map(i =>
        `<div class="item-row"><b>${esc(i.name)}</b><span>${nf(i.kcal)} سعر</span></div>`).join('')}</div>` : ''}
      <div class="sheet-actions">
        <button class="btn primary" id="addBtn">ضيفه لليوم</button>
        <button class="btn ghost" id="wrongBtn">مش ده</button>
      </div>`;
    openSheet('#sheetResult');
    countUp($('#resultBody .result-kcal b'), n.kcal);
    $('#addBtn').onclick = () => {
      addEntry({ name: d.name, portion: d.portion, grams: d.grams, kcal: n.kcal,
        p: n.protein, c: n.carbs, f: n.fat, img: lastShot ? thumb(lastShot) : '', source: r.source });
      closeSheets(); buzz(18); toast('اتضاف لليوم');
    };
    $('#wrongBtn').onclick = () => { closeSheets(); openSearch(null, false, d.name); };
  }

  function showSaved(e) {
    $('#resultBody').innerHTML = `
      ${e.img ? `<img class="result-photo" src="${e.img}" alt="">` : ''}
      <div class="result-name">${esc(e.name)}</div>
      <div class="result-sub"><span>${esc(e.portion || '')} · ${esc(e.time || '')}</span></div>
      <div class="result-kcal"><b>${nf(e.kcal)}</b><span>سعر حراري</span></div>
      <div class="result-macros">
        <div class="rmacro"><b>${nf(e.p)}</b><span>بروتين</span></div>
        <div class="rmacro"><b>${nf(e.c)}</b><span>كارب</span></div>
        <div class="rmacro"><b>${nf(e.f)}</b><span>دهون</span></div>
      </div>
      <div class="sheet-actions"><button class="btn ghost danger" id="delBtn">امسحها</button></div>`;
    openSheet('#sheetResult');
    $('#delBtn').onclick = () => {
      const k = today();
      state.log[k] = entriesFor(k).filter(x => x.id !== e.id);
      save(); closeSheets(); renderHome(); toast('اتمسحت');
    };
  }

  function thumb(dataUrl) {
    try {
      const img = document.createElement('img');
      img.src = dataUrl;
      const c = document.createElement('canvas');
      const s = 160 / Math.max(img.width || 1, img.height || 1);
      c.width = Math.max(1, Math.round((img.width || 160) * s));
      c.height = Math.max(1, Math.round((img.height || 160) * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.6);
    } catch { return ''; }
  }

  function addEntry(e) {
    const k = today();
    const now = new Date();
    const entry = Object.assign({
      id: String(Date.now()) + Math.random().toString(16).slice(2, 6),
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    }, e);
    state.log = state.log || {};
    state.log[k] = [entry].concat(entriesFor(k));
    save();
    renderHome();
  }

  /* ---------------- search / manual ---------------- */
  function openSearch(reason, degraded, prefill) {
    const notes = {
      no_key: 'التحليل بالصور مش متاح دلوقتي. اكتب اسم الأكل ونجيبه من القايمة، وكل حاجة تانية شغالة.',
      quota: 'خلصت حصة التحليل النهاردة (بترجع بكرة). اكتب اسم الأكل من القايمة، أو راجع اللي سجلته.',
      auth: 'في مشكلة في مفتاح التحليل. اكتب اسم الأكل لحد ما نظبطه.',
      network: 'النت قطع. اكتب اسم الأكل ونجيبه من القايمة.',
      too_large: 'الصورة كبيرة. جرّب صورة أصغر.',
      camera_soon: 'الكاميرا لسه بتتظبط وجاية قريب. دلوقتي اختار طبقك من القايمة، والسعرات هتتحسب على طول.'
    };
    $('#searchResults').innerHTML = (degraded
      ? `<div class="degraded">${notes[reason] || notes.no_key}</div>` : '') +
      `<div class="sr" id="manualEmpty"><b>مش لاقيه؟ اكتب الاسم والسعرات بنفسك</b></div>`;
    $('#searchInput').value = prefill || '';
    openSheet('#sheetSearch');
    if (prefill) doSearch(prefill);
    $('#manualEmpty').onclick = () => manualEntry(prefill || '');
  }

  function normAr(s) {
    return (s || '').toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
      .replace(/\s+/g, ' ').trim();
  }
  let FOODS = null;
  async function loadFoods() {
    if (FOODS) return FOODS;
    FOODS = await fetch('foods.json').then(r => r.json()).catch(() => []);
    return FOODS;
  }
  async function searchFoods(q) {
    const foods = await loadFoods();
    const n = normAr(q);
    if (!n) return { results: [] };
    const scored = [];
    for (const f of foods) {
      const keys = [f.ar, f.en, ...(f.aliases || [])].map(normAr);
      let s = 0;
      for (const k of keys) {
        if (k === n) s = Math.max(s, 100);
        else if (k.startsWith(n)) s = Math.max(s, 70);
        else if (k.includes(n)) s = Math.max(s, 40);
        else if (n.length > 3 && n.includes(k)) s = Math.max(s, 20);
      }
      if (s) scored.push({ s, f });
    }
    scored.sort((x, y) => y.s - x.s);
    return { results: scored.slice(0, 12).map(x => x.f) };
  }

  async function doSearch(q) {
    if (!q || q.trim().length < 2) return;
    const r = await searchFoods(q);
    const box = $('#searchResults');
    if (!r.results || !r.results.length) {
      box.innerHTML = `<div class="degraded">مفيش نتيجة لـ «${esc(q)}». جرّب كلمة تانية أو اكتبها بنفسك.</div>
        <div class="sr" id="manualEmpty2"><b>اكتبها بنفسك</b></div>`;
      $('#manualEmpty2').onclick = () => manualEntry(q);
      return;
    }
    box.innerHTML = r.results.map(f => `<div class="sr" data-id="${f.id}">
        <b>${esc(f.ar)}</b><span>${esc(f.portion)} · ${nf(f.kcal)} سعر</span>
      </div>`).join('');
    $$('#searchResults .sr').forEach(el => el.onclick = () => {
      const f = r.results.find(x => x.id === el.dataset.id);
      if (f) pickFood(f);
    });
  }

  function pickFood(f) {
    lastShot = null;
    closeSheets();
    setTimeout(() => showPortion(f), 240);
  }

  function showPortion(f) {
    const draw = (m) => {
      const kcal = Math.round(f.kcal * m), p = Math.round(f.p * m), c = Math.round(f.c * m), fa = Math.round(f.f * m);
      $('#resultBody').innerHTML = `
        <div class="result-name">${esc(f.ar)}</div>
        <div class="result-sub"><span>${esc(f.portion)} · ${nf(Math.round(f.grams * m))} جم</span></div>
        <div class="ruler" style="margin:4px 0 18px">
          ${[[0.5, 'نص'], [1, 'زي ما هي'], [1.5, 'مرة ونص'], [2, 'ضعف']].map(([v, l]) =>
            `<button data-m="${v}" class="${Math.abs(v - m) < 0.01 ? 'sel' : ''}">${l}</button>`).join('')}
        </div>
        <div class="result-kcal"><b>${nf(kcal)}</b><span>سعر حراري</span></div>
        <div class="result-macros">
          <div class="rmacro"><b>${nf(p)}</b><span>بروتين</span></div>
          <div class="rmacro"><b>${nf(c)}</b><span>كارب</span></div>
          <div class="rmacro"><b>${nf(fa)}</b><span>دهون</span></div>
        </div>
        <div class="sheet-actions"><button class="btn primary" id="addBtn">ضيفه لليوم</button></div>`;
      openSheet('#sheetResult');
      $$('#resultBody .ruler button').forEach(b => b.onclick = () => draw(Number(b.dataset.m)));
      $('#addBtn').onclick = () => {
        addEntry({ name: f.ar, portion: f.portion, grams: Math.round(f.grams * m),
          kcal, p, c, f: fa, img: '', source: 'list' });
        closeSheets(); toast('اتضاف لليوم');
      };
    };
    draw(1);
  }

  function manualEntry(name) {
    $('#resultBody').innerHTML = `
      <div class="sheet-head"><h3>اكتبها بنفسك</h3></div>
      <input class="search-input" id="mName" placeholder="اسم الأكل" value="${esc(name || '')}">
      <input class="search-input" id="mKcal" type="number" inputmode="numeric" placeholder="السعرات (سعر حراري)">
      <div class="result-macros">
        <div class="rmacro"><input class="search-input" id="mP" type="number" inputmode="numeric" placeholder="بروتين" style="text-align:center"></div>
        <div class="rmacro"><input class="search-input" id="mC" type="number" inputmode="numeric" placeholder="كارب" style="text-align:center"></div>
        <div class="rmacro"><input class="search-input" id="mF" type="number" inputmode="numeric" placeholder="دهون" style="text-align:center"></div>
      </div>
      <div class="sheet-actions"><button class="btn primary" id="mAdd">ضيفه لليوم</button></div>`;
    openSheet('#sheetResult');
    $('#mAdd').onclick = () => {
      const n = $('#mName').value.trim(), k = Number($('#mKcal').value);
      if (!n || !k) { toast('اكتب الاسم والسعرات'); return; }
      addEntry({ name: n, portion: 'كمية مكتوبة', grams: 0, kcal: k,
        p: Number($('#mP').value) || 0, c: Number($('#mC').value) || 0, f: Number($('#mF').value) || 0,
        img: '', source: 'manual' });
      closeSheets(); toast('اتضاف لليوم');
    };
  }

  /* ---------------- log ---------------- */
  function renderLog() {
    const names = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
    const days = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
    $('#weekStrip').innerHTML = days.map(d => {
      const total = entriesFor(dayKey(d)).reduce((a, e) => a + e.kcal, 0);
      return `<div class="day-chip ${dayKey(d) === today() ? 'sel' : ''}">
        <span>${names[d.getDay()]}</span><b>${d.getDate()}</b>
        <span style="font-size:10px">${total ? nf(total) : '·'}</span></div>`;
    }).join('');

    const rows = [];
    days.slice().reverse().forEach(d => {
      const list = entriesFor(dayKey(d));
      if (!list.length) return;
      const total = list.reduce((a, e) => a + e.kcal, 0);
      rows.push(`<div class="log-day">
        <div class="log-row"><div><b>${names[d.getDay()]} ${d.getDate()}</b><br>
        <span>${list.length} وجبة</span></div><b>${nf(total)} سعر</b></div>
        <div class="log-meals">${list.map(e => `<div class="log-meal"><span>${esc(e.name)}</span><b>${nf(e.kcal)}</b></div>`).join('')}</div>
      </div>`);
    });
    $('#logList').innerHTML = rows.length ? rows.join('')
      : `<div class="empty"><b>لسه مفيش سجل</b><span>أول ما تسجل وجبة هتظهر هنا.</span></div>`;
  }

  /* ---------------- settings ---------------- */
  function renderSettings() {
    const p = state.profile || {};
    const t = state.targets || {};
    const sex = p.sex === 'f' ? 'بنت' : 'ولد';
    const goal = { lose: 'أخس', keep: 'أثبت', gain: 'أزود عضل' }[p.goal] || '';
    $('#profileRows').innerHTML = [
      ['النوع', sex], ['السن', p.age ? `${p.age} سنة` : ''],
      ['الطول', p.height ? `${p.height} سم` : ''], ['الوزن', p.weight ? `${p.weight} كجم` : ''],
      ['الهدف', goal], ['هدف السعرات', t.kcal ? `${nf(t.kcal)} سعر` : '']
    ].map(([k, v]) => `<div class="prow"><span>${k}</span><b>${esc(v)}</b></div>`).join('');

    const plan = CFG.plans[state.plan] || CFG.plans[CFG.defaultPlan];
    const started = state.startedAt ? new Date(state.startedAt) : new Date();
    const daysUsed = Math.floor((Date.now() - started.getTime()) / 86400000);
    const left = Math.max(0, CFG.trial.days - daysUsed);
    $('#planState').innerHTML = plan.free
      ? `<div class="plan-state"><span class="big">مجاني</span>
          <span class="small">النسخة المصرية مجانية. الاشتراك بيبدأ في الخليج بس.</span></div>`
      : `<div class="plan-state"><span class="big">${left ? `مجاني ${left} يوم` : 'خلص الشهر المجاني'}</span>
          <span class="small">بعد كده ${plan.monthly} ${plan.symbol} في الشهر، أو ${plan.yearly} ${plan.symbol} في السنة.</span></div>`;

    const q = HEALTH && HEALTH.quota;
    $('#devRows').innerHTML = [
      ['الإصدار', CFG.app.version],
      ['محرك التحليل', (HEALTH && HEALTH.models && HEALTH.models.primary) || ''],
      ['حالة المفتاح', HEALTH && HEALTH.key ? 'متظبط' : 'مش متظبط (تحليل الصور واقف)'],
      ['تحليلات النهاردة', q ? `${q.primary.used} من ${q.primary.limit}` : '']
    ].map(([k, v]) => `<div class="prow"><span>${k}</span><b>${esc(v)}</b></div>`).join('');
  }

  /* ---------------- paywall ---------------- */
  function openPaywall(auto) {
    const gulf = CFG.plans.gulf, eg = CFG.plans.egypt;
    const plan = CFG.plans[state.plan] || eg;
    $('#paywallBody').innerHTML = `
      <div class="sheet-head"><h3>${auto ? 'شهر مجاني كامل' : 'الباقات'}</h3>
        <button class="icon-btn" id="closePaywall">✕</button></div>
      <p class="result-note" style="margin-bottom:16px">
        أول ${CFG.trial.days} يوم مجاني بالكامل، من غير كارت ومن غير ما نطلب منك حاجة.
        بعد كده تقدر تكمّل على الباقة اللي تناسبك، أو تفضل على النسخة المجانية.
      </p>
      <div class="plan-option ${plan.id === 'gulf' ? 'sel' : ''}" data-plan="gulf">
        <div><b>باقة الخليج</b><span>${gulf.monthly} ${gulf.symbol} في الشهر · ${gulf.yearly} ${gulf.symbol} في السنة</span></div>
        <div class="plan-price">${gulf.monthly} ${gulf.symbol}</div>
      </div>
      <div class="plan-option ${plan.id === 'egypt' ? 'sel' : ''}" data-plan="egypt">
        <div><b>النسخة المصرية</b><span>مجانية بالكامل</span></div>
        <div class="plan-price">مجانًا</div>
      </div>
      <div class="sheet-actions"><button class="btn primary" id="planDone">تمام</button></div>`;
    openSheet('#sheetPaywall');
    $$('#paywallBody .plan-option').forEach(el => el.onclick = () => {
      state.plan = el.dataset.plan;
      state.planChosen = true;
      save();
      $$('#paywallBody .plan-option').forEach(x => x.classList.toggle('sel', x === el));
      renderSettings();
    });
    $('#closePaywall').onclick = closeSheets;
    $('#planDone').onclick = () => { state.planChosen = true; save(); closeSheets(); renderSettings(); };
  }

  /* ---------------- dev samples ---------------- */
  async function loadSamples() {
    const r = await fetch('/api/samples').then(x => x.json()).catch(() => ({ samples: [] }));
    const box = $('#devSamples');
    box.innerHTML = (r.samples || []).map(s => `<img src="${s.url}" data-id="${s.id}" alt="">`).join('');
    $$('#devSamples img').forEach(img => img.onclick = async () => {
      const blob = await fetch(img.src).then(x => x.blob());
      const fd = new FormData();
      fd.append('x', blob);
      handleSample(img.dataset.id, img.src);
    });
  }

  async function handleSample(sampleId, url) {
    lastShot = url;
    $('#shot').src = url;
    $('#shot').style.display = 'block';
    $('#cam').style.display = 'none';
    $('#scanIdle').classList.add('hidden');
    $('#scanBusy').classList.remove('hidden');
    $('#scanLine').classList.add('on');
    rotateBusy();
    try {
      const r = await fetch('/api/analyze', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sampleId })
      }).then(x => x.json());
      handleAnalysis(r);
    } catch { handleAnalysis({ ok: false, degraded: true, reason: 'network' }); }
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    $('#startBtn').onclick = () => {
      state.startedAt = state.startedAt || new Date().toISOString();
      save(); startOnboarding();
    };
    $('#obNext').onclick = nextStep;
    $('#obBack').onclick = () => { if (obIndex > 0) { obIndex--; renderStep(); } };
    $('#targetsGo').onclick = () => show('v-home');
    $('#fabScan').onclick = () => openSearch('camera_soon', true);
    $('#shutter').onclick = capture;
    $('#closeScan').onclick = closeScan;
    $('#pickFile').onclick = () => $('#fileInput').click();
    $('#fileInput').onchange = e => { const f = e.target.files[0]; if (f) handleBlob(f); e.target.value = ''; };
    $('#closeSearch').onclick = closeSheets;
    $('#searchInput').oninput = e => { clearTimeout(window._s); window._s = setTimeout(() => doSearch(e.target.value), 180); };
    $('#avatarBtn').onclick = () => show('v-settings');
    $('#openPaywall').onclick = () => openPaywall(false);
    $('#editProfile').onclick = () => startOnboarding();
    $('#resetAll').onclick = () => {
      if (confirm('هتمسح كل حاجة: بياناتك ووجباتك. متأكد؟')) {
        localStorage.removeItem(STORE); state = {}; location.reload();
      }
    };
    $$('.tab').forEach(t => t.onclick = () => {
      const tab = t.dataset.tab;
      if (tab === 'home') show('v-home');
      if (tab === 'log') show('v-log');
      if (tab === 'settings') show('v-settings');
    });
    $$('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s) closeSheets(); }));
  }

  if (DEV) {
    window.__luqma = {
      show, openSearch, openPaywall, showPortion, manualEntry, openScan, renderHome,
      addEntry, closeSheets, openSheet,
      setShot: u => { lastShot = u; },
      foods: q => searchFoods(q),
      cfg: () => CFG
    };
  }

  boot();
})();
