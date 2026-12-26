/* The Dungeon Builder: a window over the page where a DM makes a dungeon, draws on it, saves it with the maps and puts it on the table (HANDOFF §103). Its drawing area is cat_rbdraw.js. */

/* The one open, or null:
     doc, txt        the dungeon and its text (the engine's pack); pic: the text last drawn from (a note or a lock redraws nothing)
     fi, ids         the floor shown; a number for each floor that stays its own while floors come and go
     hist, at        every step back and forward: {txt, pic, ids, fi}
     live, liveIds   it is the dungeon on the table, and the floors as the table last had them
     name, saved     what it is called, and the saved map it came from
     ask             what Generate asks for (make.ts Asked); tab, tool, opt: the panel and the tool in hand
     sel             what is picked up (edit.ts Thing)
     own, who        which map's steps those are, a map opened over another being one step like any; each map's {name, saved, named}
     marking, spot   a link is being given a spot, and the spot (cat_rbways.js) */
var DUNB = null;
var DUNB_DRAFT = 'conjure-dungeon-draft', DUNB_COVER = 'conjure-dungeon-covered', DUNB_STEPS = 120;
var DUNB_THEMES = {any:'Surprise Me', fortress:'Fortress', mansion:'Mansion', cavern:'Cavern', forest:'Forest', catacombs:'Catacombs', tower:'Tower',
  house:'House', tavern:'Tavern', shop:'Shop', temple:'Temple'};
var DUNB_STYLES = {crayon:'Crayon', parchment:'Scriptorium', masonry:'Keep', print:'Ink', stipple:'Graphite', blueprint:'Cyanotype', night:'Lantern', sepia:'Umber', moss:'Barrow',
  ice:'Rime', volcanic:'Ember', sandstone:'Ochre', sewer:'Cistern', vellum:'Oxblood', slate:'Flint', contrast:'Jet', drafting:'Survey'};
var DUNB_GROUPS = {liquids:'Water and worse', nature:'Condition', layout:'Layout', secrets:'Secret rooms'};
var DUNB_TAGS = {secret:'More secrets', 'no-secrets':'No secrets', string:'Rooms in a line', round:'Round rooms', square:'Square rooms', deep:'Uneven ground', flat:'Flat'};
var DUNB_GRIDS = {off:'None', dotted:'Dotted', dashed:'Dashed', solid:'Solid', broken:'Broken'};
var DUNB_UPPER = {smaller:['Smaller', 'Smaller going up'], same:['Same', 'The same outline all the way up'], mixed:['Mixed', '']};
var DUNB_UP = {fortress:1, mansion:1, tower:1, house:1, tavern:1, shop:1, temple:1};              /* the buildings: their floors go up, each on the one below */

var DUNB_PLAIN = {house:1, tavern:1, shop:1};                                                         /* no boss room in these */

function dunBSay(w){ if(w && typeof toast === 'function') toast(w); }
function dunBCap(s){ return s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' '); }
function dunBAsk0(){ return {theme:'fortress', tags:['medium'], floors:2, boss:true, five:false, upper:'smaller', lineUp:false}; }
function dunBRoll(){
  var a = new Uint32Array(1);
  try{ crypto.getRandomValues(a); }catch(_){ a[0] = Math.random() * 4294967295; }
  return 1 + a[0] % dunEngine().SEED_MOST;
}

/* ── Open and shut ───────────────────────────────────────────────────────── */
/* o.live: the dungeon on the table. Otherwise the one left open last time, or a first roll. */
function dunBuildOpen(o){
  o = o || {};
  if(DUNB) return true;
  if(typeof tdCloseMenu === 'function') tdCloseMenu();
  var E = dunEngine();
  if(!E){ dunBSay('This browser could not start the Dungeon Builder'); return false; }
  var d = o.live ? dunOn() : null, doc = d ? dunDoc(d.id) : null;
  if(o.live && !doc){ dunBSay('There is no dungeon on the table'); return false; }
  var B = DUNB = {doc:null, txt:'', pic:'', fi:0, ids:[], idN:0, hist:[], at:-1, live:!!doc, liveIds:null, name:'', saved:'', named:false, own:0, who:[], ask:dunBAsk0(), keepSeed:false,
    tab:doc ? 'draw' : 'make', tool:'move', opt:{}, sel:null, busy:'', flat:dunView() === 'flat', undoPic:0};
  B.opt = {brush:1, box:false, wide:1, wall:'thin', wallOff:false, door:'door', level:1, liquid:'water', bank:'natural', stairW:2, stairL:3, stairTurn:0, stairUp:true, object:'column', turn:0, scale:1, snap:true, stamp:'', stampTurn:0, stampFlip:false};
  B.focus = document.activeElement;
  dunSLoad();
  dunBFrameUp();
  if(doc){
    B.name = TD.board.map || ''; B.saved = B.name; B.named = !!B.name;
    dunBTake(DUNM.txt[d.id], d.fl);
    B.liveIds = B.ids.slice();
  } else if(o.txt && dunRead(o.txt)){
    B.name = o.name || ''; B.saved = o.saved || ''; B.named = !!B.name;
    dunBTake(o.txt, 0);
  } else {
    var w = null;
    try{ w = JSON.parse(localStorage.getItem(DUNB_DRAFT) || 'null'); }catch(_){}
    if(w && w.ask && E.THEME_IDS.concat('any').indexOf(w.ask.theme) >= 0 && Array.isArray(w.ask.tags)) B.ask = Object.assign(dunBAsk0(), w.ask);
    if(w && w.notes) B.notes = true;
    if(w && dunRead(w.txt)){
      B.name = tdMapName(w.name); B.saved = tdMapName(w.saved); B.named = !!w.named;
      dunBTake(w.txt, 0);
    } else dunBGenerate(true);
  }
  dunBUI();
  return true;
}
window.dunBuildOpen = dunBuildOpen;
function dunBuildClose(){
  var B = DUNB;
  if(!B) return;
  if(document.activeElement && B.el.contains(document.activeElement)) document.activeElement.blur();
  if(B.live) dunBLiveNow(); else dunBDraft();
  dunBPopShut();
  dunBStageDrop();
  DUNB = null;
  B.el.remove();
  document.documentElement.classList.remove('dunb-open');
  document.removeEventListener('keydown', dunBKey, true);
  if(B.focus && B.focus.isConnected && B.focus.focus) B.focus.focus({preventScroll:true});
  if(TD.board) tdGfApplySoon();
}
window.dunBuildClose = dunBuildClose;
/* What was being made is there the next time it opens, in this browser. */
function dunBDraft(){
  var B = DUNB;
  if(!B || B.live || !B.txt) return;
  try{ localStorage.setItem(DUNB_DRAFT, JSON.stringify({txt:B.txt, name:B.name, saved:B.saved, named:B.named, ask:B.ask, notes:!!B.notes})); }catch(_){}
}

