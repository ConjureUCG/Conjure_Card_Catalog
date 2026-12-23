/* ── Fingers at the tables (HANDOFF §103.10) ────────────────────────────────
   Two fingers on a Rebirth map pinch to zoom it and drag to move it; a finger held still on a card, a token, a pile or the
   map opens what a right-click there opens. The page's own gestures are pointer gestures already and one finger does what
   the left button does, so this only adds the second finger and the wait.

   It listens on the window before anything else. A gesture one finger had begun is let go of with a pointercancel of its
   own (tchDrop), which every gesture already answers by putting things back, and the rest of those fingers' events are
   kept from the page. The Dungeon Builder's drawing has its own two fingers (cat_rbdraw.js dunBMove); only the held finger
   reaches it from here. */
var TCH_HOLD = 500, TCH_SLIP = 10;
/* on: the fingers down, by pointer id; eat: those whose events the page does not hear; two: the pinch under way */
var TCH = {on:{}, eat:{}, two:null, hold:0, held:null, shut:null};

function tchStop(ev){ ev.stopImmediatePropagation(); if(ev.cancelable) ev.preventDefault(); }
function tchDrop(p){
  var el = p.el && p.el.isConnected ? p.el : (document.getElementById('tdBoard') || document.body);
  try{ el.dispatchEvent(new PointerEvent('pointercancel', {bubbles:true, pointerId:p.id, pointerType:'touch', isPrimary:true})); }catch(_){}
}
function tchUnhold(){ clearTimeout(TCH.hold); TCH.hold = 0; }

/* ── Two fingers ─────────────────────────────────────────────────────────── */
function tchMid(){
  var a = TCH.on[TCH.two.a], b = TCH.on[TCH.two.b];
  return {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, d:Math.max(20, Math.hypot(a.x - b.x, a.y - b.y))};
}
function tchPinch(){
  var T = TCH.two, view = tdGfLiveView(T.view), was = T.at, now = tchMid();
  T.at = now;
  if(!view) return;
  T.view = view;
  /* in this order: a map seen whole has nowhere to move until it is zoomed */
  tdGfZoomAt(view, was.x, was.y, (GF.view.z > 1.0001 ? GF.view.z : 1) * now.d / was.d);
  tdGfPanBy(view, was.x, was.y, now.x, now.y);
}

/* ── A finger held still ─────────────────────────────────────────────────── */
/* A tool in hand is what the finger does (the Ruler's list, the DM's Fog). */
function tchTool(p){ return !!tdGfViewOf(p.el) && (GF.ruler || MAP.fog); }
/* late: asked again a moment on, as a page that was busy hears of a finger moving off after the wait is up */
function tchHold(late){
  if(!late){ TCH.hold = setTimeout(function(){ tchHold(true); }, 40); return; }
  TCH.hold = 0;
  var p = TCH.held;
  if(!p || !p.el.isConnected || TCH.two || tchTool(p)) return;
  var ev = new MouseEvent('contextmenu', {bubbles:true, cancelable:true, view:window, button:2, clientX:p.x0, clientY:p.y0});
  /* not taken: nothing opens there on a right-click either, and the finger goes on with what it was doing */
  if(p.el.dispatchEvent(ev)) return;
  tchTook(p);
}
function tchTook(p){
  p.took = true;
  TCH.eat[p.id] = true;
  tchDrop(p);
  try{ var s = window.getSelection(); if(s && !s.isCollapsed) s.removeAllRanges(); }catch(_){}
}

/* ── What the window hears first ─────────────────────────────────────────── */
function tchDown(ev){
  if(ev.pointerType !== 'touch' || !ev.isTrusted) return;
  TCH.shut = null;
  tchUnhold();
  var p = {id:ev.pointerId, el:ev.target, x:ev.clientX, y:ev.clientY, x0:ev.clientX, y0:ev.clientY, took:false};
  var ids = Object.keys(TCH.on), first = ids.length === 1 ? TCH.on[ids[0]] : null;
  TCH.on[p.id] = p;
  if(TCH.two){ TCH.eat[p.id] = true; tchStop(ev); return; }
  if(first){
    TCH.held = null;
    var view = tdGfViewOf(p.el);
    if(!view || !tdGfPanOf(view) || first.took || !tdGfViewOf(first.el)) return;
    tchStop(ev);
    if(typeof tdCloseMenu === 'function') tdCloseMenu();
    tchDrop(first);
    TCH.eat[first.id] = TCH.eat[p.id] = true;
    TCH.two = {a:first.id, b:p.id, view:view, at:null};
    TCH.two.at = tchMid();
    return;
  }
  if(ids.length) return;
  TCH.held = p;
  if(catIsPhone() || (p.el.closest && p.el.closest('input, textarea, select, [contenteditable]'))) return;
  TCH.hold = setTimeout(function(){ tchHold(false); }, TCH_HOLD);
}
function tchMove(ev){
  var p = ev.isTrusted ? TCH.on[ev.pointerId] : null;
  if(!p) return;
  p.x = ev.clientX; p.y = ev.clientY;
  if(TCH.hold && Math.abs(p.x - p.x0) + Math.abs(p.y - p.y0) > TCH_SLIP) tchUnhold();
  if(TCH.two && (p.id === TCH.two.a || p.id === TCH.two.b)) tchPinch();
  if(TCH.eat[p.id]) tchStop(ev);
}
function tchUp(ev){
  var p = ev.isTrusted ? TCH.on[ev.pointerId] : null;
  if(!p) return;
  tchUnhold();
  delete TCH.on[p.id];
  if(TCH.held === p) TCH.held = null;
  if(TCH.two && (p.id === TCH.two.a || p.id === TCH.two.b)) TCH.two = null;
  if(!TCH.eat[p.id]) return;
  delete TCH.eat[p.id];
  tchStop(ev);
  /* the click that follows a finger lifted there is not a press on what is under it */
  TCH.shut = {x:p.x, y:p.y, t:performance.now()};
}
function tchClick(ev){
  var s = TCH.shut;
  if(!s || !ev.isTrusted) return;
  TCH.shut = null;
  if(performance.now() - s.t < 500 && Math.abs(ev.clientX - s.x) + Math.abs(ev.clientY - s.y) < 24) tchStop(ev);
}
/* Android and Windows send a right-click of their own for a held finger, some before ours and some once it is lifted: one
   menu for one wait, whichever comes first. */
function tchMenu(ev){
  if(!ev.isTrusted || ev.pointerType === 'mouse') return;
  var p = TCH.held, s = TCH.shut;
  if((p && (p.took || tchTool(p))) || TCH.two || (s && performance.now() - s.t < 700 && Math.abs(ev.clientX - s.x) + Math.abs(ev.clientY - s.y) < 24)){ tchStop(ev); return; }
  if(!p) return;
  tchUnhold();
  setTimeout(function(){ if(ev.defaultPrevented && TCH.held === p) tchTook(p); }, 0);
}
window.addEventListener('pointerdown', tchDown, true);
window.addEventListener('pointermove', tchMove, true);
window.addEventListener('pointerup', tchUp, true);
window.addEventListener('pointercancel', tchUp, true);
window.addEventListener('click', tchClick, true);
window.addEventListener('contextmenu', tchMenu, true);
