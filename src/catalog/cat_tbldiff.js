/* ── Only what changed (HANDOFF §103.11, relay/PROTOCOL.md) ─────────────────
   A half of the table goes to the others whole (`state`) or as its difference from the one they were sent last (`diff`),
   which their page makes whole again before anything reads it: from there on it is a `state` like any other, checked by
   the same guard (cat_guard.js), so what a board may hold is said in one place.

   A difference is sent only while everybody there has said they can read one, spectators included (tblAllRead). An older
   copy of the page never says so, and with one at the table everybody is sent whole halves, as before. Whoever cannot make
   sense of a difference, having missed the one before it, asks for the whole (`want`).

   The relay keeps the last whole half for whoever arrives next, so what would move a newcomer's own pieces - another map,
   grid or floor - always goes whole (tblWholeSig), and so does every 25th action (tblOnAction). */
TBL.reads = {};      /* by id: whether that page reads differences, once it has said */
TBL.halves = {};     /* by id: the half each last sent, as it came, and what they show: {n, b, shown} */
TBL.last = null;     /* the half last sent, as the others have it: {n, b, sig, shown} */
TBL.lastN = Math.floor(Math.random() * 1e6);

/* ── Two values' difference ──────────────────────────────────────────────────
   {v} another value; {o, x} an object's changed fields and those gone; {e} a list's changed places; {a:[from, gone, put]}
   a stretch of a list replaced; {s:[from, gone, put]} the same of a text. undefined: the same. Both are JSON's. */