/* ── The dungeon in hand ─────────────────────────────────────────────────── */
/* A whole dungeon out of its text: made, opened, or gone back to. */
function dunBTake(txt, fi, keepHist){
  var B = DUNB, doc = dunRead(txt);
  if(!doc){ dunBSay('That dungeon could not be read'); return false; }
  B.doc = doc; B.txt = B.pic = txt; B.sel = null;
  while(B.ids.length < doc.model.floors.length) B.ids.push(++B.idN);
  B.ids.length = doc.model.floors.length;
  B.fi = Math.max(0, Math.min(doc.model.floors.length - 1, fi || 0));
  if(!keepHist){ B.stage.box = null; dunBStep(); }
  dunBFit();
  dunBDrawSoon();
  return true;
}
/* After a change to B.doc: `drawn` false when nothing on the floor looks any different. */
function dunBKeep(drawn){
  var B = DUNB;
  B.txt = dunEngine().pack(B.doc);
  if(drawn !== false) B.pic = B.txt;
  dunBStep();
  dunBDrawSoon();
  dunBUI();
}
function dunBStep(){
  var B = DUNB;
  B.hist.length = B.at + 1;
  B.hist.push({txt:B.txt, pic:B.pic, ids:B.ids.slice(), fi:B.fi, own:B.own});
  if(B.hist.length > DUNB_STEPS) B.hist.shift();
  B.at = B.hist.length - 1;
  B.geo = null;
  clearTimeout(B.draftT);
  B.draftT = setTimeout(dunBDraft, 800);
  if(B.live) dunBLiveSoon();
}
function dunBGo(way){
  var B = DUNB, to = B.at + way, h = B.hist[to], was = B.hist[B.at];
  if(!h || B.busy) return;
  B.at = to;
  B.doc = dunRead(h.txt); B.txt = h.txt; B.pic = h.pic; B.ids = h.ids.slice(); B.sel = null; B.geo = null;
  if(h.own !== B.own){ B.who[B.own] = dunBWho(); B.own = h.own; Object.assign(B, B.who[h.own]); }
  /* on the floor that change was made on */
  var on = way < 0 ? was : h, k = B.ids.indexOf(on.ids[on.fi]);
  B.fi = k >= 0 ? k : Math.min(h.fi, B.ids.length - 1);
  dunBDrawSoon();
  dunBUI();
  dunBDraft();
  if(B.live) dunBLiveSoon();
}
function dunBWho(){ var B = DUNB; return {name:B.name, saved:B.saved, named:B.named}; }
/* Another map in hand from here on. A step back past this goes back to the one before, under its own name. */
function dunBOwn(name, saved){
  var B = DUNB;
  B.who[B.own] = dunBWho();
  B.own = B.who.length;
  B.name = name; B.saved = saved; B.named = !!name; B.marking = false; B.spot = null;
}
/* One edit of the engine's (edit.ts), on the floor shown. Null when it can't be done, the reason said. */
function dunBDo(op){
  var B = DUNB, E = dunEngine(), r;
  if(B.busy) return null;
  try{ r = E.edit(B.doc, B.fi, op); }catch(_){ B.doc = dunRead(B.txt); dunBSay('That could not be done here'); return null; }
  if(r.why || !r.floors.length){ dunBSay(r.why); return null; }
  var b = E.boundsOf(B.doc, DUN_BORDER);
  if(b.w > TG_GRID_MOST || b.h > TG_GRID_MOST){
    B.doc = dunRead(B.txt);
    dunBSay('A dungeon can be ' + (TG_GRID_MOST - DUN_BORDER * 2) + ' squares each way at most');
    return null;
  }
  if(E.draws(op)) B.sel = r.made || null;
  dunBKeep(E.draws(op));
  return r;
}
function dunBLook(k, v){
  var B = DUNB;
  if(B.doc[k] === v) return;
  B.doc[k] = v;
  dunBKeep(k !== 'high');
}

