/* Running a map at the table (HANDOFF §103.8): what a token sees, what a wall stops of an area and a Noise, Movement with turns in it and how much of it a token has used, a token's conditions and aura, the looks of areas, and numbers on the squares. */

/* The sight worked out last (sig: which walls and doors it was for), each token's square when the fog last opened for
   it, and the last Movement measured from a token, with its turns. */
var SEE = {gter:null, gedge:null, dun:'', n:0, was:{}, sig:0, t:0, path:null};
var TD_SEE_KEY = 'conjure_rb_see';

/* ── What stops an eye and a sound ───────────────────────────────────────── */
/* A number that changes when a wall or a door of the map does: what is worked out from them is kept until it does. */
function tdSeeSig(){
  var o = tdGfOwner(), d = dunOn(), k = d ? JSON.stringify([d.id, d.fl, d.x, d.y, d.dr || 0]) : '';
  if(!o) return 0;
  if(SEE.gter !== o.gter || SEE.gedge !== o.gedge || SEE.dun !== k){
    SEE.gter = o.gter; SEE.gedge = o.gedge; SEE.dun = k; SEE.n++;
  }
  return SEE.n;
}
/* wall: a square that is all wall. shut: a line between two squares that a wall or a shut door closes; a window lets an
   eye by (dunRules' blind), and a secret door not found yet is a wall. */
function tdSeeWays(){
  var o = tdGfOwner(), ter = tdMapCells(tdMapList(o, 'gter')), ed = tdMapEdges(o), D = dunRules(), memo = {};
  return {
    wall:function(c, r){
      var k = c * 1000 + r, v = memo[k];
      return v === undefined ? (memo[k] = ter[c + ',' + r] === 4 || (!!D && D.wall(c, r))) : v;
    },
    shut:function(e){
      if(!e) return true;
      var v = ed[tdMapEdgeKey(e)];
      return v === 1 || v === 2 || (!!D && D.blind(e));
    }};
}
function tdSeeIn(g, p){ return p.c >= 0 && p.r >= 0 && p.c < g.c && p.r < g.r; }
/* Whether a straight line passes nothing that stops an eye: square by square, each line crossed asked about, and at a
   corner either way round it will do. */
function tdSeeLine(g, W, x0, y0, x1, y1){
  if(g.sh === 'hex'){
    var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.18)), at = tdGfCellRaw(g, x0, y0);
    for(var i = 1; i <= n; i++){
      var q = tdGfCellRaw(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
      if(q.c === at.c && q.r === at.r) continue;
      var e = tdMapEdgeTo(g, at, q);
      if(e && W.shut(e)) return false;
      if(i < n && W.wall(q.c, q.r)) return false;
      at = q;
    }
    return true;
  }
  var c = Math.floor(x0), r = Math.floor(y0), c1 = Math.floor(x1), r1 = Math.floor(y1), dx = x1 - x0, dy = y1 - y0;
  var sc = dx > 0 ? 1 : -1, sr = dy > 0 ? 1 : -1;
  var tx = dx ? ((sc > 0 ? c + 1 : c) - x0) / dx : 2, ty = dy ? ((sr > 0 ? r + 1 : r) - y0) / dy : 2;
  var ix = dx ? Math.abs(1 / dx) : 2, iy = dy ? Math.abs(1 / dy) : 2;
  var E = function(a, b, a2, b2){ return a !== a2 ? W.shut([Math.min(a, a2), b, 0]) : W.shut([a, Math.min(b, b2), 1]); };
  for(var k = 0; k < 4 * TG_GRID_MOST && (c !== c1 || r !== r1); k++){
    if(Math.abs(tx - ty) < 1e-9){
      var A = !E(c, r, c + sc, r) && !W.wall(c + sc, r) && !E(c + sc, r, c + sc, r + sr);
      var B = !E(c, r, c, r + sr) && !W.wall(c, r + sr) && !E(c, r + sr, c + sc, r + sr);
      if(!A && !B) return false;
      c += sc; r += sr; tx += ix; ty += iy;
    } else if(tx < ty){ if(E(c, r, c + sc, r)) return false; c += sc; tx += ix; }
    else { if(E(c, r, c, r + sr)) return false; r += sr; ty += iy; }
    if((c !== c1 || r !== r1) && W.wall(c, r)) return false;
  }
  return true;
}
/* A square is reached when its middle, or a spot toward one of its corners, is. The start is a hair off its middle, so
   no line runs along the grid's own. */
