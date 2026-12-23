/* ---------- TABLE MODE (session 104) ----------
   For a TV or a laptop everyone at the table can see (HANDOFF §103.9): the page fills the screen and keeps it awake, and
   shows what the players may see. In Rebirth it is the map alone; on the main board, everything but the Hands.

   What is drawn is not your board but a copy of it as the players are sent it (tmCopy, from tblRedactedState): while a
   draw runs, TD.board is that copy (tmAs), and tdGfIsDm answers no, so whatever a player's page leaves out is left out
   here by the same code. Everything you do is still done to your own board. */
var TM = {on:false, board:null, real:null, asking:false, map:false, f:1 / 14, asp:3, key:'', full:false, lock:null, t:0,
          src:null, n:0, at:0, was:null};

/* Your board as the players are sent it, off a table too; null while you have none. */
function tmCopy(){
  if(!TD.board) return null;
  var d = null, b = null;
  TM.asking = true;
  try{ d = tblRedactedState(); b = d ? tdHydrate(d) : null; }catch(_){ b = null; } finally { TM.asking = false; }
  if(b && !b.role && TD.board.role) b.role = TD.board.role;
  return b;
}
/* `fn` drawn on the copy: a fresh one if anything was done since, or with every whole redraw (`fresh`). */
function tmAs(fn, args, fresh){
  var real = TD.board, n = (TD.log || []).length;
  if(!real || TD.watching) return fn.apply(null, args);
  if(fresh || !TM.board || TM.src !== real || TM.n !== n || Date.now() - TM.at > 400){
    TM.board = tmCopy() || TM.board;
    TM.src = real; TM.n = n; TM.at = Date.now();
  }
  /* no copy, nothing shown, rather than your own board */
  if(!TM.board) return undefined;
  TM.real = real; TD.board = TM.board;
  try{ return fn.apply(null, args); }
  finally { if(TD.board === TM.board) TD.board = real; TM.real = null; }
}
function tmMirrors(){ return TM.on && !TM.real && !TD.watching && !!TD.board; }