/* ── Rolling ─────────────────────────────────────────────────────────────── */
function dunBBusy(w){
  var B = DUNB;
  B.busy = w || '';
  B.el.classList.toggle('dunb-busy', !!w);
  B.el.querySelector('.dunb-wait').textContent = w || '';
}
function dunBAsked(seed){
  var a = DUNB.ask, E = dunEngine(), any = a.theme === 'any', out = {theme:a.theme, seed:seed, floors:Math.min(a.floors, any ? 4 : E.floorsMost(a.theme)), boss:!!a.boss && !DUNB_PLAIN[a.theme], five:!!a.five && !E.SMALL.has(a.theme),
    upper:a.upper, lineUp:!!a.lineUp, tags:any ? a.tags.slice() : a.tags.filter(function(t){ return E.takesTag(a.theme, t); })};
  if(!any){ var no = E.refusedTags(a.theme, out.tags); out.tags = out.tags.filter(function(t){ return !no.has(t); }); }
  if(a.water != null) out.water = a.water;
  return out;
}
function dunBLookNow(){ var d = DUNB.doc; return d ? {style:d.style, grid:d.grid, props:d.props, mono:d.mono, high:d.high} : {}; }
function dunBGenerate(first, given, style){
  var B = DUNB, last = B.doc && B.doc.asked, asked = given || dunBAsked(B.keepSeed && last ? last.seed : dunBRoll()), look = dunBLookNow();
  if(B.busy) return;
  if(style) look.style = style;
  dunBBusy('Rolling a dungeon…');
  dunAsk('make', [asked, look, !!B.notes], function(txt, err){
    if(DUNB !== B) return;
    dunBBusy('');
    if(err || !txt){ dunBSay('That did not make a dungeon. Try other features'); if(first) dunBBlank('fortress'); return; }
    if(!B.named){ B.saved = ''; }
    dunBTake(txt, 0);
    if(!B.named) B.name = dunBNewName();
    dunBUI();
  });
}
/* The dungeon a code stands for, and what was asked for with it in the panel. */
function dunBUseAsked(r){
  var B = DUNB, a = r.asked;
  B.ask = {theme:a.theme, tags:a.tags.slice(), floors:a.floors, boss:a.boss, five:a.five, upper:a.upper, lineUp:a.lineUp};
  if(a.water != null) B.ask.water = a.water;
  dunBGenerate(false, a, r.style);
}
function dunBBlank(theme){
  var B = DUNB, E = dunEngine();
  if(B.busy) return;
  B.doc = E.blank(theme === 'any' ? 'fortress' : theme, dunBRoll(), dunBLookNow());
  if(!B.named){ B.saved = ''; B.name = dunBNewName(); }
  B.tab = 'draw'; B.tool = 'room';
  dunBTake(E.pack(B.doc), 0);
  dunBUI();
}
function dunBReroll(){
  var B = DUNB, fi = B.fi;
  if(B.busy) return;
  dunBBusy('Rolling this floor again…');
  dunAsk('reroll', [B.txt, fi, 1 + Math.floor(Math.random() * 1e6), !!B.notes], function(txt, err){
    if(DUNB !== B) return;
    dunBBusy('');
    if(err || !txt || !dunRead(txt)){ dunBSay('This floor could not be rolled again'); return; }
    B.doc = dunRead(txt); B.sel = null;
    dunBKeep();
  });
}
/* The seed code of what is in hand: it makes the dungeon as it first came out. None for one drawn from nothing. */
/* A dungeon asked for as any type, from before the type it came to was kept: that type. */
function dunBCode(){ var d = DUNB.doc, a = d.asked; if(a && a.theme === 'any') a = Object.assign({}, a, {theme:d.model.theme}); return a ? dunEngine().codeOf(a, d.style) : ''; }
function dunBNewName(){ return tdMapFreeName(DUNB_THEMES[DUNB.doc.model.theme] || 'Dungeon'); }

/* ── Floors ──────────────────────────────────────────────────────────────── */
function dunBFloor(i){
  var B = DUNB;
  if(i === B.fi || !B.doc.model.floors[i]) return;
  B.fi = i; B.sel = null; B.geo = null;
  dunBDrawSoon();
  dunBUI();
}
/* `like` the floor shown, or bare: put in at the top or the bottom. */
function dunBAddFloor(above, like){
  var B = DUNB, E = dunEngine(), n = B.doc.model.floors.length, at = B.busy ? -1 : E.addFloor(B.doc, above, like ? B.fi : undefined);
  if(at < 0){ dunBSay(n >= TG_DUN_MOST ? 'A dungeon has ' + TG_DUN_MOST + ' floors at most' : 'This kind of dungeon only goes down'); return false; }
  B.ids.splice(at, 0, ++B.idN);
  B.fi = at; B.sel = null;
  dunBKeep();
  return true;
}
function dunBDropFloor(){
  var B = DUNB, at = B.fi;
  if(B.busy || !dunEngine().dropFloor(B.doc, at)){ dunBSay('The first floor stays'); return; }
  B.ids.splice(at, 1);
  B.fi = Math.max(0, at - 1); B.sel = null;
  dunBKeep();
}
/* The floor one level up or down from the one shown, or -1. */
function dunBNear(way){
  var B = DUNB, E = dunEngine(), st = E.stackOf(B.doc.model), lv = E.levelOf(st, B.fi) + way;
  for(var i = 0; i < B.doc.model.floors.length; i++) if(E.levelOf(st, i) === lv) return i;
  return -1;
}

/* ── The dungeon on the table, as it is edited ───────────────────────────── */
/* Players at the table see each change shortly after it is made; alone, it is laid down when the Builder shuts. */
function dunBLiveSoon(){
  var B = DUNB;
  clearTimeout(B.liveT);
  if(tdGfTable()) B.liveT = setTimeout(dunBLiveNow, 1200);
}
function dunBLiveNow(){
  var B = DUNB, d = dunOn();
  clearTimeout(B.liveT);
  if(!B.live || !d || !tdGfIsDm()) return;
  var mv = B.ids.map(function(k){ return B.liveIds.indexOf(k); }), same = mv.length === B.liveIds.length && mv.every(function(k, i){ return k === i; });
  /* the floor the table is on was taken out: everyone on it goes to one that is still there */
  if(!same && mv.indexOf(d.fl) < 0) dunFloorTo(Math.max(0, mv.filter(function(k){ return k >= 0; })[0] || 0), dunToksAll());
  B.liveIds = B.ids.slice();
  dunApply(B.doc, {mv:same ? null : mv, wh:Math.round((B.doc.high == null ? 1 : B.doc.high) * 100)});
}