function tblDiff(a, b){
  if(a === b) return undefined;
  if(typeof a === 'string' && typeof b === 'string' && b.length > 40){
    var p = 0, m = Math.min(a.length, b.length), q = 0;
    while(p < m && a.charCodeAt(p) === b.charCodeAt(p)) p++;
    while(q < m - p && a.charCodeAt(a.length - 1 - q) === b.charCodeAt(b.length - 1 - q)) q++;
    return (p + q > 30) ? {s:[p, a.length - p - q, b.slice(p, b.length - q)]} : {v:b};
  }
  if(!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return {v:b};
  if(Array.isArray(a)) return tblDiffList(a, b);
  var ka = Object.keys(a), kb = Object.keys(b), out = {}, n = 0;
  var gone = ka.filter(function(k){ return !Object.prototype.hasOwnProperty.call(b, k); });
  /* the order of the fields is part of the text a dungeon is known by (dunHash) */
  var kept = ka.filter(function(k){ return gone.indexOf(k) < 0; });
  if(kept.concat(kb.filter(function(k){ return kept.indexOf(k) < 0; })).join('\n') !== kb.join('\n')) return {v:b};
  kb.forEach(function(k){
    var d = kept.indexOf(k) < 0 ? {v:b[k]} : tblDiff(a[k], b[k]);
    if(d !== undefined){ out[k] = d; n++; }
  });
  if(!n && !gone.length) return undefined;
  var r = {};
  if(n) r.o = out;
  if(gone.length) r.x = gone;
  return r;
}
function tblDiffList(a, b){
  var p = 0, q = 0, m = Math.min(a.length, b.length), i, d;
  while(p < m && tblDiff(a[p], b[p]) === undefined) p++;
  if(p === a.length && p === b.length) return undefined;
  while(q < m - p && tblDiff(a[a.length - 1 - q], b[b.length - 1 - q]) === undefined) q++;
  var put = b.slice(p, b.length - q), cut = {a:[p, a.length - p - q, put]};
  if(a.length !== b.length) return cut;
  var e = {};
  for(i = p; i < b.length - q; i++){ d = tblDiff(a[i], b[i]); if(d !== undefined) e[i] = d; }
  return JSON.stringify(e).length < JSON.stringify(put).length ? {e:e} : cut;
}
/* A difference made whole on what it was taken from. Throws on one that does not fit: it came from another machine. */
function tblPatch(a, d, deep){
  if(deep > 24 || !d || typeof d !== 'object') throw 0;
  var is = function(k){ return Object.prototype.hasOwnProperty.call(d, k); }, whole = function(n, most){ if(typeof n !== 'number' || n !== Math.floor(n) || n < 0 || n > most) throw 0; return n; };
  if(is('v')) return d.v;
  if(is('s')){
    if(typeof a !== 'string' || typeof d.s[2] !== 'string') throw 0;
    var sp = whole(d.s[0], a.length), sn = whole(d.s[1], a.length - sp);
    return a.slice(0, sp) + d.s[2] + a.slice(sp + sn);
  }
  if(is('a')){
    if(!Array.isArray(a) || !Array.isArray(d.a[2])) throw 0;
    var ap = whole(d.a[0], a.length), an = whole(d.a[1], a.length - ap);
    return a.slice(0, ap).concat(d.a[2], a.slice(ap + an));
  }
  if(is('e')){
    if(!Array.isArray(a)) throw 0;
    var l = a.slice();
    Object.keys(d.e).forEach(function(i){ l[whole(+i, a.length - 1)] = tblPatch(a[i], d.e[i], (deep || 0) + 1); });
    return l;
  }
  if(!a || typeof a !== 'object' || Array.isArray(a)) throw 0;
  var out = {}, x = d.x || [], o = d.o || {};
  Object.keys(a).forEach(function(k){ if(x.indexOf(k) < 0) out[k] = a[k]; });
  Object.keys(o).forEach(function(k){
    if(k === '__proto__') throw 0;
    out[k] = tblPatch(Object.prototype.hasOwnProperty.call(a, k) ? a[k] : undefined, o[k], (deep || 0) + 1);
  });
  return out;
}

/* ── Sending ─────────────────────────────────────────────────────────────── */
function tblOthers(){
  var seats = TBL.seats || {}, out = [];
  Object.keys(seats).forEach(function(k){ if(seats[k] && seats[k].id && seats[k].id !== TBL.you) out.push(seats[k].id); });
  return out.concat((TBL.watchList || []).map(function(w){ return w.id; }));
}
function tblAllRead(){
  var o = tblOthers();
  return o.length > 0 && o.every(function(id){ return TBL.reads[id] === true; });
}
function tblWholeSig(b){
  var d = b && b.dun;
  return b ? JSON.stringify([b.grid, b.gn, b.map, d ? [d.fl, d.x, d.y] : 0]) : '';
}
/* Your half, whole or as its difference; true once it went. what: TBL.last's `b`. */
function tblSendHalf(whole){
  var txt = JSON.stringify(tblRedactedState()), b = JSON.parse(txt), was = TBL.last, sig = tblWholeSig(b), n = ++TBL.lastN, d, back = null;
  var msg = {t:'state', board:b, turn:TBL.turn || '', n:n}, small = false;
  if(!whole && b && was && was.b && was.sig === sig && tblAllRead()){
    d = tblDiff(was.b, b);
    if(d === undefined) d = {o:{}};
    try{ back = JSON.stringify(tblPatch(was.b, d, 0)); }catch(_){}
    small = back === txt && JSON.stringify(d).length < txt.length * .7;
  }
  if(small) msg = {t:'diff', n:n, b:was.n, d:d, turn:TBL.turn || ''};
  else TBL.since = 0;
  if(!tblSend(msg)){ TBL.last = null; return false; }
  TBL.last = {n:n, b:b, sig:sig, shown:small ? was.shown : {}};
  return true;
}
/* What you show, after a half: all of it after a whole one, after a difference only what they do not have yet. */
function tblShownNew(zone, msg){
  var L = TBL.last, s = msg ? JSON.stringify(msg) : '';
  if(!L) return true;
  if((L.shown[zone] || '') === s) return false;
  return true;
}
function tblShownSent(zone, msg){ if(TBL.last) TBL.last.shown[zone] = msg ? JSON.stringify(msg) : ''; }

/* ── Hearing ─────────────────────────────────────────────────────────────── */
/* A message as it came (tblHandle): a difference made a `state`, or null when it cannot be. */
function tblDiffIn(msg, id){
  if(msg.t === 'state'){
    if(typeof msg.n === 'number' && tblSideOf(id)){ TBL.reads[id] = true; TBL.halves[id] = {n:msg.n, b:msg.board, shown:{}}; }
    else delete TBL.halves[id];
    return msg;
  }
  if(msg.t !== 'diff') return msg;
  if(!tblSideOf(id)) return null;
  var h = TBL.halves[id], b = null;
  if(h && h.b && h.n === msg.b && typeof msg.n === 'number'){ try{ b = tblPatch(h.b, msg.d, 0); }catch(_){} }
  if(!b){
    /* once, until their whole half comes */
    if(!h || !h.ask || Date.now() - h.ask > 3000){
      TBL.halves[id] = {n:-1, b:null, shown:{}, ask:Date.now()};
      tblSend({t:'want', d:1, to:id});
    }
    return null;
  }
  h.n = msg.n; h.b = b;
  return {t:'state', board:b, turn:msg.turn, part:true};
}
/* The same message once checked, before and after the page has acted on it. */
function tblDiffHeard(clean, id){
  var h = TBL.halves[id];
  if(clean.t === 'want' && !clean.pic && !clean.dun && !clean.cards) TBL.reads[id] = clean.d > 0;
  else if(h && clean.t === 'shown') h.shown[clean.zone] = clean;
  else if(h && clean.t === 'unshown') delete h.shown[clean.zone];
}
/* What they show stays shown on a half made whole here: they do not send it again (tblSendState). */
function tblDiffAfter(id){
  var h = TBL.halves[id];
  if(h) Object.keys(h.shown).forEach(function(z){ TBL.onMsg(h.shown[z], id); });
}
/* Somebody came or went. A spectator tells a player who sat down that it reads differences; a player's own half says so. */
function tblDiffPeer(m){
  delete TBL.reads[m.id];
  delete TBL.halves[m.id];
  if(m.join && !m.watch && TBL.watch) tblSend({t:'want', d:2, to:m.id});
}
function tblDiffReset(){ TBL.reads = {}; TBL.halves = {}; TBL.last = null; }
