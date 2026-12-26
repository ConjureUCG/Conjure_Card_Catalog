/* A dungeon on a Rebirth Field: which one is up and on which floor, its layers and doors, what the players are sent of it, and how it is drawn (HANDOFF §103). */

/* ── What is held ────────────────────────────────────────────────────────── */
/* txt: a dungeon's packed text (the engine's `pack`) under its own hash, which is what a board, an action and a message
   name it by; docs, the last few read back. On the DM's own board a dungeon's text goes wherever the board is saved
   (dunPack); the players get another text, made of what the fog leaves them (dunPub), and ask for it by its hash. */
var DUNM = {txt:{}, docs:{}, last:[], pubs:{}, pubN:[], pub:null, asked:{}, parts:{}, sent:{}, missing:{}, look:{}, press:null};
var DUN_VIEW_KEY = 'conjure-dungeon-view', DUN_NUMS_KEY = 'conjure-dungeon-numbers';
var DUN_LAYERS = ['gter', 'gedge', 'gfog', 'glines', 'gareas'];
var DUN_BORDER = 1;                                            /* squares of table round a dungeon when it is loaded */

function dunHash(s){ return 'd' + tdGfHash(s).slice(1); }
function dunKeep(s){ var id = dunHash(s); DUNM.txt[id] = s; return id; }
function dunDoc(id){
  if(DUNM.docs[id]) return DUNM.docs[id];
  var s = DUNM.txt[id] || DUNM.pubs[id], E = s ? dunEngine() : null, d = null;       /* pubs: what your players were given, drawn in Table mode */
  if(!E || DUNM.docs[id] === null) return null;
  try{ d = E.unpack(s); }catch(_){ d = null; }
  DUNM.docs[id] = d;
  DUNM.last.push(id);
  if(DUNM.last.length > 10) delete DUNM.docs[DUNM.last.shift()];
  return d;
}
/* A dungeon out of a file or a saved map: its text, if it reads as one. */
function dunRead(s){
  var E = dunEngine();
  if(!E || typeof s !== 'string' || s.length > TG_DUN_TEXT) return null;
  try{ return E.unpack(s); }catch(_){ return null; }
}

/* ── On the board ────────────────────────────────────────────────────────── */
/* b.dun, on the map's owner's board (cat_guard.js tgDun); b.dfl, on the DM's alone: what lies on the floors that are
   not up, by number, each as a saved map has it (cards, toks, gtoks and DUN_LAYERS). Every floor has the one grid. */
function dunOn(){ var o = tdGfOwner(); return (o && o.dun) ? o.dun : null; }
function dunRefOf(d){
  var o = {id:d.id, fl:d.fl || 0, n:d.n || 1, x:d.x, y:d.y, wh:d.wh == null ? 100 : d.wh};
  if(d.dr) o.dr = JSON.parse(JSON.stringify(d.dr));
  return o;
}
function dunFloorPart(m){
  var o = {cards:m.cards || [], toks:m.toks || []};
  ['gtoks'].concat(DUN_LAYERS).forEach(function(f){ if(m[f] && m[f].length) o[f] = m[f]; });
  return o;
}
function dunFloorBare(o){ return !o || !(o.cards.length || o.toks.length || ['gtoks'].concat(DUN_LAYERS).some(function(f){ return !!o[f]; })); }
function dunFloorsClean(v){
  if(!tgObj(v) || typeof tdMapClean !== 'function') return null;
  var out = {}, any = false;
  Object.keys(v).slice(0, TG_DUN_MOST).forEach(function(k){
    if(!/^[0-5]$/.test(k) || !tgObj(v[k])) return;
    var src = {name:'floor', cards:v[k].cards, toks:v[k].toks};
    ['gtoks'].concat(DUN_LAYERS).forEach(function(f){ src[f] = v[k][f]; });
    var m = tdMapClean(src), o = m ? dunFloorPart(m) : null;
    if(o && !dunFloorBare(o)){ out[k] = o; any = true; }
  });
  return any ? out : null;
}
window.dunFloorsClean = dunFloorsClean;
/* With the dungeon's own text, so a board saved anywhere has it (tblRedactedState takes it out: dunRedact). */
function dunPack(b, out){
  if(!b.dun) return;
  out.dun = dunRefOf(b.dun);
  if(DUNM.txt[b.dun.id]) out.dun.doc = DUNM.txt[b.dun.id];
  if(b.dfl) out.dfl = b.dfl;
}
function dunTake(d){
  d = tgDun(d);
  if(!d) return null;
  if(d.doc){ if(dunHash(d.doc) === d.id) DUNM.txt[d.id] = d.doc; delete d.doc; }
  return d;
}
function dunUnpack(data, board){
  var d = dunTake(data.dun);
  if(!d) return;
  board.dun = d;
  var f = dunFloorsClean(data.dfl);
  if(f) board.dfl = f;
}
/* In a saved map (cat_rbdm.js tdMapNow, tdMapClean, tdMapAct, TD_ACT.map). */
function dunMapNow(b, out){ dunPack(b, out); }
function dunMapClean(m, out){
  var d = m ? tgDun(m.dun) : null;
  if(!d || !d.doc || dunHash(d.doc) !== d.id) return;
  out.dun = d;
  var f = dunFloorsClean(m.dfl);
  if(f) out.dfl = f;
}
function dunMapAct(m, act){
  if(!m || !m.dun) return;
  act.dun = dunTake(m.dun);
  if(m.dfl) act.dfl = m.dfl;
}
function dunMapDown(b, a){
  var d = a.dun ? dunTake(a.dun) : null;
  if(d) b.dun = d; else delete b.dun;
  if(d && a.dfl) b.dfl = a.dfl; else delete b.dfl;
}

/* ── Which floor a token is on ───────────────────────────────────────────── */
/* A player's token is tagged with the map it is on (tdGfMapKey), and on a dungeon with the floor: the first floor is the
   map's own name, the next has a number after it. */
function dunKey(name, fl){
  var k = String(name || '').toLowerCase();
  return fl > 0 ? (k ? k + '  ' : '') + '#' + (fl + 1) : k;
}
function dunKeys(name){ var out = []; for(var i = 0; i < TG_DUN_MOST; i++) out.push(dunKey(name, i)); return out; }

/* ── Moving everything with the grid ─────────────────────────────────────── */
/* A frame is [x, y, columns, rows]: the dungeon square the grid's first is on, and the grid's size. A dungeon drawn on
   past its edge gets a new frame, and what lies on the map keeps its place on the dungeon. */
function dunFrameOf(b){ var g = tdGfClean(b.grid); return [b.dun.x, b.dun.y, g.c, g.r]; }
function dunBoxOf(d, border){
  var E = dunEngine(), b = E.boundsOf(d, border == null ? DUN_BORDER : border);
  return [b.x, b.y, b.w, b.h];
}
/* The frame for a dungeon: the one it has, grown to hold it; past the most a grid may be, its first squares. */
function dunFrameFor(d, was, border){
  var n = dunBoxOf(d, border);
  if(was){
    var x0 = Math.min(n[0], was[0]), y0 = Math.min(n[1], was[1]);
    n = [x0, y0, Math.max(n[0] + n[2], was[0] + was[2]) - x0, Math.max(n[1] + n[3], was[1] + was[3]) - y0];
  }
  return [n[0], n[1], Math.min(TG_GRID_MOST, n[2]), Math.min(TG_GRID_MOST, n[3])];
}
function dunPctMove(p, w, h, fr, to, asp){
  var g0 = tdGfBox({sh:'sq', c:fr[2], r:fr[3]}, asp, 1), g1 = tdGfBox({sh:'sq', c:to[2], r:to[3]}, asp, 1);
  var ux = ((p.x + w / 2) / 100 * asp - g0.x) / g0.s + fr[0] - to[0], uy = ((p.y + h / 2) / 100 - g0.y) / g0.s + fr[1] - to[1];
  var x = (g1.x + ux * g1.s) / asp * 100 - w / 2, y = (g1.y + uy * g1.s) * 100 - h / 2;
  var r = function(v, most){ return Math.round(Math.max(0, Math.min(most, v)) * 100) / 100; };
  return {x:r(x, 100 - w), y:r(y, 100 - h)};
}
function dunRunsMove(runs, dx, dy, to, withK, fill){
  var cells = {};
  tdMapEach(runs, function(c, r, k){ c += dx; r += dy; if(c >= 0 && r >= 0 && c < to[2] && r < to[3]) cells[c + ',' + r] = k == null ? 1 : k; });
  /* fog drawn on over the squares the grid has grown by */
  if(fill) for(var r = 0; r < to[3]; r++) for(var c = 0; c < to[2]; c++)
    if(c - dx < 0 || r - dy < 0 || c - dx >= fill[2] || r - dy >= fill[3]) cells[c + ',' + r] = 1;
  return tdMapRuns(cells, withK);
}
/* o: a board, or a floor of one. */
function dunShift(o, fr, to, asp){
  var dx = fr[0] - to[0], dy = fr[1] - to[1], g = {sh:'sq', c:to[2], r:to[3]};
  if(fr.join() === to.join()) return;
  var put = function(f, l){ if(l && l.length) o[f] = l; else delete o[f]; };
  if(o.gter) put('gter', dunRunsMove(o.gter, dx, dy, to, true));
  if(o.gfog) put('gfog', dunRunsMove(o.gfog, dx, dy, to, false, fr));
  if(o.gedge) put('gedge', o.gedge.map(function(e){ return [e[0] + dx, e[1] + dy, e[2], e[3]]; })
    .filter(function(e){ return tdMapEdgeOk(e) && tdMapEdgeShown(g, e); }));
  var pt = function(p){ return [Math.round((p[0] + dx) * 100) / 100, Math.round((p[1] + dy) * 100) / 100]; };
  if(o.glines) put('glines', o.glines.map(function(l){ var n = JSON.parse(JSON.stringify(l)); n.p = n.p.map(pt); return tgGLine(n); }).filter(Boolean));
  if(o.gareas) put('gareas', o.gareas.map(function(l){ var n = JSON.parse(JSON.stringify(l)); n.a = pt(n.a); n.b = pt(n.b); return tgGArea(n); }).filter(Boolean));
  (o.gtoks || []).forEach(function(t){ dunTokMove(t, dx, dy, to); });
  var C = tdRbCardPct(), mv = function(c){
    if(c.x == null || c.y == null || c.on != null || c.connectedTo) return;
    var p = dunPctMove(c, C.w, C.h, fr, to, asp);
    c.x = p.x; c.y = p.y;
  };
  if(o.cards) o.cards.forEach(mv);
}
function dunTokMove(t, dx, dy, to){
  t.c = Math.max(0, Math.min(to[2] - 1, t.c + dx)); t.r = Math.max(0, Math.min(to[3] - 1, t.r + dy));
}
/* The field's width to its height: one everywhere at a table, the window's own alone. */
function dunAspect(){
  if(tdGfTable()) return RB_FIELD_ASPECT;
  var pan = tdGfPanOf(document.querySelector('#tdBoard .td-gview'));
  return (pan && pan.offsetWidth && pan.offsetHeight) ? Math.round(pan.offsetWidth / pan.offsetHeight * 1000) / 1000 : RB_FIELD_ASPECT;
}

