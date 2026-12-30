/* THE REDESIGN'S OWN SCRIPT. The mana line under the top row, a card's own light, and where the view buttons sit.
   It draws nothing a page needs to work: src/redesign.css reads what it sets, and falls back to the seven colours at rest. */
var LOOK_ALL = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'];

/* A card's colours in the game's order, as the names COLORS uses. */
function lookColors(card){
  var has = {};
  _catArr(card && card.colors).forEach(function(c){ has[String(c).toLowerCase()] = 1; });
  return LOOK_ALL.filter(function(c){ return has[c.toLowerCase()]; });
}

/* Seven stops shared out among the colours given, so the line is always full: two colours are half each. */
function lookStops(cols){
  var n = cols.length, out = [];
  for(var i = 0; i < 7; i++) out.push(cols[Math.min(n - 1, Math.floor(i * n / 7))]);
  return out;
}

/* On Browse and Deck Lists the colours picked in the filters; on Build the deck's own. None picked is the line at rest. */
function lookLineColors(){
  var open = function(id){ var p = document.getElementById(id); return !!p && p.style.display !== 'none'; };
  if(open('pane-browse')){
    return LOOK_ALL.filter(function(c){ var i = document.getElementById('sw_' + c); return !!i && i.checked; });
  }
  if(open('pane-decklists')){
    var on = [].map.call(document.querySelectorAll('.dl-col-chk:checked'), function(i){ return i.value; });
    return LOOK_ALL.filter(function(c){ return on.indexOf(c) >= 0; });
  }
  if(open('pane-deck') && typeof parseDeckIn === 'function' && typeof DECK_IDS === 'object'){
    var has = {};
    try{
      parseDeckIn(DECK_IDS.main).forEach(function(en){ lookColors(en.card).forEach(function(c){ has[c] = 1; }); });
    }catch(_){}
    return LOOK_ALL.filter(function(c){ return has[c]; });
  }
  return [];
}

function lookLine(){
  var cols = lookLineColors(), lit = cols.length > 0;
  [document.querySelector('.tabs'), document.querySelector('header')].forEach(function(el){
    if(!el) return;
    el.classList.toggle('ml-lit', lit);
    lookStops(lit ? cols : LOOK_ALL).forEach(function(c, i){
      if(lit) el.style.setProperty('--ml' + (i + 1), 'var(--m-' + c.toLowerCase() + ')');
      else el.style.removeProperty('--ml' + (i + 1));
    });
  });
}
var _lookT = 0;
function lookLineSoon(){ if(_lookT) return; _lookT = setTimeout(function(){ _lookT = 0; lookLine(); }, 60); }

/* The first and last of a card's colours, and all of them in a row (--clg), as names redesign.css can light with; a card with none is lit white. */
function lookLight(el, card){
  if(!el) return;
  var cols = lookColors(card), a = cols[0], b = cols[cols.length - 1];
  el.style.setProperty('--cl1', a ? 'var(--m-' + a.toLowerCase() + ')' : 'var(--m-none)');
  el.style.setProperty('--cl2', b ? 'var(--m-' + b.toLowerCase() + ')' : 'var(--m-none)');
  var all = cols.length ? cols.map(function(c){ return 'var(--m-' + c.toLowerCase() + ')'; }) : ['var(--m-none)'];
  if(all.length === 1) all.push(all[0]);
  el.style.setProperty('--clg', 'linear-gradient(90deg,' + all.join(',') + ')');
}

/* The view buttons (Grid, Details, List) sit in the row of the page they change, not among the site's pages. A phone has its
   own (mobile.css), so where they stand is a desktop's matter alone. */
