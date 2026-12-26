/* The Dungeon Builder's drawing area: the floor in 3D or flat, what lies over it while it is drawn on, and the tools (HANDOFF §103). The window round it is cat_rbbuild.js. */

/* ── The tools ───────────────────────────────────────────────────────────── */
/* k: its key. d: how it is drawn with, brush (squares painted, or a box dragged), box, path, edges, spot. */
var DUNB_TOOLS = [
  {id:'move', w:'Move', k:'v', tip:'Click a room, door or object to pick it up, and drag to move it', i:'move'},
  {id:'room', w:'Room', k:'b', d:'box', tip:'Drag a rectangle. Over another room, the two become one', i:'room'},
  {id:'corridor', w:'Corridor', k:'c', d:'path', tip:'Drag the way it runs', i:'corridor'},
  {id:'floor', w:'Floor', k:'f', d:'brush', tip:'Paint floor, and the walls follow', i:'tiles'},
  {id:'rock', w:'Erase', k:'e', d:'brush', tip:'Take floor away, with all that stands on it', i:'erase'},
  {id:'wall', w:'Wall', k:'w', d:'edges', tip:'Drag along the lines between squares', i:'wall'},
  {id:'door', w:'Door', k:'d', d:'spot', tip:'Click a wall to put one in. Click it again to change its kind', i:'door'},
  {id:'level', w:'Height', k:'h', d:'brush', tip:'Raise or lower floor, 5 ft at a time', i:'height'},
  {id:'liquid', w:'Water and pits', k:'l', d:'brush', tip:'Paint water, lava, acid, a pit or a chasm', i:'water'},
  {id:'stair', w:'Stairs', k:'s', d:'spot', tip:'Click to put a flight on both floors at once. R turns it', i:'stairs'},
  {id:'object', w:'Objects', k:'o', d:'spot', tip:'Click to set one down. R turns it', i:'statue'},
  {id:'stamp', w:'Stamps', k:'p', d:'spot', tip:'Click to set down a room you saved. R turns it, M mirrors it', i:'stamp'}];
var DUNB_DOORS = [['door', 'Door', ''], ['opening', 'Open doorway', ''], ['secret', 'Secret door', 'Players see plain wall until you reveal it'], ['window', 'Window', 'In an outside wall']];
var DUNB_WET = [['water', 'Water'], ['deep', 'Deep water'], ['lava', 'Lava'], ['acid', 'Acid'], ['pit', 'Pit'], ['chasm', 'Chasm'], ['none', 'Clear']];
var DUNB_TINT = {floor:'#e8c96a', room:'#e8c96a', corridor:'#e8c96a', rock:'#e0605a', water:'#5fb4e8', deep:'#3a7fd0', lava:'#ff7a2e', acid:'#9be04a', pit:'#c9a2ff', chasm:'#c9a2ff', none:'#e0605a'};
var DUNB_TILT = .5, DUNB_FOV = 28;                             /* how far the view leans, in radians from straight above */
function dunBTool(id){ return DUNB_TOOLS.filter(function(t){ return t.id === id; })[0]; }
function dunBPick(id){
  var B = DUNB;
  if(!dunBTool(id)) return;
  B.tool = id; B.tab = 'draw'; B.drag = null; B.marking = false;
  if(id !== 'move') B.sel = null;
  dunBUI();
  dunBFrameSoon();
}