/* ── Actions ─────────────────────────────────────────────────────────────── */
/* The dungeon changed, or put on a Field with none: `dun` its new self with the grid's new frame, `mv` where its floors
   came from when one was put in or taken out ([1, -1, 0]: the second is new), `fresh` the map under it cleared. */
TD_ACT.dun = function(b, a){
  var d = a.dun ? dunTake(a.dun) : null, g = tgGrid(a.g);
  if(!d){ delete b.dun; delete b.dfl; return; }
  var fr = b.dun ? dunFrameOf(b) : null, asp = tgNum(a.asp, 0.1, 20) || 3;
  if(g) b.grid = g; else b.grid = {sh:'sq', c:TD_GF_NEW.c, r:TD_GF_NEW.r};
  var was = b.dfl || {};
  b.dun = d;
  if(a.fresh || !fr){
    delete b.dfl;
    DUN_LAYERS.forEach(function(f){ delete b[f]; });
    if(a.fog) TD_ACT.gfog(b, {all:true, on:true});
    b.gn = (b.gn || 0) + 1;
    return;
  }
  var to = dunFrameOf(b), next = {}, any = false;
  Object.keys(was).forEach(function(k){
    var at = Array.isArray(a.mv) ? a.mv.indexOf(+k) : +k;
    if(at < 0) return;
    var o = JSON.parse(JSON.stringify(was[k]));
    dunShift(o, fr, to, asp);
    next[at] = o; any = true;
  });
  if(any) b.dfl = next; else delete b.dfl;
  dunShift(b, fr, to, asp);
  dunCardsShift(b, fr, to, asp, a.all);
};
function dunCardsShift(b, fr, to, asp, all){
  if(fr.join() === to.join()) return;
  var C = tdRbCardPct();
  ((b.zones && b.zones.field) || []).forEach(function(it){
    if(it.connectedTo || it.x == null || it.y == null || !(all || it.dm)) return;
    var p = dunPctMove(it, C.w, C.h, fr, to, asp);
    it.x = p.x; it.y = p.y;
  });
}
/* dr: [floor, a door's key, how it stands] (1 open, 2 found, 4 unlocked); wh: the walls' height; seen: which of DUN_SAID
   the players' records say of it, when they can see the door. */
var DUN_SAID = ['opened a door', 'closed a door', 'found a secret door'];
TD_ACT.dunset = function(b, a){
  if(!b.dun) return;
  var wh = tgInt(a.wh, 0, 300);
  if(wh != null) b.dun.wh = wh;
  if(!Array.isArray(a.dr) || !TG_DUN_DOOR.test(a.dr[1])) return;
  var f = String(tgIntOr(a.dr[0], 0, 5, 0)), v = tgIntOr(a.dr[2], 0, 7, 0), dr = b.dun.dr || (b.dun.dr = {}), one = dr[f] || (dr[f] = {});
  if(v) one[a.dr[1]] = v; else delete one[a.dr[1]];
  if(!Object.keys(one).length) delete dr[f];
  if(!Object.keys(dr).length) delete b.dun.dr;
  if(tgInt(a.seen, 0, 2) != null) b.dun.sd = [((b.dun.sd || [])[0] || 0) + 1, a.seen];
};
/* A player's own things following the DM's grid (dunHeard): the tokens they have on that map, on whichever floor, and
   their cards on the Field when it is the map that is up. */
TD_ACT.gshift = function(b, a){
  var fr = tgFrame(a.fr), to = tgFrame(a.to), keys = dunKeys(a.k);
  if(!fr || !to) return;
  tdGfToks(b).forEach(function(t){ if(keys.indexOf(t.m || '') >= 0) dunTokMove(t, fr[0] - to[0], fr[1] - to[1], to); });
  if(a.cards) dunCardsShift(b, fr, to, RB_FIELD_ASPECT, true);
};
function dunActionWords(a, b){
  if(a.t === 'dunset' && a.dr) return (a.say || '');
  if(a.t === 'dun') return !a.dun ? 'took the dungeon off the map' : a.fresh ? 'laid out a dungeon' : '';
  return '';
}
/* "floor 2", "the ground floor": in a tower or a house they count up from the ground, in a cavern down from the first. */
function dunFloorName(doc, fi, short){
  var E = dunEngine(), m = doc && doc.model;
  if(!E || !m) return (short ? '' : 'Floor ') + (fi + 1);
  var st = E.stackOf(m), lv = E.levelOf(st, fi);
  if(st.rise !== 'up') return short ? String(fi + 1) : 'Level ' + (fi + 1);
  if(lv < 0) return short ? 'B' + (-lv) : 'Basement' + (lv < -1 ? ' ' + (-lv) : '');
  return short ? String(lv + 1) : (lv === 0 && m.floors.length > 1 ? 'Ground floor' : 'Floor ' + (lv + 1));
}

/* ── What the players are sent ───────────────────────────────────────────── */
function dunStates(d, fi){
  var one = (d.dr && d.dr[fi == null ? d.fl : fi]) || {}, out = {};
  Object.keys(one).forEach(function(k){ out[k] = {open:!!(one[k] & 1), found:!!(one[k] & 2), free:!!(one[k] & 4)}; });
  return out;
}
/* The one floor that is up, and of it what no fog covers, as a text of its own (the engine's `redact`). */
function dunPub(b){
  var d = b.dun, g = tdGfClean(b.grid), fog = tdMapList(b, 'gfog');
  var key = [d.id, d.fl, d.x, d.y, g.c, g.r, JSON.stringify(fog), JSON.stringify((d.dr && d.dr[d.fl]) || 0)].join('|');
  if(DUNM.pub && DUNM.pub.key === key) return DUNM.pub.id;
  var doc = dunDoc(d.id), E = doc ? dunEngine() : null;
  if(!E || !doc.model.floors[d.fl]) return '';
  var hid = tdMapCells(fog), s = '';
  try{
    s = E.pack(E.redact(doc, d.fl, function(x, y){
      var c = x - d.x, r = y - d.y;
      return c >= 0 && r >= 0 && c < g.c && r < g.r && !hid[c + ',' + r];
    }, dunStates(d)));
  }catch(_){ return ''; }
  var id = dunHash(s);
  if(!DUNM.pubs[id]){
    DUNM.pubs[id] = s;
    DUNM.pubN.push(id);
    if(DUNM.pubN.length > 12) delete DUNM.pubs[DUNM.pubN.shift()];
  }
  DUNM.pub = {key:key, id:id};
  return id;
}
/* A board on its way to the others (tblRedactedState): nothing of the DM's dungeon but dunPub's name for it. */
function dunRedact(d){
  delete d.dfl;
  if(!d.dun) return;
  var b = TD.board, id = (b && b.dun) ? dunPub(b) : '';
  if(!id){ delete d.dun; return; }
  d.dun = {id:id, fl:b.dun.fl, x:b.dun.x, y:b.dun.y, wh:b.dun.wh};
  if(b.dun.sd) d.dun.sd = b.dun.sd;
}
window.dunRedact = dunRedact;
/* Everything the DM does to it goes as the whole half (tdFogFilter). */
function dunSends(a){ return a.t === 'dun' || a.t === 'dunset' || (a.t === 'gfog' && !!(TD.board && TD.board.dun)); }

