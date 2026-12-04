
/* Dr. Usborne mini-lessons: a short talk that moves a visual step by step (same engine as the 9th ELA teacher card).
   <div class="vo" data-clip="v_parts"> … <div class="vo-stage"> [data-step="n"] elements … </div> … a JSON block (.vo-script) holding {"steps":[…]}
   With audio (ASSETS[clip] = {audio, words:[[s,e,t],…]}) steps follow his words; without it, Play steps through on a reading-pace timer.
   Each new step fires document event "vo-step" {detail:{card, clip, i}} so a page can animate beyond fade-ins. */
(function(){
  $$('.vo').forEach(function(card){
    var sc; try { sc = JSON.parse(card.querySelector('.vo-script').textContent); } catch(e){ return; }
    var steps = sc.steps, clip = ASSETS[card.dataset.clip] || {}, audio = null, timer = null, cur = -1, playing = false, t0 = 0, elapsed = 0;
    var cap = card.querySelector('.vo-cap'), btn = card.querySelector('.vo-play'), fill = card.querySelector('.vo-fill'), dots = card.querySelector('.vo-dots'), stage = card.querySelector('.vo-stage');
    var face = card.querySelector('.vo-face'); if (face && ASSETS.img && ASSETS.img.usb) { face.src = ASSETS.img.usb.src; face.alt = ''; }
    var nm = card.querySelector('.vo-name'); if (nm && !nm.textContent.trim()) nm.textContent = TEACHER.short;
    var wc = steps.map(function(s){ return (s.match(/\S+/g) || []).length; });
    var bounds = [], acc = 0;
    if (clip.audio && clip.words && clip.words.length) {
      audio = new Audio(clip.audio); audio.preload = 'none';
      steps.forEach(function(s, i){ var w = clip.words[Math.min(acc, clip.words.length - 1)]; bounds.push(w ? w[0] : 0); acc += wc[i]; });
    } else {
      steps.forEach(function(s, i){ bounds.push(acc); acc += Math.max(2.4, wc[i] / 2.6); });
    }
    var total = audio ? (clip.words[clip.words.length - 1][1] + .4) : acc;
    var sEl = card.querySelector('.vo-time'); if (sEl) sEl.textContent = fmt(total);
    dots.innerHTML = steps.map(function(s, i){ return '<button type="button" aria-label="Step ' + (i + 1) + '" data-i="' + i + '"></button>'; }).join('');
    var tr = card.querySelector('.vo-trans'); if (tr) tr.innerHTML = steps.map(function(s){ return '<p>' + esc(s) + '</p>'; }).join('');

    function fmt(s){ s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    function show(i){
      if (i === cur) return; cur = i;
      stage.querySelectorAll('[data-step]').forEach(function(el){
        var ks = String(el.dataset.step).split(/[ ,]+/).map(Number), k = ks[0];
        el.classList.toggle('on', k <= i); el.classList.toggle('now', ks.indexOf(i) > -1);
      });
      cap.textContent = i >= 0 ? steps[i] : '';
      cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
      dots.querySelectorAll('button').forEach(function(d, k){ d.classList.toggle('on', k <= i); });
      card.classList.toggle('started', i >= 0);
      document.dispatchEvent(new CustomEvent('vo-step', { detail: { card: card, clip: card.dataset.clip, i: i } }));
    }
    function at(t){ var i = -1; bounds.forEach(function(b, k){ if (t >= b - .05) i = k; }); return i; }
    function tick(){
      var t = audio ? audio.currentTime : elapsed + (performance.now() - t0) / 1000;
      show(at(t)); fill.style.width = Math.min(100, t / total * 100) + '%';
      if (t >= total) { finish(); return; }
      if (playing) timer = requestAnimationFrame(tick);
    }
    function play(){
      if (card.classList.contains('finished')) reset();
      playing = true; card.classList.add('playing'); btn.innerHTML = '&#10074;&#10074; Pause';
      document.dispatchEvent(new CustomEvent('vo-play', { detail: card }));
      if (audio) { audio.play().catch(function(){}); } else t0 = performance.now();
      tick();
    }
    function pause(){
      playing = false; card.classList.remove('playing'); btn.innerHTML = '&#9654; Resume';
      if (audio) audio.pause(); else elapsed += (performance.now() - t0) / 1000;
      cancelAnimationFrame(timer);
    }
    function finish(){
      playing = false; card.classList.remove('playing'); cancelAnimationFrame(timer);
      show(steps.length - 1); fill.style.width = '100%'; btn.innerHTML = '&#8635; Replay'; card.classList.add('finished');
      STORE.set('vo-' + card.dataset.clip, '1');
    }
    function reset(){ elapsed = 0; if (audio) audio.currentTime = 0; cur = -2; show(-1); fill.style.width = '0'; card.classList.remove('finished'); }
    function jump(i){
      var t = bounds[i]; if (audio) audio.currentTime = t; else { elapsed = t; t0 = performance.now(); }
      card.classList.remove('finished'); show(i); fill.style.width = (t / total * 100) + '%';
      if (!playing) { btn.innerHTML = '&#9654; Resume'; }
    }
    btn.addEventListener('click', function(){ playing ? pause() : play(); });
    dots.addEventListener('click', function(e){ var d = e.target.closest('button'); if (d) jump(+d.dataset.i); });
    var tb = card.querySelector('.vo-tbtn'); if (tb) tb.addEventListener('click', function(){ var o = card.classList.toggle('show-trans'); tb.setAttribute('aria-expanded', o ? 'true' : 'false'); tb.textContent = o ? 'Hide transcript' : 'Transcript'; });
    if (audio) audio.addEventListener('ended', finish);
    document.addEventListener('vo-play', function(e){ if (e.detail !== card && playing) pause(); });
    document.addEventListener('tabchange', function(){ if (playing) pause(); });
    if (STORE.get('vo-' + card.dataset.clip) === '1') { show(steps.length - 1); fill.style.width = '100%'; btn.innerHTML = '&#8635; Replay'; card.classList.add('finished'); }
    else show(-1);
  });
})();