var SEE_SPOTS = [[0, 0], [-.34, -.34], [.34, -.34], [-.34, .34], [.34, .34]];
function tdSeeHas(g, W, m, p){
  var q = tdGfMid(g, p.c, p.r);
  for(var i = 0; i < SEE_SPOTS.length; i++)
    if(tdSeeLine(g, W, m.x + 1e-5, m.y + 2e-5, q.x + SEE_SPOTS[i][0], q.y + SEE_SPOTS[i][1])) return true;
  return false;
}
function tdSeeRound(g, p){
  if(g.sh === 'hex') return tdMapNbrs(g, p.c, p.r);
  return [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(function(v){ return {c:p.c + v[0], r:p.r + v[1]}; });
}
/* Every square an eye on one of `from` sees, and the walls beside those. Out from the eye through squares it sees, so a
   closed room costs what it holds and not what the map does. */
function tdSeeFrom(g, from){
  var W = tdSeeWays(), out = {}, rim = {};
  from.forEach(function(p){
    var m = tdGfMid(g, p.c, p.r), been = {}, q = [p];
    been[p.c + ',' + p.r] = 1; out[p.c + ',' + p.r] = 1;
    while(q.length) tdSeeRound(g, q.pop()).forEach(function(n){
      var k = n.c + ',' + n.r;
      if(been[k] || !tdSeeIn(g, n)) return;
      been[k] = 1;
      if(W.wall(n.c, n.r)){ rim[k] = 1; return; }
      if(!tdSeeHas(g, W, m, n)) return;
      out[k] = 1;
      q.push(n);
    });
  });
  Object.keys(rim).forEach(function(k){ out[k] = 1; });
  return out;
}

/* ── The fog and what the tokens see ─────────────────────────────────────── */
/* A token's own squares, the ones it looks from. */
function tdSeeOf(t){
  var g = tdGfGrid(), k = tdGfKeepOn(g, t, t.c, t.r), sp = tdGfSpan(g, t), out = [];
  for(var c = k.c; c < k.c + sp.w; c++) for(var r = k.r; r < k.r + sp.h; r++) if(tdSeeIn(g, {c:c, r:r})) out.push({c:c, r:r});
  return out;
}
/* Whose eyes open the fog: the players' tokens, and of the DM's own the one that is the DM's piece and any marked as a
   player's (pl), for a table where the DM moves everybody. */
function tdSeeToks(){
  return tdGfVisible().filter(function(v){ return !v.t.hid && (v.b !== TD.board || v.t.me || v.t.pl); });
}
/* by: 1 the DM asked for it, 2 a player's token moved, 3 the DM's own token or a door did, which Undo takes back with it
   (tdMapActionWords says nothing of either). */
function tdSeeOpen(toks, by){
  var o = tdGfOwner();
  if(!tdGfIsDm() || !o || !toks.length) return false;
  var fog = tdMapList(o, 'gfog');
  if(!fog.length) return false;
  var hid = tdMapCells(fog), from = [], cells = {};
  toks.forEach(function(v){ from = from.concat(tdSeeOf(v.t)); });
  Object.keys(tdSeeFrom(tdGfGrid(), from)).forEach(function(k){ if(hid[k]) cells[k] = 1; });
  var runs = tdMapRuns(cells, false);
  if(!runs.length) return false;
  tdDo({t:'gfog', on:false, cells:runs, see:by});
  return true;
}
function tdSeeAll(){
  var toks = tdSeeToks();
  if(!toks.length){ if(typeof toast === 'function') toast('No player has a token on this map'); return; }
  if(tdSeeOpen(toks, 1)) tdRender();
}
window.tdSeeAll = tdSeeAll;
/* By itself, as tokens move: the DM's choice, kept in this browser. */
function tdSeeAutoOn(){ try{ return localStorage.getItem(TD_SEE_KEY) === '1'; }catch(_){ return false; } }
function tdSeeAuto(){
  var on = !tdSeeAutoOn();
  try{ if(on) localStorage.setItem(TD_SEE_KEY, '1'); else localStorage.removeItem(TD_SEE_KEY); }catch(_){}
  SEE.was = {};
  tdSeeSoon();
}
window.tdSeeAuto = tdSeeAuto;
/* After each render of the DM's (tdGfAfterRender): a token that is not where the fog last opened for it, or a door that
   changed, opens it again. */
function tdSeeSoon(){
  if(SEE.t || !tdGfOn() || !TD.board || !tdGfIsDm() || !tdSeeAutoOn() || !tdMapList(tdGfOwner(), 'gfog').length) return;
  SEE.t = setTimeout(function(){
    SEE.t = 0;
    if(!TD.board || !tdGfIsDm() || !tdSeeAutoOn() || GF.drag) return;
    var map = tdGfMapKey(), sig = tdSeeSig(), now = {}, toks = tdSeeToks().filter(function(v){
      now[v.t.uid] = [map, v.t.c, v.t.r, v.t.w || 1, v.t.h || 1, sig].join('|');
      return SEE.was[v.t.uid] !== now[v.t.uid];
    });
    var own = sig !== SEE.sig || toks.some(function(v){ return v.b === TD.board; });
    SEE.was = now; SEE.sig = sig;
    if(toks.length && tdSeeOpen(toks, own ? 3 : 2)){ if(TM.on) tdRenderSoon(); else tdGfMovedSoon(); }     /* on a screen for the players, what lay under the fog comes with it */
  }, 30);
}

/* ── Areas and Noise ─────────────────────────────────────────────────────── */
/* An area's squares less the walls and the ones a wall or a shut door keeps from where it starts. */
function tdMapCoverCut(g, cov, at){
  var W = tdSeeWays(), m = tdGfMid(g, at.c, at.r);
  return tdMapCov(cov.cells.filter(function(p){
    return (p.c === at.c && p.r === at.r) || (!W.wall(p.c, p.r) && tdSeeHas(g, W, m, p));
  }), cov.n);
}
/* The Noise Levels of the rules that are heard past your own square, in squares. */
var TD_MAP_NOISES = [[2, 'Quiet'], [15, 'Normal'], [25, 'Loud'], [75, 'Deafening']];
function tdMapNoiseName(n){ return (TD_MAP_NOISES.filter(function(x){ return x[0] === n; })[0] || [0, 'Noise'])[1]; }
/* A Noise is an area of its own kind (`sp`): a circle as big as it carries, told by how far its end is from its start. */
function tdMapNoiseSize(g, ar){
  return Math.round(Math.hypot(ar.b[0] - ar.a[0], ar.b[1] - ar.a[1]) / (g.sh === 'hex' ? TD_GF_R3 : 1));
}
/* Its squares: every one within n steps of it, round corners and through open doors, never through a wall or a shut
   door; on squares round, as a Circle is. */
function tdMapHeardAt(g, at, n){
  var W = tdSeeWays(), set = {}, out = [{c:at.c, r:at.r}], ring = [at], ma = tdGfMid(g, at.c, at.r);
  set[at.c + ',' + at.r] = 1;
  for(var i = 0; i < n && ring.length; i++){
    var next = [];
    ring.forEach(function(p){
      tdSeeRound(g, p).forEach(function(q){
        var k = q.c + ',' + q.r;
        if(set[k] || !tdSeeIn(g, q) || W.wall(q.c, q.r) || tdMapStepShut(g, p, q, W.shut, W.wall)) return;
        set[k] = 1;
        if(g.sh !== 'hex'){ var m = tdGfMid(g, q.c, q.r); if(Math.hypot(m.x - ma.x, m.y - ma.y) > n + .5) return; }
        next.push(q);
        out.push({c:q.c, r:q.r});
      });
    });
    ring = next;
  }
  return tdMapCov(out, n);
}

/* ── Movement ────────────────────────────────────────────────────────────── */
/* A Movement is TD_GF_MOVE squares unless its token has its own (mo). What a token has moved goes on it with each move
   (mv: the turn it is of, and how much), so everybody's app counts the same and Undo gives it back. */
var TD_GF_MOVE = 6;
function tdMvTurn(){
  if(typeof tdRbTurnOn === 'function' && tdRbTurnOn()) return tdRbT().n || 0;
  return (TD.board && TD.board.turn && TD.board.turn.n) || 0;
}
function tdMvUsed(t){ return (t && Array.isArray(t.mv) && t.mv[0] === tdMvTurn()) ? t.mv[1] : 0; }
function tdMvFlies(t){ return !!(t && t.cn & 4); }
/* What a move costs: the way measured from it last, when that ends where it was put, and else the straight one; one put
   down past a wall counts its squares. */
function tdMvCost(t, c, r){
  var P = SEE.path, A = {c:t.c, r:t.r}, B = {c:c, r:r}, g = tdGfGrid();
  if(P && P.uid === t.uid && P.a.c === A.c && P.a.r === A.r && P.b.c === c && P.b.r === r) return P.cost;
  var m = tdMapMoveOf(g, A, B, tdMvFlies(t));
  return m.cost < 0 ? tdGfSteps(g, A, B) : m.cost;
}
/* The whole way, turn by turn: what it costs, and where it is shut. */
function tdMvPath(g, pts, fly){
  var out = {cost:0, path:[pts[0]], at:0};
  for(var i = 1; i < pts.length; i++){
    var m = tdMapMoveOf(g, pts[i - 1], pts[i], fly);
    if(m.cost < 0) return {cost:-1, path:out.path.concat(m.path.slice(1)), at:out.path.length - 1 + m.at};
    out.cost += m.cost;
    out.path = out.path.concat(m.path.slice(1));
  }
  out.at = out.path.length;
  return out;
}
/* A spot in parts of the view to its square, for the view as it is now. */
function tdMvCells(view){
  var g = tdGfGrid(), pan = tdGfPanOf(view), W = pan ? pan.offsetWidth : 0, H = pan ? pan.offsetHeight : 0, bx = tdGfBox(g, W, H);
  return (W && H) ? function(q){ return tdGfCellAt(g, ((+q.fx || 0) * W - bx.x) / bx.s, ((+q.fy || 0) * H - bx.y) / bx.s); } : null;
}
/* Space, or a right-click, while a Movement is being measured: it turns here. */
function tdMvCorner(){
  var R = GF.rul, view = R ? tdGfLiveView(R.view) : null, f = view ? tdMvCells(view) : null;
  if(!R || !R.held || !R.mv || !f) return false;
  var B = f(R.b), last = R.pts.length ? R.pts[R.pts.length - 1] : f(R.a);
  if((last.c !== B.c || last.r !== B.r) && R.pts.length < TG_TURNS_MOST) R.pts.push(B);
  tdGfRulSend();
  tdGfOverSoon();
  return true;
}
/* Let go of: the way is kept, so the token put down at its end has moved by it. */
function tdMvDone(R){
  var hit = R.tok ? tdGfFind(R.tok) : null, view = hit ? tdGfLiveView(R.view) : null, f = view ? tdMvCells(view) : null;
  SEE.path = null;
  if(!f) return;
  var A = f(R.a), B = f(R.b), m = tdMvPath(tdGfGrid(), [A].concat(R.pts, [B]), tdMvFlies(hit.t));
  if(m.cost > 0) SEE.path = {uid:R.tok, a:{c:hit.t.c, r:hit.t.r}, b:B, cost:m.cost};
}
document.addEventListener('keydown', function(ev){
  if(ev.key !== ' ' || !GF.rul || !GF.rul.held || !GF.rul.mv) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  if(!ev.repeat) tdMvCorner();
}, true);
/* The words by the pointer: from a token, how much of its Movement is gone once it is there. */
function tdMvWords(g, hit, n){
  var unit = g.sh === 'hex' ? ' hex' : ' sq';
  if(!hit) return n + unit + ' · ' + (n * TD_GF_FT) + ' ft';
  return (tdMvUsed(hit.t) + n) + ' / ' + (hit.t.mo || TD_GF_MOVE) + unit + ' used';
}

/* ── A token's conditions, aura and Movement ─────────────────────────────── */
/* A bit each in `cn`, in the rules' words. */
var TD_GF_CONDS = [[1, 'Staggered', 'stagger'], [2, 'Knocked Down', 'knocked'], [4, 'Airborne', 'airborne'], [8, 'Stationary', 'anchor']];
function tdGfCondsHTML(t){
  if(!t.cn) return '';
  return "<span class='td-gtconds'>" + TD_GF_CONDS.filter(function(c){ return t.cn & c[0]; }).map(function(c){
    return "<span class='td-gtcond td-gtcond-" + c[2] + "'>" + uiIco(c[2]) + "</span>";
  }).join('') + "</span>";
}
function tdGfCondWords(t){ return TD_GF_CONDS.filter(function(c){ return t.cn & c[0]; }).map(function(c){ return c[1]; }).join(', '); }
/* Its menu's rows, for its owner and the DM (tdGfMenu). */
function tdGfTokExtra(hit){
  var t = hit.t, uid = t.uid, mine = hit.b === TD.board, dm = tdGfIsDm(), rows = [];
  if(!mine && !dm) return rows;
  rows.push({head:'Conditions'}, {label:'Conditions', chips:TD_GF_CONDS.map(function(c){
    return {label:c[1], on:!!(t.cn & c[0]), many:true, act:function(){ tdCloseMenu(); tdGfTokSet(uid, {cn:(t.cn || 0) ^ c[0]}, 'gcond'); }};
  })});
  rows.push({form:[{label:'Aura', type:'number', min:0, max:TG_AURA_MOST, value:t.au || 0}], btn:'Set', act:function(v){
    var n = tdGfNumIn(v[0], 0, TG_AURA_MOST, 0);
    tdCloseMenu();
    if(n !== (t.au || 0)) tdGfTokSet(uid, {au:n}, 'gaura');
  }});
  rows.push({form:[{label:'Movement', type:'number', min:1, max:99, value:t.mo || TD_GF_MOVE}], btn:'Set', act:function(v){
    var n = tdGfNumIn(v[0], 1, 99, TD_GF_MOVE);
    tdCloseMenu();
    if(n !== (t.mo || TD_GF_MOVE)) tdGfTokSet(uid, {mo:n === TD_GF_MOVE ? 0 : n}, 'gmo');
  }});
  if(tdMvUsed(t)) rows.push({label:'Clear Movement used', hint:tdMvUsed(t) + ' / ' + (t.mo || TD_GF_MOVE), act:function(){
    tdCloseMenu(); tdGfTokSet(uid, {mv:0}, 'gmv');
  }});
  if(dm && mine && !t.me) rows.push({label:'Player\'s token', on:!!t.pl, box:true, act:function(){ tdCloseMenu(); tdGfTokSet(uid, {pl:!t.pl}); }});
  if(dm && tdMapList(tdGfOwner(), 'gfog').length) rows.push({label:'Uncover what it sees', act:function(){
    tdCloseMenu();
    if(tdSeeOpen([hit], 1)) tdRender();
  }});
  return rows;
}
/* The auras, under the areas: a ring as far out from each token as it was set, in the token's colour, and with it while
   it is dragged. */
function tdGfAurasDraw(x, g, P){
  tdGfVisible().forEach(function(v){
    var t = v.t, d = GF.drag;
    if(!t.au) return;
    var at = (d && d.uid === t.uid && d.moved && d.to) ? d.to : tdGfKeepOn(g, t, t.c, t.r);
    var rc = tdGfTokRect(g, {t:t, c:at.c, r:at.r}, 0, 1), k = g.sh === 'hex' ? TD_GF_R3 : 1;
    var c = P(rc.x + rc.w / 2, rc.y + rc.h / 2), e = P(rc.x + rc.w + (t.au + .08) * k, rc.y + rc.h + (t.au + .08) * k), col = tdGfHex(t.col, v.seat);
    var rx = Math.max(2, e.x - c.x), ry = Math.max(2, e.y - c.y);
    x.save();
    x.beginPath(); x.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
    x.fillStyle = x.strokeStyle = col;
    x.globalAlpha = .1; x.fill();
    /* the glow: the ring again and again, wider and fainter, which costs less than a shadow each frame */
    [[13, .1], [9, .16], [5.5, .3], [2.2, 1]].forEach(function(w){ x.lineWidth = w[0]; x.globalAlpha = w[1]; x.stroke(); });
    x.restore();
  });
}

/* ── The looks of areas ──────────────────────────────────────────────────── */
/* Classic is the plain wash in its owner's colour (tdMapAreaDraw); a look goes under the area's own edge. */
var MT_LOOKS = [['', 'Classic'], ['fire', 'Fire'], ['frost', 'Frost'], ['bolt', 'Lightning'], ['mist', 'Mist'], ['light', 'Light'], ['dark', 'Darkness']];
var MTL = {seed:1};
function mtRnd(){ MTL.seed = (MTL.seed * 16807) % 2147483647; return MTL.seed / 2147483647; }
function mtShade(hex, k){
  var n = parseInt(hex.slice(1), 16), f = function(v){ return Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); };
  return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
}
/* Drawn once for its squares at about the size they are on screen, and kept with them (cov.look): the map over the cards
   is drawn again with every move of the pointer. */