/* Asked for and served as a map's picture is (cat_rbgrid.js tdGfPicAsk). */
function dunNeed(id){
  if(DUNM.txt[id] || tdGfIsDm() || !tdGfTable()){ if(!DUNM.txt[id]) DUNM.missing[id] = 'This dungeon is not saved in this browser'; return; }
  var a = DUNM.asked[id] || (DUNM.asked[id] = {n:0, t:0});
  if(a.t) return;
  var s = (typeof TBL !== 'undefined' && TBL.seats) ? TBL.seats[tdGfSeatOf(tdGfOwner())] : null;
  if(s && s.id && tblOn() && tblSend(DUNM.had && !a.n ? {t:'want', dun:id, has:DUNM.had, to:s.id} : {t:'want', dun:id, to:s.id})) a.n++;
  if(a.n >= 3) DUNM.missing[id] = 'This dungeon has not arrived from the DM';
  a.t = setTimeout(function(){ a.t = 0; tdGfApplySoon(); }, a.n >= 3 ? 60000 : 6000);
}
/* has: the one they had before it. A room uncovered is a few words more, so they are sent those (cat_tbldiff.js), and ask
   again for the whole when it comes out as another (dunPart). */
function dunServe(id, toId, has){
  var s = DUNM.pubs[id];
  if(!s || !tdGfIsDm() || !toId || !tdGfTable()) return;
  if(!tblSideOf(toId) && !(TBL.watchList || []).some(function(w){ return w && w.id === toId; })) return;
  var k = toId + '|' + id;
  if(Date.now() - (DUNM.sent[k] || 0) < 3000) return;
  DUNM.sent[k] = Date.now();
  if(has && has !== id && DUNM.pubs[has]){
    var was = JSON.parse(DUNM.pubs[has]), p = tblDiff(was, JSON.parse(s)) || {o:{}}, d = JSON.stringify(p);
    if(d.length < s.length * .7 && JSON.stringify(tblPatch(was, p, 0)) === s){ tblSend({t:'gdun', to:toId, id:id, i:0, n:1, from:has, part:d}); return; }
  }
  var n = Math.max(1, Math.ceil(s.length / TD_GF_PART));
  for(var i = 0; i < n; i++) tblSend({t:'gdun', to:toId, id:id, i:i, n:n, part:s.slice(i * TD_GF_PART, (i + 1) * TD_GF_PART)});
}
function dunPart(msg, fromId){
  var id = msg.id, a = DUNM.asked[id];
  if(!a || DUNM.txt[id]) return;
  var s = (TBL.seats || {})[tdGfSeatOf(tdGfOwner())];
  if(!s || !fromId || s.id !== fromId) return;
  var p = DUNM.parts[id];
  if(!p || p.n !== msg.n) p = DUNM.parts[id] = {n:msg.n, got:0, bits:[]};
  if(p.bits[msg.i] === undefined){ p.bits[msg.i] = msg.part; p.got++; }
  if(p.got < p.n) return;
  delete DUNM.parts[id];
  clearTimeout(a.t);
  delete DUNM.asked[id];
  var data = p.bits.join('');
  if(msg.from){ try{ data = JSON.stringify(tblPatch(JSON.parse(DUNM.txt[msg.from]), JSON.parse(data), 0)); }catch(_){ data = ''; } }
  if(dunHash(data) !== id || !dunRead(data)) return;
  DUNM.txt[id] = data;
  DUNM.had = id;
  delete DUNM.missing[id];
  tdGfApplySoon();
  if(typeof t3dSoon === 'function' && typeof T3D !== 'undefined' && T3D.scene){ T3D.scene.dirty = true; t3dSoon(); }
}
function dunOnMsg(msg, fromId){
  if(msg.t === 'want' && msg.dun){ if(!msg.to || msg.to === TBL.you) dunServe(msg.dun, fromId, msg.has); return true; }
  if(msg.t === 'gdun'){ if(msg.to && msg.to === TBL.you) dunPart(msg, fromId); return true; }
  return false;
}
/* The DM's board heard: a player's things keep their place on a dungeon whose grid moved, and the floor is told. */
function dunHeard(side, prev){
  var o = tdFoeOf(side), b = TD.board;
  if(!o || !tdRbIsDm(o)) return;
  if(prev && prev.dun && o.dun && (prev.gn || 0) === (o.gn || 0) && prev.dun.fl !== o.dun.fl){
    var doc = dunDoc(o.dun.id) || dunDoc(prev.dun.id), nm = doc ? dunFloorName(doc, o.dun.fl).toLowerCase() : 'floor ' + (o.dun.fl + 1);
    tblFeedAs('them', 'moved the table to ' + (/^(?:ground|basement)/.test(nm) ? 'the ' : '') + nm, o.name || tblSeatName(side));
  }
  if(prev && prev.dun && o.dun && o.dun.sd && (prev.gn || 0) === (o.gn || 0) && o.dun.sd[0] > ((prev.dun.sd || [])[0] || 0))
    tblFeedAs('them', DUN_SAID[o.dun.sd[1]], o.name || tblSeatName(side));
  if(!b || TD.watching || tdRbIsDm(b)) return;
  if(!o.dun) return;
  var k = String(o.map || '').toLowerCase(), all = b.gfr || {}, was = all[k], now = dunFrameOf(o), gn = o.gn || 0;
  if(was && was.slice(0, 4).join() !== now.join())
    tdDo({t:'gshift', fr:was.slice(0, 4), to:now, k:k, cards:was[4] === gn});
  if(was && was.join() === now.concat([gn]).join()) return;
  var next = {};
  Object.keys(all).filter(function(q){ return q !== k; }).slice(-30).forEach(function(q){ next[q] = all[q]; });
  next[k] = now.concat([gn]);
  b.gfr = next;
  tdSaveSoon();
}
function dunFramesClean(v){
  if(!tgObj(v)) return null;
  var out = {}, any = false;
  Object.keys(v).slice(0, 40).forEach(function(k){
    var f = Array.isArray(v[k]) ? tgFrame(v[k].slice(0, 4)) : null, gn = f ? tgInt(v[k][4], 0, 1e9) : null;
    if(gn != null){ out[k.slice(0, 60)] = f.concat([gn]); any = true; }
  });
  return any ? out : null;
}

/* ── The rules it is played by ───────────────────────────────────────────── */
/* Where a piece may step and what it costs, over the paint the DM puts on it (tdMapMoveOf). */
function dunRules(){
  var d = dunOn(), doc = d ? dunDoc(d.id) : null, E = doc ? dunEngine() : null;
  if(!E || !doc.model.floors[d.fl]) return null;
  var key = d.id + '|' + d.fl + '|' + d.x + '|' + d.y + '|' + JSON.stringify((d.dr && d.dr[d.fl]) || 0);
  if(DUNM.rules && DUNM.rules.key === key) return DUNM.rules;
  /* the one before kept: in Table mode the players' and yours are asked for by turns */
  if(DUNM.rules0 && DUNM.rules0.key === key){ var r0 = DUNM.rules0; DUNM.rules0 = DUNM.rules; return (DUNM.rules = r0); }
  var st = E.standing(doc, d.fl, dunStates(d)), P, f = st.model.floors[d.fl];
  try{ P = E.play(st, d.fl); }catch(_){ return null; }
  var shut = {}, block = {}, glass = {};
  (f.windows || []).forEach(function(w){
    glass[dunEdge(Math.max(w.x, w.x + w.dir.x), Math.max(w.y, w.y + w.dir.y), w.dir.x !== 0, d)] = 1;
  });
  P.walls.forEach(function(k){ var p = k.split(','); shut[dunEdge(+p[0], +p[1], p[2] === '1' || p[2] === 'true', d)] = 1; });
  P.doors.forEach(function(q){
    if(f.doors[q.i] && f.doors[q.i].open && q.kind === 'door') return;
    q.edges.forEach(function(e){ shut[dunEdge(e.x, e.y, e.up, d)] = 1; });
    q.cells.forEach(function(c){ block[(c.x - d.x) + ',' + (c.y - d.y)] = 1; });
  });
  var at = function(c, r){ return (c + d.x) + ',' + (r + d.y); };
  DUNM.rules0 = DUNM.rules;
  return (DUNM.rules = {key:key, P:P, doc:st, fi:d.fl,
    wall:function(c, r){ return !P.cost.has(at(c, r)) || !!block[c + ',' + r]; },
    shut:function(e){ return !!shut[e[0] + ',' + e[1] + ',' + e[2]]; },
    /* what an eye does not pass: a window lets it by (cat_rbsee.js) */
    blind:function(e){ var k = e[0] + ',' + e[1] + ',' + e[2]; return !!shut[k] && !glass[k]; },
    /* a kind of TD_MAP_TER, or 0: steps up a platform cost nothing more, its bare edge a climb */
    ter:function(p, q){
      var k = P.cost.get(at(q.c, q.r)) || 0, up = (P.high.get(at(q.c, q.r)) || 0) - (P.high.get(at(p.c, p.r)) || 0);
      if(up > 0 && !P.steps.has(at(p.c, p.r)) && !P.steps.has(at(q.c, q.r))) k = Math.max(k, up > 1 ? 3 : 1);
      return k;
    }});
}
/* The engine's edge (the near side of a square: `up` its left, else its top) as the map names it (tdMapNbrs). */
function dunEdge(x, y, up, d){ return up ? (x - d.x - 1) + ',' + (y - d.y) + ',0' : (x - d.x) + ',' + (y - d.y - 1) + ',1'; }

