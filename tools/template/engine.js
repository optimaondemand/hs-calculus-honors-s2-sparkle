
/* Calculus Honors integrated lesson · core engine (shell shared with the 9th ELA kit).
   CFG (#page-config): { key, n, title, course, footer, pdfTag, teacher:{full,short} }
   Page may define window.ASK = { scope, notes:[{k:[...], a:"..."}], practice:/regex/, quick:[...] } before this script. */
var CFG = (function(){ try { return JSON.parse(document.getElementById('page-config').textContent); } catch(e){ return { key:'calch-x', title:'' }; } })();
var TEACHER = CFG.teacher || { full: 'Dr. Oswaldo Usborne', short: 'Dr. Usborne' };
var PREFIX = CFG.key + '-';
var ASSETS = (function(){ var el = document.getElementById('page-assets'); try { return el ? JSON.parse(el.textContent) : {}; } catch(e){ return {}; } })();
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

var STORE = (function(){
  var mem = {}, s = null;
  try { var t = window.localStorage; t.setItem('__t', '1'); t.removeItem('__t'); s = t; } catch(e){ s = null; }
  function rget(k){ try { return s ? s.getItem(k) : (k in mem ? mem[k] : null); } catch(e){ return null; } }
  function rset(k, v){ try { if (s) s.setItem(k, v); else mem[k] = v; } catch(e){ mem[k] = v; } }
  return { get: function(k){ return rget(PREFIX + k); }, set: function(k, v){ rset(PREFIX + k, v); }, rawGet: rget, rawSet: rset };
})();
function jget(k, d){ try { var v = STORE.get(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } }
function jset(k, v){ STORE.set(k, JSON.stringify(v)); }
function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

/* ---------- images from the asset pack ---------- */
$$('[data-img]').forEach(function(el){
  var a = (ASSETS.img || {})[el.dataset.img]; if (!a) return;
  if (el.tagName === 'IMG') { el.src = a.src; if (!el.alt) el.alt = a.alt || ''; } else el.style.backgroundImage = 'url("' + a.src + '")';
});

/* ---------- tabs ---------- */
var TABS = $$('.tab').map(function(b){ return b.dataset.tab; });
function switchTab(id, noScroll){
  if (TABS.indexOf(id) < 0) id = TABS[0];
  $$('.tab').forEach(function(b){ var on = b.dataset.tab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  $$('.panel').forEach(function(p){ p.classList.toggle('on', p.id === 'tab-' + id); });
  STORE.set('tab', id);
  var seen = (STORE.get('seen') || '').split(',').filter(Boolean);
  if (seen.indexOf(id) < 0) { seen.push(id); STORE.set('seen', seen.join(',')); }
  $$('.tab').forEach(function(b){ b.classList.toggle('seen', seen.indexOf(b.dataset.tab) > -1 && b.dataset.tab !== id); });
  if (!noScroll) { var t = $('.tabs'); if (t && window.scrollY > t.offsetTop) window.scrollTo({ top: t.offsetTop, behavior: 'smooth' }); }
  document.dispatchEvent(new CustomEvent('tabchange', { detail: id }));
  psetScore();
}
$$('.tab').forEach(function(b){ b.addEventListener('click', function(){ switchTab(b.dataset.tab); }); });
$$('[data-go]').forEach(function(b){ b.addEventListener('click', function(){ switchTab(b.dataset.go); }); });

/* ---------- typed answers (words) ---------- */
function words(s){ return (s.trim().match(/\S+/g) || []).length; }
$$('textarea.jbox').forEach(function(el){
  var v = STORE.get('j-' + el.id); if (v !== null) el.value = v;
  var d = document.createElement('div'); d.className = 'wc'; el.parentNode.insertBefore(d, el.nextSibling);
  function wc(){ var n = words(el.value), min = +(el.dataset.min || 0); d.textContent = n + (n === 1 ? ' word' : ' words') + (min ? ' · aim for ' + min + '+' : ''); d.classList.toggle('met', min > 0 && n >= min); }
  wc(); el.addEventListener('input', function(){ STORE.set('j-' + el.id, el.value); wc(); });
});
$$('input.name').forEach(function(el){
  var v = STORE.rawGet('calch-name'); if (v) el.value = v;
  el.addEventListener('input', function(){ STORE.rawSet('calch-name', el.value); });
});

/* ---------- worked examples: one step at a time ---------- */
$$('.ex').forEach(function(ex, xi){
  var lis = $$('ol.steps > li', ex); if (!lis.length) return;
  var key = 'ex-' + (ex.id || xi), n = +(STORE.get(key) || 0);
  var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ghost small more';
  ex.appendChild(b);
  function draw(){ lis.forEach(function(li, i){ li.classList.toggle('on', i < n); }); ex.classList.toggle('done', n >= lis.length); b.textContent = n ? 'Next step' : 'Show the first step'; }
  b.addEventListener('click', function(){ n = Math.min(lis.length, n + 1); STORE.set(key, n); draw(); });
  draw();
});

/* ---------- choices (data-ok="1" on the right option; data-fb on any option) ---------- */
$$('.mcq').forEach(function(q){
  var id = q.dataset.qid, fb = $('.fb', q), opts = $$('.opt', q);
  if (!fb) { fb = document.createElement('div'); fb.className = 'fb'; q.appendChild(fb); }
  function show(o, quiet){
    var good = o.dataset.ok === '1';
    if (good) { o.classList.add('yes'); q.classList.add('done'); }
    else { o.classList.add('no'); if (!quiet) { o.classList.remove('shake'); void o.offsetWidth; o.classList.add('shake'); } }
    fb.innerHTML = o.dataset.fb || (good ? 'Right.' : 'Not this one. Look again.'); fb.className = 'fb show ' + (good ? 'good' : 'try');
  }
  opts.forEach(function(o, i){
    o.type = 'button';
    o.addEventListener('click', function(){
      if (q.classList.contains('done')) return;
      show(o);
      var r = jget('c-' + id, { tried: [] }); if (r.tried.indexOf(i) < 0) r.tried.push(i);
      r.ok = o.dataset.ok === '1'; if (r.first === undefined) r.first = r.ok; r.v = o.textContent.trim(); jset('c-' + id, r); psetScore();
    });
  });
  jget('c-' + id, { tried: [] }).tried.forEach(function(i){ if (opts[i]) show(opts[i], true); });
});

/* ---------- typed math: checked by value at random points, then for simplified form ---------- */
var MATH = (function(){
  var SUP = { '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁻':'-' };
  function norm(s){
    s = String(s).toLowerCase().replace(/[−–—]/g, '-').replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
    s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, function(m){ return '^' + m.split('').map(function(c){ return SUP[c]; }).join(''); });
    s = s.replace(/\^\((-?\d+)\)/g, '^$1');
    return s;
  }
  function tokens(s){
    var t = [], m, re = /\d+\.?\d*|\.\d+|[a-z]|[-+*/^()]/g, used = 0;
    while ((m = re.exec(s))) { if (m.index !== used) return null; t.push(m[0]); used = re.lastIndex; }
    return used === s.length ? t : null;
  }
  function parse(src){
    var t = tokens(norm(src)); if (!t || !t.length) return null;
    var p = 0, err = null;
    function peek(){ return t[p]; }
    function isNum(x){ return x !== undefined && /^[\d.]/.test(x); }
    function isVar(x){ return x !== undefined && /^[a-z]$/.test(x); }
    function expr(){
      var f = term();
      while (peek() === '+' || peek() === '-') { var op = t[p++], g = term(); f = (function(a, b, o){ return o === '+' ? function(e){ return a(e) + b(e); } : function(e){ return a(e) - b(e); }; })(f, g, op); }
      return f;
    }
    function term(){
      var f = unary();
      for (;;) {
        var x = peek();
        if (x === '*' || x === '/') { p++; var g = unary(); f = (function(a, b, o){ return o === '*' ? function(e){ return a(e) * b(e); } : function(e){ return a(e) / b(e); }; })(f, g, x); }
        else if (isVar(x) || x === '(') { var h = power(); f = (function(a, b){ return function(e){ return a(e) * b(e); }; })(f, h); }
        else if (isNum(x)) { err = 'digits'; p++; }
        else break;
      }
      return f;
    }
    function unary(){
      if (peek() === '-') { p++; var f = unary(); return function(e){ return -f(e); }; }
      if (peek() === '+') { p++; return unary(); }
      return power();
    }
    function power(){
      var b = atom();
      if (peek() === '^') { p++; var x = unary(); return function(e){ return Math.pow(b(e), x(e)); }; }
      return b;
    }
    function atom(){
      var x = t[p++];
      if (isNum(x)) { var v = parseFloat(x); return function(){ return v; }; }
      if (isVar(x)) return function(e){ return e[x]; };
      if (x === '(') { var f = expr(); if (t[p++] !== ')') err = 'paren'; return f; }
      err = 'syntax'; return function(){ return NaN; };
    }
    var f;
    try { f = expr(); } catch(e){ return null; }
    if (p !== t.length || err) return { err: err || 'syntax' };
    return { f: f };
  }
  var PTS = [[1.37, 2.11, 0.73], [2.59, 0.81, 1.93], [0.67, 1.71, 2.37], [3.13, 1.29, 0.59]];
  function same(a, b, vars){
    var A = parse(a), B = parse(b); if (!A || !B || !A.f || !B.f) return false;
    for (var k = 0; k < PTS.length; k++) {
      var e = {}; 'abcdefghijklmnopqrstuvwxyz'.split('').forEach(function(c, i){ e[c] = PTS[k][i % 3] + i * 0.013; });
      (vars || '').split('').forEach(function(c, i){ e[c] = PTS[k][i % 3]; });
      var x = A.f(e), y = B.f(e);
      if (!isFinite(x) || !isFinite(y) || Math.abs(x - y) > 1e-7 * Math.max(1, Math.abs(y))) return false;
    }
    return true;
  }
  /* top-level terms; each must be one coefficient and each variable at most once; parentheses only in a denominator */
  function terms(s){
    s = norm(s); var out = [], depth = 0, cur = '';
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === '(') depth++; if (c === ')') depth--;
      if ((c === '+' || c === '-') && depth === 0 && i > 0 && !/[\^*/(]/.test(s[i - 1])) { out.push(cur); cur = c === '-' ? '-' : ''; }
      else cur += c;
    }
    out.push(cur); return out.filter(function(x){ return x !== '' && x !== '-'; });
  }
  function simple(s){
    var T = terms(s);
    for (var i = 0; i < T.length; i++) {
      var t = T[i].replace(/^-/, '').replace(/\^\((-?\d+)\/(\d+)\)/g, function(m0, a, b){
        a = Math.abs(+a); b = +b; var g = a, h = b; while (h) { var r = g % h; g = h; h = r; }
        return (g === 1 && b !== 1) ? '^1' : '^(unreduced'; }), num = t.split('/')[0], den = t.split('/').slice(1).join('/');
      if (/[()]/.test(num)) return false;
      var core = num.replace(/\^-?\d+(\.\d+)?/g, '').replace(/\*/g, '');
      var nums = core.match(/\d+\.?\d*|\.\d+/g) || [];
      if (nums.length > 1 || (nums.length === 1 && core.indexOf(nums[0]) !== 0)) return false;
      var letters = core.replace(/[\d.]/g, '').split('');
      if (letters.some(function(c, k){ return letters.indexOf(c) !== k; })) return false;
    }
    return true;
  }
  function pretty(s){
    var n = norm(s); if (!n) return '';
    var h = esc(n).replace(/\^\(([^()]*)\)/g, '<sup>$1</sup>').replace(/\^(-?\d+(?:\.\d+)?)/g, '<sup>$1</sup>').replace(/([a-z])/g, '<i>$1</i>').replace(/\*/g, '·').replace(/-/g, ' − ').replace(/\+/g, ' + ').replace(/^ − /, '−').replace(/\( − /g, '(−').replace(/<sup> − /g, '<sup>−');
    return '<span class="m">' + h + '</span>';
  }
  return { parse: parse, same: same, terms: terms, simple: simple, pretty: pretty, norm: norm };
})();

$$('.mq').forEach(function(q){
  var id = q.dataset.qid, ans = q.dataset.ans, vars = q.dataset.vars || 'x', form = q.dataset.form || 'simp';
  var miss = []; try { miss = JSON.parse(q.dataset.miss || '[]'); } catch(e){}
  if (!$('.mq-row', q)) q.insertAdjacentHTML('beforeend', '<div class="mq-row"><input class="mq-in" type="text" autocomplete="off" spellcheck="false" aria-label="Your answer" placeholder="' + esc(q.dataset.ph || 'type your answer') + '"><button class="btn small" type="button">Check</button></div><div class="mq-prev" aria-live="polite"></div><div class="fb"></div>');
  var inp = $('.mq-in', q), go = $('.mq-row button', q), prev = $('.mq-prev', q), fb = $('.fb', q);
  var r = jget('m-' + id, null);
  function say(ok, msg){ fb.innerHTML = msg; fb.className = 'fb show ' + (ok ? 'good' : 'try'); }
  function preview(){ var v = inp.value.trim(); prev.innerHTML = v ? 'Reads as: ' + MATH.pretty(v) : ''; }
  function check(quiet){
    var v = inp.value.trim(); if (!v) { inp.focus(); return; }
    var P = MATH.parse(v);
    if (!P) { say(false, 'I can&rsquo;t read that yet. Use <code>^</code> for powers, like <code>x^2</code>.'); return; }
    if (P.err === 'digits') { say(false, 'A number right after a letter is ambiguous. Write powers with <code>^</code>: <code>x^2</code>, not <code>x2</code>.'); return; }
    if (P.err) { say(false, 'Check your parentheses and signs; I can&rsquo;t read that yet.'); return; }
    var eq = MATH.same(v, ans, vars), ok = eq && (form !== 'simp' || (MATH.simple(v) && MATH.terms(v).length === MATH.terms(ans).length));
    var msg;
    if (ok) msg = q.dataset.fb || 'Right.';
    else if (eq) msg = 'That&rsquo;s equal in value, but not simplified yet. Combine like terms and clear the parentheses.';
    else {
      msg = q.dataset.hint || 'Not equal yet. Check each like term: its sign, then its coefficient.';
      for (var i = 0; i < miss.length; i++) if (MATH.same(v, miss[i][0], vars)) { msg = miss[i][1]; break; }
    }
    say(ok, msg);
    if (quiet) return;
    var rec = jget('m-' + id, { tries: 0 }); rec.tries++; rec.v = v; rec.ok = ok; if (rec.first === undefined) rec.first = ok;
    jset('m-' + id, rec);
    if (ok) { q.classList.add('done'); } else { inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); }
    psetScore();
  }
  inp.addEventListener('input', preview);
  inp.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); check(); } });
  go.addEventListener('click', function(){ check(); });
  if (r && r.v) { inp.value = r.v; preview(); check(true); if (r.ok) q.classList.add('done'); }
});