/* ── The Draw panel ──────────────────────────────────────────────────────── */
function dunBDrawHTML(){
  var B = DUNB, o = B.opt, T = dunBTool(B.tool), h;
  h = "<div class='dunb-tools' role='group' aria-label='Drawing tools'>" + DUNB_TOOLS.map(function(t){
    return "<button type='button' class='dunb-tool' data-b='tool:" + t.id + "' aria-pressed='" + (t.id === B.tool) + "' title='" + e(t.w + ' (' + t.k.toUpperCase() + '): ' + t.tip) + "'>" + uiIco(t.i) + "<span>" + t.w + "</span></button>";
  }).join('') + "</div>";
  var spread = B.tool === 'object' && dunBSpread(), paints = spread && o.object !== 'bridge';
  if(T.d === 'brush' || (B.tool === 'wall' && o.wall === 'thick') || paints)
    h += dunBRow('Paint with', dunBSeg('brush', o.box ? 'box' : o.brush, [[1, '1'], [2, '2'], [3, '3'], ['box', 'Box']], 'Brush'));
  if(B.tool === 'corridor') h += dunBRow('Width', dunBSeg('wide', o.wide, [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'Width'));
  if(B.tool === 'wall'){
    h += dunBRow('Kind', dunBSeg('wall', o.wall, [['thin', 'Thin', 'Between two squares'], ['thick', 'Thick', 'Fills whole squares']], 'Kind'));
    if(o.wall === 'thin') h += dunBRow('Do', dunBSeg('wallOff', o.wallOff ? 1 : 0, [[0, 'Build'], [1, 'Take down']], 'Do'));
  }
  if(B.tool === 'door') h += "<div class='dunb-chips'>" + DUNB_DOORS.map(function(d){ return dunBBtn('set:door:' + d[0], d[1], o.door === d[0], d[2]); }).join('') + "</div>";
  if(B.tool === 'level') h += dunBRow('Do', dunBSeg('level', o.level, [[1, 'Raise'], [-1, 'Lower'], [0, 'Level off']], 'Do'));
  if(B.tool === 'liquid'){
    h += "<div class='dunb-chips'>" + DUNB_WET.map(function(d){ return dunBBtn('set:liquid:' + d[0], d[1], o.liquid === d[0]); }).join('') + "</div>";
    if(o.liquid === 'water' || o.liquid === 'deep') h += dunBRow('Edge', dunBSeg('bank', o.bank, [['natural', 'Natural', 'Rounded, as a pond or a stream'], ['built', 'Built', 'Straight, as a pool or a canal']], 'Edge'));
  }
  if(B.tool === 'stair'){
    h += dunBRow('Going', dunBSeg('stairUp', o.stairUp ? 1 : 0, [[1, 'Up'], [0, 'Down']], 'Going'))
      + dunBRow('Width', dunBSeg('stairW', o.stairW, [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'Width')) + dunBRow('Length', dunBSeg('stairL', o.stairL, [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], 'Length'))
      + "<div class='dunb-act'>" + dunBBtn('turn', 'Turn it', null, 'R') + "</div>";
  }
  if(B.tool === 'object'){
    var list = function(g){ return "<div class='dunb-objs'>" + dunEngine().OBJECTS.filter(function(q){ return (q.group || (q.home ? 'home' : 'dungeon')) === g; }).map(function(q){ return dunBBtn('set:object:' + q.id, q.name, o.object === q.id); }).join('') + "</div>"; };
    /* one row over them whichever is in hand, so none of them moves when another is picked */
    if(!paints) h += dunBPair(dunBBtn('turn', 'Turn it', null, 'R', '', spread) + dunBTick('snap', o.snap, 'Snap to the grid', '', spread));
    h += list('dungeon') + "<div class='dunb-h'>Furniture</div>" + list('home') + "<div class='dunb-h'>Treasure</div>" + list('treasure') + "<div class='dunb-h'>Plants</div>" + list('plants');
  }
  if(B.tool === 'stamp') h += dunSPanel();
  return h;
}
function dunBSpread(){ return dunEngine().SPREADS.has(DUNB.opt.object); }
function dunBObject(){ var id = DUNB.opt.object; return dunEngine().OBJECTS.filter(function(q){ return q.id === id; })[0]; }
/* A press on a button the window itself does not know (cat_rbbuild.js dunBClick). */
function dunBToolAct(a, v, w){
  var B = DUNB, o = B.opt, s = B.sel;
  if(a === 'tool') dunBPick(v);
  else if(a === 'set'){
    if(v === 'brush'){ o.box = w === 'box'; if(!o.box) o.brush = +w; }
    else if(v === 'wallOff' || v === 'stairUp') o[v] = w === '1';
    else o[v] = /^-?\d+$/.test(w) ? +w : w;
    dunBUI(); dunBFrameSoon();
  }
  else if(a === 'turn') dunBTurn(1);
  else if(a === 'mirror') dunBMirror();
  else if(a === 'stamp') dunSAct(v, w);
  else if(a === 'snap'){ o.snap = !o.snap; dunBUI(); }
  else if(!s) return;
  else if(a === 'drop') dunBRemove();
  else if(a === 'keepstamp') dunSKeep();
  else if(a === 'copy') dunBMoveSel(s.t === 'room' ? 0 : 1, 0, 0, true);
  else if(a === 'unpick'){ B.sel = null; dunBUI(); dunBFrameSoon(); }
  else if(a === 'kind'){
    var q = B.doc.model.floors[B.fi].doors[s.i];
    if(q && q.kind !== v){ var at = dunBMid(s); if(dunBDo({t:'door', kind:v, x:at.x, y:at.y})) dunBPickAt(at.x, at.y, 'door'); }
  }
  else if(a === 'lock'){ var d = B.doc.model.floors[B.fi].doors[s.i]; dunBDo({t:'lock', door:s.i, dc:d.locked ? null : 15}); }
  else if(a === 'walk'){ var to = B.doc.model.floors[B.fi].stairs[s.i].to, link = B.doc.model.floors[B.fi].stairs[s.i].link; dunBFloor(to); var i = B.doc.model.floors[to].stairs.map(function(z){ return z.link; }).indexOf(link); if(i >= 0) B.sel = {t:'stair', i:i}; dunBUI(); }
}
function dunBToolChange(k, v){
  var B = DUNB, s = B.sel;
  if(!s) return;
  if(k === 'dc') dunBDo({t:'lock', door:s.i, dc:Math.max(0, Math.min(99, parseInt(v, 10) || 0))});
  else if(k === 'title') dunBDo({t:'note', room:s.i, title:v.trim()});
  else if(k === 'note') dunBDo({t:'note', room:s.i, note:v});
  else if(k === 'no') dunBDo({t:'note', room:s.i, no:parseInt(v, 10) || 0});
  else if(k === 'scale') dunBDo({t:'move', th:s, dx:0, dy:0, scale:+v / 100});
  dunBFrameSoon();
}
/* A key, once the window has had its own; true when it did something. */
function dunBToolKey(ev, k){
  var B = DUNB, t = DUNB_TOOLS.filter(function(q){ return q.k === k; })[0], by = {arrowleft:[-1, 0], arrowright:[1, 0], arrowup:[0, -1], arrowdown:[0, 1]}[k];
  if(ev.altKey) return false;
  if(k === 'escape'){ if(B.drag) B.drag = null; else if(B.sel) B.sel = null; else if(B.tool !== 'move') dunBPick('move'); dunBUI(); dunBFrameSoon(); return true; }
  if(k === 'delete' || k === 'backspace'){ dunBRemove(); return true; }
  if(k === 'r'){ dunBTurn(ev.shiftKey ? -1 : 1); return true; }
  if(k === 'm'){ dunBMirror(); return true; }
  if(k === 'pageup' || k === 'pagedown'){ var i = dunBNear(k === 'pageup' ? 1 : -1); if(i >= 0) dunBFloor(i); return true; }
  if(k === '0'){ dunBFit(true); return true; }
  if(k === '+' || k === '=' || k === '-'){ dunBZoom(k === '-' ? .8 : 1.25); return true; }
  if(by && !/range/.test(ev.target.type || '')){ if(B.sel && B.tool === 'move') dunBMoveSel(by[0], by[1], 0); else { B.view.x += by[0] * 3; B.view.y += by[1] * 3; dunBFrameSoon(); } return true; }
  if(t){ dunBPick(t.id); return true; }
  return false;
}

/* ── What is picked up ───────────────────────────────────────────────────── */
function dunBThing(){ var B = DUNB, s = B.sel, f = B.doc.model.floors[B.fi]; return s ? ({room:f.rooms, door:f.doors, window:f.windows, stair:f.stairs, prop:f.props, column:f.columns, piece:f.terrain}[s.t] || [])[s.i] || null : null; }
function dunBMid(s){
  var f = DUNB.doc.model.floors[DUNB.fi], o = s.t === 'prop' ? f.props[s.i] : s.t === 'column' ? f.columns[s.i] : null, x = 0, y = 0;
  if(o) return {x:o.x, y:o.y};
  if((s.t === 'door' && f.doors[s.i].edge) || s.t === 'window'){ var q = (s.t === 'door' ? f.doors : f.windows)[s.i]; return {x:q.x + .5 + q.dir.x * .5, y:q.y + .5 + q.dir.y * .5}; }
  var cs = dunEngine().cellsOfThing(f, s);
  cs.forEach(function(c){ x += c.x + .5; y += c.y + .5; });
  return {x:x / cs.length, y:y / cs.length};
}
function dunBPickAt(x, y, t){
  var B = DUNB, th = dunEngine().pick(B.doc.model.floors[B.fi], x, y);
  B.sel = th && (!t || th.t === t) ? th : null;
  dunBUI();
  dunBFrameSoon();
}
function dunBRemove(){ var B = DUNB; if(B.sel && dunBDo({t:'remove', th:B.sel})){ B.sel = null; dunBUI(); } }
function dunBTurn(k){
  var B = DUNB, o = B.opt;
  if(B.tool === 'stair'){ o.stairTurn = (o.stairTurn + k + 4) % 4; dunBFrameSoon(); }
  else if(B.tool === 'stamp'){ o.stampTurn = (o.stampTurn + k + 4) % 4; dunBFrameSoon(); }
  else if(B.tool === 'object'){ o.turn = (o.turn + k + 8) % 8; dunBFrameSoon(); }
  else if(B.drag && B.drag.th) { B.drag.turn = (B.drag.turn || 0) + k; dunBFrameSoon(); }
  else if(B.sel) dunBMoveSel(0, 0, k);
}
/* Left for right: the stamp in hand, or the room picked up. */
function dunBMirror(){
  var B = DUNB, s = B.sel;
  if(B.tool === 'stamp'){ B.opt.stampFlip = !B.opt.stampFlip; dunBFrameSoon(); return; }
  if(!s || s.t !== 'room') return;
  var at = dunBMid(s);
  if(dunBDo({t:'flip', th:s})) dunBPickAt(at.x, at.y, 'room');
}
/* By squares, by turns of a quarter (an object's of an eighth), or a copy set beside it. */
function dunBMoveSel(dx, dy, turn, copy){
  var B = DUNB, s = B.sel, r;
  if(!s || !dunBThing()) return;
  if(s.t === 'door' || s.t === 'window' || s.t === 'stair'){ if(dx || dy || turn || copy) dunBSay(s.t === 'stair' ? 'Take the stairs out and put them in where you want them' : 'Take it out and put one in where you want it'); return; }
  if(copy && s.t === 'room'){ var by = dunBRoomFor(dunEngine().cellsOfThing(B.doc.model.floors[B.fi], s)); if(!by) return; dx = by.x; dy = by.y; }
  var at = dunBMid(s);
  r = dunBDo({t:copy ? 'copy' : 'move', th:s, dx:dx, dy:dy, turn:turn || 0});
  if(r && !r.made) dunBPickAt(at.x + dx, at.y + dy, s.t);
  else dunBUI();
}
/* The nearest place with nothing on it, nor beside it, for a copy of these squares: how far off it is. */
function dunBRoomFor(cells){
  var B = DUNB, own = dunEngine().owners(B.doc.model.floors[B.fi]), edge = [];
  cells.forEach(function(c){ for(var y = -1; y < 2; y++) for(var x = -1; x < 2; x++) edge.push([c.x + x, c.y + y]); });
  var free = function(dx, dy){ return !edge.some(function(q){ return own.has((q[0] + dx) + ',' + (q[1] + dy)); }); };
  for(var far = 1; far < TG_GRID_MOST; far++)
    for(var n = 0; n <= far * 2; n++){
      var i = n % 2 ? (n + 1) / 2 : 0 - n / 2, list = [[far, i], [i, far], [-far, i], [i, -far]];
      for(var k = 0; k < 4; k++) if(free(list[k][0], list[k][1])) return {x:list[k][0], y:list[k][1]};
    }
  return null;
}
function dunBSelUI(){
  var B = DUNB, el = B.el.querySelector('.dunb-sel'), s = B.sel, o = dunBThing(), E = dunEngine(), h = '', name = '', move = true, vals = {};
  if(!o || B.tool !== 'move'){ el.hidden = true; dunBPut(el, ''); return; }
  if(s.t === 'room'){
    name = o.kind === 'corridor' ? 'Corridor' : 'Room';
    h = dunBRow('Number', "<input class='ed2-input dunb-no' type='number' min='0' max='999' data-bi='no' aria-label='Room number'>")
      + "<input class='ed2-input' type='text' maxlength='80' data-bi='title' placeholder='Room name' aria-label='Room name'>"
      + "<textarea class='ed2-input' rows='5' maxlength='4000' data-bi='note' placeholder='Notes only you see' aria-label='Room notes'></textarea>";
    vals = {no:o.no || '', title:o.title || '', note:o.note || ''};
  } else if(s.t === 'door'){
    move = false; name = 'Door';
    h = "<div class='dunb-chips'>" + DUNB_DOORS.slice(0, 3).map(function(d){ return dunBBtn('kind:' + d[0], d[1], o.kind === d[0]); }).join('') + "</div>";
    if(o.kind !== 'opening') h += dunBTick('lock', o.locked, 'Locked') + (o.locked ? dunBRow('Difficulty', "<input class='ed2-input dunb-no' type='number' min='0' max='99' data-bi='dc' aria-label='Difficulty'>") : '');
    if(o.locked) vals.dc = o.dc == null ? 15 : o.dc;
  } else if(s.t === 'window'){ move = false; name = 'Window'; }
  else if(s.t === 'stair'){
    move = false; name = 'Stairs';
    h = "<p class='dunb-p'>To " + e(dunFloorName(B.doc, o.to).toLowerCase()) + ".</p><div class='dunb-act'>" + dunBBtn('walk', 'Follow them') + "</div>";
  } else {
    var id = s.t === 'column' ? 'column' : o.kind, def = E.OBJECTS.filter(function(q){ return s.t === 'column' ? q.column : s.t === 'prop' ? q.prop === id : q.terrain === id; })[0];
    name = def ? def.name : dunBCap(String(o.name || id));
    if(s.t === 'prop') h = dunBRow('Size', "<input type='range' min='40' max='300' step='10' data-bi='scale' value='" + Math.round(o.scale * 100) + "' aria-label='Size'><output class='dunb-o'>" + Math.round(o.scale * 100) + "%</output>");
  }
  dunBPut(el, "<div class='dunb-selh'><b>" + e(name) + "</b><button type='button' class='ed2-btn tiny close-x' data-b='unpick'>Close &#10005;</button></div>" + h
    + "<div class='dunb-act'>" + (move ? dunBBtn('turn', 'Turn', null, 'R') + (s.t === 'room' ? dunBBtn('mirror', 'Mirror', null, 'M') : '') + dunBBtn('copy', 'Copy') + (s.t === 'room' ? dunBBtn('keepstamp', 'Save as stamp') : '') : '') + dunBBtn('drop', 'Delete', null, '(Delete)', 'nb-red') + "</div>", vals);
  el.hidden = false;
}
function dunBFootUI(){
  var B = DUNB, G = dunBGeo(), b = dunBoxOf(B.doc), n = G.loose.length;
  B.el.querySelector('.dunb-tip').textContent = b[2] + ' × ' + b[3] + ' squares';
  B.el.querySelector('.dunb-warn').textContent = n ? (n === 1 ? '1 square has' : n + ' squares have') + ' nothing under ' + (n === 1 ? 'it' : 'them') + ' on the floor below' : '';
}

/* ── The view ────────────────────────────────────────────────────────────── */
/* B.view: the square in the middle and how many pixels one is there. The dungeon lies on x right and y down, its heights
   in squares; the eye is over it, leaning back. */
function dunBStageUp(){
  var B = DUNB, el = B.el.querySelector('.dunb-stage'), S;
  S = B.stage = {el:el, gl:el.querySelector('.dunb-gl'), ov:el.querySelector('.dunb-over'), box:null, got:null, stand:null, busy:false, again:false, bad:'', raf:0, tall:null, W:0, H:0, dpr:1};
  B.view = {x:0, y:0, s:24};
  B.fingers = {};
  S.ov.addEventListener('pointerdown', dunBDown);
  S.ov.addEventListener('pointermove', dunBMove);
  S.ov.addEventListener('pointerup', dunBUp);
  S.ov.addEventListener('pointercancel', dunBCancel);
  S.ov.addEventListener('pointerleave', function(){ if(DUNB && !DUNB.drag){ DUNB.over = null; dunBFrameSoon(); } });
  S.ov.addEventListener('wheel', function(ev){ ev.preventDefault(); dunBZoom(Math.pow(1.0016, -ev.deltaY * (ev.deltaMode ? 24 : 1)), ev); }, {passive:false});
  /* a finger held still does what the right button does (cat_touch.js), and says so only when it picked something up */
  S.ov.addEventListener('contextmenu', function(ev){ if(ev.isTrusted || dunBLift(dunBAt(ev))) ev.preventDefault(); });
  if(typeof ResizeObserver !== 'undefined'){ S.watch = new ResizeObserver(function(){ dunBSize(); }); S.watch.observe(el); }
  dunBSize();
}
function dunBSize(){
  var B = DUNB, S = B && B.stage;
  if(!S) return;
  var W = S.el.clientWidth, H = S.el.clientHeight, d = Math.min(2, window.devicePixelRatio || 1), first = !S.W;
  if(!W || !H || (W === S.W && H === S.H && d === S.dpr)) return;
  S.W = W; S.H = H; S.dpr = d;
  S.ov.width = Math.round(W * d); S.ov.height = Math.round(H * d);
  if(S.R){ S.R.setPixelRatio(d); S.R.setSize(W, H, false); }
  if(first) dunBFit();
  dunBFrameSoon();
}
function dunBStageDrop(){
  var S = DUNB.stage;
  cancelAnimationFrame(S.raf);
  if(S.watch) S.watch.disconnect();
  if(S.stand) S.stand.drop();
  if(S.R){ S.R.dispose(); if(S.R.forceContextLoss) S.R.forceContextLoss(); }
  dunAsk('forget', ['build3'], function(){}); dunAsk('forget', ['buildf'], function(){});
}
/* Flat when it is asked for, and where this browser draws no 3D. */
function dunBFlat(){
  var B = DUNB, S = B.stage;
  if(B.flat || S.no3d) return true;
  if(S.R) return false;
  try{
    var T = dunThree();
    S.R = new T.WebGLRenderer({canvas:S.gl, antialias:true, alpha:true});
    S.R.setClearColor(0, 0);
    S.R.setPixelRatio(S.dpr); S.R.setSize(S.W || 10, S.H || 10, false);
    S.sc = new T.Scene(); S.cam = new T.PerspectiveCamera(DUNB_FOV, 1, .5, 2000);
  }catch(_){ S.no3d = true; S.R = null; return true; }
  return false;
}
function dunBEye(){
  var S = DUNB.stage, v = DUNB.view, F = S.H / 2 / Math.tan(DUNB_FOV * Math.PI / 360), D = F / v.s;
  return {F:F, x:v.x, y:v.y + D * Math.sin(DUNB_TILT), z:D * Math.cos(DUNB_TILT), s:Math.sin(DUNB_TILT), c:Math.cos(DUNB_TILT)};
}
/* A place on the dungeon to one on the screen, and back at a height. */
function dunBTo(x, y, z){
  var S = DUNB.stage, v = DUNB.view, C = S.eye;
  if(!C) return [S.W / 2 + (x - v.x) * v.s, S.H / 2 + (y - v.y) * v.s];
  var dx = x - C.x, dy = y - C.y, dz = (z || 0) - C.z, far = -dy * C.s - dz * C.c, up = -dy * C.c + dz * C.s;
  if(far < .05) far = .05;
  return [S.W / 2 + dx / far * C.F, S.H / 2 - up / far * C.F];
}
function dunBFrom(sx, sy, z){
  var S = DUNB.stage, v = DUNB.view, C = S.eye;
  if(!C) return {x:v.x + (sx - S.W / 2) / v.s, y:v.y + (sy - S.H / 2) / v.s};
  var a = (sx - S.W / 2) / C.F, b = (S.H / 2 - sy) / C.F, dz = -C.c + b * C.s, dy = -C.s - b * C.c, t = ((z || 0) - C.z) / dz;
  if(dz > -.02 || t < 0) t = C.z * 40;
  return {x:C.x + a * t, y:C.y + dy * t};
}
/* The floor under the pointer, on whatever height it lies. */
function dunBAt(ev){
  var S = DUNB.stage, r = S.ov.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top, p = dunBFrom(sx, sy, 0), K = S.stand && S.got && S.got.fi === DUNB.fi ? S.stand.kitOf : null;
  if(S.eye && K) for(var i = 0; i < 3; i++){ var h = Math.max(-1.4, dunFloorAt(K, Math.floor(p.x) - K.box.x, Math.floor(p.y) - K.box.y)); p = dunBFrom(sx, sy, h); }
  p.sx = sx; p.sy = sy;
  return p;
}
/* What is under the pointer: a door or an object is found up its height too. */
function dunBUnder(p, room){
  var B = DUNB, f = B.doc.model.floors[B.fi], E = dunEngine(), hs = B.stage.eye ? [0, .3, .6] : [0], th = null, q;
  for(var i = 0; i < hs.length && !th; i++){ q = i ? dunBFrom(p.sx, p.sy, hs[i]) : p; th = E.pick(f, q.x, q.y, false); }
  return th || (room ? E.pick(f, p.x, p.y, true) : null);
}
function dunBFit(){
  var B = DUNB, S = B.stage, E = dunEngine();
  if(!B.doc) return;
  var b = E.boundsOf(B.doc, 1), lean = dunBFlat() ? 1 : Math.cos(DUNB_TILT) * 1.02;
  B.view = {x:b.x + b.w / 2, y:b.y + b.h / 2, s:Math.max(3, Math.min(40, Math.min((S.W - 90) / b.w, (S.H - 60) / (b.h * lean)) * (dunBFlat() ? 1 : .93)))};
  dunBFrameSoon();
}
function dunBZoom(k, ev){
  var B = DUNB, S = B.stage, v = B.view, r = S.ov.getBoundingClientRect(), sx = ev ? ev.clientX - r.left : S.W / 2, sy = ev ? ev.clientY - r.top : S.H / 2;
  S.eye = dunBFlat() ? null : dunBEye();
  var a = dunBFrom(sx, sy, 0);
  v.s = Math.max(3, Math.min(120, v.s * k));
  S.eye = dunBFlat() ? null : dunBEye();
  var b = dunBFrom(sx, sy, 0);
  v.x += a.x - b.x; v.y += a.y - b.y;
  dunBFrameSoon();
}

/* ── Drawing it ──────────────────────────────────────────────────────────── */
/* The squares drawn: the dungeon and some way round it, kept while what is drawn stays inside, so an edit draws again only what it changed. */
function dunBBox(){
  var B = DUNB, S = B.stage, b = dunEngine().boundsOf(B.doc, 3), q = S.box;
  if(q && b.x >= q.x && b.y >= q.y && b.x + b.w <= q.x + q.w && b.y + b.h <= q.y + q.h) return q;
  var x = b.x, y = b.y, X = b.x + b.w, Y = b.y + b.h;
  if(q){ x = Math.min(x - 5, q.x); y = Math.min(y - 5, q.y); X = Math.max(X + 5, q.x + q.w); Y = Math.max(Y + 5, q.y + q.h); }
  else { x -= 3; y -= 3; X += 3; Y += 3; }
  return (S.box = {x:x, y:y, w:X - x, h:Y - y});
}
function dunBDrawSoon(){
  var B = DUNB, S = B && B.stage;
  if(!S || !B.doc) return;
  var flat = dunBFlat(), box = dunBBox(), key = [flat ? 'f' : '3', B.fi, box.x, box.y, box.w, box.h, dunHash(B.pic)].join('|');
  dunBFrameSoon();
  if((S.got && S.got.key === key) || S.bad === key) return;
  if(S.busy){ S.again = true; return; }
  S.busy = true;
  var px = dunPx(box, 48), txt = B.pic, fi = B.fi, id = B.ids[fi], kit = null, why = '';
  if(!flat) dunAsk('build', [txt, fi, box], function(k, err){ kit = k; why = err || ''; });
  dunAsk('paint', [flat ? 'buildf' : 'build3', txt, fi, box, px, flat], function(p, err){
    if(DUNB !== B) return;
    S.busy = false;
    if(err || (!flat && !kit)){
      S.bad = key;
      dunAsk('forget', [flat ? 'buildf' : 'build3'], function(){});
      dunBSay('This floor could not be drawn');
    } else {
      var k = flat ? 'sheetF' : 'sheet3', last = S[k], can = dunSheet(last && last.can, p, box, px, !last || last.id !== id || last.at !== JSON.stringify(box));
      S[k] = {can:can, id:id, at:JSON.stringify(box)};
      if(!flat){
        if(!S.stand){ S.stand = dunStand(kit, can); S.sc.add(S.stand.group); } else { S.stand.kit(kit); S.stand.art(can); }
        S.stand.doors(dunEngine().leaves(dunRead(txt), fi, box, function(){ return false; }));
        S.stand.group.position.set(box.x, 0 - box.y, 0);
      }
      S.got = {key:key, box:box, fi:fi, flat:flat, can:can};
      if(!B.drag || B.drag.done) B.ghost = null;
      if(B.ghost && B.ghost.at !== B.txt) B.ghost = null;
    }
    dunBFrameSoon();
    if(S.again){ S.again = false; dunBDrawSoon(); }
  });
}
function dunBFrameSoon(){
  var S = DUNB && DUNB.stage;
  if(S && !S.raf) S.raf = requestAnimationFrame(function(){ S.raf = 0; if(DUNB && DUNB.stage === S) dunBFrame(); });
}
function dunBFrame(){
  var B = DUNB, S = B.stage, G = S.got, d = S.dpr;
  if(!S.W || !B.doc) return;
  var flat = dunBFlat(), x = S.ov.getContext('2d');
  S.eye = flat ? null : dunBEye();
  x.setTransform(d, 0, 0, d, 0, 0);
  x.clearRect(0, 0, S.W, S.H);
  S.gl.style.visibility = flat ? 'hidden' : '';
  S.el.style.background = flat ? dunEngine().dungeonStyle(B.doc.style).colors.paper : '';
  if(flat){
    if(G && G.flat){ var a = dunBTo(G.box.x, G.box.y), v = B.view.s; x.imageSmoothingQuality = 'high'; x.drawImage(G.can, a[0], a[1], G.box.w * v, G.box.h * v); }
  } else if(S.stand && G && !G.flat){
    var C = S.eye, U = S.stand.U;
    S.cam.aspect = S.W / S.H; S.cam.near = Math.max(.5, C.z * .3); S.cam.far = C.z * 6 + 200; S.cam.updateProjectionMatrix();
    S.cam.position.set(C.x, 0 - C.y, C.z); S.cam.up.set(0, 1, 0); S.cam.lookAt(B.view.x, 0 - B.view.y, 0);
    U.uEye.value.x = C.x - G.box.x; U.uEye.value.y = C.y - G.box.y; U.uEye.value.z = C.z;
    S.stand.tall(S.tall != null ? S.tall : B.doc.high == null ? 1 : B.doc.high);
    S.stand.sun(S.R);
    S.R.render(S.sc, S.cam);
  }
  S.tall = null;
  dunBOver(x);
}

/* ── What lies over it ───────────────────────────────────────────────────── */
/* Worked out once for each step: the outline of the floor under this one (over it, for one below the ground), and the
   squares of a storey with nothing under them. */
function dunBGeo(){
  var B = DUNB, E = dunEngine(), m = B.doc.model;
  if(B.geo && B.geo.fi === B.fi) return B.geo;
  var st = E.stackOf(m), up = st.rise === 'up' && E.levelOf(st, B.fi) >= 0, below = dunBNear(up ? -1 : 1);
  return (B.geo = {fi:B.fi, below:below >= 0 ? dunBEdges(Array.from(E.solidOf(m.floors[below])).map(function(k){ k = k.split(','); return {x:+k[0], y:+k[1]}; })) : [], loose:up ? E.unheld(m, B.fi) : []});
}
/* The sides of a set of squares that have none of it past them, as [x, y, x, y], a straight run as one. */
function dunBEdges(cells){
  var on = {}, rows = {}, cols = {}, out = [];
  cells.forEach(function(c){ on[c.x + ',' + c.y] = 1; });
  cells.forEach(function(c){
    if(!on[c.x + ',' + (c.y - 1)]) (rows[c.y + 't'] = rows[c.y + 't'] || []).push(c.x);
    if(!on[c.x + ',' + (c.y + 1)]) (rows[(c.y + 1) + 'b'] = rows[(c.y + 1) + 'b'] || []).push(c.x);
    if(!on[(c.x - 1) + ',' + c.y]) (cols[c.x + 'l'] = cols[c.x + 'l'] || []).push(c.y);
    if(!on[(c.x + 1) + ',' + c.y]) (cols[(c.x + 1) + 'r'] = cols[(c.x + 1) + 'r'] || []).push(c.y);
  });
  var runs = function(o, put){ Object.keys(o).forEach(function(k){ var l = o[k].sort(function(a, b){ return a - b; }), at = parseInt(k, 10), a = l[0], b = a + 1; for(var i = 1; i <= l.length; i++){ if(l[i] === b){ b++; continue; } if(l[i] === b - 1) continue; put(at, a, b); a = l[i]; b = a + 1; } }); };
  runs(rows, function(y, a, b){ out.push([a, y, b, y]); });
  runs(cols, function(q, a, b){ out.push([q, a, q, b]); });
  return out;
}
function dunBOver(x){
  var B = DUNB, S = B.stage, f = B.doc.model.floors[B.fi], G = dunBGeo(), D = B.drag || B.ghost, s = B.view.s, i;
  var cell = function(c, z){ var a = dunBTo(c.x, c.y, z), b = dunBTo(c.x + 1, c.y, z), q = dunBTo(c.x + 1, c.y + 1, z), r = dunBTo(c.x, c.y + 1, z); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(q[0], q[1]); x.lineTo(r[0], r[1]); x.closePath(); };
  var fill = function(cells, col, a, z){ if(!cells.length) return; x.beginPath(); cells.forEach(function(c){ cell(c, z); }); x.globalAlpha = a; x.fillStyle = col; x.fill(); x.globalAlpha = 1; };
  var segs = function(list, col, w, dash, a){ x.beginPath(); list.forEach(function(l){ var p = dunBTo(l[0], l[1]), q = dunBTo(l[2], l[3]); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); }); x.setLineDash(dash || []); if(w > 1){ x.globalAlpha = .4; x.strokeStyle = '#0b0c10'; x.lineWidth = w + 2; x.stroke(); } x.globalAlpha = a == null ? 1 : a; x.strokeStyle = col; x.lineWidth = w; x.stroke(); x.setLineDash([]); x.globalAlpha = 1; };
  var pale = !S.eye && dunBPale();
  /* the empty squares to draw on, while a tool that draws is in hand */
  if(s > 7 && B.tab === 'draw'){
    var c0 = dunBFrom(0, 0), c1 = dunBFrom(S.W, 0), c2 = dunBFrom(0, S.H), c3 = dunBFrom(S.W, S.H), x0 = Math.floor(Math.min(c0.x, c2.x)), x1 = Math.ceil(Math.max(c1.x, c3.x)), y0 = Math.floor(Math.min(c0.y, c1.y)), y1 = Math.ceil(Math.max(c2.y, c3.y)), g = [];
    if(x1 - x0 < 400 && y1 - y0 < 400){ for(i = x0; i <= x1; i++) g.push([i, y0, i, y1]); for(i = y0; i <= y1; i++) g.push([x0, i, x1, i]); }
    segs(g, pale ? '#000' : '#8fa0c8', 1, null, pale ? .08 : .13);
  }
  if(G.below.length) segs(G.below, '#e8c96a', 1.5, [7, 5], .75);
  fill(G.loose, '#ff3b30', .38);
  if(G.loose.length) segs(dunBEdges(G.loose), '#ff5a4d', 1.5);
  dunBLabels(x, f, s);
  dunBWayOver(x, s, segs);
  /* what is picked up */
  if(B.sel && B.tool === 'move' && dunBThing()){
    var th = B.sel, gone = D && D.th, cells = dunEngine().cellsOfThing(f, th);
    if(dunBHome(f, th)) segs(dunBEdges(cells), '#fff', 2);
    else if(th.t === 'prop' || th.t === 'column'){ var o = dunBThing(), r = th.t === 'column' ? o.radius + .12 : Math.max(.45, .55 * o.scale); dunBRing(x, o.x, o.y, r, '#fff', 2); }
    else if(dunBEdgeOf(th)){ var ed = dunBEdgeOf(th); segs([ed], '#fff', 4); }
    else segs(dunBEdges(cells), '#fff', gone ? 1 : 2);
  }
  if(D) dunBDragOver(x, D, fill, segs);
  else if(B.over) dunBHover(x, B.over, f, fill, segs);
}
/* Whether the paper the flat map lies on is a light one. */
function dunBPale(){ var c = parseInt(dunEngine().dungeonStyle(DUNB.doc.style).colors.paper.slice(1), 16); return (c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11 > 120; }
function dunBRing(x, cx, cy, r, col, w){
  x.beginPath();
  for(var i = 0; i <= 28; i++){ var p = dunBTo(cx + Math.cos(i / 14 * Math.PI) * r, cy + Math.sin(i / 14 * Math.PI) * r); if(i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }
  x.globalAlpha = .4; x.strokeStyle = '#0b0c10'; x.lineWidth = w + 2; x.stroke(); x.globalAlpha = 1;
  x.strokeStyle = col; x.lineWidth = w; x.stroke();
}
/* A door in a line, or a window: the side of the square it is on. */
function dunBEdgeOf(th){
  var f = DUNB.doc.model.floors[DUNB.fi], q = th.t === 'window' ? f.windows[th.i] : th.t === 'door' && f.doors[th.i].edge ? f.doors[th.i] : null;
  if(!q) return null;
  var cs = th.t === 'door' ? dunEngine().doorCells(q) : [q], a = cs[0], b = cs[cs.length - 1], X = Math.min(a.x, b.x), Y = Math.min(a.y, b.y);
  return q.dir.x ? [X + (q.dir.x > 0 ? 1 : 0), Y, X + (q.dir.x > 0 ? 1 : 0), Math.max(a.y, b.y) + 1] : [X, Y + (q.dir.y > 0 ? 1 : 0), Math.max(a.x, b.x) + 1, Y + (q.dir.y > 0 ? 1 : 0)];
}
/* Room numbers, a mark on a room with notes, locks and secret doors. */
function dunBLabels(x, f, s){
  if(s < 7) return;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  var chip = function(p, words, col){
    var h = Math.max(13, Math.min(24, s * .6)), w;
    x.font = '700 ' + (h * .62).toFixed(1) + 'px Cinzel, serif';
    w = Math.max(h, x.measureText(words).width + h * .55);
    x.globalAlpha = .8; x.fillStyle = '#0b0c10'; x.beginPath(); x.roundRect(p[0] - w / 2, p[1] - h / 2, w, h, h / 2); x.fill(); x.globalAlpha = 1;
    x.fillStyle = x.strokeStyle = col; x.lineWidth = 1; x.stroke(); x.fillText(words, p[0], p[1] + h * .04);
  };
  f.rooms.forEach(function(r){ if(!r.no) return; var c = dunRoomMid(r); chip(dunBTo(c.x, c.y), String(r.no) + (r.note ? '*' : ''), '#e8c96a'); });
  if(s > 9) f.doors.forEach(function(q, i){
    if(q.kind !== 'secret' && !q.locked) return;
    var c = dunBMid({t:'door', i:i});
    chip(dunBTo(c.x, c.y), q.locked ? (q.dc == null ? 'L' : String(q.dc)) : 'S', q.kind === 'secret' ? '#c9a2ff' : '#ff9d7a');
  });
}
function dunBStairAt(p){
  var o = DUNB.opt, d = [{x:0, y:1}, {x:-1, y:0}, {x:0, y:-1}, {x:1, y:0}][o.stairTurn], w = d.x ? o.stairL : o.stairW, h = d.x ? o.stairW : o.stairL;
  return {x:Math.floor(p.x - (w - 1) / 2), y:Math.floor(p.y - (h - 1) / 2), w:w, h:h, down:d};
}
function dunBCellsIn(r){ var l = []; for(var y = r.y; y < r.y + r.h; y++) for(var q = r.x; q < r.x + r.w; q++) l.push({x:q, y:y}); return l; }
/* Where the tool in hand would set down, before the press. */
function dunBHover(x, p, f, fill, segs){
  var B = DUNB, o = B.opt, T = dunBTool(B.tool), E = dunEngine(), c = {x:Math.floor(p.x), y:Math.floor(p.y)}, t = B.tool, q;
  if(B.tab !== 'draw') return;
  if(t === 'move'){
    var th = dunBUnder(p, true);
    if(!th) return;
    q = dunBEdgeOf(th);
    if(q) segs([q], '#e8c96a', 3);
    else if(dunBHome(f, th)) segs(dunBEdges(E.cellsOfThing(f, th)), '#e8c96a', 1.5, null, .9);
    else if(th.t === 'prop' || th.t === 'column'){ var it = (th.t === 'prop' ? f.props : f.columns)[th.i]; dunBRing(x, it.x, it.y, th.t === 'column' ? it.radius + .12 : Math.max(.45, .55 * it.scale), '#e8c96a', 2); }
    else segs(dunBEdges(E.cellsOfThing(f, th)), '#e8c96a', 1.5, null, .9);
    return;
  }
  if(t === 'door'){
    var at = dunBDoorAt(p), s = at.s;
    if(!s) return;
    if(s.door || s.window){ var i = s.door ? f.doors.indexOf(s.door) : f.windows.indexOf(s.window), ed = dunBEdgeOf({t:s.door ? 'door' : 'window', i:i}); if(ed) segs([ed], '#e8c96a', 4); else fill(E.doorCells(s.door), '#e8c96a', .45); }
    else if(s.edge && !(s.cell && s.outer && o.door !== 'window')) segs([s.edge.up ? [s.edge.x, s.edge.y, s.edge.x, s.edge.y + 1] : [s.edge.x, s.edge.y, s.edge.x + 1, s.edge.y]], '#e8c96a', 4);
    else if(s.cell) fill([s.cell], '#e8c96a', .5);
    return;
  }
  if(t === 'stair'){
    var r = dunBStairAt(p), cs = dunBCellsIn(r);
    fill(cs, '#e8c96a', .3); segs(dunBEdges(cs), '#e8c96a', 2);
    var a = dunBTo(r.x + r.w / 2 - r.down.x * r.w * .32, r.y + r.h / 2 - r.down.y * r.h * .32), b = dunBTo(r.x + r.w / 2 + r.down.x * r.w * .32, r.y + r.h / 2 + r.down.y * r.h * .32), k = Math.atan2(b[1] - a[1], b[0] - a[0]);
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.moveTo(b[0] - 9 * Math.cos(k - .5), b[1] - 9 * Math.sin(k - .5)); x.lineTo(b[0], b[1]); x.lineTo(b[0] - 9 * Math.cos(k + .5), b[1] - 9 * Math.sin(k + .5)); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
    x.font = "600 14px 'Crimson Pro', serif"; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('Down', b[0], b[1] + (r.down.y >= 0 ? 14 : -12));
    return;
  }
  if(t === 'stamp'){ dunSHover(p, fill, segs); return; }
  if(t === 'object' && !dunBSpread()){
    var ob = dunBObject(), turn = o.turn % 2 === 1;
    if(ob.home && o.snap && !turn){ cs = dunBHomeAt(ob, p, o.turn % 4 === 2); fill(cs, '#e8c96a', .3); segs(dunBEdges(cs), '#e8c96a', 2); }
    else     if(ob.terrain){ var w = turn ? ob.h || 1 : ob.w || 1, h = turn ? ob.w || 1 : ob.h || 1; cs = dunBCellsIn({x:Math.floor(p.x - (w - 1) / 2), y:Math.floor(p.y - (h - 1) / 2), w:w, h:h}); fill(cs, '#e8c96a', .3); segs(dunBEdges(cs), '#e8c96a', 2); }
    else {
      var cx = o.snap ? c.x + .5 : p.x, cy = o.snap ? c.y + .5 : p.y; if(ob.column){ cx = Math.round(p.x); cy = Math.round(p.y); }
      dunBRing(x, cx, cy, ob.column ? .3 : .5, '#e8c96a', 2);
      var n = dunBTo(cx, cy), m = dunBTo(cx + Math.sin(o.turn * Math.PI / 4) * .5, cy - Math.cos(o.turn * Math.PI / 4) * .5); x.beginPath(); x.moveTo(n[0], n[1]); x.lineTo(m[0], m[1]); x.stroke();
    }
    return;
  }
  if(t === 'wall' && o.wall === 'thin'){ var g = dunBTo(Math.round(p.x), Math.round(p.y)); x.beginPath(); x.arc(g[0], g[1], 5, 0, 7); x.fillStyle = o.wallOff ? '#e0605a' : '#e8c96a'; x.fill(); return; }
  cs = T.d === 'box' || (t === 'object' && o.object === 'bridge') ? [c] : t === 'corridor' ? dunBFat([c], o.wide) : o.box ? [c] : dunBFat([c], o.brush);
  fill(cs, dunBTint(), .35); segs(dunBEdges(cs), dunBTint(), 1.5);
}
/* Whether a thing is furniture standing square, which is outlined by its squares. */
function dunBHome(f, th){
  var o = th.t === 'prop' ? f.props[th.i] : null;
  return !!o && Math.abs(Math.sin(o.rotation * 2)) < .01 && dunEngine().OBJECTS.some(function(q){ return q.home && q.id === o.kind; });
}
/* The squares a piece of furniture snaps to (edit.ts propAt). */
function dunBHomeAt(ob, p, side){
  var w = side ? ob.h : ob.w, h = side ? ob.w : ob.h, at = function(v, n){ return n % 2 ? Math.floor(v) - (n - 1) / 2 : Math.round(v) - n / 2; };
  return dunBCellsIn({x:at(p.x, w), y:at(p.y, h), w:w, h:h});
}
function dunBTint(){ var B = DUNB, t = B.tool; return t === 'liquid' ? DUNB_TINT[B.opt.liquid] : t === 'wall' ? '#b8bed0' : t === 'level' ? (B.opt.level > 0 ? '#f0ead8' : '#8f86b8') : DUNB_TINT[t] || '#e8c96a'; }
function dunBFat(cells, k){
  var a = -Math.floor((k - 1) / 2), seen = {}, out = [];
  cells.forEach(function(c){ for(var y = a; y < a + k; y++) for(var x = a; x < a + k; x++){ var q = (c.x + x) + ',' + (c.y + y); if(!seen[q]){ seen[q] = 1; out.push({x:c.x + x, y:c.y + y}); } } });
  return out;
}
function dunBDoorAt(p){
  var B = DUNB, f = B.doc.model.floors[B.fi], E = dunEngine(), hs = B.stage.eye ? [0, .35, .7] : [0], s = null, q = p;
  /* one that stands there already, seen up its height, before a bare wall */
  for(var i = 0; i < hs.length; i++){ var u = i ? dunBFrom(p.sx, p.sy, hs[i]) : p, v = E.doorSpot(f, u.x, u.y); if(v && (v.door || v.window)) return {s:v, x:u.x, y:u.y}; if(v && !s){ s = v; q = u; } }
  return {s:s, x:q.x, y:q.y};
}

/* ── The press ───────────────────────────────────────────────────────────── */
/* B.drag: what a press has gathered so far. B.ghost: the last one, shown until the floor is drawn with it. */
function dunBDown(ev){
  var B = DUNB, S = B.stage, n;
  S.ov.focus({preventScroll:true});
  if(document.activeElement !== S.ov && document.activeElement && B.el.contains(document.activeElement)) document.activeElement.blur();
  dunBPopShut();
  B.fingers[ev.pointerId] = {x:ev.clientX, y:ev.clientY};
  try{ S.ov.setPointerCapture(ev.pointerId); }catch(_){}
  n = Object.keys(B.fingers).length;
  B.tap = false;
  if(n > 1){ B.drag = null; B.pan = null; return; }
  if(ev.button === 2 || ev.button === 1 || (ev.button === 0 && ev.shiftKey && B.tool === 'move')){ B.pan = {x:ev.clientX, y:ev.clientY, far:0, right:ev.button === 2, p:dunBAt(ev)}; return; }
  if(ev.button !== 0 || B.busy) return;
  /* what goes down whole waits for a finger to be lifted: a second one may follow, to move the drawing */
  if(ev.pointerType === 'touch' && B.tool !== 'move' && B.tab === 'draw' && dunBOnce()){ B.tap = true; B.over = dunBAt(ev); dunBFrameSoon(); return; }
  dunBPress(ev);
}
/* The tools that act on the press itself. */
function dunBOnce(){
  var t = DUNB.tool;
  return t === 'door' || t === 'stair' || t === 'stamp' || (t === 'object' && !dunBSpread());
}
/* Picks up what is there, whatever tool is in hand. */
function dunBLift(p){
  var B = DUNB, th = dunBUnder(p, true);
  if(!th) return false;
  B.tool = 'move'; B.tab = 'draw'; B.sel = th;
  dunBUI();
  return true;
}
function dunBPress(ev){
  var B = DUNB;
  /* the click that follows is an exit's (cat_rbways.js) */
  if(B.marking || dunBWayUnder(ev)) return;
  if(B.tab !== 'draw'){ B.tab = 'draw'; B.tool = 'move'; dunBUI(); }
  var p = dunBAt(ev), o = B.opt, T = dunBTool(B.tool), c = {x:Math.floor(p.x), y:Math.floor(p.y)}, D = {tool:B.tool, p0:p, p:p, c0:c, c:c, cells:[], seen:{}};
  B.ghost = null;
  if(B.tool === 'move'){
    var th = dunBUnder(p, true);
    B.sel = th; dunBUI();
    if(!th){ B.pan = {x:ev.clientX, y:ev.clientY, far:0, p:p}; dunBFrameSoon(); return; }
    if(th.t === 'room' || th.t === 'prop' || th.t === 'column' || th.t === 'piece'){ D.th = th; D.copy = ev.ctrlKey || ev.metaKey; B.drag = D; }
    dunBFrameSoon();
    return;
  }
  if(B.tool === 'door'){ var at = dunBDoorAt(p); if(!at.s){ dunBSay('Doors go in a wall next to a room'); return; }
    /* the door clicked last goes on to its next kind; another becomes the kind chosen */
    var q = at.s.door, spot = Math.floor(at.x) + ',' + Math.floor(at.y), nx = q && B.door0 === B.fi + '|' + o.door + '|' + spot ? q.kind : o.door;
    B.door0 = B.fi + '|' + o.door + '|' + spot;
    dunBDo({t:'door', kind:nx, x:at.x, y:at.y});
    return;
  }
  if(B.tool === 'stair'){ dunBStairs(p); return; }
  if(B.tool === 'stamp'){ dunSDown(p); return; }
  if(B.tool === 'object' && !dunBSpread()){ dunBDo({t:'object', id:o.object, x:p.x, y:p.y, turn:o.turn, free:!o.snap}); B.sel = null; return; }
  D.path = B.tool === 'corridor'; D.thin = B.tool === 'wall' && o.wall === 'thin';
  D.box = T.d === 'box' || (B.tool === 'object' && o.object === 'bridge') || (!D.path && !D.thin && o.box);
  if(D.thin){ D.v = {x:Math.round(p.x), y:Math.round(p.y)}; D.edges = []; }
  B.drag = D;
  dunBGather(D, p);
  dunBFrameSoon();
}
function dunBGather(D, p){
  var E = dunEngine(), c = {x:Math.floor(p.x), y:Math.floor(p.y)}, i;
  D.p = p;
  if(D.th) return;
  if(D.thin){
    /* along the lines from corner to corner, the longer way first */
    var v = {x:Math.round(p.x), y:Math.round(p.y)}, a = D.v, wide = Math.abs(v.x - a.x) >= Math.abs(v.y - a.y), es = [];
    var across = function(y){ for(i = Math.min(a.x, v.x); i < Math.max(a.x, v.x); i++) es.push({x:i, y:y, up:false}); }, down = function(x){ for(i = Math.min(a.y, v.y); i < Math.max(a.y, v.y); i++) es.push({x:x, y:i, up:true}); };
    if(wide){ across(a.y); down(v.x); } else { down(a.x); across(v.y); }
    D.edges = es;
    return;
  }
  if(D.box){ D.c = c; D.cells = dunBCellsIn({x:Math.min(D.c0.x, c.x), y:Math.min(D.c0.y, c.y), w:Math.min(200, Math.abs(c.x - D.c0.x) + 1), h:Math.min(200, Math.abs(c.y - D.c0.y) + 1)}); return; }
  var from = D.cells.length || D.path && D.way ? D.last : c, way = E.line(from, c);
  if(D.path){
    D.way = D.way || [c];
    way.slice(1).forEach(function(q){ var at = D.way.map(function(w){ return w.x === q.x && w.y === q.y; }).indexOf(true); if(at >= 0) D.way.length = at + 1; else D.way.push(q); });
    D.cells = dunBFat(D.way, DUNB.opt.wide);
  } else dunBFat(way, DUNB.opt.brush).forEach(function(q){ var k = q.x + ',' + q.y; if(!D.seen[k]){ D.seen[k] = 1; D.cells.push(q); } });
  D.last = c;
}
function dunBMove(ev){
  var B = DUNB, S = B.stage, f = B.fingers[ev.pointerId], ids = Object.keys(B.fingers);
  if(f && ids.length > 1){
    var was = dunBPinch(); f.x = ev.clientX; f.y = ev.clientY; var now = dunBPinch(), a, b;
    S.eye = dunBFlat() ? null : dunBEye();
    a = dunBAt({clientX:was.x, clientY:was.y}); b = dunBAt({clientX:now.x, clientY:now.y});
    B.view.x += a.x - b.x; B.view.y += a.y - b.y;
    dunBZoom(now.d / Math.max(1, was.d), {clientX:now.x, clientY:now.y});
    return;
  }
  if(f){ f.x = ev.clientX; f.y = ev.clientY; }
  if(B.pan){
    var r = S.ov.getBoundingClientRect(), u = dunBFrom(B.pan.x - r.left, B.pan.y - r.top), v = dunBFrom(ev.clientX - r.left, ev.clientY - r.top);
    B.pan.far += Math.abs(ev.clientX - B.pan.x) + Math.abs(ev.clientY - B.pan.y);
    B.view.x += u.x - v.x; B.view.y += u.y - v.y; B.pan.x = ev.clientX; B.pan.y = ev.clientY;
    dunBFrameSoon();
    return;
  }
  var p = dunBAt(ev), way = B.drag ? null : dunBWayUnder(ev);
  B.over = p;
  S.ov.style.cursor = way ? 'pointer' : '';
  S.ov.title = way ? (way.to ? 'Go to ' + way.to : 'Link this exit to another map') : '';
  if(B.drag) dunBGather(B.drag, p);
  dunBFrameSoon();
}
function dunBPinch(){ var B = DUNB, l = Object.keys(B.fingers).map(function(k){ return B.fingers[k]; }); return {x:(l[0].x + l[1].x) / 2, y:(l[0].y + l[1].y) / 2, d:Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)}; }
function dunBCancel(ev){ var B = DUNB; delete B.fingers[ev.pointerId]; B.drag = B.pan = null; B.tap = false; dunBFrameSoon(); }
function dunBUp(ev){
  var B = DUNB, D = B.drag, o = B.opt, pan = B.pan, r = null, tap = B.tap;
  delete B.fingers[ev.pointerId];
  B.pan = null; B.drag = null; B.tap = false;
  if(tap){ dunBPress(ev); return; }
  if(pan){
    /* a right click picks up what is under it, whatever tool is in hand */
    if(pan.right && pan.far < 5) dunBLift(pan.p);
    dunBFrameSoon();
    return;
  }
  if(!D) return;
  if(D.th){ dunBDrop(D); return; }
  if(D.thin){ if(D.edges.length) r = dunBDo({t:'wall', edges:D.edges, on:!o.wallOff}); }
  else if(D.tool === 'room') r = dunBDo({t:'room', r:{x:Math.min(D.c0.x, D.c.x), y:Math.min(D.c0.y, D.c.y), w:Math.min(200, Math.abs(D.c.x - D.c0.x) + 1), h:Math.min(200, Math.abs(D.c.y - D.c0.y) + 1)}});
  else if(D.tool === 'corridor') r = dunBDo({t:'corridor', w:o.wide, cells:D.way});
  else if(D.tool === 'wall') r = dunBDo({t:'rock', cells:D.cells});
  else if(D.tool === 'floor' || D.tool === 'rock') r = dunBDo({t:D.tool, cells:D.cells});
  else if(D.tool === 'level') r = dunBDo(o.level ? {t:'level', cells:D.cells, by:o.level} : {t:'level', cells:D.cells, to:0});
  else if(D.tool === 'liquid') r = dunBDo({t:'liquid', cells:D.cells, kind:o.liquid, bank:o.bank});
  else if(D.tool === 'object') r = dunBDo({t:'object', id:o.object, x:D.cells[0].x, y:D.cells[0].y, cells:D.cells});
  if(r){ D.done = true; D.at = B.txt; B.ghost = D; B.sel = null; }
  dunBFrameSoon();
}
/* How far a thing dragged has come: whole squares, but for an object let stand anywhere. */
function dunBBy(D){
  var dx = D.p.x - D.p0.x, dy = D.p.y - D.p0.y, free = (D.th.t === 'prop' && !DUNB.opt.snap);
  if(!free){ dx = Math.round(dx); dy = Math.round(dy); }
  return {x:dx, y:dy};
}
function dunBDrop(D){
  var B = DUNB, by = dunBBy(D), at = dunBMid(D.th), r;
  if(!by.x && !by.y && !D.turn){ dunBFrameSoon(); return; }
  r = dunBDo({t:D.copy ? 'copy' : 'move', th:D.th, dx:by.x, dy:by.y, turn:D.turn || 0});
  if(r && !r.made) dunBPickAt(at.x + by.x, at.y + by.y, D.th.t);
  dunBFrameSoon();
}
function dunBStairs(p){
  var B = DUNB, o = B.opt, r = dunBStairAt(p), to = dunBNear(o.stairUp ? 1 : -1), here = B.ids[B.fi];
  if(to < 0){
    /* the floor they lead to is put in with them, as one step back */
    if(!dunBAddFloor(o.stairUp)) return;
    B.hist.splice(B.at, 1); B.at--;
    B.fi = B.ids.indexOf(here);
    to = dunBNear(o.stairUp ? 1 : -1);
  }
  if(!dunBDo({t:'stair', x:r.x, y:r.y, w:r.w, h:r.h, down:r.down, to:to})){ dunBKeep(); }
}
function dunBDragOver(x, D, fill, segs){
  var B = DUNB, f = B.doc.model.floors[B.fi];
  if(D.done && D.tool === 'level') return;
  if(D.th){
    var by = dunBBy(D), th = D.th;
    if(!D.done && (by.x || by.y || D.turn)){
      if((th.t === 'prop' && !dunBHome(f, th)) || th.t === 'column'){ var o = (th.t === 'prop' ? f.props : f.columns)[th.i]; if(o) dunBRing(x, o.x + by.x, o.y + by.y, th.t === 'column' ? o.radius + .12 : Math.max(.45, .55 * o.scale), '#e8c96a', 3); }
      else { var cs = dunEngine().cellsOfThing(f, th).map(function(c){ return {x:c.x + by.x, y:c.y + by.y}; }); fill(cs, '#e8c96a', .28); segs(dunBEdges(cs), '#e8c96a', 2); }
    }
    return;
  }
  if(D.thin){ segs(D.edges.map(function(q){ return q.up ? [q.x, q.y, q.x, q.y + 1] : [q.x, q.y, q.x + 1, q.y]; }), B.opt.wallOff ? '#e0605a' : '#e8c96a', 5); return; }
  fill(D.cells, dunBTint(), .4);
  if(D.cells.length < 4000) segs(dunBEdges(D.cells), dunBTint(), 2);
  if(D.box && !D.done){
    var w = Math.abs(D.c.x - D.c0.x) + 1, h = Math.abs(D.c.y - D.c0.y) + 1, at = dunBTo(Math.max(D.c.x, D.c0.x) + 1, Math.max(D.c.y, D.c0.y) + 1), t = w + ' × ' + h;
    x.font = '700 13px Cinzel, serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
    var tw = x.measureText(t).width; x.fillStyle = '#0b0c10'; x.globalAlpha = .85; x.beginPath(); x.roundRect(at[0] + 6, at[1] + 4, tw + 14, 22, 6); x.fill(); x.globalAlpha = 1; x.fillStyle = '#f0ead8'; x.fillText(t, at[0] + 13, at[1] + 16);
  }
}