/* ── What is under a point ───────────────────────────────────────────────── */
/* In the map's squares. A wall and a door stand up off the Field, so on the 3D table the point is followed up them. */
function dunUnder(ux, uy){
  var R = dunRules(), d = dunOn();
  if(!R) return null;
  var eye = (typeof DUNT !== 'undefined' && DUNT.cur && dun3d()) ? DUNT.cur.stand.U.uEye.value : null, best = null, bd = .42;
  var hs = eye ? [0, .3, .6] : [0], tall = .85 * (d.wh == null ? 1 : d.wh / 100);
  hs.forEach(function(h){
    var k = eye ? h * tall / (eye.z || 50) : 0, x = ux + d.x + (eye ? (eye.x - ux) * k : 0), y = uy + d.y + (eye ? (eye.y - uy) * k : 0);
    R.P.doors.forEach(function(q){
      var s = tdMapSegHit(x, y, {x:q.a[0], y:q.a[1]}, {x:q.b[0], y:q.b[1]});
      if(s.d < bd - h * .01){ bd = s.d; best = q; }
    });
  });
  var cx = Math.floor(ux + d.x), cy = Math.floor(uy + d.y);
  var stair = R.P.stairs.filter(function(s){ return s.cells.some(function(c){ return c.x === cx && c.y === cy; }); })[0] || null;
  var room = R.P.room.get(cx + ',' + cy);
  return {R:R, x:cx, y:cy, door:best, stair:stair, room:room === undefined ? null : room};
}

/* ── Doors, rooms and stairs (the DM's) ──────────────────────────────────── */
function dunDoorBits(key){ var d = dunOn(); return (d && d.dr && d.dr[d.fl] && d.dr[d.fl][key]) || 0; }
function dunDoorSet(key, v, say){
  var d = dunOn();
  if(!d || !tdGfIsDm()) return;
  var a = {t:'dunset', dr:[d.fl, key, v], say:say || ''}, seen = DUN_SAID.indexOf(a.say);
  if(seen >= 0 && dunDoorSeen(key)) a.seen = seen;
  tdDo(a);
  tdRender();
}
/* No fog on a square of it, or beside it when it stands between two. */
function dunDoorSeen(key){
  var d = dunOn(), R = dunRules(), g = tdGfGrid(), hid = tdMapCells(tdMapList(TD.board, 'gfog'));
  var q = R && R.P.doors.filter(function(x){ return x.key === key; })[0];
  return !!q && q.cells.concat(q.edges, q.edges.map(function(e){ return {x:e.x - (e.up ? 1 : 0), y:e.y - (e.up ? 0 : 1)}; })).some(function(c){
    var x = c.x - d.x, y = c.y - d.y;
    return x >= 0 && y >= 0 && x < g.c && y < g.r && !hid[x + ',' + y];
  });
}
function dunDoorOf(q){
  var d = dunOn(), doc = dunDoc(d.id), raw = doc.model.floors[d.fl].doors[q.i] || {}, v = dunDoorBits(q.key);
  return {v:v, open:!!(v & 1), secret:raw.kind === 'secret', found:!!(v & 2), locked:!!raw.locked && !(v & 4), lock:!!raw.locked, dc:raw.dc};
}
function dunDoorRows(q){
  var s = dunDoorOf(q), rows = [], go = function(v, say){ return function(){ tdCloseMenu(); dunDoorSet(q.key, v, say); }; };
  if(s.secret && !s.found) rows.push({label:'Reveal the secret door', act:go(s.v | 2, 'found a secret door')});
  if(s.locked) rows.push({label:'Unlock', hint:(s.dc != null && !TM.on) ? 'Difficulty ' + s.dc : '', act:go(s.v | 4, 'unlocked a door')});
  else if(s.lock && !s.open) rows.push({label:'Lock again', act:go(s.v & ~4, 'locked a door')});
  if(!s.secret || s.found) rows.push({label:s.open ? 'Close the door' : (s.locked ? 'Open it anyway' : 'Open the door'),
    act:go(s.open ? s.v & ~1 : s.v | 1, s.open ? 'closed a door' : 'opened a door')});
  if(s.secret && s.found && !TM.on) rows.push({label:'Hide the secret door', act:go(0, '')});
  return rows;
}
function dunRoomCells(u){
  var d = dunOn(), g = tdGfGrid(), out = {};
  dunEngine().uncovers(u.R.doc, d.fl, u.x, u.y).forEach(function(c){
    var k = c.x - d.x, r = c.y - d.y;
    if(k >= 0 && r >= 0 && k < g.c && r < g.r) out[k + ',' + r] = 1;
  });
  return out;
}
/* One room's fog: off, or back on (the squares round it it shares with another stay as that has them). */
function dunRoomFog(u, on){
  var o = tdGfOwner(), fog = tdMapCells(tdMapList(o, 'gfog')), src = dunRoomCells(u), cells = {};
  Object.keys(src).forEach(function(k){ if(!!fog[k] !== on) cells[k] = 1; });
  var runs = tdMapRuns(cells, false);
  if(!runs.length) return false;
  tdDo({t:'gfog', on:on, cells:runs});
  tdRender();
  return true;
}
/* The Uncover room tool's press (tdMapDown): true when it took it. */
function dunFogRoom(u){
  var at = dunUnder(u.ux, u.uy);
  if(!at || !Object.keys(dunRoomCells(at)).length) return false;
  dunRoomFog(at, false);
  return true;
}
function dunRoomRows(u){
  if(u.room == null) return [];
  var o = tdGfOwner(), fog = tdMapCells(tdMapList(o, 'gfog')), src = dunRoomCells(u), rows = [];
  var on = Object.keys(src).some(function(k){ return fog[k]; }), off = Object.keys(src).some(function(k){ return !fog[k]; });
  if(on) rows.push({label:'Uncover this room', act:function(){ tdCloseMenu(); dunRoomFog(u, false); }});
  if(off) rows.push({label:'Cover this room', act:function(){ tdCloseMenu(); dunRoomFog(u, true); }});
  rows.push({label:'Room notes…', act:function(){ tdCloseMenu(); dunNoteOpen(u.room); }});
  return rows;
}
function dunStairRows(s){
  var d = dunOn(), doc = dunDoc(d.id), to = dunFloorName(doc, s.to), on = dunToksBy(s), all = dunToksAll(), rows = [];
  var word = (s.up ? 'Up to ' : 'Down to ') + to.toLowerCase().replace(/^(ground|basement)/, 'the $1');
  if(on.length) rows.push({label:word + ' with ' + (on.length === 1 ? on[0].t.lab : 'these ' + on.length + ' tokens'),
    hint:on.length > 1 ? on.map(function(v){ return v.t.lab; }).slice(0, 5).join(', ') : '', act:function(){ tdCloseMenu(); dunTakeStairs(s, on); }});
  if(all.length > on.length) rows.push({label:word + ' with every token', act:function(){ tdCloseMenu(); dunTakeStairs(s, all); }});
  rows.push({label:word + (rows.length ? ', tokens stay' : ''), act:function(){ tdCloseMenu(); dunFloorTo(s.to, []); }});
  return rows;
}
/* The tokens on a flight, or right beside it. */
function dunToksBy(s){
  var d = dunOn(), g = tdGfGrid();
  return tdGfVisible().filter(function(v){
    var k = tdGfKeepOn(g, v.t, v.t.c, v.t.r), sp = tdGfSpan(g, v.t);
    return s.cells.some(function(c){
      var x = c.x - d.x, y = c.y - d.y;
      return x >= k.c - 1 && y >= k.r - 1 && x <= k.c + sp.w && y <= k.r + sp.h;
    });
  });
}
function dunToksAll(){ return tdGfVisible().filter(function(v){ return !v.t.hid; }); }
function dunTakeStairs(s, toks){
  var d = dunOn(), doc = dunDoc(d.id), E = dunEngine();
  var far = doc.model.floors[s.to].stairs.filter(function(q){ return q.link === s.link; })[0];
  var from = far ? E.approachCells(far, s.up ? 'upper' : 'lower') : [];
  if(far && !from.length) from = [{x:far.x, y:far.y}];
  dunFloorTo(s.to, toks, from);
}
/* The squares nearest `from` a piece can stand on, one for each. */
function dunLandings(fl, from, toks, taken){
  var d = dunOn(), g = tdGfGrid(), doc = dunDoc(d.id), P = dunEngine().play(doc, fl), out = [], seen = {}, q = [];
  var step = {};
  doc.model.floors[fl].stairs.forEach(function(s){ for(var y = s.y; y < s.y + s.h; y++) for(var x = s.x; x < s.x + s.w; x++) step[x + ',' + y] = 1; });
  var put = function(x, y){ var k = x + ',' + y; if(!seen[k] && P.cost.has(k)){ seen[k] = 1; q.push([x, y]); } };
  from.forEach(function(c){ put(c.x, c.y); });
  for(var i = 0; i < q.length && out.length < toks.length; i++){
    var x = q[i][0], y = q[i][1], c = x - d.x, r = y - d.y, k = c + ',' + r;
    if(c >= 0 && r >= 0 && c < g.c && r < g.r && !taken[k] && !step[x + ',' + y] && !P.holes.has(x + ',' + y)){ out.push({c:c, r:r}); taken[k] = 1; }
    [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function(v){ put(x + v[0], y + v[1]); });
  }
  while(out.length < toks.length) out.push(out[0] || {c:0, r:0});
  return out;
}
/* The table moved to another floor, with the tokens that go along: what lay on this one is kept for when it is back. */
function dunFloorTo(fl, toks, from){
  var b = TD.board, d = b && b.dun, doc = d ? dunDoc(d.id) : null;
  if(!doc || !tdGfIsDm() || fl === d.fl || !doc.model.floors[fl]) return false;
  toks = toks || [];
  var now = tdMapNow(), here = dunFloorPart(now), dfl = {}, taken = {};
  Object.keys(b.dfl || {}).forEach(function(k){ if(+k !== fl) dfl[k] = b.dfl[k]; });
  var next = JSON.parse(JSON.stringify((b.dfl || {})[fl] || {cards:[], toks:[]})), key = dunKey(b.map, fl);
  (next.gtoks || []).forEach(function(t){ taken[t.c + ',' + t.r] = 1; });
  tdGfBoards().forEach(function(o){ if(o !== b) tdGfToks(o).forEach(function(t){ if((t.m || '') === key) taken[t.c + ',' + t.r] = 1; }); });
  var at = toks.length ? dunLandings(fl, from || [], toks, taken) : [];
  toks.forEach(function(v, i){
    if(v.b !== b) return;
    var t = tgGTok(v.t, true);
    here.gtoks = (here.gtoks || []).filter(function(q){ return !(q.c === v.t.c && q.r === v.t.r && q.lab === v.t.lab); });
    if(!here.gtoks.length) delete here.gtoks;
    t.c = at[i].c; t.r = at[i].r;
    (next.gtoks = next.gtoks || []).push(t);
  });
  if(!dunFloorBare(here)) dfl[d.fl] = here;
  var m = {name:b.map || '', grid:now.grid, dun:Object.assign(dunRefOf(d), {fl:fl}), stay:true};
  if(Object.keys(dfl).length) m.dfl = dfl;
  Object.keys(next).forEach(function(k){ m[k] = next[k]; });
  tdDo(tdMapAct(m));
  toks.forEach(function(v, i){
    if(v.b === b) return;
    var set = {t:'gset', uid:v.t.uid, c:at[i].c, r:at[i].r, m:key};
    if(tdRbAsk(v.seat, {op:'gfloor', tok:v.t.uid, m:key, c:at[i].c, r:at[i].r})) tdApplyTo(v.b, set);
  });
  tdMapShow();
  return true;
}
window.dunFloorTo = dunFloorTo;