function lookDockViews(){
  var v = document.querySelector('.tab-views');
  if(!v) return;
  var deck = document.getElementById('pane-deck');
  var row = (deck && deck.style.display !== 'none') ? document.querySelector('.dv-hdr') : document.getElementById('pgBar');
  if(row && v.parentNode !== row) row.insertBefore(v, row.firstChild);
  /* Browse opens on Grid and Build on Details (cat_tail.js), so the picked button is the open page's. */
  var now = row && row.id !== 'pgBar' ? curDVView : curView;
  [['vbg', 'grid'], ['vbd', 'details'], ['vbl', 'list']].forEach(function(b){
    var el = document.getElementById(b[0]); if(el) el.classList.toggle('on', b[1] === now);
  });
}

/* Every card the same size in the card window and the editor's preview. A card's layers stand apart there (frames.css) and its rim,
   15px nearer the eye, is drawn 1.5% larger. A blended layer right on the card (a gradient or a Holo Effect on its Background,
   Pinlines or Border) makes the browser draw the card flat, so its rim lost that. What is missing is made up in its scale, and
   the flat one is named flat, so every browser draws it so. */
function lookSize(card){
  var flat = false, rim = 0, body = 0, shown = function(el, q){ var s = getComputedStyle(el, q || null); return s.display === 'none' || (q && s.content === 'none') ? null : s; };
  var up = function(s){ return s.transform && s.transform !== 'none' ? new DOMMatrix(s.transform).m43 : 0; };
  ['::before', '::after'].forEach(function(q){ var s = shown(card, q); if(s && s.mixBlendMode !== 'normal') flat = true; });
  [].forEach.call(card.children, function(el){
    var s = shown(el); if(!s) return;
    if(s.mixBlendMode !== 'normal') flat = true;
    if(el.matches('.ring-lift,.fa-edge')) rim = Math.max(rim, up(s));
    else if(el.matches('.inner-fill')) body = up(s);
  });
  /* with the outline off the inside is what there is to see */
  var z = flat ? 0 : rim || (document.body.classList.contains('edge-none') ? body : 0);
  card.style.transformStyle = flat ? 'flat' : '';
  card.style.scale = z === 15 ? '' : ((1000 - z) / 985).toFixed(5);
}
function lookSizeWatch(id){
  var host = document.getElementById(id);
  if(!host || !window.MutationObserver) return;
  var go = function(){ var c = host.querySelector('.mcard'); if(c) try{ lookSize(c); }catch(_){} };
  new MutationObserver(go).observe(host, {childList: true, subtree: true});
  go();
}

(function(){
  var wrap = function(name, after){
    var f = window[name];
    if(typeof f !== 'function') return;
    window[name] = function(){ var r = f.apply(this, arguments); try{ after.apply(null, arguments); }catch(_){} return r; };
  };
  wrap('showTab', function(){ lookDockViews(); lookLineSoon(); });
  var tiles = function(){ document.querySelectorAll('.view-details>.ci').forEach(function(t){ if(t.__card && !t.__lit){ t.__lit = 1; lookLight(t, t.__card); } }); };
  wrap('drawPage', tiles);
  wrap('run', lookLineSoon);
  wrap('refreshDeckView', function(){ lookLineSoon(); tiles(); });
  wrap('openMod', function(card){ lookLight(document.querySelector('#mo .md-shell'), card); });
  var sw = document.getElementById('cswatches');
  if(sw) sw.addEventListener('change', lookLineSoon);
  /* A tile's light is its card's, named as the pointer or the keyboard reaches it. */
  var tile = function(ev){
    var t = ev.target && ev.target.closest && ev.target.closest('.ci');
    if(t && t.__card && !t.__lit){ t.__lit = 1; lookLight(t, t.__card); }
  };
  document.addEventListener('pointerover', tile, {passive: true});
  document.addEventListener('focusin', tile);
  lookDockViews();
  lookSizeWatch('mdi'); lookSizeWatch('edPvHost');
  /* The list's heading sticks under this row, one line of it or two (redesign.css). */
  var bar = document.getElementById('pgBar');
  if(bar && window.ResizeObserver) new ResizeObserver(function(){
    if(bar.offsetHeight) document.documentElement.style.setProperty('--pg-h', bar.offsetHeight + 'px');
  }).observe(bar);
})();
