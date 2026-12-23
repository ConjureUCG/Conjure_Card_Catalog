/* Saved tables, autosaves, packs and what it all takes up (HANDOFF §103.7): one window, Saves, opened from Save / Load.
   A table is saved and given back by cat_rbplay.js (tdTsSave, tdTsLoadText); here it is kept in this browser, as a
   record {k, n, at, who (the players' names), txt (the save, as its file is, without the maps and pictures)}: 'table:' for
   a save the DM made, 'auto:' for one made by itself. */
var RBS = {tab:'tables', all:null, th:{}, ask:0, pick:null, pack:null, store:null};
var RBS_TXT_MOST = 24000000, RBS_WHO = 8;
function rbsSay(w){ if(typeof toast === 'function') toast(w); }
function rbsPhone(){ return typeof catIsPhone === 'function' && catIsPhone(); }
/* On your own, where a saved table opens a table (rbTablePlay). */
function rbSavesAlone(){ return typeof REBIRTH !== 'undefined' && REBIRTH && !TD.watching && !tblAtTable() && !rbsPhone(); }
function rbsWhen(t){
  try{ return new Date(t).toLocaleString([], {day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'}); }
  catch(_){ return new Date(t).toString().slice(0, 21); }
}
function rbsSize(n){ return n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : n < 1073741824 ? (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB' : (n / 1073741824).toFixed(1) + ' GB'; }
function rbsCount(n, one){ return n + ' ' + one + (n === 1 ? '' : 's'); }

/* ── The records ─────────────────────────────────────────────────────────── */
/* From a file or the store: only what is read here. The save itself is read field by field when it is loaded. */
function rbTableClean(r){
  if(!r || typeof r !== 'object' || typeof r.k !== 'string' || !/^(table|auto):ts\d{1,15}$/.test(r.k) || typeof r.txt !== 'string' || !r.txt || r.txt.length > RBS_TXT_MOST) return null;
  var o = {k:r.k, n:tdMapName(r.n) || 'Table', at:tgNum(r.at, 0, 1e15) || 0, txt:r.txt,
           who:(Array.isArray(r.who) ? r.who : []).slice(0, RBS_WHO).map(function(w){ return tgStr(w, 40).trim(); }).filter(Boolean)};
  if(r.preset === true) o.preset = true;
  if(typeof r.room === 'string' && /^[A-Z2-9]{6}$/.test(r.room)) o.room = r.room;
  return o;
}
function rbTables(kind){
  return rbKeepAll(kind || 'table').then(function(l){ return l.map(rbTableClean).filter(Boolean).sort(function(a, b){ return b.at - a.at; }); });
}
function rbTableOf(d, missing){
  return {n:d.name, at:d.at, who:d.players.map(function(p){ return p.name; }).concat(missing || []).slice(0, RBS_WHO), txt:JSON.stringify(d)};
}
function rbTablePut(d, missing){
  var r = rbTableOf(d, missing);
  r.k = 'table:' + d.id;
  rbKeepPut(r).then(function(ok){ if(!ok) rbKeepFull(); rbsRefresh(); });
}
/* What a saved table shows of itself: its map, as a saved map's small picture is drawn (tdMapThumb). */
function rbTableMap(r){
  if(RBS.th[r.k + r.at]) return RBS.th[r.k + r.at];
  var o = null, b = null, idx = {};
  try{ o = JSON.parse(r.txt); }catch(_){}
  b = o && o.dm ? tgBoard(o.dm.board) : null;
  if(!b) return null;
  var m = tdMapClean({name:'table', grid:b.grid, dun:b.dun, gtoks:b.gtoks, gter:b.gter, gedge:b.gedge, gfog:b.gfog, gdoor:b.gdoor, cards:[], toks:[]}) || {cards:[]};
  ((b.zones && b.zones.field) || []).forEach(function(it){ if(!it.connectedTo && it.x != null) (m.cards = m.cards || []).push({x:it.x, y:it.y, down:!!it.down}); });
  RBS.th[r.k + r.at] = m;
  return m;
}

/* ── Saved by itself ─────────────────────────────────────────────────────── */
/* The DM's app, while the table is open and something has happened at it: once a minute, over its own last copy, and every
   ten minutes a new one, the newest three kept. The page closed or lost, the next visit offers it (rbOffer). */
var RBAUTO = {every:60000, roll:600000, keep:3, tick:15000, k:'', from:0, room:'', at:0, mark:'', last:{}};
var RBAUTO_NO = 'conjure_rb_auto_no', RBAUTO_LIVE = 'conjure_rb_auto_live', RBAUTO_DAYS = 14;
function rbAutoMark(){
  var d = tdSerialize();
  return (TBL.moves || 0) + '|' + (d ? dunHash(JSON.stringify(d)) : '');
}
function rbAutoTick(){
  if(!tdTsDm()){ if(RBAUTO.live) rbAutoLive(false); return; }
  rbAutoLive(true);
  if(Date.now() - RBAUTO.at < RBAUTO.every || TSAVE.got) return;
  var m = rbAutoMark();
  if(m === RBAUTO.mark) return;
  RBAUTO.at = Date.now(); RBAUTO.mark = m;
  tdTsSave(true);
}
function rbAutoLive(on){
  RBAUTO.live = on;
  try{ if(on) localStorage.setItem(RBAUTO_LIVE, String(Date.now())); else localStorage.removeItem(RBAUTO_LIVE); }catch(_){}
}
function rbAutoPut(d, missing){
  var now = d.at;
  if(RBAUTO.room !== TBL.room){ RBAUTO.room = TBL.room; RBAUTO.k = ''; RBAUTO.last = {}; }
  /* a player who did not answer this time is kept as they last did */
  (missing || []).forEach(function(n){ if(RBAUTO.last[n]) d.players.push({name:n, board:RBAUTO.last[n]}); });
  d.players.forEach(function(p){ RBAUTO.last[p.name] = p.board; });
  if(!RBAUTO.k || now - RBAUTO.from > RBAUTO.roll){ RBAUTO.k = 'auto:' + d.id; RBAUTO.from = now; }
  var r = rbTableOf(d, (missing || []).filter(function(n){ return !RBAUTO.last[n]; }));
  r.k = RBAUTO.k; r.room = TBL.room;
  rbKeepPut(r).then(function(ok){
    if(!ok) return;
    rbTables('auto').then(function(l){
      var old = l.slice(RBAUTO.keep).map(function(q){ return q.k; });
      if(old.length) rbKeepDrop(old);
      rbsRefresh();
    });
  });
  return true;
}
/* No offer of anything saved by then: left on purpose, or the offer closed. */
function rbOfferNo(t){ try{ localStorage.setItem(RBAUTO_NO, String(t)); }catch(_){} }
function rbAutoLeft(){
  if(!RBAUTO.live && !tdTsDm()) return;
  rbAutoLive(false);
  rbOfferNo(Date.now());
}
window.rbAutoLeft = rbAutoLeft;
function rbOffer(){
  if(!rbSavesAlone() || document.getElementById('rbOffer')) return;
  var no = 0, live = 0;
  try{ no = +localStorage.getItem(RBAUTO_NO) || 0; live = +localStorage.getItem(RBAUTO_LIVE) || 0; }catch(_){}
  /* another window of this browser has it open, or it was lost moments ago: looked at again when that is known */
  var wait = live + RBAUTO.tick * 3 - Date.now();
  if(live && wait > 0){ setTimeout(rbOffer, wait + 500); return; }
  rbTables('auto').then(function(l){
    var r = l[0];
    if(!r || r.at <= no || Date.now() - r.at > RBAUTO_DAYS * 864e5 || !rbSavesAlone() || document.getElementById('rbOffer')) return;
    var el = document.createElement('div');
    el.id = 'rbOffer'; el.className = 'tbl-dlg rbs-offer';
    el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Resume the last table?');
    el.innerHTML = "<div class='rbs-offert'><b>Resume the last table?</b><small>" + e([r.n, rbsWhen(r.at)].concat(r.who.length ? [r.who.join(', ')] : []).join(' \u00b7 ')) + "</small></div>"
      + "<button type='button' class='nb nb-green nb-m'>Resume</button><button type='button' class='ed2-btn close-x nb nb-red nb-m'>Close &#10005;</button>";
    var bs = el.querySelectorAll('button');
    bs[0].addEventListener('click', function(){ el.remove(); rbTablePlay(r, true); });
    bs[1].addEventListener('click', function(){ el.remove(); rbOfferNo(r.at); });
    document.body.appendChild(el);
  });
}

/* ── A saved table opened ────────────────────────────────────────────────── */
/* At a table, by its DM: loaded there. On your own: a table is opened with it, private, its code in the top row, and each
   player gets their board as they sit (tdTsSeated). `back`: at the table it was saved from, whose code still stands. */
function rbTablePlay(r, back){
  if(!r) return false;
  if(tdTsDm()){
    if(!confirm('Load the table ' + r.n + '?\n\nEvery board at this table is replaced with the one in the save.')) return false;
    rbSavesClose();
    return tdTsLoadText(r.txt);
  }
  if(!rbSavesAlone()){ rbsSay('Only the DM can load a table'); return false; }
  if(!TBL.url) tblLoadUrl();
  var bad = tblRelayProblem(TBL.url), o = null;
  if(bad){ rbsSay(bad); return false; }
  try{ o = JSON.parse(r.txt); }catch(_){}
  if(!o || !o.dm){ rbsSay('That save could not be read'); return false; }
  rbSavesClose();
  if(DUNB) dunBuildClose();
  var off = document.getElementById('rbOffer');
  if(off) off.remove();
  /* what is laid out on the Encounter page is saved as it is when a map is switched */
  if(tdMapsHere()) tdMapKeep();
  try{ if(_gameMode !== 'character') setGameMode('character'); }catch(_){}
  try{ showTab('testdeck'); }catch(_){}
  TBL.watch = false; TBL.hostMeta = null; TBL.want = tboSeatsMost();
  TBO.deckPick = ''; TBO.ready = false;
  var room = (back && r.room) ? r.room : tblCode();
  TSAVE.open = {txt:r.txt, room:room, at:r.at, back:!!(back && r.room)};
  return tblJoin(room, TBL.name || tgStr(o.dm.name, 40).trim() || 'DM');
}

/* ── The window ──────────────────────────────────────────────────────────── */
var RBS_TABS = [['tables', 'Tables'], ['packs', 'Packs'], ['storage', 'Storage']];
function rbSavesOpen(tab){
  var ov = document.getElementById('rbSaves');
  if(!ov){
    ov = document.createElement('div');
    ov.id = 'rbSaves'; ov.className = 'td-ov tbl-ov';
    ov.innerHTML = "<div class='ed2-modal tbl-dlg rbs-dlg' role='dialog' aria-modal='true' aria-label='Saves'>"
      + "<div class='ed2-modal-head tbl-head wh'><span class='wh-t'>Saves</span><button type='button' class='ed2-btn close-x nb nb-red nb-m wh-x' data-s='close'>Close &#10005;</button></div>"
      + "<div class='rbs-tabs' role='tablist'></div><div class='rbs-body'></div></div>";
    ov.addEventListener('click', function(ev){ if(ev.target === ov) rbSavesClose(); else rbsClick(ev); });
    ov.addEventListener('input', function(ev){ if(ev.target.getAttribute('data-si') === 'pack' && RBS.pick) RBS.pick.name = ev.target.value; });
    document.body.appendChild(ov);
    tboHoldKeys(ov, rbSavesClose);
  }
  RBS.pick = null; RBS.pack = null;
  rbsTab(typeof tab === 'string' ? tab : 'tables');
  return true;
}
window.rbSavesOpen = rbSavesOpen;
function rbSavesClose(){
  var ov = document.getElementById('rbSaves');
  if(!ov) return;
  tboLetKeys(ov);
  ov.remove();
  RBS.pick = RBS.pack = RBS.store = null; RBS.th = {};
}
window.rbSavesClose = rbSavesClose;
function rbsTab(t){
  RBS.tab = t;
  RBS.store = null;
  rbsRefresh();
}
/* The lists read again, and the window drawn. */
function rbsRefresh(){
  if(!document.getElementById('rbSaves')) return;
  var n = ++RBS.ask;
  Promise.all([rbTables('table'), rbTables('auto')]).then(function(l){
    if(n !== RBS.ask) return;
    RBS.all = {table:l[0], auto:l[1]};
    rbsDraw();
    if(RBS.tab === 'storage' && !RBS.store) rbStoreLook();
  });
}
function rbsDraw(){
  var ov = document.getElementById('rbSaves');
  if(!ov || !RBS.all) return;
  ov.querySelector('.rbs-tabs').innerHTML = RBS_TABS.map(function(t){
    return "<button type='button' role='tab' class='rbs-tab' data-s='tab:" + t[0] + "' aria-selected='" + (RBS.tab === t[0]) + "'>" + t[1] + "</button>";
  }).join('');
  var body = ov.querySelector('.rbs-body'), top = body.scrollTop;
  body.innerHTML = RBS.tab === 'packs' ? (RBS.pack ? rbPackInHTML() : rbPackHTML()) : RBS.tab === 'storage' ? rbStoreHTML() : rbTablesHTML();
  body.scrollTop = top;
  rbsThumbs();
}
function rbsBtn(act, words, cls, tip, off){
  return "<button type='button' class='nb nb-s " + (cls || 'nb-plain') + "' data-s='" + act + "'" + (tip ? " title='" + e(tip) + "'" : '') + (off ? ' disabled' : '') + ">" + words + "</button>";
}
function rbsIco(act, ico, words, on){
  return "<button type='button' class='td-mapact" + (on ? ' on' : '') + "' data-s='" + act + "' title='" + e(words) + "' aria-label='" + e(words) + "'" + (on === undefined ? '' : " aria-pressed='" + !!on + "'") + ">" + uiIco(ico) + "</button>";
}
/* A saved table's picture and words, as each list here shows it. */
function rbsWords(r, more){
  return "<span class='td-mapname'>" + e(r.n) + "<small>" + e(rbsWhen(r.at) + (r.who.length ? ' \u00b7 ' + r.who.join(', ') : '')) + (more || '') + "</small></span>";
}
function rbTablesHTML(){
  var A = RBS.all, dm = tdTsDm(), may = dm || rbSavesAlone();
  var row = function(r, auto){
    var k = r.k;
    return "<div class='rbs-row'><canvas class='td-mapthumb' data-table='" + k + "' aria-hidden='true'></canvas>" + rbsWords(r)
      + rbsBtn('load:' + k, dm ? 'Load' : 'Play', 'nb-green', dm ? 'Load it at this table' : 'Open a table with it', !may)
      + (auto ? rbsIco('keep:' + k, 'save', 'Keep it with your saved tables')
              : rbsIco('name:' + k, 'pen', 'Rename') + rbsIco('star:' + k, 'star', r.preset ? 'A preset' : 'Mark as preset', !!r.preset) + rbsIco('copy:' + k, 'copy', 'Duplicate'))
      + rbsIco('file:' + k, 'download', 'Save to a file')
      + "<button type='button' class='td-mapdel' data-s='drop:" + k + "' title='Delete' aria-label='" + e('Delete the table ' + r.n) + "'>&#10005;</button></div>";
  };
  return "<div class='rbs-act'>" + (dm ? rbsBtn('save', 'Save this table', 'nb-green nb-m') : '') + rbsBtn('open', 'Load from a file&hellip;', 'nb-plain nb-m') + "</div>"
    + "<div class='rbs-h'>Your tables</div>" + (A.table.length ? A.table.map(function(r){ return row(r); }).join('') : "<p class='rbs-none'>No tables saved yet</p>")
    + (A.auto.length ? "<div class='rbs-h'>Autosaves</div>" + A.auto.map(function(r){ return row(r, true); }).join('') : '');
}
function rbsFind(k){
  var A = RBS.all || {table:[], auto:[]};
  return A.table.concat(A.auto).filter(function(r){ return r.k === k; })[0] || null;
}
function rbsThumbs(){
  var ov = document.getElementById('rbSaves');
  if(!ov) return;
  ov.querySelectorAll('canvas[data-table]').forEach(function(c){
    var k = c.getAttribute('data-table'), r = rbsFind(k) || (RBS.pack && RBS.pack.tables.filter(function(q){ return q.k === k; })[0]), m = r ? rbTableMap(r) : null;
    if(m) tdMapThumb(c, m);
  });
  ov.querySelectorAll('canvas[data-packmap]').forEach(function(c){
    var n = decodeURIComponent(c.getAttribute('data-packmap')), m = RBS.pack ? RBS.pack.maps.filter(function(q){ return q.name === n; })[0] : tdMapFind(n);
    if(m) tdMapThumb(c, m);
  });
}
/* A picture drawn in the worker has come (dunThumb, tdMapThumbPic): wherever small ones are shown. */
function dunListed(){
  rbsThumbs();
  if(DUNB && document.getElementById('dunBPop')) dunPPics();
}
function rbsClick(ev){
  var t = ev.target.closest ? ev.target.closest('[data-s]') : null;
  if(!t) return;
  var p = t.getAttribute('data-s').split(':'), a = p[0], k = p.slice(1).join(':'), r = rbsFind(k), raw;
  if(a === 'close') rbSavesClose();
  else if(a === 'tab'){ RBS.pack = null; rbsTab(k); }
  else if(a === 'save'){ if(tdTsSave()) rbsSay('Saving the table'); }
  else if(a === 'open') rbsPickFile(rbTableFile);
  else if(a === 'load') rbTablePlay(r, r && !!r.room);
  else if(a === 'name' && r){
    raw = prompt('Rename the table', r.n); raw = raw == null ? '' : tdMapName(raw);
    if(raw && raw !== r.n){ r.n = raw; rbsPut(r); }
  }
  else if(a === 'star' && r){ if(r.preset) delete r.preset; else r.preset = true; rbsSay(r.n + (r.preset ? ' is a preset now' : ' is no longer a preset')); rbsPut(r); }
  else if((a === 'copy' || a === 'keep') && r) rbTableCopy(r, a === 'keep');
  else if(a === 'file' && r) rbTableToFile(r);
  else if(a === 'drop' && r){
    if(confirm('Delete the ' + (/^auto/.test(k) ? 'autosave' : 'table') + ' ' + r.n + ' of ' + rbsWhen(r.at) + '?\n\nThis cannot be undone.')) rbKeepDrop(k).then(rbsRefresh);
  }
  else rbPackClick(a, k);
}
function rbsPut(r){ rbKeepPut(r).then(function(ok){ if(!ok) rbKeepFull(); rbsRefresh(); }); }
/* The save's own id goes into its text too: a player's app keeps its board under it (tdTsKeep). */
function rbTableCopy(r, plain){
  var o = JSON.parse(r.txt), id = 'ts' + Date.now(), n = {k:'table:' + id, n:plain ? r.n : (r.n.slice(0, 50) + ' (copy)'), at:r.at, who:r.who};
  if(!plain) o.name = n.n;
  o.id = plain ? o.id : id;
  n.txt = JSON.stringify(o);
  rbsSay(plain ? 'Kept ' + r.n + ' with your saved tables' : 'Copied ' + r.n);
  rbsPut(n);
}
function rbTableToFile(r){
  var o = JSON.parse(r.txt), maps = tdMapsForBackup();
  o.name = r.n;
  if(maps) o.maps = maps;
  tdGfPicsOf(((maps && maps.maps) || []).concat([rbTableMap(r) || {}]), function(pics){
    if(Object.keys(pics).length) o.pics = pics;
    tdSaveAs(JSON.stringify(o), 'conjure-table-' + tdStamp() + '.json', 'application/json');
  });
}
function rbsPickFile(then){
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.addEventListener('change', function(){
    var f = inp.files && inp.files[0], rd = new FileReader();
    if(!f) return;
    rd.onload = function(){ then(String(rd.result || '')); };
    rd.readAsText(f);
  });
  inp.click();
}
/* A table's file: loaded at a table by its DM, as it always was, and put with your saved tables on your own. */
function rbTableFile(text){
  if(tdTsDm()){ if(tdTsLoadText(text)) rbSavesClose(); return; }
  var g = rbPackRead(text);
  if(!g || !g.tables.length){ rbsSay('That file is not a saved table'); return; }
  if(g.kind !== 'conjure-table'){ RBS.tab = 'packs'; RBS.pack = g; rbsRefresh(); return; }
  if(rbsFind(g.tables[0].k)){ rbsSay(g.tables[0].n + ' is already saved here'); return; }
  tdGfPicsIn(g.pics);
  rbsSay('Saved ' + g.tables[0].n + ' with your tables');
  rbsPut(g.tables[0]);
}

/* ── Packs ───────────────────────────────────────────────────────────────── */
/* {kind:'conjure-pack', v:1, name, maps, tables, pics}: maps as they are kept, tables as records with the save as an object. */
var RBPACK_MOST = 500;
function rbPackPicks(){
  if(!RBS.pick) RBS.pick = {name:'', m:{}, t:{}};
  return RBS.pick;
}
function rbsPickRow(act, id, on, canvas, words, tag, off){
  return "<button type='button' class='rbs-row rbs-pick' data-s='" + act + ":" + id + "' aria-pressed='" + !!on + "'" + (off ? ' disabled' : '') + "><span class='rbs-tick' aria-hidden='true'></span>" + canvas + words + (tag || '') + "</button>";
}
function rbsMapWords(m){ return "<span class='td-mapname'>" + e(m.name) + "<small>" + (m.dun ? dunMapWords(m) : rbsCount((m.cards || []).length, 'card')) + "</small></span>"; }
function rbsByName(a, b){ return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; }
function rbPackHTML(){
  var P = rbPackPicks(), maps = tdMapsLoad().sort(rbsByName), ts = RBS.all.table, n = maps.filter(function(m){ return P.m[m.name]; }).length + ts.filter(function(r){ return P.t[r.k]; }).length;
  return "<div class='rbs-act'><input type='text' class='rbs-in' data-si='pack' maxlength='60' placeholder='Name the pack' aria-label='Name the pack' value='" + e(P.name) + "'>"
    + rbsBtn('packsave', n ? 'Save ' + rbsCount(n, 'item') + ' to a file' : 'Save to a file', 'nb-green nb-m', '', !n) + rbsBtn('packopen', 'Load a pack&hellip;', 'nb-plain nb-m') + "</div>"
    + "<div class='rbs-h'>Maps" + (maps.length ? rbsBtn('packall:m', 'All') : '') + "</div>" + (maps.length ? maps.map(function(m){ var k = e(encodeURIComponent(m.name));
        return rbsPickRow('pm', k, P.m[m.name], "<canvas class='td-mapthumb' data-packmap='" + k + "' aria-hidden='true'></canvas>", rbsMapWords(m)); }).join('') : "<p class='rbs-none'>No maps saved yet</p>")
    + "<div class='rbs-h'>Tables" + (ts.length ? rbsBtn('packall:t', 'All') : '') + "</div>" + (ts.length ? ts.map(function(r){
        return rbsPickRow('pt', r.k, P.t[r.k], "<canvas class='td-mapthumb' data-table='" + r.k + "' aria-hidden='true'></canvas>", rbsWords(r)); }).join('') : "<p class='rbs-none'>No tables saved yet</p>");
}
function rbPackSave(){
  var P = rbPackPicks(), maps = tdMapsLoad().filter(function(m){ return P.m[m.name]; }), ts = RBS.all.table.filter(function(r){ return P.t[r.k]; });
  if(!maps.length && !ts.length) return;
  tdGfPicsOf(maps.concat(ts.map(function(r){ return rbTableMap(r) || {}; })), function(pics){
    var name = tdMapName(P.name), d = {kind:'conjure-pack', v:1, name:name, maps:maps, tables:ts.map(function(r){
      var o = {k:r.k, n:r.n, at:r.at, who:r.who, save:JSON.parse(r.txt)}; if(r.preset) o.preset = true; return o; })};
    if(Object.keys(pics).length) d.pics = pics;
    tdSaveAs(JSON.stringify(d), 'conjure-pack-' + ((name || '').replace(/[^\w \-]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || tdStamp()) + '.json', 'application/json');
    rbsSay('Saved a pack of ' + rbsCount(maps.length + ts.length, 'item'));
  });
}
/* A pack, or a file of maps, of one table or of one dungeon: what is in it, each new here, the same, or in the place of yours. */
function rbPackRead(text){
  var d = null, g;
  try{ d = JSON.parse(text); }catch(_){}
  if(!d || typeof d !== 'object') return null;
  g = {kind:String(d.kind || ''), name:tdMapName(d.name), maps:[], tables:[], pics:d.pics, off:{}};
  if(d.kind === 'conjure-table'){
    var players = Array.isArray(d.players) ? d.players : [], save = {};
    Object.keys(d).forEach(function(k){ if(k !== 'maps' && k !== 'pics') save[k] = d[k]; });
    g.tables = [{k:'table:' + d.id, n:d.name, at:d.at, who:players.map(function(p){ return p && p.name; }), txt:JSON.stringify(save)}];
  } else {
    g.maps = tdMapsTidy((Array.isArray(d.maps) ? d.maps : []).slice(0, RBPACK_MOST)).sort(rbsByName);
    if(d.kind === 'conjure-pack' && Array.isArray(d.tables)) g.tables = d.tables.slice(0, RBPACK_MOST).map(function(t){
      return t && t.save && typeof t.save === 'object' ? {k:t.k, n:t.n, at:t.at, who:t.who, preset:t.preset, txt:JSON.stringify(t.save)} : null; });
  }
  /* what is no save for a DM is not offered */
  g.tables = g.tables.map(rbTableClean).filter(function(r){
    if(!r || !/^table:/.test(r.k)) return false;
    var o = JSON.parse(r.txt), b = o.kind === 'conjure-table' && tgObj(o.dm) ? tgBoard(o.dm.board) : null;
    return !!b && tdRbIsDm(b);
  });
  return g;
}
function rbPackState(g, m, r){
  var here = m ? tdMapFind(m.name) : rbsFind(r.k), same = here && (m ? JSON.stringify(tdMapClean(here)) === JSON.stringify(m) : here.txt === r.txt && here.n === r.n);
  return !here ? 'new' : same ? 'same' : 'over';
}
var RBPACK_TAGS = {new:['New', 'rbs-new'], same:['The same as yours', ''], over:['Replaces yours', 'rbs-over']};
function rbPackTag(s){ return "<span class='rbs-tag " + RBPACK_TAGS[s][1] + "'>" + RBPACK_TAGS[s][0] + "</span>"; }
/* Each thing in it that is ticked, to put in. */
function rbPackTake(g){
  return {maps:g.maps.filter(function(m){ return !g.off['m:' + m.name] && rbPackState(g, m) !== 'same'; }), tables:g.tables.filter(function(r){ return !g.off['t:' + r.k] && rbPackState(g, null, r) !== 'same'; })};
}
function rbPackInHTML(){
  var g = RBS.pack, t = rbPackTake(g), n = t.maps.length + t.tables.length, over = t.maps.filter(function(m){ return rbPackState(g, m) === 'over'; }).length + t.tables.filter(function(r){ return rbPackState(g, null, r) === 'over'; }).length;
  return "<div class='rbs-act'><b class='rbs-pn'>" + e(g.name || 'Pack') + "</b>" + rbsBtn('packin', n ? 'Load ' + rbsCount(n, 'item') : 'Load', 'nb-green nb-m', '', !n) + rbsBtn('packback', 'Back', 'nb-plain nb-m')
      + (over ? "<span class='rbs-warn'>" + uiIco('warn') + ' ' + over + ' of yours will be replaced' + "</span>" : '') + "</div>"
    + (g.maps.length ? "<div class='rbs-h'>Maps</div>" + g.maps.map(function(m){ var k = e(encodeURIComponent(m.name)), s = rbPackState(g, m);
        return rbsPickRow('im', k, s !== 'same' && !g.off['m:' + m.name], "<canvas class='td-mapthumb' data-packmap='" + k + "' aria-hidden='true'></canvas>", rbsMapWords(m), rbPackTag(s), s === 'same'); }).join('') : '')
    + (g.tables.length ? "<div class='rbs-h'>Tables</div>" + g.tables.map(function(r){ var s = rbPackState(g, null, r);
        return rbsPickRow('it', r.k, s !== 'same' && !g.off['t:' + r.k], "<canvas class='td-mapthumb' data-table='" + r.k + "' aria-hidden='true'></canvas>", rbsWords(r), rbPackTag(s), s === 'same'); }).join('') : '');
}
function rbPackIn(){
  var g = RBS.pack, t = rbPackTake(g), names = Object.create(null), n = t.maps.length + t.tables.length;
  if(!n) return;
  t.maps.forEach(function(m){ names[m.name.toLowerCase()] = 1; rbVerPut(tdMapFind(m.name), m); });
  if(t.maps.length && !tdMapsWrite(tdMapsLoad().filter(function(x){ return !names[x.name.toLowerCase()]; }).concat(t.maps))) return;
  tdGfPicsIn(g.pics);
  Promise.all(t.tables.map(rbKeepPut)).then(function(l){
    if(l.some(function(ok){ return !ok; })) rbKeepFull(); else rbsSay('Loaded ' + rbsCount(n, 'item'));
    RBS.pack = null;
    rbsRefresh();
    if(TD.board) tdRenderBar();
  });
}
function rbPackClick(a, k){
  var P = RBS.pick, g = RBS.pack;
  if(a === 'pm'){ k = decodeURIComponent(k); P.m[k] = !P.m[k]; }
  else if(a === 'pt') P.t[k] = !P.t[k];
  else if(a === 'packall'){
    var ids = k === 'm' ? tdMapsLoad().map(function(m){ return m.name; }) : RBS.all.table.map(function(r){ return r.k; }), all = ids.every(function(i){ return P[k][i]; });
    ids.forEach(function(i){ P[k][i] = !all; });
  }
  else if(a === 'packsave'){ rbPackSave(); return; }
  else if(a === 'packopen'){
    rbsPickFile(function(text){
      var q = rbPackRead(text);
      if(!q || !(q.maps.length + q.tables.length)){ rbsSay('That file has no maps or tables in it'); return; }
      RBS.pack = q; RBS.tab = 'packs';
      rbsRefresh();
    });
    return;
  }
  else if(a === 'packin'){ rbPackIn(); return; }
  else if(a === 'packback') RBS.pack = null;
  else if(a === 'im'){ k = 'm:' + decodeURIComponent(k); g.off[k] = !g.off[k]; }
  else if(a === 'it'){ k = 't:' + k; g.off[k] = !g.off[k]; }
  else if(a === 'cleanpics'){ rbStoreClean(); return; }
  else return;
  rbsDraw();
}

/* ── What it takes up ────────────────────────────────────────────────────── */
/* Every picture in the store with its size, and the ones nothing names: a picture's name is looked for in all that is
   kept in this browser, in the boards on the table and in the game on the Resume button, so anything still using one,
   however old, holds on to it. */
function rbStorePics(){
  return tdGfDb().then(function(db){
    if(!db) return [];
    return new Promise(function(res){
      try{
        var out = [], rq = db.transaction(TD_GF_STORE, 'readonly').objectStore(TD_GF_STORE).openCursor();
        rq.onsuccess = function(){ var c = rq.result; if(!c){ res(out); return; } out.push({id:String(c.value.id), n:String(c.value.data || '').length}); c.continue(); };
        rq.onerror = function(){ res([]); };
      }catch(_){ res([]); }
    });
  });
}
function rbStoreUsed(texts){
  var used = Object.create(null), add = function(s){ (String(s || '').match(/p[0-9a-f]{8,24}/g) || []).forEach(function(id){ used[id] = 1; }); };
  texts.forEach(add);
  try{ for(var i = 0; i < localStorage.length; i++) add(localStorage.getItem(localStorage.key(i))); }catch(_){}
  [TD.board].concat(tdFoeSides().map(tdFoeOf)).forEach(function(b){ if(b && b.grid) add(JSON.stringify(b.grid)); });
  (TD.log || []).forEach(function(a){ if(a && a.grid) add(JSON.stringify(a.grid)); });
  return used;
}
function rbStoreRead(){
  return tdMapsBoot().then(function(){ return Promise.all([rbStorePics(), rbKeepAll('table'), rbKeepAll('auto'), rbKeepAll('ver'), rbKeepAll('stamp'),
    navigator.storage && navigator.storage.estimate ? navigator.storage.estimate().catch(function(){ return null; }) : null]); }).then(function(l){
    var size = function(a){ return a.reduce(function(n, r){ return n + JSON.stringify(r).length; }, 0); }, maps = tdMapsLoad();
    var used = rbStoreUsed([JSON.stringify(maps)].concat([1, 2, 3, 4].map(function(i){ return JSON.stringify(l[i]); })));
    var free = l[0].filter(function(p){ return !used[p.id]; }), sum = function(a){ return a.reduce(function(n, p){ return n + p.n; }, 0); };
    return {rows:[['Maps', maps.length, size(maps)], ['Map pictures', l[0].length, sum(l[0])], ['Tables', l[1].length, size(l[1])], ['Autosaves', l[2].length, size(l[2])], ['Earlier versions of dungeons', l[3].length, size(l[3])], ['Stamps', l[4].length, size(l[4])]],
            free:free, freeN:sum(free), est:l[5]};
  });
}
function rbStoreLook(){
  rbStoreRead().then(function(s){ RBS.store = s; if(RBS.tab === 'storage') rbsDraw(); });
}
function rbStoreHTML(){
  var S = RBS.store;
  if(!S) return "<p class='rbs-none'>Adding it up&hellip;</p>";
  var all = S.rows.reduce(function(n, r){ return n + r[2]; }, 0), top = S.rows.reduce(function(n, r){ return Math.max(n, r[2]); }, 1), q = S.est && S.est.quota, u = S.est && S.est.usage;
  return "<div class='rbs-h'>Your maps and tables<b>" + rbsSize(all) + "</b></div>"
    + S.rows.map(function(r){ return "<div class='rbs-store'><span>" + r[0] + "</span><i>" + r[1] + "</i><span class='rbs-bar'><span style='width:" + (r[2] / top * 100).toFixed(1) + "%'></span></span><b>" + rbsSize(r[2]) + "</b></div>"; }).join('')
    + (q ? "<div class='rbs-h'>All of Conjure in this browser<b>" + rbsSize(u || 0) + ' of ' + rbsSize(q) + "</b></div><div class='rbs-bar rbs-all' role='meter' aria-label='Storage used' aria-valuemin='0' aria-valuemax='100' aria-valuenow='" + Math.round((u || 0) / q * 100) + "'><span style='width:" + Math.max(.5, (u || 0) / q * 100).toFixed(1) + "%'></span></div>" : '')
    + "<div class='rbs-h'>Pictures no saved map or table uses<b>" + (S.free.length ? rbsCount(S.free.length, 'picture') + ', ' + rbsSize(S.freeN) : 'None') + "</b></div>"
    + (S.free.length ? "<div class='rbs-act'>" + rbsBtn('cleanpics', 'Delete ' + (S.free.length === 1 ? 'it' : 'them'), 'nb-red nb-m') + "</div>" : '');
}
/* Asked, then looked up again: one put to use since the window was drawn stays. */
function rbStoreClean(){
  var S = RBS.store;
  if(!S || !S.free.length || !confirm('Delete ' + rbsCount(S.free.length, 'picture') + ' (' + rbsSize(S.freeN) + ')?\n\nNo saved map, table or game in this browser uses ' + (S.free.length === 1 ? 'it' : 'them') + '. This cannot be undone.')) return;
  rbStoreRead().then(function(now){
    var ids = now.free.map(function(p){ return p.id; });
    return tdGfDb().then(function(db){
      return new Promise(function(res){
        var tx = db.transaction(TD_GF_STORE, 'readwrite'), st = tx.objectStore(TD_GF_STORE);
        ids.forEach(function(id){ st.delete(id); });
        tx.oncomplete = function(){ res(ids.length); };
        tx.onerror = tx.onabort = function(){ res(0); };
      });
    });
  }).then(function(n){ rbsSay(n ? 'Deleted ' + rbsCount(n, 'picture') : 'Nothing was deleted'); rbsTab('storage'); });
}

/* ── The site's own backup (ed2_tools.js) ────────────────────────────────── */
/* The saved tables, the stamps and the earlier versions; autosaves are left out. A restore adds, as the maps' does. */
function rbKeepForBackup(){
  return Promise.all([rbKeepAll('table'), rbKeepAll('stamp'), rbKeepAll('ver')]).then(function(l){ return [].concat(l[0], l[1], l[2]); });
}
window.rbKeepForBackup = rbKeepForBackup;
function rbKeepRestore(list){
  var ok = (Array.isArray(list) ? list.slice(0, 5000) : []).map(function(r){
    if(!r || typeof r !== 'object') return null;
    if(/^table:/.test(r.k)) return rbTableClean(r);
    if(/^stamp:/.test(r.k)) return dunSClean(r);
    return /^ver:[a-z0-9]{1,40}$/.test(r.k) && typeof r.m === 'string' && typeof r.doc === 'string' && r.doc.length < 400000 ? {k:r.k, m:tdMapName(r.m).toLowerCase(), doc:r.doc, t:tgNum(r.t, 0, 1e15) || 0} : null;
  }).filter(Boolean);
  return Promise.all(ok.map(rbKeepPut)).then(function(){ DUNS.list = null; return ok.length; });
}
window.rbKeepRestore = rbKeepRestore;
/* The pictures under the saved tables, beside the maps' own. */
function rbKeepPics(){
  return rbTables('table').then(function(l){ return l.map(rbTableMap).filter(function(m){ return m && m.grid && m.grid.pic; }); });
}
window.rbKeepPics = rbKeepPics;

(function(){
  if(typeof REBIRTH === 'undefined' || !REBIRTH) return;
  setInterval(function(){ try{ rbAutoTick(); }catch(_){} }, RBAUTO.tick);
  window.addEventListener('pagehide', function(){ if(RBAUTO.live) rbAutoLive(false); });
  window.addEventListener('load', function(){ setTimeout(function(){ try{ rbOffer(); }catch(_){} }, 2500); });
})();