/* ---------- place: tap a card, then tap its bin ---------- */
$$('.place').forEach(function(g){
  var id = g.id, fb = $('.place-fb', g), tally = $('.tally', g), chips = $$('.chip', g), sel = null;
  function count(){ var n = $$('.chip.placed', g).length; if (tally) { tally.textContent = n + ' of ' + chips.length + ' placed'; tally.classList.toggle('done', n === chips.length); } }
  function arm(on){ $$('.bin', g).forEach(function(b){ b.classList.toggle('armed', on); }); }
  function put(c, b, quiet){ c.classList.remove('sel'); c.classList.add('placed'); c.tabIndex = -1; $('.drop', b).appendChild(c); if (!quiet && fb) fb.innerHTML = '<div class="fb show good">' + (c.dataset.fb || 'Right.') + '</div>'; }
  chips.forEach(function(c){
    c.type = 'button';
    c.addEventListener('click', function(){
      if (c.classList.contains('placed')) return;
      if (sel === c) { c.classList.remove('sel'); sel = null; arm(false); return; }
      if (sel) sel.classList.remove('sel'); sel = c; c.classList.add('sel'); arm(true);
    });
  });
  $$('.bin', g).forEach(function(b){
    b.addEventListener('click', function(){
      if (!sel) return; var c = sel; sel = null; arm(false);
      if (c.dataset.ans === b.dataset.bin) { put(c, b); var d = (STORE.get('p-' + id) || '').split(',').filter(Boolean); d.push(c.dataset.k); STORE.set('p-' + id, d.join(',')); }
      else { c.classList.remove('sel', 'shake'); void c.offsetWidth; c.classList.add('shake'); if (fb) fb.innerHTML = '<div class="fb show try">' + (c.dataset.miss || 'Not there. Look again.') + '</div>'; }
      count();
    });
  });
  (STORE.get('p-' + id) || '').split(',').filter(Boolean).forEach(function(k){ var c = $('.chip[data-k="' + k + '"]', g); if (c) { var b = $('.bin[data-bin="' + c.dataset.ans + '"]', g); if (b) put(c, b, true); } });
  count();
});

