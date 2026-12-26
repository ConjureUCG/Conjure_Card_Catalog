/* The ways out of a dungeon's floor, and the maps the DM has them lead to (HANDOFF §103.14): the Exits under the Dungeon
   Builder's floor numbers, the Exits menu on the table's bar, and their numbers on the map. Which they are is the engine's
   to say (ways.ts). A link is kept in the dungeon itself, and the players are never given one (play.ts redact). */

/* led: the maps each saved map leads to; at: the ways of the floor on the table, worked out once */
var DUNW = {led:null, at:null};
/* Read off the text, as every saved map is asked each time the list is drawn. */
function dunWLeads(m){
  var s = m.dun && m.dun.doc, l;
  if(!s) return [];
  if(!DUNW.led) DUNW.led = new WeakMap();
  if((l = DUNW.led.get(m))) return l;
  l = [];
  s.replace(/"g[oaz]":("(?:[^"\\]|\\.)*")/g, function(_, q){ l.push(JSON.parse(q).toLowerCase()); });
  DUNW.led.set(m, l);
  return l;
}
/* The saved maps that lead to this one, but for those it leads back to itself: the way back needs no link of its own. */
function dunWFrom(name, doc){
  var k = String(name || '').toLowerCase(), E = dunEngine(), back = {};
  if(!k) return [];
  doc.model.floors.forEach(function(_, i){ E.ways(doc, i).forEach(function(w){ back[w.to.toLowerCase()] = 1; }); });
  return tdMapsLoad().filter(function(m){ var n = m.name.toLowerCase(); return n !== k && !back[n] && dunWLeads(m).indexOf(k) >= 0; }).map(function(m){ return m.name; });
}
/* What one can be linked to: a preset opens as a copy with a name of its own, so none of those. */
function dunWMaps(mine){
  var k = String(mine || '').toLowerCase();
  return tdMapsLoad().filter(function(m){ return !m.preset && m.dun && m.name.toLowerCase() !== k; }).sort(function(a, b){ return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
}
/* `at`: a way's number, or "x,y" for a square to be marked. */
function dunWOp(at, to){
  var p = String(at).split(',');
  return p.length > 1 ? {t:'lead', x:+p[0], y:+p[1], to:to} : {t:'lead', n:+at, to:to};
}
/* A saved map's new name, in every map that led to the old one. */
function dunWRenamed(list, was, now){
  var k = was.toLowerCase(), E = dunEngine();
  return list.map(function(m){
    var d = dunWLeads(m).indexOf(k) >= 0 ? dunRead(m.dun.doc) : null;
    if(!d || !E.relead(d, was, now)) return m;
    var s = E.pack(d);
    return Object.assign({}, m, {dun:Object.assign({}, m.dun, {id:dunKeep(s), doc:s})});
  });
}

/* ── On the map ──────────────────────────────────────────────────────────── */
var DUNW_INK = '#8fdc9a';
/* Where its number stands: a step outside the door or the end of the road, so it covers neither, but on the grid (`box`)
   where there is one. */
function dunWSpot(w, box){
  var x = w.x + w.dir.x * .9, y = w.y + w.dir.y * .9;
  return box ? {x:Math.max(box.x + .6, Math.min(box.x + box.w - .6, x)), y:Math.max(box.y + .6, Math.min(box.y + box.h - .6, y))} : {x:x, y:y};
}
function dunWBox(d){ var g = tdGfGrid(); return {x:d.x, y:d.y, w:g.c, h:g.r}; }
/* A number, with a point the way it leads; filled once it leads to a map. */
function dunWDraw(x, w, put, h, box){
  var s = dunWSpot(w, box), at = put(s.x, s.y), r = h / 2, on = !!w.to;
  x.save();
  x.translate(at.x, at.y);
  x.beginPath();
  if(w.dir.x || w.dir.y){
    var b = put(s.x + w.dir.x, s.y + w.dir.y), a = Math.atan2(b.y - at.y, b.x - at.x);
    x.arc(0, 0, r, a + .75, a - .75);
    x.lineTo(Math.cos(a) * r * 1.75, Math.sin(a) * r * 1.75);
    x.closePath();
  } else x.roundRect(-r, -r, h, h, 3);
  x.globalAlpha = on ? 1 : .85;
  x.fillStyle = on ? DUNW_INK : '#0b0c10'; x.fill();
  x.globalAlpha = 1;
  x.strokeStyle = on ? '#0b0c10' : DUNW_INK; x.lineWidth = 1.25; x.stroke();
  x.font = '700 ' + (h * .62).toFixed(1) + 'px Cinzel, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = on ? '#0b0c10' : DUNW_INK; x.fillText(String(w.n), 0, h * .04);
  x.restore();
  return at;
}

/* ── In the Dungeon Builder ──────────────────────────────────────────────── */
function dunBWays(){ return dunEngine().ways(DUNB.doc, DUNB.fi); }
function dunBWayList(){
  var B = DUNB, row = function(act, n, words, tip, more, gone){
    return "<span class='dunb-way" + (gone ? ' dunb-gone' : '') + "'>" + dunBBtn(act, "<i>" + n + "</i><span>" + words + "</span>", null, tip) + more + "</span>";
  };
  var ways = dunBWays(), from = B.fi ? [] : dunWFrom(B.saved || B.name, B.doc);
  return "<div class='dunb-ways" + (ways.length + from.length > 8 ? ' dunb-long' : '') + "' role='group' aria-label='Exits'><div class='dunb-h'>Exits</div>"
    + ways.map(function(w){
      var gone = !!w.to && !tdMapFind(w.to);
      return row('way:go:' + w.n, w.n, w.to ? e(w.to) : 'Link&hellip;', !w.to ? 'Link this exit to another map' : gone ? 'There is no map called ' + w.to : 'Go to ' + w.to,
        w.to ? dunBBtn('way:menu:' + w.n, '&#9662;', null, 'Change this link', 'dunb-i') : '', gone);
    }).join('')
    + from.map(function(n){ return row('way:to:' + e(encodeURIComponent(n)), '&larr;', e(n), n + ' leads here', ''); }).join('')
    + dunBBtn('way:mark', uiIco('plus'), !!B.marking, 'Link another spot: click it on the map', 'nb-green dunb-i') + "</div>";
}
function dunBWayMenu(from, at, w){
  var B = DUNB, to = w ? w.to : '', maps = dunWMaps(B.saved || B.name), enc = function(n){ return e(encodeURIComponent(n)); };
  dunBMenu(from, [{head:w ? 'Exit ' + w.n + ' leads to' : 'This spot leads to'}]
    .concat(to && !tdMapFind(to) ? [{w:'Make ' + to + ' now', b:'way:make:' + enc(to)}] : [],
      maps.map(function(m){ return {w:m.name, hint:m.name.toLowerCase() === to.toLowerCase() ? 'Linked' : '', b:'way:set:' + at + ':' + enc(m.name)}; }),
      [{head:''}, {w:'New map…', b:'way:new:' + at}], to ? [{w:'Unlink', b:'way:set:' + at + ':'}] : []));
}
function dunBWayAct(v, at, name, el){
  var B = DUNB, w = /^\d+$/.test(at || '') ? dunBWays()[at - 1] : null, n;
  if(B.busy) return;
  if(v === 'mark'){ B.marking = !B.marking; dunBUI(); dunBFrameSoon(); }
  else if(v === 'go' && w && w.to && tdMapFind(w.to)) dunBTravel(w.to);
  else if((v === 'go' || v === 'menu') && w) dunBWayMenu(el, at, w);
  else if(v === 'to') dunBTravel(decodeURIComponent(at));
  else if(v === 'make') dunBTravel(decodeURIComponent(at), true);
  else if(v === 'set') dunBDo(dunWOp(at, decodeURIComponent(name || '')));
  else if(v === 'new'){
    n = tdMapName(prompt('Name the new map', tdMapFreeName(DUNB_THEMES[B.ask.theme === 'any' ? 'fortress' : B.ask.theme])));
    if(n && dunBDo(dunWOp(at, n)) && !tdMapFind(n)) dunBTravel(n, true);
  }
}
/* A click on the drawing: the spot to link while one is asked for, else a number on it. True when it took it. */
function dunBWayClick(ev){
  var B = DUNB, p, w, at = {getBoundingClientRect:function(){ return {left:ev.clientX, right:ev.clientX, top:ev.clientY, bottom:ev.clientY}; }};
  if(ev.target !== B.stage.ov || B.busy) return false;
  if(B.marking){
    p = dunBAt(ev);
    if(!dunEngine().onGround(B.doc.model.floors[B.fi])(p.x, p.y)){ dunBSay('A link goes on floor'); return true; }
    B.marking = false; B.spot = {x:Math.floor(p.x), y:Math.floor(p.y)};
    dunBUI(); dunBFrameSoon();
    dunBWayMenu(at, B.spot.x + ',' + B.spot.y, null);
    return true;
  }
  if(!(w = dunBWayUnder(ev))) return false;
  dunBWayAct('go', String(w.n), '', at);
  return true;
}
/* The number under the pointer, unless a tool that draws is in hand. */
function dunBWayUnder(ev){
  var B = DUNB, r = B.stage.ov.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
  if(B.tab === 'draw' && B.tool !== 'move') return null;
  return (B.wayAt || []).filter(function(q){ return Math.hypot(q.x - x, q.y - y) < q.r; })[0] || null;
}
function dunBWayOver(x, s, segs){
  var B = DUNB, c = B.spot || (B.marking && B.over), h = Math.max(16, Math.min(26, s * .66));
  B.wayAt = dunBWays().map(function(w){
    var at = dunWDraw(x, w, function(u, v){ var p = dunBTo(u, v); return {x:p[0], y:p[1]}; }, h);
    return {n:w.n, to:w.to, x:at.x, y:at.y, r:Math.max(12, h * .7)};
  });
  if(c) segs(dunBEdges([{x:Math.floor(c.x), y:Math.floor(c.y)}]), DUNW_INK, 2.5);
}
/* To the map a link names, or a new one by that name (`make`). This one is saved first, so following a link loses nothing.
   While it is the dungeon on the table, the table goes there. */
function dunBTravel(name, make){
  var B = DUNB, m = tdMapFind(name), was = B.saved ? tdMapFind(B.saved) : null, tab = B.tab;
  if(!m && !make){ dunBSay('There is no map called ' + name); return; }
  if(B.live && m){
    dunBuildClose();
    if(dunWGo(m.name) && dunOn()) dunBuildOpen({live:true});
    return;
  }
  if(!(was && was.dun && was.dun.doc === B.txt) && !dunBSave(B.saved || (B.name && !tdMapFind(B.name) ? B.name : dunBNewName()))) return;
  if(m){ dunBOpenTxt(m.dun.doc, m.name, m.name); B.tab = tab; dunBUI(); return; }
  dunBOwn(name, '');
  B.live = false; B.tab = 'make';
  dunBUI();
  dunBGenerate();
}

/* ── On the table ────────────────────────────────────────────────────────── */
function dunWHere(){
  var d = dunOn(), doc = d && tdGfIsDm() ? dunDoc(d.id) : null, key = doc ? d.id + '|' + d.fl : '';
  if(!doc) return [];
  if(!DUNW.at || DUNW.at.key !== key) DUNW.at = {key:key, l:dunEngine().ways(doc, d.fl)};
  return DUNW.at.l;
}
function dunWBack(){ var d = dunOn(), doc = d && tdGfIsDm() ? dunDoc(d.id) : null; return doc && !d.fl ? dunWFrom(TD.board.map, doc) : []; }
function dunWGo(name){
  var m = tdMapFind(name);
  if(!tdGfIsDm()) return false;
  if(tdMapsHere()) return tdMapSwitch(name);
  if(!m || !m.dun){ dunBSay('There is no map called ' + name); return false; }
  tdDo({t:'dun', dun:m.dun, g:m.grid, fresh:true});
  tdRender(); tdGfFit();
  return true;
}
function dunWSet(at, to){
  var d = dunOn(), n = d && tdGfIsDm() && DUNM.txt[d.id] ? dunRead(DUNM.txt[d.id]) : null, r = n ? dunEngine().edit(n, d.fl, dunWOp(at, to)) : null;
  if(!r) return;
  if(r.why){ dunBSay(r.why); return; }
  dunApply(n, {quiet:true});
  tdRender();
}
function dunWTall(){ var m = document.getElementById('tdMenu'); if(m) m.classList.add('td-mscroll'); }
function dunWPick(at, w, x, y){
  var maps = dunWMaps(TD.board.map), to = w ? w.to.toLowerCase() : '';
  tdCloseMenu();
  tdShowMenu(w ? 'Exit ' + w.n + ' leads to' : 'This spot leads to', maps.length ? maps.map(function(m){
    return {label:m.name, on:m.name.toLowerCase() === to, act:function(){ tdCloseMenu(); dunWSet(at, m.name); }};
  }) : [{label:'No other dungeons saved yet', act:tdCloseMenu}], '', x, y);
  dunWTall();
}
function dunWRows(w, x, y){
  var on = !!w.to && !!tdMapFind(w.to), rows = [];
  if(on) rows.push({label:'Go to ' + w.to, act:function(){ tdCloseMenu(); dunWGo(w.to); }});
  rows.push({label:(w.to ? 'Link exit ' + w.n + ' to another map…' : 'Link exit ' + w.n + ' to a map…'), hint:w.to && !on ? 'No map called ' + w.to : '', act:function(){ dunWPick(w.n, w, x, y); }});
  if(w.to) rows.push({label:'Unlink exit ' + w.n, act:function(){ tdCloseMenu(); dunWSet(w.n, ''); }});
  return rows;
}
/* The bar's Exits: a press on one goes there, or asks where it leads. */
function dunWMenu(x, y){
  var ways = dunWHere(), back = dunWBack(), rows, led = ways.filter(function(w){ return w.to; });
  rows = ways.map(function(w){
    var on = !!w.to && !!tdMapFind(w.to);
    return {label:w.n + '. ' + (w.to || 'Link to a map…'), hint:w.to && !on ? 'Not saved here' : '', act:function(){ if(on){ tdCloseMenu(); dunWGo(w.to); } else dunWPick(w.n, w, x, y); }};
  }).concat(back.map(function(n){ return {label:'← ' + n, act:function(){ tdCloseMenu(); dunWGo(n); }}; }));
  if(led.length) rows.push({sep:true}, {label:'Change a link…', act:function(){
    tdCloseMenu();
    tdShowMenu('Change a link', led.map(function(w){ return {label:w.n + '. ' + w.to, act:function(){ tdCloseMenu(); tdShowMenu('Exit ' + w.n, dunWRows(w, x, y), '', x, y); }}; }), '', x, y);
    dunWTall();
  }});
  tdCloseMenu();
  tdShowMenu('Exits', rows, '', x, y);
  dunWTall();
}
/* The number under a point of the map, while they are shown. */
function dunWUnder(u){
  var d = dunOn(), box = d ? dunWBox(d) : null;
  if(!d || TM.on || !dunNums()) return null;
  return dunWHere().filter(function(w){ var s = dunWSpot(w, box); return Math.hypot(s.x - d.x - u.ux, s.y - d.y - u.uy) < .7; })[0] || null;
}