/* ── A click on it, and the map's menu ───────────────────────────────────── */
function dunClick(ev){
  if(!dunOn() || !tdGfIsDm() || GF.ruler || tdMapToolOn()) return false;
  var p = DUNM.press, view = tdGfViewOf(ev.target);
  if(!view || !p || Math.abs(ev.clientX - p.x) + Math.abs(ev.clientY - p.y) > 5) return false;
  if(ev.target.closest('.td-card, .td-group, .td-token, .td-gtok, button, a, input, select, textarea, label, .td-resolve, .td-zacts')) return false;
  var u = tdGfUnitAt(view, ev.clientX, ev.clientY), way = u ? dunWUnder(u) : null, at = u ? dunUnder(u.ux, u.uy) : null;
  if(way){ tdShowMenu('Exit ' + way.n, dunWRows(way, ev.clientX, ev.clientY), '', ev.clientX, ev.clientY); return true; }
  if(!at || (TM.on && !tmSees(u, at))) return false;
  if(at.door){
    var s = dunDoorOf(at.door);
    if(s.locked || (s.secret && !s.found)) tdShowMenu(s.secret && !s.found ? 'Secret door' : 'Locked door', dunDoorRows(at.door), '', ev.clientX, ev.clientY);
    else dunDoorSet(at.door.key, s.open ? s.v & ~1 : s.v | 1, s.open ? 'closed a door' : 'opened a door');
    return true;
  }
  if(at.stair){ tdShowMenu('Stairs', dunStairRows(at.stair), '', ev.clientX, ev.clientY); return true; }
  return false;
}
/* Rows for the map's right-click menu (tdMapMenu), at `x`, `y` on the page. */
function dunMenuRows(u, x, y){
  if(!dunOn() || !tdGfIsDm()) return [];
  var at = dunUnder(u.ux, u.uy);
  if(!at || (TM.on && !tmSees(u, at))) return [];
  if(TM.on) return (at.door ? dunDoorRows(at.door) : []).concat(at.stair ? dunStairRows(at.stair) : []);
  var way = dunWUnder(u), d = dunOn(), on = !way && dunEngine().onGround(dunDoc(d.id).model.floors[d.fl])(at.x, at.y);
  return (way ? dunWRows(way, x, y) : []).concat(at.door ? dunDoorRows(at.door) : [], at.stair ? dunStairRows(at.stair) : [], dunRoomRows(at),
    on ? [{label:'Link this spot to a map…', act:function(){ dunWPick(at.x + ',' + at.y, null, x, y); }}] : []);
}
/* A room's number, name and notes: a card by the pointer, the DM's alone, kept in the dungeon itself. */
function dunNoteOpen(id){
  var d = dunOn(), doc = d ? dunDoc(d.id) : null, r = doc && doc.model.floors[d.fl].rooms[id];
  if(!r) return;
  dunNoteCard(r, function(v){
    var E = dunEngine(), n = E.unpack(DUNM.txt[d.id]), now = dunOn();
    if(!now || now.id !== d.id) return;
    E.edit(n, d.fl, {t:'note', room:id, title:v.title, note:v.note});
    dunApply(n, {quiet:true});
  });
}

/* ── Changing the dungeon that is up ─────────────────────────────────────── */
/* `doc` in its place, the grid grown to hold it: every token, card, fog and drawing where it was. o.trim: the grid drawn
   in to it; o.mv: its floors' old places (TD_ACT.dun). The door states kept are those of doors that are still there. */