/* ── Saving, files and the table ─────────────────────────────────────────── */
function dunBSave(name, quiet){
  var B = DUNB, was;
  name = tdMapName(name);
  if(!name){ dunBSay('A dungeon needs a name'); return false; }
  was = tdMapFind(name);
  var mine = B.saved && B.saved.toLowerCase() === name.toLowerCase();
  if(was && !mine && !confirm('There is already a map called ' + was.name + '.\n\nReplace it with this dungeon?')) return false;
  if(B.live){
    dunBLiveNow();
    if(tdMapsHere() && (TD.board.map || '').toLowerCase() === name.toLowerCase()){ tdMapSaveCur(); B.name = B.saved = TD.board.map; B.named = true; dunBUI(); return true; }
  }
  if(!tdMapPut(name, dunRecord(name, B.doc, (was && was.dun && mine) ? was : null))) return false;
  B.name = B.saved = name; B.named = true;
  dunBDraft();
  if(typeof tdRenderBar === 'function' && TD.board) tdRenderBar();
  if(!quiet) dunBSay('Saved ' + name);
  dunBUI();
  return true;
}
/* Whether there is a Field of yours to put it on: the DM's table, the Encounter page, or a Rebirth board of your own. */
function dunBCanLoad(){
  if(!TD.board || TD.watching || !REBIRTH) return false;
  return tdMapsHere() || (!tdGfTable() && tdGfIsDm());
}
function dunBLoad(name, covered){
  var B = DUNB, saved = tdMapsHere();
  try{ localStorage.setItem(DUNB_COVER, covered ? '1' : '0'); }catch(_){}
  if(!dunBCanLoad()) return false;
  if(saved){
    if(!dunBSave(name, true)) return false;
    var m = JSON.parse(JSON.stringify(tdMapFind(name)));
    dunCover(m, covered);
    if(m.dun.fl){ var o = (m.dfl || {})[0]; if(!o && !covered) m.dun.fl = 0; }
    if(!tdMapPut(m.name, m)) return false;
    if((TD.board.map || '').toLowerCase() === m.name.toLowerCase()){ tdDo(tdMapAct(m)); tdMapShow(); }
    else tdMapSwitch(m.name);
  } else {
    var r = dunRecord(name, B.doc);
    tdDo({t:'dun', dun:r.dun, g:r.grid, fresh:true, fog:!!covered});
    tdRender();
  }
  dunBPopShut();
  dunBuildClose();
  tdGfFit();
  return true;
}
function dunBToFile(){
  var B = DUNB, nm = (B.name || 'dungeon').replace(/[^\w \-]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'dungeon';
  tdSaveAs(JSON.stringify({kind:'conjure-dungeon', v:1, name:B.name, doc:JSON.parse(B.txt)}), nm + '.dungeon.json', 'application/json');
}
function dunBFromFile(){
  var inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.addEventListener('change', function(){
    var f = inp.files && inp.files[0], rd = new FileReader();
    if(!f) return;
    rd.onload = function(){ dunBFromText(String(rd.result || '')); };
    rd.readAsText(f);
  });
  inp.click();
}
/* A dungeon's own file, or the first dungeon in a file of maps. */
function dunBFromText(text){
  var d = null, s = '', name = '';
  try{ d = JSON.parse(text); }catch(_){}
  if(d && d.kind === 'conjure-dungeon' && d.doc){ s = JSON.stringify(d.doc); name = d.name; }
  else if(d && Array.isArray(d.maps)){ var m = d.maps.filter(function(q){ return q && q.dun && q.dun.doc; })[0]; if(m){ s = m.dun.doc; name = m.name; } }
  if(!DUNB || !dunRead(s)){ dunBSay('That file has no dungeon in it'); return false; }
  dunBOpenTxt(s, tdMapName(name), '');
  return true;
}
function dunBOpenTxt(txt, name, saved){
  var B = DUNB;
  if(B.busy) return;
  dunBPopShut();
  dunBOwn(name || '', saved || '');
  if(dunBTake(txt, 0)) B.tab = 'draw';
  dunBUI();
}

/* ── The window ──────────────────────────────────────────────────────────── */
function dunBFrameUp(){
  var B = DUNB, el = B.el = document.createElement('div');
  el.id = 'dunB'; el.className = 'dunb';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Dungeon Builder');
  el.innerHTML = "<div class='dunb-bar'><div class='dunb-barl'></div><span class='wh-t'>Dungeon Builder</span><div class='dunb-barr'></div></div>"
    + "<div class='dunb-main'><aside class='dunb-side' aria-label='Tools'></aside>"
    + "<div class='dunb-stage'><canvas class='dunb-gl' aria-hidden='true'></canvas><canvas class='dunb-over' tabindex='0' aria-label='The floor being drawn'></canvas>"
    + "<div class='dunb-lift' role='group' aria-label='Floors'></div><div class='dunb-sel' hidden></div>"
    + "<div class='dunb-foot'><span class='dunb-tip'></span><span class='dunb-warn' role='status'></span></div><div class='dunb-wait' role='status'></div></div></div>";
  document.body.appendChild(el);
  document.documentElement.classList.add('dunb-open');
  el.addEventListener('click', dunBClick);
  el.addEventListener('change', dunBChange);
  el.addEventListener('input', dunBInput);
  document.addEventListener('keydown', dunBKey, true);
  dunBStageUp();
}
/* `on` true or false for one that stays pressed. */
function dunBBtn(act, words, on, tip, cls, off){
  return "<button type='button' class='nb nb-s " + (on === true ? 'nb-gold on' : /nb-/.test(cls || '') ? '' : 'nb-plain') + (cls ? ' ' + cls : '') + "' data-b='" + act + "'" + (on === true || on === false ? " aria-pressed='" + on + "'" : '')
    + (tip ? " title='" + e(tip) + "'" : '') + (off ? ' disabled' : '') + ">" + words + "</button>";
}
function dunBSeg(k, now, list, label){
  return "<div class='dunb-seg' role='group' aria-label='" + e(label || '') + "'>" + list.map(function(v){
    return dunBBtn('set:' + k + ':' + v[0], v[1], String(now) === String(v[0]), v[2]);
  }).join('') + "</div>";
}
function dunBTick(act, on, words, tip, off){
  return "<button type='button' class='dunb-tick' role='switch' data-b='" + act + "' aria-checked='" + !!on + "'" + (tip ? " title='" + e(tip) + "'" : '') + (off ? ' disabled' : '') + "><i></i><span>" + words + "</span></button>";
}
function dunBRow(label, inner){ return "<div class='dunb-row'><span class='dunb-l'>" + label + "</span>" + inner + "</div>"; }
function dunBPair(inner){ return "<div class='dunb-pair'>" + inner + "</div>"; }
/* One choice along a row, each button as wide as the next. */
function dunBEven(btns){ return "<div class='dunb-seg dunb-even'>" + btns.join('') + "</div>"; }
/* Buttons that share one row, however many: their words are drawn as small as that takes (dunBFitRows). */
function dunBFitRow(btns){ return "<div class='dunb-fit'>" + btns.join('') + "</div>"; }
function dunBFitRows(host){
  host.querySelectorAll('.dunb-fit').forEach(function(row){
    for(var fs = 14; fs >= 9; fs -= .25){
      row.style.setProperty('--fit', fs + 'px');
      if(row.scrollWidth <= row.clientWidth) break;
    }
  });
}
/* A part of the window drawn again only when it reads differently, and its fields filled apart: a field left by pressing a
   button must not take that button away from under the press. */
function dunBPut(el, html, vals){
  var fresh = el._html !== html, was = el._vals || {};
  if(fresh){ el._html = html; el.innerHTML = html; }
  el._vals = vals = vals || {};
  Object.keys(vals).forEach(function(k){
    var f = (fresh || was[k] !== vals[k]) && el.querySelector("[data-bi='" + k + "']");
    if(f && (fresh || f !== document.activeElement)) f.value = vals[k];
  });
  return fresh;
}
/* Everything around the drawing, as it stands now. */
function dunBUI(){
  var B = DUNB;
  if(!B || !B.doc) return;
  dunBPut(B.el.querySelector('.dunb-barl'), dunBBarL(), {name:B.name});
  dunBPut(B.el.querySelector('.dunb-barr'), dunBBarR());
  var side = B.el.querySelector('.dunb-side'), at = side.scrollTop, tab = side.getAttribute('data-tab');
  if(dunBPut(side, "<div class='dunb-tabs' role='tablist'>" + [['make', 'Generate'], ['draw', 'Draw'], ['look', 'Look']].map(function(t){
    return "<button type='button' role='tab' data-b='tab:" + t[0] + "' aria-selected='" + (B.tab === t[0]) + "'>" + t[1] + "</button>";
  }).join('') + "</div><div class='dunb-pane'>" + (B.tab === 'make' ? dunBMakeHTML() : B.tab === 'look' ? dunBLookHTML() : dunBDrawHTML()) + "</div>",
    B.tab === 'make' ? {code:dunBCode()} : null)) dunBFitRows(side);
  side.setAttribute('data-tab', B.tab);
  dunSPics(side);
  if(tab === B.tab) side.scrollTop = at;
  dunBLiftUI();
  dunBSelUI();
  dunBFootUI();
}
function dunBBarL(){
  var B = DUNB;
  return (B.live ? "<span class='dunb-seg' role='group' aria-label='Play or edit'>" + dunBBtn('close', 'Play', false, 'Back to the table') + dunBBtn('none', 'Edit', true) + "</span>" : '')
    + "<input class='ed2-input dunb-name' type='text' maxlength='60' data-bi='name' placeholder='Dungeon name' aria-label='Dungeon name'>"
    + "<span class='dunb-seg'>" + dunBBtn('undo', uiIco('undo'), null, 'Undo (Ctrl+Z)', 'dunb-i', B.at <= 0) + dunBBtn('redo', uiIco('redo'), null, 'Redo (Ctrl+Y)', 'dunb-i', B.at >= B.hist.length - 1) + "</span>"
    + "<span class='dunb-seg' role='group' aria-label='View'>" + dunBBtn('view:3d', '3D', !B.flat) + dunBBtn('view:flat', 'Flat', B.flat) + "</span>" + dunBBtn('fit', 'Fit', null, 'The whole floor (0)');
}
function dunBBarR(){
  return dunBBtn('open', 'Open &#9662;') + dunBBtn('savemenu', uiIco('save') + '<span>Save &#9662;</span>', null, '', 'nb-green')
    + (DUNB.live ? '' : dunBBtn('load', 'Load to table', null, '', 'nb-gold'))
    + "<button type='button' class='ed2-btn close-x nb nb-red nb-s' data-b='close'>Close &#10005;</button>";
}
function dunBLiftUI(){
  var B = DUNB, n = B.doc.model.floors.length, up = dunEngine().stackOf(B.doc.model).rise === 'up', h = '';
  if(up && n < TG_DUN_MOST) h += dunBBtn('above', uiIco('plus'), null, 'Add a floor on top', 'nb-green dunb-i');
  dunFloorsOrder(B.doc).forEach(function(i){ h += dunBBtn('floor:' + i, e(dunFloorName(B.doc, i, true)), i === B.fi, dunFloorName(B.doc, i)); });
  if(n < TG_DUN_MOST) h += dunBBtn('below', uiIco('plus'), null, up ? 'Add a basement' : 'Add a level below', 'nb-green dunb-i');
  dunBPut(B.el.querySelector('.dunb-lift'), h + dunBBtn('floormenu', '&#9662;', null, 'This floor', 'dunb-more') + dunBWayList());
}

/* ── Generate ────────────────────────────────────────────────────────────── */
function dunBMakeHTML(){
  var B = DUNB, a = B.ask, E = dunEngine(), any = a.theme === 'any', most = any ? 4 : E.floorsMost(a.theme), small = E.SMALL.has(a.theme), five = a.five && !small, h = '';
  var no = any ? new Map() : E.refusedTags(a.theme, a.tags);
  var group = function(g){
    return g.tags.filter(function(t){ return any || E.takesTag(a.theme, t); }).map(function(t){
      var beside = no.get(t);
      return dunBBtn('tag:' + t, DUNB_TAGS[t] || dunBCap(t), a.tags.indexOf(t) >= 0 && !beside, beside ? 'Not together with ' + (DUNB_TAGS[beside] || dunBCap(beside)) : '', '', !!beside);
    });
  };
  var code = dunBCode(), fl = [], by = {};
  h += dunBPair(dunBBtn('presets', 'Presets') + dunBTick('notes', B.notes, 'Write room notes', 'A name and notes in every room without its own'));
  h += "<div class='dunb-act dunb-foot2'>" + dunBBtn('make', uiIco('dice') + '<span>Generate</span>', null, '', 'nb-green nb-m') + dunBBtn('blank', 'Start empty', null, '', 'nb-plain nb-m') + "</div>";
  h += dunBRow('Seed code', "<input class='dunb-code' type='text' data-bi='code' spellcheck='false' autocomplete='off' placeholder='Paste a code' aria-label='Seed code'>");
  h += dunBPair(dunBTick('keepseed', B.keepSeed, 'Keep Seed') + dunBBtn('copycode', 'Copy', null, '', '', !code) + dunBBtn('usecode', 'Use', null, 'Make the dungeon this code stands for'));
  h += "<div class='dunb-h dunb-hc'>Type</div><div class='dunb-types'>" + E.THEME_IDS.concat('any').map(function(t){ return dunBBtn('ask:theme:' + t, DUNB_THEMES[t], a.theme === t, '', t === 'any' ? 'dunb-any' : ''); }).join('') + "</div>";
  h += dunBRow('Size', dunBEven(['small', 'medium', 'large'].map(function(t){ return dunBBtn('tag:' + t, dunBCap(t), a.tags.indexOf(t) >= 0); })));
  for(var i = 1; i <= most; i++) fl.push(i);
  h += dunBRow('Floors', dunBEven(fl.map(function(n){ return dunBBtn('ask:floors:' + n, n, !five && Math.min(a.floors, most) === n, '', '', five); })));
  if((any || DUNB_UP[a.theme]) && a.floors > 1 && !five)
    h += dunBRow('Upper', dunBEven(E.UPPER.map(function(u){ return dunBBtn('ask:upper:' + u, DUNB_UPPER[u][0], a.upper === u, DUNB_UPPER[u][1]); })));
  E.TAG_GROUPS.forEach(function(g){ by[g.id] = group(g); });
  ['liquids', 'nature', 'secrets'].forEach(function(k){ if(by[k].length) h += dunBRow(DUNB_GROUPS[k], dunBFitRow(by[k])); });
  if(!any && !DUNB_UP[a.theme] && a.floors > 1 && !five) h += dunBTick('ask:lineUp', a.lineUp, 'Line up floors');
  if(!DUNB_PLAIN[a.theme]) h += dunBTick('ask:boss', a.boss, 'Boss room');
  if(!small) h += dunBTick('ask:five', a.five, 'Five-room dungeon', 'On one floor');
  h += dunBRow('Water level', "<input type='range' min='-1' max='10' step='1' data-bi='water' value='" + (a.water == null ? -1 : Math.round(a.water * 10)) + "' aria-label='Water level'><output class='dunb-o'>" + (a.water == null ? 'As it falls' : Math.round(a.water * 100) + '%') + "</output>");
  if(by.layout.length) h += "<div class='dunb-h'>" + DUNB_GROUPS.layout + "</div><div class='dunb-chips'>" + by.layout.join('') + "</div>";
  return h;
}

/* ── Look ────────────────────────────────────────────────────────────────── */
function dunBLookHTML(){
  var B = DUNB, d = B.doc, E = dunEngine();
  return "<div class='dunb-h dunb-hc'>Grid lines</div>" + dunBFitRow(E.GRIDS.map(function(g){ return dunBBtn('look:grid:' + g, DUNB_GRIDS[g], d.grid === g); }))
    + dunBPair(dunBTick('look:props', d.props, 'Objects') + dunBTick('look:mono', d.mono, 'Black and white'))
    + dunBRow('Wall height', "<input type='range' min='0' max='200' step='5' data-bi='high' value='" + Math.round((d.high == null ? 1 : d.high) * 100) + "' aria-label='Wall height'><output class='dunb-o'>" + Math.round((d.high == null ? 1 : d.high) * 100) + '%</output>')
    + "<div class='dunb-h dunb-hc'>Style</div><div class='dunb-styles'>" + E.STYLE_IDS.map(function(s){
      var c = E.dungeonStyle(s).colors;
      return "<button type='button' class='dunb-style' data-b='look:style:" + s + "' aria-pressed='" + (d.style === s) + "' style='--f:" + c.floor + ";--k:" + c.ink + ";--r:" + c.rock + ";--w:" + c.water + "'><i></i><span>" + DUNB_STYLES[s] + "</span></button>";
    }).join('') + "</div>";
}

/* ── Menus and the Load window ───────────────────────────────────────────── */
function dunBPopShut(){
  var p = document.getElementById('dunBPop');
  if(p) p.remove();
  if(DUNB && DUNB.spot){ DUNB.spot = null; dunBFrameSoon(); }
}
function dunBPop(from, html, cls){
  dunBPopShut();
  var B = DUNB, p = document.createElement('div'), r = from ? from.getBoundingClientRect() : null;
  p.id = 'dunBPop'; p.className = 'dunb-pop' + (cls ? ' ' + cls : '');
  p.innerHTML = html;
  B.el.appendChild(p);
  if(r){
    var w = p.offsetWidth, h = p.offsetHeight, below = r.bottom + 6 + h < innerHeight;
    p.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
    p.style.top = Math.max(8, below ? r.bottom + 6 : r.top - h - 6) + 'px';
  }
  return p;
}
function dunBMenu(from, rows){
  dunBPop(from, rows.map(function(r){
    if(r.head != null) return "<div class='dunb-h'>" + r.head + "</div>";
    if(r.none) return "<p class='dunb-p'>" + r.none + "</p>";
    return "<button type='button' class='dunb-mi' data-b='" + r.b + "'" + (r.off ? ' disabled' : '') + "><span>" + e(r.w) + "</span>" + (r.hint ? '<small>' + e(r.hint) + '</small>' : '') + "</button>";
  }).join(''), 'dunb-menu');
}
function dunBOpenMenu(from){
  var maps = tdMapsLoad().filter(function(m){ return m.dun && m.dun.doc; }).sort(function(a, b){ return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
  dunBMenu(from, [{head:'Your dungeons'}].concat(maps.length ? maps.map(function(m){ return {w:m.name, hint:dunMapWords(m).replace(/^Dungeon(, )?/, ''), b:'opensaved:' + e(encodeURIComponent(m.name))}; }) : [{none:'None saved yet'}],
    [{head:''}, {w:'Presets…', b:'presets'}, {w:'Open a file…', b:'openfile'}, {w:'Start from an empty floor', b:'blank'}]));
}
function dunBLoadHTML(){
  var B = DUNB, can = dunBCanLoad(), cov = '1', b = dunBoxOf(B.doc);
  try{ cov = localStorage.getItem(DUNB_COVER) || '1'; }catch(_){}
  return "<div class='wh'><span class='wh-t'>Load to table</span><button type='button' class='ed2-btn close-x nb nb-red nb-m wh-x' data-b='popshut'>Close &#10005;</button></div><div class='dunb-popin'>"
    + (!can ? "<p class='dunb-p'>" + (tdGfTable() ? 'Only the DM can load a map at this table.' : 'No Rebirth table is open.') + "</p><div class='dunb-act'>" + dunBBtn('savehere', uiIco('save') + '<span>Save</span>', null, '', 'nb-green nb-m') + "</div>"
      : (tdMapsHere() ? "<label class='dunb-row'><span class='dunb-l'>Name</span><input class='ed2-input' type='text' maxlength='60' id='dunBLoadName' value='" + e(B.name) + "'></label>" : '')
        + dunBTick('cover', cov === '1', 'Load covered')
        + dunBRow('Grid', "<span>" + b[2] + ' &times; ' + b[3] + '</span>')
        + "<div class='dunb-act'>" + dunBBtn('loadnow', 'Load', null, '', 'nb-green nb-m') + "</div>") + "</div>";
}

/* ── What the buttons do ─────────────────────────────────────────────────── */
function dunBClick(ev){
  var B = DUNB, el = ev.target.closest('[data-b]'), pop = document.getElementById('dunBPop');
  if(!B) return;
  if(!el){ if(!pop) dunBWayClick(ev); else if(!pop.contains(ev.target)) dunBPopShut(); return; }
  var p = el.getAttribute('data-b').split(':'), a = p[0], v = p[1], w = p[2], menu = pop && pop.contains(el) && a !== 'cover' && a !== 'loadnow';
  if(menu) dunBPopShut();
  else if(pop && !pop.contains(el)){ dunBPopShut(); if(pop._from === el.getAttribute('data-b')) return; }
  var made = {
    close:dunBuildClose, undo:function(){ dunBGo(-1); }, redo:function(){ dunBGo(1); }, fit:function(){ dunBFit(true); },
    view:function(){ B.flat = v === 'flat'; B.stage.got = null; dunBDrawSoon(); dunBUI(); },
    tab:function(){ B.tab = v; dunBUI(); dunBFrameSoon(); },
    make:function(){ dunBGenerate(); }, blank:function(){ dunBBlank(B.ask.theme); },
    notes:function(){
      B.notes = !B.notes;
      /* at once, in the rooms of the dungeon shown that have none */
      if(B.notes && !B.busy && dunEngine().writeNotes(B.doc)) dunBKeep(false); else { dunBDraft(); dunBUI(); }
    },
    versions:function(){ if(!B.busy) dunVOpen(); }, version:function(){ dunVUse(+v); },
    presets:function(){ if(!B.busy) dunPOpen(); }, table:function(){ dunPTable(v, w); }, preset:function(){ dunPUse(+v); },
    keepseed:function(){ B.keepSeed = !B.keepSeed; dunBUI(); },
    ask:function(){
      var k = B.ask;
      if(v === 'theme'){ k.theme = w; k.floors = Math.min(k.floors, w === 'any' ? 4 : dunEngine().floorsMost(w)); if(!B.keepSeed && w === 'tower' && k.floors < 3) k.floors = 3; }
      else if(v === 'floors') k.floors = +w; else if(v === 'upper') k.upper = w; else k[v] = !k[v];
      dunBUI();
    },
    tag:function(){
      var E = dunEngine(), size = ['small', 'medium', 'large'].indexOf(v) >= 0, on = B.ask.tags.indexOf(v) >= 0;
      if(!(on && size)) B.ask.tags = on ? B.ask.tags.filter(function(t){ return t !== v; }) : E.withTag(B.ask.tags, v);
      dunBUI();
    },
    look:function(){ dunBLook(v, v === 'props' || v === 'mono' ? !B.doc[v] : w); },
    copycode:function(){
      var c = dunBCode();
      try{ navigator.clipboard.writeText(c).then(function(){ dunBSay('Copied ' + c); }, function(){ dunBSay(c); }); }catch(_){ dunBSay(c); }
    },
    usecode:function(){
      var c = B.el.querySelector("[data-bi='code']"), r = dunEngine().readCode(c ? c.value : '');
      if(!r){ dunBSay('That is not a whole dungeon code'); return; }
      dunBUseAsked(r);
    },
    way:function(){ dunBWayAct(v, w, p[3], el); },
    floor:function(){ dunBFloor(+v); }, above:function(){ dunBAddFloor(true); }, below:function(){ dunBAddFloor(false); },
    floormenu:function(){
      var n = dunFloorName(B.doc, B.fi), up = dunEngine().stackOf(B.doc.model).rise === 'up';
      dunBMenu(el, [{head:e(n)}, {w:'Reroll this floor', b:'reroll'}, {w:up ? 'Copy it on top' : 'Copy it below', b:'copyfloor'}, {w:'Remove this floor', b:'dropfloor', off:B.fi === 0}]);
    },
    reroll:dunBReroll, dropfloor:dunBDropFloor,
    copyfloor:function(){ dunBAddFloor(dunEngine().stackOf(B.doc.model).rise === 'up', true); },
    open:function(){ dunBOpenMenu(el); }, openfile:dunBFromFile,
    /* a preset opens as a new dungeon, and stays as it is */
    opensaved:function(){ var m = tdMapFind(decodeURIComponent(v)); if(m && m.dun){ if(m.preset) dunBOpenTxt(m.dun.doc, tdMapFreeName(m.name), ''); else dunBOpenTxt(m.dun.doc, m.name, m.name); } },
    savemenu:function(){
      dunBMenu(el, [{w:B.saved ? 'Save changes to ' + B.saved : 'Save with your maps', b:'savenow'}, {w:'Save as a new map…', b:'saveas'}, {w:'Save to a file', b:'tofile'},
        {head:''}, {w:'Earlier versions…', b:'versions', off:!B.saved}]);
    },
    savenow:function(){ dunBSave(B.saved || B.name || dunBNewName()); }, savehere:function(){ dunBSave(B.name || dunBNewName()); },
    saveas:function(){ var n = prompt('Name this dungeon', B.saved ? B.saved + ' (copy)' : B.name); if(n != null) dunBSave(n); },
    tofile:dunBToFile,
    load:function(){ if(!B.busy) dunBPop(null, dunBLoadHTML(), 'dunb-mid'); },
    cover:function(){ el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true'); },
    loadnow:function(){
      var n = document.getElementById('dunBLoadName'), c = pop.querySelector("[data-b='cover']");
      dunBLoad(n ? n.value : (B.name || 'Dungeon'), c.getAttribute('aria-checked') === 'true');
    },
    popshut:function(){}, none:function(){}
  }[a];
  if(made) made(); else dunBToolAct(a, v, w, el);
  var q = document.getElementById('dunBPop');
  if(q) q._from = el.getAttribute('data-b');
}
function dunBChange(ev){
  var B = DUNB, k = ev.target.getAttribute('data-bi'), v = ev.target.value;
  if(!k) return;
  if(k === 'name'){ B.name = tdMapName(v); B.named = !!B.name; if(B.saved && !B.live && B.name.toLowerCase() !== B.saved.toLowerCase()) B.saved = ''; dunBDraft(); dunBUI(); }
  else if(k === 'high') dunBLook('high', +v / 100);
  else if(k === 'water'){ if(+v < 0) delete B.ask.water; else B.ask.water = +v / 10; dunBUI(); }
  else dunBToolChange(k, v, ev.target);
}
/* A slider on the move says what it is at, and the walls follow it. */
function dunBInput(ev){
  var k = ev.target.getAttribute('data-bi'), o = ev.target.parentNode.querySelector('output'), v = +ev.target.value;
  if(k === 'high'){ o.textContent = v + '%'; DUNB.stage.tall = v / 100; dunBFrameSoon(); }
  else if(k === 'water') o.textContent = v < 0 ? 'As it falls' : v * 10 + '%';
  else if(k === 'scale') o.textContent = v + '%';
}
/* Every key is the Builder's while it is open, and none reaches the board under it. */
function dunBKey(ev){
  var B = DUNB, k = ev.key.toLowerCase(), typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) && ev.target.type !== 'range';
  if(!B) return;
  if(ev.key === 'Tab' || ev.key === 'F5' || ev.key === 'F12') return;
  ev.stopPropagation();
  if(typing){ if(ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur(); if(ev.key === 'Escape') ev.target.blur(); return; }
  if(document.getElementById('dunBPop')){ if(ev.key === 'Escape'){ ev.preventDefault(); dunBPopShut(); } return; }
  if(B.marking && ev.key === 'Escape'){ ev.preventDefault(); B.marking = false; dunBUI(); dunBFrameSoon(); return; }
  if(ev.ctrlKey || ev.metaKey){
    if(k === 'z' || k === 'y'){ ev.preventDefault(); dunBGo(k === 'y' || ev.shiftKey ? 1 : -1); }
    else if(k === 'c'){ ev.preventDefault(); dunSCopy(); }
    else if(k === 'v'){ ev.preventDefault(); dunSPaste(); }
    else if(k === 's'){ ev.preventDefault(); dunBSave(B.saved || B.name || dunBNewName()); }
    return;
  }
  if(dunBToolKey(ev, k)) ev.preventDefault();
}