function mtDrawLook(x, g, P, cov, look, origin){
  var o = P(0, 0), s = P(1, 0).x - o.x, dpr = window.devicePixelRatio || 1, L = cov.look, b = L ? L.b : null;
  if(!b){
    b = {x0:1e9, y0:1e9, x1:-1e9, y1:-1e9};
    cov.cells.forEach(function(p){
      var m = tdGfMid(g, p.c, p.r);
      b.x0 = Math.min(b.x0, m.x - 1); b.x1 = Math.max(b.x1, m.x + 1); b.y0 = Math.min(b.y0, m.y - 1); b.y1 = Math.max(b.y1, m.y + 1);
    });
  }
  var w = b.x1 - b.x0, h = b.y1 - b.y0, z = Math.pow(2, Math.round(Math.log(Math.max(4, s * dpr)) / Math.LN2 * 2) / 2);
  z = Math.min(z, 2048 / Math.max(w, h));
  var key = look + '|' + z.toFixed(2);
  if(!L || L.key !== key){
    var can = document.createElement('canvas'), q = can.getContext('2d');
    can.width = Math.max(1, Math.ceil(w * z)); can.height = Math.max(1, Math.ceil(h * z));
    mtLookOn(q, g, function(ux, uy){ return {x:(ux - b.x0) * z, y:(uy - b.y0) * z}; }, z, cov, look, origin);
    L = cov.look = {key:key, b:b, can:can};
  }
  x.drawImage(L.can, o.x + b.x0 * s, o.y + b.y0 * s, w * s, h * s);
}
/* A wash in the look's colour, brighter by where it starts, and the look's own marks, the same on every screen. */
function mtLookOn(x, g, P, s, cov, look, origin){
  var ink = tdGfHexOf(tdGfCss(getComputedStyle(document.body), '--mt-fx-' + look)) || '#ffffff';
  var ms = cov.cells.map(function(p){ var m = tdGfMid(g, p.c, p.r); return P(m.x, m.y); }), n = ms.length, mx = 0, my = 0, far = 0;
  ms.forEach(function(p){ mx += p.x / n; my += p.y / n; });
  if(origin){ var o = tdGfMid(g, origin.c, origin.r); o = P(o.x, o.y); mx = o.x; my = o.y; }
  ms.forEach(function(p){ far = Math.max(far, Math.hypot(p.x - mx, p.y - my)); });
  far += s;
  x.beginPath();
  cov.cells.forEach(function(p){ tdMapCellSub(x, g, p, P); });
  x.clip();
  /* deep enough to read on pale stone, clear enough to see a dark floor through; each mark a deep shade under a bright one */
  var k = {fire:[.3, -.08], frost:[.2, -.22], bolt:[.35, -.3], mist:[.1, -.12], light:[.45, -.02], dark:[-.75, -.4]}[look] || [0, 0];
  var wash = {fire:.5, frost:.5, bolt:.44, mist:.44, light:.46, dark:.72}[look], deep = mtShade(ink, -.55), pale = mtShade(ink, .62);
  var gr = x.createRadialGradient(mx, my, 0, mx, my, far);
  gr.addColorStop(0, mtShade(ink, k[0])); gr.addColorStop(1, mtShade(ink, k[1]));
  x.fillStyle = gr; x.globalAlpha = wash;
  x.fillRect(mx - far, my - far, 2 * far, 2 * far);
  x.lineCap = x.lineJoin = 'round';
  /* a tongue of flame: broad at its foot, its tip leaning */
  var tongue = function(q, a, lean, colour, al){
    x.globalAlpha = al; x.fillStyle = colour; x.beginPath();
    x.moveTo(q.x + lean * a, q.y - a * 1.25);
    x.bezierCurveTo(q.x + lean * a * .2, q.y - a * .55, q.x + a * .62, q.y - a * .35, q.x + a * .5, q.y + a * .22);
    x.bezierCurveTo(q.x + a * .38, q.y + a * .6, q.x - a * .38, q.y + a * .6, q.x - a * .5, q.y + a * .2);
    x.bezierCurveTo(q.x - a * .58, q.y - a * .16, q.x - a * .3, q.y - a * .3, q.x - a * .24, q.y - a * .66);
    x.bezierCurveTo(q.x - a * .06, q.y - a * .5, q.x + lean * a * .5, q.y - a * .8, q.x + lean * a, q.y - a * 1.25);
    x.fill();
  };
  /* what a path set is drawn with: wide and deep, then thin and pale */
  var twice = function(w){
    x.strokeStyle = deep; x.globalAlpha = .42; x.lineWidth = w * 2.6; x.stroke();
    x.strokeStyle = pale; x.globalAlpha = .95; x.lineWidth = w; x.stroke();
  };
  cov.cells.forEach(function(c, i){
    MTL.seed = (c.c * 9176 + c.r * 6841 + 29) % 2147483646 + 1; mtRnd(); mtRnd();
    var p = ms[i], q, a, j;
    if(look === 'fire'){
      q = {x:p.x + (mtRnd() - .5) * s * .6, y:p.y + (mtRnd() - .2) * s * .6}; a = (.3 + .22 * mtRnd()) * s; j = (mtRnd() - .5) * .7;
      tongue(q, a, j, mtShade(ink, -.12), .62); tongue({x:q.x, y:q.y + a * .12}, a * .66, j * .8, '#ffb23e', .75); tongue({x:q.x, y:q.y + a * .2}, a * .34, j * .5, '#fff0b8', .85);
    } else if(look === 'frost' && mtRnd() < .6){
      q = {x:p.x + (mtRnd() - .5) * s * .6, y:p.y + (mtRnd() - .5) * s * .6}; a = (.14 + .18 * mtRnd()) * s;
      x.beginPath();
      for(j = 0; j < 6; j++){
        var t = j * Math.PI / 3 + .3, ex = Math.cos(t), ey = Math.sin(t);
        x.moveTo(q.x, q.y); x.lineTo(q.x + ex * a, q.y + ey * a);
        x.moveTo(q.x + ex * a * .55, q.y + ey * a * .55); x.lineTo(q.x + Math.cos(t + .7) * a * .85, q.y + Math.sin(t + .7) * a * .85);
        x.moveTo(q.x + ex * a * .55, q.y + ey * a * .55); x.lineTo(q.x + Math.cos(t - .7) * a * .85, q.y + Math.sin(t - .7) * a * .85);
      }
      twice(Math.max(.8, .035 * s));
    } else if(look === 'bolt' && mtRnd() < .55){
      a = mtRnd() * 7; q = {x:p.x - Math.cos(a) * s * .8, y:p.y - Math.sin(a) * s * .8};
      x.beginPath(); x.moveTo(q.x, q.y);
      for(j = 1; j <= 6; j++) x.lineTo(q.x + Math.cos(a) * s * .27 * j + (mtRnd() - .5) * s * .34, q.y + Math.sin(a) * s * .27 * j + (mtRnd() - .5) * s * .34);
      twice(Math.max(1, .05 * s));
    } else if(look === 'mist' || look === 'dark'){
      q = {x:p.x + (mtRnd() - .5) * s, y:p.y + (mtRnd() - .5) * s}; a = (.6 + .7 * mtRnd()) * s;
      var m2 = x.createRadialGradient(q.x, q.y, 0, q.x, q.y, a), col = look === 'dark' ? mtShade(ink, -.85) : mtShade(ink, mtRnd() < .5 ? .75 : -.35);
      m2.addColorStop(0, col); m2.addColorStop(1, col.replace('rgb(', 'rgba(').replace(')', ',0)'));
      x.fillStyle = m2; x.globalAlpha = look === 'mist' ? .3 : .4; x.fillRect(q.x - a, q.y - a, 2 * a, 2 * a);
    } else if(look === 'light' && mtRnd() < .6){
      q = {x:p.x + (mtRnd() - .5) * s, y:p.y + (mtRnd() - .5) * s}; a = (.06 + .1 * mtRnd()) * s;
      [[1.35, mtShade(ink, -.35), .4], [1, mtShade(ink, .8), .95]].forEach(function(o){
        x.fillStyle = o[1]; x.globalAlpha = o[2]; x.beginPath();
        for(j = 0; j < 8; j++){ var b = j * Math.PI / 4, rr = (j & 1 ? a * .28 : a * 1.5) * o[0]; x[j ? 'lineTo' : 'moveTo'](q.x + Math.cos(b) * rr, q.y + Math.sin(b) * rr); }
        x.closePath(); x.fill();
      });
    }
  });
  if(look === 'light'){
    x.globalAlpha = .2; x.fillStyle = mtShade(ink, .7);
    for(var i = 0; i < 12; i++){
      var t0 = i * Math.PI / 6 + .1;
      x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(t0) * far, my + Math.sin(t0) * far);
      x.lineTo(mx + Math.cos(t0 + .22) * far, my + Math.sin(t0 + .22) * far); x.fill();
    }
  }
}