function dunApply(doc, o){
  o = o || {};
  var b = TD.board, d = b && b.dun, E = dunEngine();
  if(!d || !E || !tdGfIsDm()) return false;
  var mv = o.mv || null, fl = mv ? mv.indexOf(d.fl) : d.fl;
  if(fl < 0) return false;
  var s = E.pack(doc), id = dunKeep(s), fr = dunFrameOf(b), to = dunFrameFor(doc, o.trim ? null : fr), g = tdGfClean(b.grid);
  var ref = {id:id, fl:fl, n:doc.model.floors.length, x:to[0], y:to[1], wh:o.wh == null ? d.wh : o.wh}, dr = {}, any = false;
  Object.keys(d.dr || {}).forEach(function(k){
    var at = mv ? mv.indexOf(+k) : +k, f = at >= 0 ? doc.model.floors[at] : null, have = {}, one = {}, n = 0;
    if(!f) return;
    f.doors.forEach(function(q){ have[E.doorKey(q)] = 1; });
    Object.keys(d.dr[k]).forEach(function(q){ if(have[q]){ one[q] = d.dr[k][q]; n++; } });
    if(n){ dr[at] = one; any = true; }
  });
  if(any) ref.dr = dr;
  if(id === d.id && fr.join() === to.join() && ref.wh === d.wh) return false;
  var n = {sh:'sq', c:to[2], r:to[3]};
  if(g.ln === false) n.ln = false;
  if(mv) dunRetagFloors(mv, d.n || mv.length);
  var a = {t:'dun', dun:ref, g:n, asp:dunAspect(), all:!tdRbOn()};
  if(mv) a.mv = mv;
  tdDo(a);
  if(!o.quiet || fr.join() !== to.join()) tdRender(); else tdGfApplySoon();
  return true;
}
/* The players' tokens on a floor that has a new number follow it, the last first where they move up, so no two meet. */
function dunRetagFloors(mv, n){
  if(!tdGfTable()) return;
  var name = TD.board.map || '', up = [], down = [];
  for(var i = 0; i < n; i++){
    var at = mv.indexOf(i);
    if(at < 0) tdGfTag(dunKey(name, i), '', true);
    else if(at > i) up.unshift([i, at]);
    else if(at < i) down.push([i, at]);
  }
  down.concat(up).forEach(function(p){ tdGfTag(dunKey(name, p[0]), dunKey(name, p[1])); });
}
function dunTrim(){
  var d = dunOn(), doc = d ? dunDoc(d.id) : null;
  if(!doc || !tdGfIsDm()) return;
  if(!dunApply(doc, {trim:true}) && typeof toast === 'function') toast('The grid already fits the dungeon');
}
/* Every floor's fog at once. */
function dunFogEvery(on){
  var b = TD.board, d = b && b.dun;
  if(!d || !tdGfIsDm()) return;
  var m = tdMapNow();
  m.name = b.map || '';
  dunCover(m, on);
  m.stay = true;
  tdDo(tdMapAct(m));
  tdMapShow();
}
/* A saved map's floors all covered, or none (the Load window's Load covered). */
function dunCover(m, on){
  if(!m.dun) return;
  var g = tdGfClean(m.grid), dfl = {}, full = function(){ var l = []; for(var r = 0; r < g.r; r++) l.push([0, r, g.c]); return l; };
  if(on) m.gfog = full(); else delete m.gfog;
  for(var i = 0; i < (m.dun.n || 1); i++){
    if(i === m.dun.fl) continue;
    var o = Object.assign({cards:[], toks:[]}, (m.dfl || {})[i]);
    if(on) o.gfog = full(); else delete o.gfog;
    if(!dunFloorBare(o)) dfl[i] = o;
  }
  if(Object.keys(dfl).length) m.dfl = dfl; else delete m.dfl;
}
/* A dungeon as a saved map is kept (cat_rbdm.js): `was` the map it is written over, whose layers follow the new grid. */
function dunRecord(name, doc, was, o){
  o = o || {};
  var E = dunEngine(), s = E.pack(doc), id = dunKeep(s), rec = was ? JSON.parse(JSON.stringify(was)) : {cards:[], toks:[]};
  var fr = (was && was.dun) ? [was.dun.x, was.dun.y, tdGfClean(was.grid).c, tdGfClean(was.grid).r] : null, to = dunFrameFor(doc, fr);
  rec.name = name;
  rec.grid = {sh:'sq', c:to[2], r:to[3]};
  if(!was || !was.grid || was.grid.ln === false || !was.dun) rec.grid.ln = false;
  if(fr){
    var mv = o.mv, old = rec.dfl || {}, all = {};
    all[was.dun.fl] = dunFloorPart(rec);
    Object.keys(old).forEach(function(k){ all[k] = old[k]; });
    var at = function(k){ return mv ? mv.indexOf(+k) : +k; }, fl = Math.max(0, at(was.dun.fl)), next = {};
    Object.keys(all).forEach(function(k){ dunShift(all[k], fr, to, RB_FIELD_ASPECT); if(at(k) >= 0) next[at(k)] = all[k]; });
    ['cards', 'toks', 'gtoks'].concat(DUN_LAYERS).forEach(function(f){ delete rec[f]; });
    Object.assign(rec, {cards:[], toks:[]}, next[fl] || {});
    delete next[fl]; delete rec.dfl;
    if(Object.keys(next).length) rec.dfl = next;
    rec.dun = {id:id, fl:fl, n:doc.model.floors.length, x:to[0], y:to[1], wh:Math.round((doc.high == null ? 1 : doc.high) * 100), doc:s};
    if(was.dun.dr && !mv) rec.dun.dr = was.dun.dr;
  } else rec.dun = {id:id, fl:0, n:doc.model.floors.length, x:to[0], y:to[1], wh:Math.round((doc.high == null ? 1 : doc.high) * 100), doc:s};
  return rec;
}

/* ── How you see it: solid or flat, and the rooms' numbers (yours alone) ─── */
function dunStored(k, d){ try{ var v = localStorage.getItem(k); return v == null ? d : v; }catch(_){ return d; } }
function dunView(){ return DUNM.view || (DUNM.view = dunStored(DUN_VIEW_KEY, '3d') === 'flat' ? 'flat' : '3d'); }
function dunViewSet(v){
  DUNM.view = v;
  try{ localStorage.setItem(DUN_VIEW_KEY, v); }catch(_){}
  tdRender();
}
function dunNums(){ return dunStored(DUN_NUMS_KEY, '1') !== '0'; }
/* Whether this page can stand it up: ConJure's 3D table, with the Field laid on it. */
function dunCan3d(){ return typeof t3dRbOnMap === 'function' && t3dRbOnMap() && typeof T3D !== 'undefined' && !!T3D.scene; }
function dun3d(){ return dunView() === '3d' && dunCan3d(); }

/* ── What is drawn ───────────────────────────────────────────────────────── */
/* The floor that is up, as it stands: {txt, fi, box, doc, gn}; null while it is not here yet. */
function dunShown(at){
  var o = tdGfOwner(), d = o && o.dun;
  if(!d) return null;
  var doc = dunDoc(d.id);
  if(!doc){ dunNeed(d.id); return null; }
  var g = tdGfGrid(), fi = Math.min(at == null ? d.fl : at, doc.model.floors.length - 1), E = dunEngine();
  var key = d.id + '|' + fi + '|' + JSON.stringify((d.dr && d.dr[fi]) || 0), L = DUNM.look[key];
  if(!L){
    var ks = Object.keys(DUNM.look);
    if(ks.length > 11) delete DUNM.look[ks[0]];
    var st = E.standing(doc, fi, dunStates(d, fi)), f = st.model.floors[fi], bare = f.doors.some(function(q){ return q.open; }) ? dunShutAll(st, fi) : st;
    L = DUNM.look[key] = {doc:st, txt:E.pack(st), bare:bare === st ? null : E.pack(bare)};
    if(!L.bare) L.bare = L.txt;
  }
  return {key:key, txt:L.txt, bare:L.bare, doc:L.doc, fi:fi, gn:o.gn || 0, wh:d.wh == null ? 100 : d.wh, box:{x:d.x, y:d.y, w:g.c, h:g.r}};
}
function dunShutAll(d, fi){
  var f = Object.assign({}, d.model.floors[fi]);
  f.doors = f.doors.map(function(q){ if(!q.open) return q; q = Object.assign({}, q); delete q.open; return q; });
  return Object.assign({}, d, {model:Object.assign({}, d.model, {floors:d.model.floors.map(function(q, i){ return i === fi ? f : q; })})});
}
/* Drawn pixels to a square: as fine as a sheet of about fourteen million allows. */
function dunPx(box, most){ return Math.max(6, Math.min(most || 56, Math.floor(Math.sqrt(14e6 / (box.w * box.h))))); }

/* ── The floors kept ─────────────────────────────────────────────────────── */
/* D is DUNF (flat, below) or DUNT (stood up on the 3D table, cat_rbdun3d.js). fl, the floors of the map that is up that
   are made, by number, each {key, can, box, fi, gn} and what D.got gives it: key says what it was made from, so a floor
   come back to is shown as it was left; cur, the one shown; old, the one it is taking the place of, while it does. A
   floor is made in the worker, one at a time, and the worker keeps what it made each from under D.slot. */
/* Drawn pixels of other floors held at most, and always one: half as many where it is a finger's screen, a tablet having less to hold them in. */
var DUN_KEEP = window.matchMedia && matchMedia('(pointer:coarse)').matches ? 14e6 : 28e6;
function dunFloorKey(D, s){ return (D.flat ? s.txt : s.bare) + '|' + s.fi + '|' + JSON.stringify(s.box); }
function dunFloorAsk(D, s){
  var key = dunFloorKey(D, s), px = dunPx(s.box), slot = D.slot + s.fi, kit = null;
  if(D.busy || D.bad[key]) return;
  D.busy = true;
  if(!D.flat) dunAsk('build', [s.bare, s.fi, s.box], function(k){ kit = k; });
  dunAsk('paint', [slot, D.flat ? s.txt : s.bare, s.fi, s.box, px, D.flat], function(p, err){
    var F = D.fl[s.fi], whole = !!p && p.at.w === s.box.w && p.at.h === s.box.h;
    D.busy = false;
    if(err || (!D.flat && !kit)) D.bad[key] = 1;
    else if(D.gn === s.gn && (F || whole) && D.ready()){
      if(!F) F = D.fl[s.fi] = {fi:s.fi, gn:s.gn, can:null};
      F.can = dunSheet(F.can, p, s.box, px, false);
      F.key = key; F.box = s.box;
      D.got(F, s, kit);
      dunFloorsFew(D, s.box);
      dunFloorsSoon(D);
      return D.draw();
    }
    dunAsk('forget', [slot], function(){});
  });
}
function dunFloorsMost(box){ var px = dunPx(box); return 1 + Math.max(1, Math.floor(DUN_KEEP / (box.w * box.h * px * px))); }
function dunFloorDrop(D, k){
  if(D.fl[k] && D.gone) D.gone(D.fl[k]);
  delete D.fl[k];
  if(DUN.wk || DUN.lib) dunAsk('forget', [D.slot + k], function(){});
}
/* Past as many as are held, the furthest from the one wanted go. */
function dunFloorsFew(D, box){
  var most = dunFloorsMost(box), ks = Object.keys(D.fl).sort(function(a, b){ return Math.abs(b - D.want) - Math.abs(a - D.want); });
  for(var i = 0; i < ks.length && ks.length - i > most; i++){ if(D.fl[ks[i]] !== D.cur && D.fl[ks[i]] !== D.old) dunFloorDrop(D, ks[i]); }
}
function dunFloorsDrop(D){
  clearTimeout(D.soon);
  Object.keys(D.fl).forEach(function(k){ dunFloorDrop(D, k); });
  D.fl = {}; D.bad = {}; D.cur = D.old = D.gn = null;
}
/* The other floors made ready once nothing else is going on, the nearest first, so a staircase finds them made. Only
   from a dungeon this page holds whole (the DM's, or one played alone): a player's page has the floor that is up and no
   other, and none is asked for (HANDOFF §103.3). */