/* ---------- checklists ---------- */
$$('.checks li').forEach(function(li){
  li.insertAdjacentHTML('afterbegin', '<span class="bx" aria-hidden="true"></span>');
  li.setAttribute('role', 'checkbox'); li.tabIndex = 0;
  function set(on){ li.classList.toggle('on', on); li.setAttribute('aria-checked', on ? 'true' : 'false'); $('.bx', li).textContent = on ? '✓' : ''; }
  set(STORE.get('ck-' + li.dataset.ck) === '1');
  function tog(){ var on = !li.classList.contains('on'); set(on); STORE.set('ck-' + li.dataset.ck, on ? '1' : '0'); }
  li.addEventListener('click', tog);
  li.addEventListener('keydown', function(e){ if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tog(); } });
});

/* ---------- problem set score ---------- */
function itemRec(el){ return el.classList.contains('mq') ? jget('m-' + el.dataset.qid, null) : jget('c-' + el.dataset.qid, null); }
function psetItems(){ return $$('.pset .mq, .pset .mcq'); }
function psetScore(){
  var it = psetItems(), done = 0, first = 0;
  it.forEach(function(el){ var r = itemRec(el); if (r && r.ok) done++; if (r && r.first) first++; });
  $$('[data-score="done"]').forEach(function(b){ b.textContent = done + ' / ' + it.length; });
  $$('[data-score="first"]').forEach(function(b){ b.textContent = first + ' / ' + it.length; });
}

