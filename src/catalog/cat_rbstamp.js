/* What the Dungeon Builder sets down whole (HANDOFF §103): a room copied, the rooms kept as stamps, and the dungeons that
   come ready made. Its window is cat_rbbuild.js, its drawing area cat_rbdraw.js. */

/* ── A room copied, and stamps ───────────────────────────────────────────── */
/* Both are a dungeon of one floor and one room, as the engine takes it out (edit.ts takeRoom). The copied one is there for
   any floor of any dungeon until the page is shut; a stamp is a record {k, n, doc, t} in this browser (cat_rbkeep.js). */
var DUNS = {clip:'', list:null, docs:{}, pics:{}, asked:{}};
var DUNS_MOST = 200, DUNS_CLIP = 'copied';
function dunSLoad(){
  if(DUNS.list) return;
  DUNS.list = [];
  rbKeepAll('stamp').then(function(l){
    DUNS.list = l.map(dunSClean).filter(Boolean).concat(DUNS.list).sort(dunSBy);
    if(DUNB && DUNB.tool === 'stamp') dunBUI();
  });
}
function dunSBy(a, b){ var x = a.n.toLowerCase(), y = b.n.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
/* From a file or the store: only what is read here. */
function dunSClean(r){
  var n = r && typeof r === 'object' ? tdMapName(r.n) : '';
  if(!n || typeof r.k !== 'string' || !/^stamp:[a-z0-9]{1,40}$/.test(r.k) || typeof r.doc !== 'string' || !r.doc || r.doc.length > 400000) return null;
  return {k:r.k, n:n, doc:r.doc, t:tgNum(r.t, 0, 1e15) || 0};
}
/* `id` is a record's key without its kind. */
function dunSFind(id){ return (DUNS.list || []).filter(function(r){ return r.k === 'stamp:' + id; })[0] || null; }
/* The one in hand, read once. */
function dunSDoc(){
  var k = DUNB.opt.stamp, txt = k === DUNS_CLIP ? DUNS.clip : (dunSFind(k) || {}).doc, id = txt ? dunHash(txt) : '';
  if(!txt) return null;
  if(!DUNS.docs[id]){ var d = dunRead(txt); DUNS.docs[id] = d && d.model.floors[0].rooms.length ? d : 0; }
  return DUNS.docs[id] || null;
}
function dunSTake(){
  var B = DUNB, s = B.sel, d = s && s.t === 'room' ? dunEngine().takeRoom(B.doc, B.fi, s.i) : null;
  return d ? dunEngine().pack(d) : '';
}
function dunSName(){
  var o = dunBThing();
  return (o && (o.title || dunEngine().roomName(o.type))) || (o && o.kind === 'corridor' ? 'Corridor' : 'Room');
}
function dunSCopy(){
  var t = dunSTake();
  if(!t){ dunBSay('Pick up a room with Move to copy it'); return false; }
  DUNS.clip = t;
  dunBSay('Copied ' + dunSName());
  return true;
}
/* Ctrl+V: the copied room follows the pointer until it is set down. */
function dunSPaste(){
  if(!DUNS.clip){ dunBSay('No room has been copied yet'); return false; }
  DUNB.opt.stamp = DUNS_CLIP;
  dunBPick('stamp');
  return true;
}
function dunSKeep(){
  var t = dunSTake(), raw, n;
  if(!t) return false;
  if((DUNS.list || []).length >= DUNS_MOST){ dunBSay('There are ' + DUNS_MOST + ' stamps already. Delete one first'); return false; }
  raw = prompt('Name this stamp', dunSName());
  if(raw == null) return false;
  n = tdMapName(raw);
  if(!n){ dunBSay('A stamp needs a name'); return false; }
  var r = {k:rbKeepId('stamp'), n:n, doc:t, t:Date.now()};
  DUNS.list = (DUNS.list || []).concat([r]).sort(dunSBy);
  rbKeepPut(r).then(function(ok){ if(!ok) rbKeepFull(); });
  dunBSay('Saved the stamp ' + n);
  dunBUI();
  return true;
}
function dunSAct(v, k){
  var r = dunSFind(k), raw;
  if(v === 'pick'){ DUNB.opt.stamp = k; dunBUI(); dunBFrameSoon(); return; }
  if(!r) return;
  if(v === 'name'){
    raw = prompt('Rename the stamp', r.n);
    raw = raw == null ? '' : tdMapName(raw);
    if(!raw || raw === r.n) return;
    r.n = raw; DUNS.list.sort(dunSBy);
    rbKeepPut(r).then(function(ok){ if(!ok) rbKeepFull(); });
  } else if(v === 'drop'){
    if(!confirm('Delete the stamp ' + r.n + '?\n\nThis cannot be undone. Rooms already made with it stay.')) return;
    DUNS.list = DUNS.list.filter(function(q){ return q !== r; });
    if(DUNB.opt.stamp === k) DUNB.opt.stamp = '';
    rbKeepDrop(r.k);
  }
  dunBUI(); dunBFrameSoon();
}
/* The Draw panel's part for Stamps (cat_rbdraw.js dunBDrawHTML). */
function dunSPanel(){
  var o = DUNB.opt, one = function(k, n, own){
    return "<div class='dunb-stamp" + (o.stamp === k ? ' on' : '') + "'><button type='button' class='dunb-stampb' data-b='stamp:pick:" + k + "' aria-pressed='" + (o.stamp === k) + "'><canvas data-stamp='" + k + "' width='116' height='78' aria-hidden='true'></canvas><span>" + e(n) + "</span></button>"
      + (own ? "<span class='dunb-stampx'><button type='button' data-b='stamp:name:" + k + "' title='Rename' aria-label='" + e('Rename the stamp ' + n) + "'>" + uiIco('pen') + "</button><button type='button' data-b='stamp:drop:" + k + "' title='Delete' aria-label='" + e('Delete the stamp ' + n) + "'>" + '&#10005;' + "</button></span>" : '') + "</div>";
  };
  var list = DUNS.list || [];
  return (DUNS.clip || list.length ? "<div class='dunb-stamps'>" + (DUNS.clip ? one(DUNS_CLIP, 'Copied room') : '') + list.map(function(r){ return one(r.k.slice(6), r.n, true); }).join('') + "</div>" : "<p class='dunb-p'>No stamps saved yet</p>")
    + (dunSDoc() ? "<div class='dunb-act'>" + dunBBtn('turn', 'Turn it', null, 'R') + dunBBtn('mirror', 'Mirror it', null, 'M') + "</div>" : '');
}
/* Their small pictures, each drawn once in the worker (cat_rbbuild.js dunBUI calls this after the panel is up). */
function dunSPics(host){
  host.querySelectorAll('canvas[data-stamp]').forEach(function(c){
    var k = c.getAttribute('data-stamp'), txt = k === DUNS_CLIP ? DUNS.clip : (dunSFind(k) || {}).doc, id = txt ? dunHash(txt) : '';
    if(!txt || c._of === id) return;
    if(DUNS.pics[id]){ dunSPut(c, DUNS.pics[id]); c._of = id; return; }
    if(DUNS.asked[id]) return;
    var d = dunRead(txt), b = d ? dunEngine().boundsOf(d, 1) : null;
    if(!b) return;
    DUNS.asked[id] = 1;
    dunAsk('sketch', [txt, 0, b, Math.max(3, Math.min(24, Math.floor(Math.min(232 / b.w, 156 / b.h))))], function(p){
      delete DUNS.asked[id];
      if(p) DUNS.pics[id] = p;
      if(p && DUNB) dunSPics(DUNB.el);
    });
  });
}
function dunSPut(c, pic){
  var x = c.getContext('2d'), k = Math.min(c.width / pic.width, c.height / pic.height), w = pic.width * k, h = pic.height * k;
  x.clearRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(pic, (c.width - w) / 2, (c.height - h) / 2, w, h);
}
/* Where the one in hand would go down, under the pointer. */
function dunSHover(p, fill, segs){
  var o = DUNB.opt, d = dunSDoc();
  if(!d) return;
  var cs = dunEngine().stampCells(d, p.x, p.y, o.stampTurn, o.stampFlip);
  fill(cs, '#e8c96a', .3);
  segs(dunBEdges(cs), '#e8c96a', 2);
}
function dunSDown(p){
  var B = DUNB, o = B.opt, d = dunSDoc(), r;
  if(!d){ dunBSay(DUNS.list && DUNS.list.length ? 'Pick a stamp first' : 'Pick up a room with Move, then Save as stamp'); return; }
  r = dunBDo({t:'stamp', stamp:dunRead(dunEngine().pack(d)), x:p.x, y:p.y, turn:o.stampTurn, flip:o.stampFlip});
  if(!r) return;
  /* a copied room goes down once and is in hand to be moved; a stamp may be set down again and again */
  if(o.stamp === DUNS_CLIP){ B.tool = 'move'; dunBPickAt(p.x, p.y, 'room'); }
  else B.sel = null;
  dunBUI(); dunBFrameSoon();
}

/* ── Ready made ──────────────────────────────────────────────────────────── */
/* Each is the code it is rolled from (make.ts codeOf). */
var DUNP_LIST = [
  ['Border Keep', '900100-2GY400-00ZFMJ'], ['Flooded Keep', '900600-1GYR00-01EWMJ'], ['Old Catacombs', 'D00100-2GYW00-0111KV'],
  ['Moss Cave', 'B00900-0GYG00-012K6W'], ['Lava Cave', 'B00208-0GYM00-01DR97'], ['Forest Road', 'C00100-0GYG00-01725N'],
  ['Tall Tower', 'E00100-4GY800-01A614'], ['Manor House', 'A00200-2GYT00-018MP2'], ['Temple', 'A00100-9GYP00-0145G0'],
  ['Roadside Tavern', '800100-A0Y200-015GRT'], ['Corner Shop', '900200-90YE00-01BR98'], ['Town House', 'F00200-10Y600-01GEZ6']];
var DUNP = {pics:{}, asked:{}, tables:[]};
function dunPOwn(){
  return tdMapsLoad().filter(function(m){ return m.preset && m.dun && m.dun.doc; }).sort(function(a, b){ return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
}
function dunPHTML(){
  var T = DUNP.tables.length && (tdTsDm() || rbSavesAlone()) ? DUNP.tables : [];
  var one = function(act, k, n){ return "<button type='button' class='dunb-stampb' data-b='" + act + "'><canvas data-preset='" + k + "' width='150' height='110' aria-hidden='true'></canvas><span>" + e(n) + "</span></button>"; }, own = dunPOwn();
  return "<div class='wh'><span class='wh-t'>Presets</span><button type='button' class='ed2-btn close-x nb nb-red nb-m wh-x' data-b='popshut'>Close &#10005;</button></div><div class='dunb-popin'>"
    + (own.length ? "<div class='dunb-h'>Your maps</div><div class='dunb-presets'>" + own.map(function(m){ var k = e(encodeURIComponent(m.name)); return one('opensaved:' + k, 'm:' + k, m.name); }).join('') + "</div>" : '')
    + (T.length ? "<div class='dunb-h'>Your tables</div><div class='dunb-presets'>" + T.map(function(r){ return one(r.k, 't:' + r.k, r.n); }).join('') + "</div>" : '')
    + (own.length || T.length ? "<div class='dunb-h'>Ready made</div>" : '')
    + "<div class='dunb-presets'>" + DUNP_LIST.map(function(q, i){ return one('preset:' + i, 'p:' + i, q[0]); }).join('') + "</div></div>";
}
function dunPOpen(){
  rbTables('table').then(function(l){
    if(!DUNB) return;
    DUNP.tables = l.filter(function(r){ return r.preset; }).sort(function(a, b){ return a.n.toLowerCase() < b.n.toLowerCase() ? -1 : 1; });
    dunBPop(null, dunPHTML(), 'dunb-mid dunb-wide');
    dunPPics();
  });
}
/* A saved table marked as a preset (cat_rbsaves.js): a table opened with it, the save left as it is. */
function dunPTable(kind, id){ rbTablePlay(DUNP.tables.filter(function(r){ return r.k === 'table:' + kind; })[0]); }
function dunPPics(){
  var pop = document.getElementById('dunBPop');
  if(!pop) return;
  pop.querySelectorAll('canvas[data-preset]').forEach(function(c){
    var k = c.getAttribute('data-preset');
    if(c._of) return;
    if(DUNP.pics[k]){ dunSPut(c, DUNP.pics[k]); c._of = 1; return; }
    if(k.charAt(0) === 'm'){
      /* once the worker has drawn it, dunListed (cat_rbsaves.js) asks again */
      var m = tdMapFind(decodeURIComponent(k.slice(2))), pic = m ? dunThumb(m) : null;
      if(pic){ dunSPut(c, pic); c._of = 1; }
      return;
    }
    if(k.charAt(0) === 't'){
      var tb = DUNP.tables.filter(function(q){ return q.k === k.slice(2); })[0], tm = tb ? rbTableMap(tb) : null, tp = tm ? dunThumb(tm) : null;
      if(tp){ dunSPut(c, tp); c._of = 1; } else if(tm && !tm.dun){ tdMapThumb(c, tm); }
      return;
    }
    if(DUNP.asked[k]) return;
    var r = dunEngine().readCode(DUNP_LIST[+k.slice(2)][1]);
    if(!r) return;
    DUNP.asked[k] = 1;
    dunAsk('preview', [r.asked, r.style, 300], function(p){ if(p) DUNP.pics[k] = p; dunPPics(); });
  });
}
function dunPUse(i){
  var q = DUNP_LIST[i], r = q ? dunEngine().readCode(q[1]) : null;
  if(!r) return;
  DUNB.named = true; DUNB.saved = '';
  DUNB.name = tdMapFind(q[0]) ? tdMapFreeName(q[0]) : q[0];
  dunBUseAsked(r);
}

/* ── Earlier versions ────────────────────────────────────────────────────── */
/* What the saved dungeon was before each change that was saved over it (cat_rbkeep.js rbVersOf). One brought back is a step
   in the Builder, so Undo goes back from it, and it is kept by saving. */
var DUNV = {list:[], pics:{}};
function dunVOpen(){
  var name = DUNB.saved;
  rbVersOf(name).then(function(l){
    if(!DUNB || DUNB.saved !== name) return;
    DUNV.list = l;
    var pop = dunBPop(null, "<div class='wh'><span class='wh-t'>Earlier Versions</span><button type='button' class='ed2-btn close-x nb nb-red nb-m wh-x' data-b='popshut'>Close &#10005;</button></div><div class='dunb-popin'>"
      + (l.length ? "<div class='dunb-presets'>" + l.map(function(r, i){ return "<button type='button' class='dunb-stampb' data-b='version:" + i + "'><canvas width='150' height='110' aria-hidden='true'></canvas><span>Until " + e(rbsWhen(r.t)) + "</span></button>"; }).join('') + "</div>"
                  : "<p class='dunb-p'>No earlier versions of " + e(name) + " yet</p>") + "</div>", 'dunb-mid dunb-wide');
    l.forEach(function(r, i){
      var d = dunRead(r.doc), b = d ? dunEngine().boundsOf(d, 1) : null, c = pop.querySelectorAll('canvas')[i], put = function(p){ if(p){ DUNV.pics[r.k] = p; dunSPut(c, p); } };
      if(DUNV.pics[r.k]) put(DUNV.pics[r.k]);
      else if(b) dunAsk('sketch', [r.doc, 0, b, Math.max(2, Math.min(16, Math.floor(300 / Math.max(b.w, b.h))))], put);
    });
  });
}
function dunVUse(i){
  var r = DUNV.list[i];
  if(!r || !dunRead(r.doc)) return;
  dunBPopShut();
  if(dunBTake(r.doc, DUNB.fi)) dunBSay('Back to the version from before ' + rbsWhen(r.t));
  dunBUI();
}