function dunFloorsSoon(D){
  clearTimeout(D.soon);
  D.soon = setTimeout(function(){ dunFloorsNext(D); }, 700);
}
function dunFloorsNext(D){
  if(!D.cur || TM.on || !tdGfIsDm()) return;
  var s = dunShown();
  if(!s || s.gn !== D.gn || s.fi !== D.cur.fi) return;
  if(D.busy || D.old || DUNB) return dunFloorsSoon(D);
  var all = s.doc.model.floors.map(function(f, i){ return i; }).filter(function(i){ return i !== s.fi; });
  all.sort(function(a, b){ return Math.abs(a - s.fi) - Math.abs(b - s.fi); });
  all.slice(0, dunFloorsMost(s.box) - 1).some(function(i){
    var q = dunShown(i), k = dunFloorKey(D, q);
    if((D.fl[i] && D.fl[i].key === k) || D.bad[k]) return false;
    dunFloorAsk(D, q);
    return true;
  });
}

/* The first dungeon a page draws waits for the engine to start and to make its stone, wood and earth. So once a Rebirth
   map is on the page a small one is drawn by the worker and thrown away, which leaves them made. */
var DUN_WARM = {theme:'fortress', seed:3, tags:[], floors:1, boss:false, five:false, upper:'same', lineUp:false};
function dunWarm(){
  if(DUN.warm) return;
  DUN.warm = true;
  setTimeout(function(){
    if(DUN.wk || (typeof catIsPhone === 'function' && catIsPhone()) || !dunWorker()) return;
    dunAsk('preview', [DUN_WARM, 'masonry', 200], function(p){ if(p && p.close) p.close(); });
  }, 1500);
}

/* Flat, into the map's own canvas (tdGfDraw), its paper, walls and shadows all drawn; true when it drew. */
var DUNF = {flat:true, slot:'flat', fl:{}, want:0, cur:null, old:null, gn:null, busy:false, bad:{}, soon:0, t0:0, dir:0,
  ready:function(){ return true; }, got:function(){}, draw:function(){ tdGfApplySoon(); }};