/* ---------- PDF (print window: no library needed) ---------- */
function studentFile(){
  var nm = (STORE.rawGet('calch-name') || '').trim().split(/\s+/).filter(Boolean);
  var who = nm.length >= 2 ? nm[nm.length - 1] + '_' + nm.slice(0, -1).join('') : (nm[0] || 'LastName_FirstName');
  return who + '_' + (CFG.pdfTag || 'CalcH');
}
function stemText(el){ var s = $('.stem', el); if (!s) return ''; var c = s.cloneNode(true); $$('.qn', c).forEach(function(x){ x.remove(); }); return c.innerHTML.trim(); }
function pdfHtml(){
  var h = '', items = psetItems();
  if (items.length) h = '<h2>Problem set</h2><table class="ps"><tr><th>#</th><th>Problem</th><th>My answer</th><th>Result</th></tr>';
  items.forEach(function(el, i){
    var r = itemRec(el), a = !r || !r.v ? '<span class="missing">(not answered)</span>' : (el.classList.contains('mq') ? MATH.pretty(r.v) : esc(r.v));
    var res = !r ? '' : r.ok ? (r.first ? '✓ first try' : '✓ after ' + ((r.tries || (r.tried || []).length) - 1) + ' more') : '✗ not yet';
    h += '<tr><td>' + (i + 1) + '</td><td>' + stemText(el) + '</td><td>' + a + '</td><td>' + res + '</td></tr>';
  });
  if (items.length) h += '</table>';
  var js = $$('textarea.jbox');
  if (js.length) {
    h += '<h2>Written answers</h2>';
    js.forEach(function(el){ var v = (STORE.get('j-' + el.id) || '').trim(); h += '<div class="q">' + esc(el.dataset.label || el.id) + '</div>' + (v ? '<div class="a">' + esc(v) + '</div>' : '<div class="a missing">(no answer saved)</div>'); });
  }
  var ck = $$('.pset .checks li');
  if (ck.length) { h += '<h2>Checklist</h2>'; ck.forEach(function(li){ h += '<div class="a">' + (li.classList.contains('on') ? '☑ ' : '☐ ') + esc(li.textContent.replace(/^✓/, '').trim()) + '</div>'; }); }
  return h;
}
function openPrint(){
  psetScore();
  var nm = (STORE.rawGet('calch-name') || '').trim(), file = studentFile();
  var done = ($('[data-score="done"]') || {}).textContent || '', first = ($('[data-score="first"]') || {}).textContent || '';
  var css = 'body{font:14.5px/1.55 Georgia,serif;color:#0E1C42;max-width:760px;margin:0 auto;padding:28px 36px}' +
    'h1{font:700 22px/1.2 Arial,sans-serif;margin:0 0 4px}.sub{font:12.5px/1.4 Arial,sans-serif;color:#65707C;margin-bottom:6px}' +
    '.sc{font:700 12.5px/1.4 Arial,sans-serif;margin:0 0 18px}h2{font:700 11px/1.3 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#C43D27;margin:22px 0 6px;padding-top:10px;border-top:2px solid #0E1C42}' +
    'table.ps{border-collapse:collapse;width:100%;font-size:13.5px}table.ps th{font:700 10.5px/1.3 Arial,sans-serif;letter-spacing:.08em;text-transform:uppercase;text-align:left;color:#65707C;border-bottom:1px solid #C3CED9;padding:4px 8px 4px 0}' +
    'table.ps td{vertical-align:top;border-bottom:1px solid #E2EAF3;padding:6px 8px 6px 0}table.ps td:last-child{white-space:nowrap;font:12px Arial,sans-serif}' +
    '.q{font:700 13px/1.45 Arial,sans-serif;margin-top:10px}.a{white-space:pre-wrap;margin:3px 0 0}.missing{color:#C43D27;font-style:italic}.m{white-space:nowrap}sup{font-size:.7em}.fr{display:inline-block;text-align:center;vertical-align:middle}.fr>span{display:block}.fr>span:first-child{border-bottom:1px solid}';
  var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>' + esc(file) + '<\/title>\x3cstyle>' + css + '<\/style><\/head><body><h1>' + esc(CFG.title) + '<\/h1><div class="sub">' + (nm ? esc(nm) + ' · ' : '') + esc(CFG.footer || '') + '<\/div><div class="sc">Solved: ' + esc(done) + ' · First try: ' + esc(first) + '<\/div>' + pdfHtml() + '<\/body><\/html>';
  var win = window.open('', '_blank');
  if (!win) { $$('.print-note').forEach(function(n){ n.textContent = 'The PDF window was blocked. Allow pop-ups for this page and try again.'; n.classList.add('show'); }); return; }
  win.document.write(html); win.document.close();
  setTimeout(function(){ win.focus(); win.print(); }, 400);
}
$$('[data-pdf]').forEach(function(b){ b.addEventListener('click', openPrint); });