/* ── Numbers on the squares ──────────────────────────────────────────────── */
/* B7 on squares, 0304 on hexes, column first (grid.nb). */
function mtNumberOf(g, c, r){
  if(g.sh === 'hex') return ('0' + (c + 1)).slice(-2) + ('0' + (r + 1)).slice(-2);
  for(var s = '', n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
  return s + (r + 1);
}
/* In each square's corner once there is room for it, and before that along the top and the left of what is on screen. */
function mtNumbers(x, g, bx, f, W, H, cs){
  var s = bx.s, px = 1 / f.z, big = s * f.z, hex = g.sh === 'hex', put;
  var u0 = ((-f.tx / f.z) - bx.x) / s, u1 = (((W - f.tx) / f.z) - bx.x) / s, v0 = ((-f.ty / f.z) - bx.y) / s, v1 = (((H - f.ty) / f.z) - bx.y) / s;
  x.save();
  x.fillStyle = tdGfCss(cs, '--mt-num') || 'white';
  x.strokeStyle = tdGfCss(cs, '--mt-num-rim') || 'black';
  x.lineWidth = 2.4 * px; x.lineJoin = 'round';
  put = function(w, ax, ay){ x.strokeText(w, ax, ay); x.fillText(w, ax, ay); };
  if(big >= (hex ? 20 : 26)){
    x.font = '600 ' + (Math.min(12, big * .26) * px).toFixed(2) + 'px Cinzel, serif';
    x.textAlign = hex ? 'center' : 'left'; x.textBaseline = 'top';
    for(var c = 0; c < g.c; c++) for(var r = 0; r < g.r; r++){
      var m = tdGfMid(g, c, r);
      if(m.x < u0 - 1 || m.x > u1 + 1 || m.y < v0 - 1 || m.y > v1 + 1) continue;
      if(hex) put(mtNumberOf(g, c, r), bx.x + m.x * s, bx.y + (m.y - .8) * s);
      else put(mtNumberOf(g, c, r), bx.x + (c + .07) * s, bx.y + (r + .07) * s);
    }
  } else {
    var step = big >= (g.c > 26 && !hex ? 18 : 12) ? 1 : (big >= 5 ? 5 : 10), top = bx.y + Math.max(0, v0) * s + 3 * px, left = bx.x + Math.max(0, u0) * s + 3 * px;
    x.font = '700 ' + (11 * px).toFixed(2) + 'px Cinzel, serif';
    x.textAlign = 'center'; x.textBaseline = 'top';
    for(var i = step - 1; i < g.c; i += step) put(hex ? ('0' + (i + 1)).slice(-2) : mtNumberOf(g, i, 0).slice(0, -1), bx.x + tdGfMid(g, i, 0).x * s, top);
    x.textAlign = 'left'; x.textBaseline = 'middle';
    for(var j = step - 1; j < g.r; j += step) put(hex ? ('0' + (j + 1)).slice(-2) : String(j + 1), left, bx.y + tdGfMid(g, 0, j).y * s);
  }
  x.restore();
}