function dunDrawFlat(x, g, bx, f, cs, solid){
  var s = dunShown();
  if(s && !solid) dunFlatWant(s);
  if(solid) Object.keys(DUNF.fl).forEach(function(k){ if(DUNF.fl[k] !== DUNF.cur) dunFloorDrop(DUNF, k); });      /* stood up: the one shown is kept, to lay it flat again */
  var C = DUNF.cur, d = dunOn(), u = bx.s;
  if(!C || !d || solid || (s && C.gn !== s.gn)){
    x.fillStyle = cs.color;
    x.font = (13 / f.z) + 'px Cinzel, serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(DUNM.missing[d ? d.id : ''] || 'The dungeon is on its way', bx.x + bx.w / 2, bx.y + bx.h / 2);
    return;
  }
  var k = DUNF.old ? Math.min(1, (performance.now() - DUNF.t0) / DUN_STAIR_MS) : 1, ez = dunEase(k), far = Math.min(bx.h * .3, 6 * u) * DUNF.dir;
  var put = function(P, dy, a){
    x.globalAlpha = a;
    x.drawImage(P.can, bx.x + (P.box.x - d.x) * u, bx.y + (P.box.y - d.y) * u + dy, P.box.w * u, P.box.h * u);
    x.globalAlpha = 1;
  };
  x.save();
  x.beginPath(); x.rect(bx.x, bx.y, bx.w, bx.h); x.clip();
  if(DUNF.old) put(DUNF.old, ez * far, 1 - ez);
  put(C, DUNF.old ? (ez - 1) * far : 0, ez);
  x.restore();
  if(k >= 1) DUNF.old = null; else tdGfApplySoon();
}
function dunFlatWant(s){
  if(DUNF.gn !== s.gn){ dunFloorsDrop(DUNF); DUNF.gn = s.gn; }
  var F = DUNF.fl[s.fi], C = DUNF.cur;
  DUNF.want = s.fi;
  if(!F || F.key !== dunFloorKey(DUNF, s)) return dunFloorAsk(DUNF, s);
  if(F === C) return;
  if(C){ DUNF.old = C; DUNF.t0 = performance.now(); DUNF.dir = dunRise(s.doc, C.fi, s.fi); }
  DUNF.cur = F;
  dunFloorsSoon(DUNF);
}
/* The worker's answer laid on the drawing it is part of (`paint`: the squares that changed, or all of them). */
function dunSheet(can, p, box, px, fresh){
  if(!p) return can;
  if(!can || (fresh && p.at.w === box.w && p.at.h === box.h) || can.width !== box.w * px || can.height !== box.h * px){
    can = document.createElement('canvas');
    can.width = box.w * px; can.height = box.h * px;
  }
  var x = can.getContext('2d'), X = (p.at.x - box.x) * px, Y = (p.at.y - box.y) * px;
  x.clearRect(X, Y, p.at.w * px, p.at.h * px);
  x.drawImage(p.pic, X, Y, p.at.w * px, p.at.h * px);
  if(p.pic.close) p.pic.close();
  return can;
}
/* 1 when the new floor is above, -1 below. */
function dunRise(doc, was, now){
  var E = dunEngine(), st = E.stackOf(doc.model);
  return E.levelOf(st, now) >= E.levelOf(st, was) ? 1 : -1;
}
var DUN_STAIR_MS = 1100;
function dunEase(k){ return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

/* Room and exit numbers, locks and the secret doors not found yet, for the DM alone, over it (tdGfDrawOver). */
function dunDrawOver(x, g, bx, P, cs){
  if(!dunOn() || !tdGfIsDm()) return;
  var R = dunRules(), d = dunOn();
  if(!R) return;
  var s = (P(1, 0).x - P(0, 0).x), ink = tdGfCss(cs, '--go') || '#e8c96a', f = R.doc.model.floors[d.fl], raw = dunDoc(d.id).model.floors[d.fl];
  x.save();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  var chip = function(at, words, fill){
    var h = Math.max(13, Math.min(24, s * .62));
    x.font = '700 ' + (h * .62).toFixed(1) + 'px Cinzel, serif';
    var w = Math.max(h, x.measureText(words).width + h * .5);
    x.globalAlpha = .82;
    x.fillStyle = '#0b0c10';
    x.beginPath(); x.roundRect(at.x - w / 2, at.y - h / 2, w, h, h / 2); x.fill();
    x.globalAlpha = 1;
    x.strokeStyle = x.fillStyle = fill; x.lineWidth = 1; x.stroke();
    x.fillText(words, at.x, at.y + h * .04);
  };
  if(dunNums() && s > 5) f.rooms.forEach(function(r){
    if(!r.no) return;
    var c = dunRoomMid(r);
    chip(P(c.x - d.x, c.y - d.y), String(r.no) + (raw.rooms[r.id] && raw.rooms[r.id].note ? '*' : ''), ink);
  });
  if(s > 7) R.P.doors.forEach(function(q){
    var o = raw.doors[q.i];
    if(!o) return;
    var at = P((q.a[0] + q.b[0]) / 2 - d.x, (q.a[1] + q.b[1]) / 2 - d.y), t = dunDoorOf(q);
    if(t.secret && !t.found) chip(at, 'S', '#c9a2ff');
    else if(t.locked) chip(at, t.dc != null ? String(t.dc) : 'L', '#ff9d7a');
  });
  if(dunNums()) dunWHere().forEach(function(w){ dunWDraw(x, w, function(u, v){ return P(u - d.x, v - d.y); }, Math.max(14, Math.min(26, s * .66)), dunWBox(d)); });
  x.restore();
}
/* The square nearest a room's middle that is the room's. */
function dunRoomMid(r){
  var cs = dunEngine().floorCellsOf(r), mx = r.x + r.w / 2, my = r.y + r.h / 2, best = {x:mx, y:my}, bd = 1e9;
  cs.forEach(function(c){ var q = Math.pow(c.x + .5 - mx, 2) + Math.pow(c.y + .5 - my, 2); if(q < bd - 1e-6){ bd = q; best = {x:c.x + .5, y:c.y + .5}; } });
  return bd < .6 ? {x:mx, y:my} : best;
}

/* A saved map's small picture (tdMapThumb): drawn once and kept, the first floor's. */
var DUN_THUMB = {pics:{}, asked:{}};
function dunThumb(m, W, H){
  var d = m.dun;
  if(!d || !d.doc) return null;
  var k = d.id + '|' + d.fl;
  if(DUN_THUMB.pics[k]) return DUN_THUMB.pics[k];
  if(DUN_THUMB.asked[k]) return null;
  DUN_THUMB.asked[k] = 1;
  var g = tdGfClean(m.grid), box = {x:d.x, y:d.y, w:g.c, h:g.r};
  dunAsk('sketch', [d.doc, d.fl, box, Math.max(3, Math.min(12, Math.floor(260 / Math.max(g.c, g.r))))], function(pic){
    if(!pic) return;
    DUN_THUMB.pics[k] = pic;
    if(typeof dunListed === 'function') dunListed();
    var drop = document.getElementById('tdMoreDrop');
    if(drop && !drop.hidden) tdMapThumbsDraw(drop);
  });
  return null;
}

/* ── The map's bar and its menus ─────────────────────────────────────────── */
/* The DM's, in the place of Squares and Hexes: Play and Edit, so the tools for drawing a dungeon and the ones
   for running it never share the bar; the floor; the grid; what is left under Dungeon. */
function dunBarHTML(btn, g){
  var d = dunOn(), doc = dunDoc(d.id), n = doc ? doc.model.floors.length : 1, h;
  h = "<span class='td-gseg' role='group' aria-label='Play or edit'>"
    + btn('dunplay', 'Play', true, 'The tools for running the map')
    + btn('dunedit', 'Edit', false, 'Change the dungeon: walls, doors, rooms, floors and its look') + "</span>";
  if(n > 1) h += "<span class='td-gseg' role='group' aria-label='Floor'>"
    + btn('dundown', '&darr;', null, 'A floor down. The tokens stay')
    + btn('dunfl', e(dunFloorName(doc, d.fl)), null, 'Pick a floor')
    + btn('dunup', '&uarr;', null, 'A floor up. The tokens stay') + "</span>";
  if(dunWHere().length || dunWBack().length) h += btn('dunways', 'Exits &#9662;', null, 'The maps this one leads to');
  return h + btn('dunopt', 'Dungeon &#9662;', null, 'Wall height, room numbers, the grid')
    + btn('size', g.c + ' &times; ' + g.r, null, 'Columns and rows');
}
/* The floor a level up or down from this one, or -1. */
function dunNext(way){
  var d = dunOn(), doc = d ? dunDoc(d.id) : null, E = dunEngine();
  if(!doc) return -1;
  var st = E.stackOf(doc.model), lv = E.levelOf(st, d.fl) + way;
  for(var i = 0; i < doc.model.floors.length; i++) if(E.levelOf(st, i) === lv) return i;
  return -1;
}
function dunBar(gf, x, y){
  switch(gf){
    case 'dunnew':  dunBuildOpen(); return true;
    case 'dunplay': return true;
    case 'dunedit': dunBuildOpen({live:true}); return true;
    case 'dunview': dunViewSet(dunView() === '3d' ? 'flat' : '3d'); return true;
    case 'dunup': case 'dundown':
      var to = dunNext(gf === 'dunup' ? 1 : -1);
      if(to >= 0) dunFloorTo(to, []);
      else if(typeof toast === 'function') toast('There is no floor ' + (gf === 'dunup' ? 'above' : 'below') + ' this one');
      return true;
    case 'dunfl':   dunFloorMenu(x, y); return true;
    case 'dunways': dunWMenu(x, y); return true;
    case 'dunopt':  dunOptMenu(x, y); return true;
  }
  return false;
}
function dunFloorsOrder(doc){
  var E = dunEngine(), st = E.stackOf(doc.model);
  return doc.model.floors.map(function(_, i){ return i; }).sort(function(a, b){ return E.levelOf(st, b) - E.levelOf(st, a); });
}
function dunFloorMenu(x, y){
  var d = dunOn(), doc = d ? dunDoc(d.id) : null;
  if(!doc || !tdGfIsDm()) return;
  tdCloseMenu();
  tdShowMenu('Floor', dunFloorsOrder(doc).map(function(i){
    return {label:dunFloorName(doc, i), on:i === d.fl, act:function(){ tdCloseMenu(); if(i !== d.fl) dunFloorTo(i, []); }};
  }), '', x, y);
}
function dunOptMenu(x, y){
  var d = dunOn();
  if(!d || !tdGfIsDm()) return;
  tdCloseMenu();
  tdShowMenu('Dungeon', [
    {label:'Room numbers', on:dunNums(), box:true, act:function(){
      tdCloseMenu();
      try{ localStorage.setItem(DUN_NUMS_KEY, dunNums() ? '0' : '1'); }catch(_){}
      tdGfApplySoon();
    }},
    {label:'Trim the grid to fit', act:function(){ tdCloseMenu(); dunTrim(); }},
    {sep:true},
    {label:'Dungeon Builder…', act:function(){ tdCloseMenu(); dunBuildOpen(); }},
    {label:'Take the dungeon off the map', act:function(){
      tdCloseMenu();
      tdDo({t:'dun'});
      tdMapShow();
    }}], '', x, y);
  var m = document.getElementById('tdMenu'), at = m && m.querySelector('.td-mi');
  if(!at) return;
  var l = document.createElement('label');
  l.className = 'dun-tall';
  l.innerHTML = "<span>Wall height</span><input type='range' min='0' max='200' step='5' value='" + d.wh + "'><b>" + d.wh + "%</b>";
  at.parentNode.insertBefore(l, at);
  var inp = l.querySelector('input');
  inp.addEventListener('input', function(){
    l.querySelector('b').textContent = inp.value + '%';
    DUNM.wh = +inp.value;
    if(typeof T3D !== 'undefined' && T3D.scene) T3D.scene.dirty = true;
  });
  inp.addEventListener('change', function(){
    DUNM.wh = null;
    tdDo({t:'dunset', wh:+inp.value});
    tdGfApplySoon();
  });
}
function dunMapWords(m){ var n = (m.dun && m.dun.n) || 1; return 'Dungeon' + (n > 1 ? ', ' + n + ' floors' : ''); }
function dunFloorWords(a){
  var doc = a.dun ? dunDoc(a.dun.id) : null;
  if(!doc) return '';
  var nm = dunFloorName(doc, a.dun.fl);
  return 'moved the table to ' + (/^[GB]/.test(nm) ? 'the ' : '') + nm.toLowerCase();
}

/* A room's card: its name and what the DM wrote about it. Saved as it is left. */
function dunNoteCard(r, save){
  var was = document.getElementById('dunNote');
  if(was) was.remove();
  var el = document.createElement('div'), p = DUNM.press || {x:200, y:200};
  el.id = 'dunNote'; el.className = 'dun-note'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Room notes');
  el.innerHTML = "<div class='dun-note-h'><b>" + (r.no ? r.no : '') + "</b><input class='ed2-input' type='text' maxlength='80' placeholder='Room name' aria-label='Room name'>"
    + "<button type='button' class='ed2-btn tiny close-x'>Close &#10005;</button></div>"
    + "<textarea class='ed2-textarea' maxlength='4000' rows='7' placeholder='Notes only you see' aria-label='Room notes'></textarea>";
  document.body.appendChild(el);
  var name = el.querySelector('input'), note = el.querySelector('textarea');
  name.value = r.title || ''; note.value = r.note || '';
  tdNoteDice(note);
  var b = el.getBoundingClientRect();
  el.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, p.x + 12)) + 'px';
  el.style.top = Math.max(8, Math.min(innerHeight - b.height - 8, p.y - 20)) + 'px';
  var done = function(){
    if(!el.isConnected) return;
    document.removeEventListener('pointerdown', off, true);
    el.remove();
    if(name.value.trim() !== (r.title || '') || note.value !== (r.note || '')) save({title:name.value.trim(), note:note.value});
  };
  var off = function(ev){ if(!el.contains(ev.target)) done(); };
  document.addEventListener('pointerdown', off, true);
  el.querySelector('.close-x').addEventListener('click', done);
  el.addEventListener('keydown', function(ev){ ev.stopPropagation(); if(ev.key === 'Escape'){ ev.preventDefault(); done(); } });
  note.focus();
}

(function(){
  if(window._dunBound) return;
  window._dunBound = true;
  /* where a press began, to tell a click from the end of a pan (dunClick) */
  document.addEventListener('pointerdown', function(ev){ DUNM.press = {x:ev.clientX, y:ev.clientY}; }, true);
})();