/* ---------- tools: calculator + Ask Dr. Usborne (two buttons in the tab bar, drawers on the right) ---------- */
(function(){
  var bar = $('.tabs .wrap'); if (!bar) return;
  var face = ASSETS.img && ASSETS.img.usb ? ASSETS.img.usb.src : '';
  bar.insertAdjacentHTML('beforeend', '<div class="tools"><button class="tool" id="tCalc" type="button" aria-controls="calcDrawer" aria-label="Calculator" title="Calculator"><span class="ic" aria-hidden="true">+−</span><span class="tx">Calculator</span></button>' +
    '<button class="tool" id="tAsk" type="button" aria-controls="askDrawer" aria-label="Ask ' + esc(TEACHER.short) + '" title="Ask ' + esc(TEACHER.short) + '"><img class="ic" src="' + face + '" alt=""><span class="tx">Ask ' + esc(TEACHER.short) + '</span></button></div>');
  var A = window.ASK || {};
  document.body.insertAdjacentHTML('beforeend',
    '<div class="drawer" id="calcDrawer" role="dialog" aria-label="Calculator"><div class="dr-head"><div><small>Tool</small><b>Scientific calculator</b></div><button class="dr-x" type="button" aria-label="Close">&times;</button></div>' +
    '<iframe class="calc-frame" id="calcFrame" title="Desmos Scientific Calculator" loading="lazy"></iframe><div class="dr-foot"><span>Desmos Scientific Calculator</span><a href="https://www.desmos.com/scientific" target="_blank" rel="noopener">open in a new tab ↗</a></div></div>' +
    '<div class="drawer" id="askDrawer" role="dialog" aria-label="Ask ' + esc(TEACHER.full) + '"><div class="dr-head"><img src="' + face + '" alt=""><div><small>Questions</small><b>Ask ' + esc(TEACHER.full) + '</b></div><button class="dr-x" type="button" aria-label="Close">&times;</button></div>' +
    '<div class="letters" id="letters"><div class="empty">Ask about ' + esc(A.scope || 'this lesson') + '. He answers from his notes on this page.<div class="quick">' + (A.quick || []).map(function(q){ return '<button type="button">' + esc(q) + '</button>'; }).join('') + '</div></div></div>' +
    '<div class="compose"><textarea id="askQ" maxlength="300" aria-label="Your question" placeholder="Type a question"></textarea><div class="row"><span class="pg-note">An AI-generated character. Replies come from prepared notes.</span><button class="btn small" id="askSend" type="button">Send</button></div></div></div>');
  var map = { calc: ['#tCalc', '#calcDrawer'], ask: ['#tAsk', '#askDrawer'] };
  function open(name){
    Object.keys(map).forEach(function(k){ var on = k === name; $(map[k][1]).classList.toggle('open', on); $(map[k][0]).classList.toggle('on', on); $(map[k][0]).setAttribute('aria-expanded', on ? 'true' : 'false'); });
    if (name === 'calc') { var f = $('#calcFrame'); if (!f.getAttribute('src')) f.src = 'https://www.desmos.com/scientific'; }
    if (name === 'ask') setTimeout(function(){ $('#askQ').focus(); }, 350);
  }
  Object.keys(map).forEach(function(k){
    $(map[k][0]).addEventListener('click', function(){ $(map[k][1]).classList.contains('open') ? open(null) : open(k); });
    $('.dr-x', $(map[k][1])).addEventListener('click', function(){ open(null); });
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') open(null); });
  $$('[data-open]').forEach(function(b){ b.addEventListener('click', function(){ open(b.dataset.open); }); });

  var BASE = [
    { k: ['hello','hi','hey','who are you','your name'], w: 1, a: 'Hello! I teach calculus. Ask me about anything on this page, and I will answer from my notes.' },
    { k: ['pdf','download','submit','turn in','hand in','save'], a: 'Finish the problem set, then press "Download my work (PDF)". It lists each answer and whether you had it on the first try. Your teacher will tell you where to hand it in.' },
    { k: ['type','typing','exponent','power','squared','cubed','caret','^'], a: 'Type powers with the caret: x^2 for x squared, x^3 for x cubed. Under the box, "Reads as" shows how I read what you typed, so check it before you press Check.' },
    { k: ['calculator','desmos'], a: 'The Calculator button in the bar at the top opens a scientific calculator. It helps with the arithmetic on coefficients; the algebra is still yours.' }
  ];
  var NOTES = BASE.concat(A.notes || []);
  function answer(q){
    var t = ' ' + q.toLowerCase().replace(/[^a-z0-9^',= ]+/g, ' ').replace(/\s+/g, ' ') + ' ';
    if (A.practice && A.practice.test(q)) return A.guide || 'That one is from your practice, so I will give you my questions instead of the answer. Which terms are like terms? What happens to the sign of each one? Try it, then press Check.';
    var best = null, bs = 0;
    NOTES.forEach(function(n){
      var s = 0;
      n.k.forEach(function(key){ var re = new RegExp('(^|[^a-z])' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(s|es|ed|ing)?([^a-z]|$)'); if (re.test(t)) s += key.indexOf(' ') > 0 ? 3 : 2; });
      s *= (n.w || 1.5); if (s > bs) { bs = s; best = n; }
    });
    if (!best || bs < 2) return 'Good question, but my notes only cover ' + (A.scope || 'this lesson') + '. Bring that one to your teacher.';
    return best.a;
  }
  var list = $('#letters'), ta = $('#askQ'), send = $('#askSend'), LOG = jget('ask', []);
  function letter(cls, who, text){ var e = $('.empty', list); if (e) e.remove(); var d = document.createElement('div'); d.className = 'letter ' + cls; d.innerHTML = '<div class="who">' + esc(who) + '</div>' + esc(text); list.appendChild(d); list.scrollTop = list.scrollHeight; }
  LOG.forEach(function(m){ letter('mine', 'You', m.q); letter('his', TEACHER.short, m.a); });
  function ask(q){
    q = q.trim(); if (!q) { ta.focus(); return; }
    letter('mine', 'You', q); ta.value = '';
    var a = answer(q); setTimeout(function(){ letter('his', TEACHER.short, a); }, 350);
    LOG.push({ q: q, a: a }); if (LOG.length > 20) LOG.shift(); jset('ask', LOG);
  }
  send.addEventListener('click', function(){ ask(ta.value); });
  ta.addEventListener('keydown', function(e){ if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(ta.value); } });
  $$('.quick button', list).forEach(function(b){ b.addEventListener('click', function(){ ask(b.textContent); }); });
})();

/* ---------- boot ---------- */
switchTab(STORE.get('tab') || TABS[0], true);
psetScore();