/* ── The screen ──────────────────────────────────────────────────────────── */
function tmCan(){
  if(typeof catIsPhone === 'function' && catIsPhone()) return false;
  if(tdIsPool() && !(typeof tdIsEncounter === 'function' && tdIsEncounter())) return false;
  return !!TD.board || (!!TD.watching && tdFoeOn());
}
function tmBtnHTML(){
  return tmCan() ? tdTopBtn('tv', 'tmToggle()', 'Table Mode', 'Fill the screen, for a TV or a laptop everyone can see', '', 'tdTmBtn') : '';
}
function tmToggle(){ if(TM.on) tmLeave(); else tmEnter(); }
window.tmToggle = tmToggle;
function tmEnter(){
  if(TM.on || !tmCan()) return false;
  if(document.getElementById('tdMenu') && typeof tdCloseMenu === 'function') tdCloseMenu();
  var view = document.querySelector('#tdBoard .td-gview'), pan = tdGfPanOf(view);
  TM.map = !!view;
  /* the Field keeps its shape, and a card its share of it, so everything on the map stays where it was */
  if(pan && pan.offsetWidth && pan.offsetHeight){
    var cw = parseFloat(getComputedStyle(view).getPropertyValue('--td-cw')) || 0;
    TM.asp = tdGfTable() ? RB_FIELD_ASPECT : pan.offsetWidth / pan.offsetHeight;
    TM.f = tdGfTable() ? 1 / RB_FIELD_W : (cw > 0 ? cw / pan.offsetWidth : 1 / RB_FIELD_W);
  }
  TM.was = {z:GF.view.z, cx:GF.view.cx, cy:GF.view.cy, key:GF.vkey};
  TM.on = true; TM.key = '';
  if(GF.ruler) GF.ruler = false;
  document.body.classList.add('tm-on');
  document.body.classList.toggle('tm-map', TM.map);
  tmBar();
  tmFill();
  tmAwake();
  tdRender();
  tm3dSettle();
  tmStir();
  return true;
}
/* The 3D table takes its new size a moment after the page has it, and is laid out again then. */
function tm3dSettle(){
  [0, 120, 400, 900].forEach(function(ms){ setTimeout(function(){ if(typeof t3dActive === 'function' && t3dActive()){ T3D.fitN = 0; t3dSoon(); } }, ms); });
}
function tmLeave(){
  if(!TM.on) return false;
  TM.on = false; TM.board = null;
  clearTimeout(TM.t);
  document.body.classList.remove('tm-on', 'tm-map', 'tm-still');
  var bar = document.getElementById('tmBar');
  if(bar) bar.remove();
  GF.vw = GF.vh = 0;
  if(TM.was && TM.was.key === GF.vkey) GF.view = {z:TM.was.z, cx:TM.was.cx, cy:TM.was.cy};
  else GF.view = {z:1, cx:.5, cy:.5};
  if(TM.full && document.fullscreenElement) try{ document.exitFullscreen(); }catch(_){}
  TM.full = false;
  tmRest();
  tdRender();
  tm3dSettle();
  return true;
}
window.tmEnter = tmEnter; window.tmLeave = tmLeave;
/* A browser that will not go full screen still gives it the whole window. */
function tmFill(){
  var el = document.documentElement;
  if(!el.requestFullscreen || document.fullscreenElement) return;
  var p = el.requestFullscreen();
  if(p && p.then) p.then(function(){ TM.full = true; if(!TM.on) try{ document.exitFullscreen(); }catch(_){} }, function(){});
}
document.addEventListener('fullscreenchange', function(){
  if(TM.on && TM.full && !document.fullscreenElement) tmLeave();
});
/* The browser lets the screen sleep again whenever the page is out of sight, so it is asked again on the way back. */
function tmAwake(){
  if(!TM.on || TM.lock || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  navigator.wakeLock.request('screen').then(function(l){
    if(!TM.on){ l.release(); return; }
    TM.lock = l;
    l.addEventListener('release', function(){ if(TM.lock === l) TM.lock = null; });
  }, function(){});
}
function tmRest(){
  var l = TM.lock;
  TM.lock = null;
  if(l) try{ l.release(); }catch(_){}
}
document.addEventListener('visibilitychange', tmAwake);

/* ── Its own two buttons ─────────────────────────────────────────────────── */
/* Out of the way with the pointer once it has been still. */
var TM_STILL = 2600;
function tmBar(){
  var b = document.createElement('div');
  b.id = 'tmBar'; b.className = 'tm-bar';
  b.innerHTML = (TM.map ? "<button type='button' class='nb nb-plain nb-m' data-tm='fit'>Fit</button>" : '')
    + "<button type='button' class='nb nb-red nb-m close-x' data-tm='close' title='Leave Table Mode (Esc)'>Close &#10005;</button>";
  b.addEventListener('click', function(ev){
    var k = ev.target.closest('[data-tm]');
    if(!k) return;
    if(k.getAttribute('data-tm') === 'fit') tdGfFit(); else tmLeave();
  });
  document.body.appendChild(b);
}
function tmStir(){
  if(!TM.on) return;
  document.body.classList.remove('tm-still');
  clearTimeout(TM.t);
  TM.t = setTimeout(function(){
    if(!TM.on) return;
    if(document.getElementById('tdMenu') || document.querySelector('#tmBar:hover, #tmBar :focus-visible')) return tmStir();
    document.body.classList.add('tm-still');
  }, TM_STILL);
}
['pointermove', 'pointerdown', 'keydown'].forEach(function(t){ document.addEventListener(t, tmStir, true); });
document.addEventListener('keydown', function(ev){
  if(ev.key !== 'Escape' || !TM.on || ev.defaultPrevented) return;
  if(document.getElementById('tdMenu') || GF.ruler || GF.drag || GF.rul) return;
  if([].some.call(document.querySelectorAll('.ed2-modal, dialog[open]'), function(m){ return m.offsetParent !== null; })) return;
  tmLeave();
});
window.addEventListener('resize', function(){ if(TM.on){ TM.key = ''; tdRender(); } });

/* ── The map over the whole screen ───────────────────────────────────────── */
/* The Field in a view w by h: as much of it as its shape allows, and a card's width on it. */
function tmPan(w, h){
  var A = TM.asp > 0 ? TM.asp : 3, pw = Math.max(1, Math.floor(Math.min(w, h * A)));
  return {w:pw, h:Math.max(1, Math.round(pw / A)), cw:Math.round(pw * TM.f * 100) / 100};
}
/* The view is the screen; the Field in it keeps its own shape, at the view's top left (tdGfXf puts it in the middle). */
function tmLay(view){
  var pan = tdGfPanOf(view), w = view ? view.offsetWidth : 0, h = view ? view.offsetHeight : 0;
  if(!TM.on || !pan || !w || !h) return;
  var p = tmPan(w, h), k = p.w + 'x' + p.h;
  /* a new size, fitted afresh (the 3D table's comes a moment after the page's) */
  if(GF.vw !== w || GF.vh !== h) TM.key = '';
  GF.vw = w; GF.vh = h;
  if(pan._tm === k) return;
  pan._tm = k;
  pan.style.right = pan.style.bottom = 'auto';
  pan.style.width = p.w + 'px'; pan.style.height = p.h + 'px';
  view.style.setProperty('--td-cw', p.cw + 'px');
  view.style.setProperty('--td-ch', (p.cw * 1.39609).toFixed(2) + 'px');
}
/* Fit: the grid, and every card on the Field that lies off it, as large as the screen takes them. */
function tmFit(view){
  var pan = tdGfPanOf(view), W = pan ? pan.offsetWidth : 0, H = pan ? pan.offsetHeight : 0;
  if(!W || !H || !GF.vw) return {z:1, cx:.5, cy:.5};
  var bx = tdGfBox(tdGfGrid(), W, H), l = bx.x, t = bx.y, r = bx.x + bx.w, b = bx.y + bx.h;
  [].forEach.call(pan.querySelectorAll('.td-card[data-uid]'), function(c){
    var q = tmSpot(c, pan);
    if(!q) return;
    var room = q.w * .1;                         /* a played card stands up off the table, and is a little larger */
    l = Math.min(l, q.x - room); t = Math.min(t, q.y - room); r = Math.max(r, q.x + q.w + room); b = Math.max(b, q.y + q.h + room);
  });
  var z = Math.max(1, Math.min(tdGfZMax(view), .97 * Math.min(GF.vw / (r - l), GF.vh / (b - t))));
  return {z:z, cx:(l + r) / 2 / W, cy:(t + b) / 2 / H};
}
/* Where a card or a counter is laid in the Field, unzoomed. */
function tmSpot(el, pan){
  var x = 0, y = 0, n = el;
  while(n && n !== pan){ x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
  return n === pan ? {x:x, y:y, w:el.offsetWidth, h:el.offsetHeight} : null;
}
/* Off a table nothing has been held back for the fog but the tokens (tdFogHidden): where a card lies is this page's to
   say. One whose middle is under the fog is not shown, nor a counter lying loose there. */
function tmCover(view){
  var o = tdGfOwner(), pan = tdGfPanOf(view), any = tdMapList(o, 'gfog').length > 0;
  if(tdGfTable() || !pan) return;
  var g = tdGfGrid(), bx = tdGfBox(g, pan.offsetWidth, pan.offsetHeight), fog = any ? tdMapCells(tdMapList(o, 'gfog')) : {};
  var under = {};
  /* shown again to be measured; hidden again before anything is painted */
  [].forEach.call(pan.querySelectorAll('.tm-cov'), function(el){ el.classList.remove('tm-cov'); });
  [].forEach.call(pan.querySelectorAll('.td-group, .td-card[data-uid], .td-tokens > .td-token'), function(el){
    if(el.classList.contains('td-card') && el.closest('.td-group')) return;
    var c = el.classList.contains('td-group') ? (el.querySelector('.td-card[data-uid]') || el) : el, q = any ? tmSpot(c, pan) : null;
    var at = q ? tdMapCellIn(g, (q.x + q.w / 2 - bx.x) / bx.s, (q.y + q.h / 2 - bx.y) / bx.s) : null, on = !!(at && fog[at.c + ',' + at.r]);
    el.classList.toggle('tm-cov', on);
    if(on) [c].concat([].slice.call(el.querySelectorAll('[data-uid]'))).forEach(function(k){ under[k.getAttribute('data-uid')] = 1; });
  });
  /* what a played card shows round it lies beside it (its Resolve, its ring: cat_boardfx.js) */
  [].forEach.call(pan.querySelectorAll('.td-pfx-rest[data-for]'), function(el){
    el.classList.toggle('tm-cov', !!under[el.getAttribute('data-for')]);
  });
}
/* Whether the players can see the door, the stairs or the square under a press: what is under the fog, or a secret door
   not found yet, answers no press here. */
function tmSees(u, at){
  var o = tdGfOwner(), fog = tdMapCells(tdMapList(o, 'gfog')), c = tdMapCellIn(tdGfGrid(), u.ux, u.uy);
  if(!c || fog[c.c + ',' + c.r]) return false;
  if(at && at.door){ var s = dunDoorOf(at.door); if(s.secret && !s.found) return false; }
  return true;
}
