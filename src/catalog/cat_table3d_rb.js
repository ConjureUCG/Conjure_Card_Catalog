/* ---------- REBIRTH ON CONJURE'S 3D TABLE (session 101) ----------
   The author: "adapt the new board for Rebirth keeping ALL of the functions it currently has translated over", and its
   Field "Map on the felt": the map's picture and its grid laid on the table as the Field's mat, the cards on it in 3D.

   Rebirth's board on ConJure's table (cat_table3d.js) is the main board's, with Rebirth's own pieces:
   - two piles, the Deck and the Grave, side by side at the Essence's right (t3dPileAt);
   - your seat laid Rebirth's own way (t3dRbGeom): the Field's map the whole of it, and over it, staying where they are
     as the map pans and zooms, your column at the left, the Essence in the bottom left corner, the Deck and the Grave at
     its right, your Hand at theirs and the Armament (Background, Ongoing, Armament: cat_testdeck.js gear) over the
     Essence, its own section as on the flat table; only the Hand is counted in the column's hand;
   - your column holds Rebirth's stats, ATK, HP and MP, each its orb with its adjusters, typed in the orb as your life is
     on the main board (t3dStatsIn); your Hand's dropdown and its Shown / Hidden switch (t3dShowEl) lie over your Deck
     and Grave (t3dRbStrip);
   - the Field is the map (cat_rbgrid.js, cat_rbmap.js), the board's own, laid on the felt:
       its picture, its fill, its painted squares, its walls, doors and fog and its grid lines (the map's own canvas,
       .td-gcan, drawn as it always is) are the Field's mat on the table, a picture under the cards (t3dRbMat);
       the rest of the map, the board's own page, lies over it in the table's perspective (a projective transform, as
       your column is: t3dRbMapFrame): its tokens, its ruler, the cursors and lines drawn over it (.td-gover), and every
       card's own page card, its face unseen and only what sits on it shown (its counters, its label's badge, its glow,
       the Resolve button, the marks), each over its 3D card;
       everything the map does is the board's own and keeps working, through the perspective: a press, a drag, a drop,
       a wheel's zoom at the pointer, a pan, the ruler, the paint and the fog, a token's drag and its Ctrl+drag onto a
       card, a card's menu and its flat zoom (cat_rbgrid.js tdGfLocal asks t3dMapLocal where a point of the screen is
       on the map);
       each card on it is ConJure's 3D card, where the board lays out its page card (through the map's zoom and pan:
       t3dRbSlot), the size its page card is (zoomed in, larger; outside the view, not drawn);
   - the map's bar (Squares, Hexes, the size, Grid lines, Fog, Keyword, Special, Color, the Dice Tray,
     your icon, My token, + Token, the Ruler and Fit) is the board's own, along the top of the table under the turn rail.
   A card dragged from the map to a lane, a pile or your hand on the table goes there (t3dBoardDrop), and one dragged
   from the table, or your hand, onto the map is put where it is let go (t3dRbPlace). */

function t3dRb(){ return typeof REBIRTH !== 'undefined' && !!REBIRTH; }
/* At a Rebirth table (its shared Field, the others' Hands and Essence along the top). */
function t3dRbTable(){ return t3dRb() && typeof tdRbOn === 'function' && tdRbOn(); }
/* Your part at a Rebirth table: 'dm' (the DM only: no Hand, Essence or stats; the DM Deck, the DM Grave and the drawn
   row), 'dmp' (the DM and a player: a small DM Deck beside the Deck) or '' (a player; Rebirth on your own). */
function t3dRbRole(){
  if(!t3dRbTable() || !TD.board || TD.watching) return '';
  var r = TD.board.role || '';
  return r === 'dm' || r === 'dmp' ? r : '';
}

/* ---- the piles: the Deck and the Grave; a DM's DM Deck (cat_rbdm.js: the deck the DM Tools are on, its cards left),
   for the DM and a player ConJure's Wish pile beside the Deck, for the DM only in the Deck's own place (ConJure's table
   always has its Deck), and the DM Grave in the Grave's; the DM only's drawn row is the second lane, where a player's
   Essence is ---- */
var T3D_PILE_AT_RB = { deck: [0, 0], grave: [1, 0] };
var T3D_PILE_AT_RB_DMP = { deck: [0, 0], wish: [1, 0], grave: [2, 0] };
var T3D_PILE_AT_RB_DM = { deck: [0, 0], grave: [1, 0] };
function t3dPileAt(kind){
  var at = !t3dRb() ? T3D_PILE_AT : t3dRbRole() === 'dm' ? T3D_PILE_AT_RB_DM : t3dRbRole() === 'dmp' ? T3D_PILE_AT_RB_DMP : T3D_PILE_AT_RB;
  return at[kind] || [-1, .5];
}
function t3dRbPileKinds(){
  var r = t3dRbRole();
  return r === 'dmp' ? ['grave', 'wish', 'deck'] : ['grave', 'deck'];
}
function t3dRbPileZone(kind){
  if(!t3dRb()) return null;
  if(kind === 'wish') return 'dmdeck';
  if(t3dRbRole() === 'dm'){ if(kind === 'deck') return 'dmdeck'; if(kind === 'grave') return 'dmgrave'; }
  return null;
}
function t3dRbLaneZone(i){
  if(!t3dRb()) return null;
  if(i === 1 && t3dRbRole() === 'dm') return 'dmrow';
  /* ConJure's third lane is the Passives (t3dRbGeom), but for the DM alone, who has none */
  return (i === 2 && t3dRbRole() !== 'dm') ? 'gear' : null;
}
/* The cards left in the deck the DM Tools are on (cat_rbdm.js tdDmCur, tdDmLeft), the top last. */
function t3dRbDmLeft(){
  var b = TD.board, d = (b && typeof tdDmCur === 'function') ? tdDmCur(b) : null;
  return d && typeof tdDmLeft === 'function' ? tdDmLeft(b, d.id) : [];
}
function t3dRbNames(lib){
  if(!t3dRb()) return;
  lib.pileNames.wish = 'DM Deck';
  lib.pileNames.grave = t3dRbRole() === 'dm' ? 'DM Grave' : 'Grave';
  lib.pileNames.deck = t3dRbRole() === 'dm' ? 'DM Deck' : 'Deck';
  if(t3dRbRole() === 'dm') lib.laneLabels.lands = 'Drawn cards';
  lib.laneLabels.perms = 'Passives';
}
/* A seat as Rebirth has it (t3dSeat asks): the DM's piles and drawn row; at a table, your Field is the shared one, every
   player's cards on it (another's under their seat's name: t3dRbFieldLane). */
function t3dRbSeat(s, board, me){
  if(!t3dRb() || !me) return s;
  var z = board.zones || {}, L = function(k){ return z[k] || []; }, role = t3dRbRole();
  if(role){ s.decks.wish = t3dRbDmLeft().length; }
  if(role === 'dm'){
    s.graveyard = t3dPile(L('dmgrave'));
    s.lanes.lands = t3dLane(L('dmrow'), 'lands', true);
    s.library = s.decks.wish;
  }
  if(t3dRbTable()) s.lanes.creatures = t3dRbFieldLane();
  /* the Passives, its own section beside the Essence (t3dRbGeom), in the board's order (tdGearOrder) */
  if(role !== 'dm') s.lanes.perms = t3dLane(L('gear'), 'perms', true);
  s.hand = L('hand').length;
  return s;
}
/* Another player's card on the shared Field is drawn under its seat's name (two boards can hold one uid). */
var T3D_RB_SEP = '~';
function t3dRbFieldLane(){
  var out = [];
  (typeof tdRbFieldBoards === 'function' ? tdRbFieldBoards() : [TD.board]).forEach(function(b){
    var mine = b === TD.board, list = t3dLane((b.zones && b.zones.field) || [], 'creatures', mine);
    if(!mine){
      var seat = typeof tdRbSideOf === 'function' ? tdRbSideOf(b) : (b.side || '');
      var re = function(c){ c.uid = seat + T3D_RB_SEP + c.uid; (c.attached || []).forEach(re); };
      list.forEach(re);
    }
    out = out.concat(list);
  });
  return out;
}
/* The table's key for a card on the map's page: its uid, another player's under their seat's name. */
function t3dRbKeyOf(el){
  var lay = el && el.closest ? el.closest('.rb-flayer[data-seat]') : null, uid = el ? el.getAttribute('data-uid') : '';
  if(!lay || lay.getAttribute('data-side') === 'mine') return uid;
  return lay.getAttribute('data-seat') + T3D_RB_SEP + uid;
}
window.t3dRbKeyOf = t3dRbKeyOf;

/* ---- your column: Rebirth's stats, typed in their orbs; your Hand's Shown / Hidden ---- */
function t3dStatsIn(row){
  [].forEach.call(row.querySelectorAll(':scope > .td-ctr-stat[data-ctr]'), function(st){ t3dStatIn(st, st.getAttribute('data-ctr')); });
}
/* A stat typed in its orb (the board's own set field, cat_testdeck.js .td-ctr-set, laid over the orb unseen; the orb
   shows what is typed, drawn as the board draws the stat: tdStatOrbBox). */
function t3dStatIn(st, key){
  var inp = st && st.querySelector('.td-ctr-set');
  if(!inp || inp._t3d) return;
  inp._t3d = true;
  inp.classList.add('td-t3d-lifein');
  var name = (st.querySelector('.td-ctr-b') && (st.querySelector('.td-ctr-b').getAttribute('aria-label') || '').replace(/^[+-]?\d+\s*/, '')) || key;
  inp.setAttribute('title', 'Type ' + name + ' and press Enter');
  var draw = function(v){
    var box = st.querySelector('.td-ctr-orbbox'), html = typeof tdStatOrbBox === 'function' ? tdStatOrbBox(key, v) : '';
    if(!box || !html) return;
    var t = document.createElement('div');
    t.innerHTML = html;
    if(t.firstElementChild) box.replaceWith(t.firstElementChild);
  };
  var now = function(){ return (TD.board && TD.board.counters && TD.board.counters[key] != null) ? TD.board.counters[key] : ''; };
  inp.addEventListener('focus', function(){
    if(inp.value === '') inp.value = String(now());
    st.classList.add('td-t3d-typing');
    try{ inp.select(); }catch(_){}
  });
  inp.addEventListener('input', function(){ draw(inp.value.trim()); });
  inp.addEventListener('blur', function(){
    inp.value = '';
    st.classList.remove('td-t3d-typing');
    if(st.isConnected) draw(now());
  });
}
/* Your Hand's Shown / Hidden (cat_testdeck.js tdZShowToggleHTML: the board's own button, on the Hand's rail on the flat
   table), under the Hand's dropdown over your Deck and Grave (t3dRbStrip): on the table the Hand's rail is not drawn. */
function t3dShowEl(row){
  var el = row.querySelector(':scope > .td-t3d-zshow');
  var html = typeof tdZShowToggleHTML === 'function' ? tdZShowToggleHTML({ id: 'hand' }, false) : '';
  if(!html){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.className = 'td-t3d-zshow'; row.appendChild(el); }
  if(el._html !== html){ el._html = html; el.innerHTML = html; }
}

/* Your Hand's dropdown and its Shown / Hidden, out of your column onto the bottom of the L over your Deck and Grave
   (the author, session 101: "move the "Hand" dropdown and the "Show" button to be ABOVE the "Deck" and "Grave" spots"):
   a strip of their own on the board, which t3dCols fills as it fills the column (t3dHandSelEl, t3dShowEl), laid on the
   box over the piles (t3dRbGeom: rbStrip) as the column is laid on it (a projective transform), at the column's
   scale. Null away from Rebirth: ConJure's table keeps them in your column. */
function t3dRbStrip(board){
  if(!t3dRb() || !board) return null;
  var el = T3D.rbStrip;
  if(!el){ el = T3D.rbStrip = document.createElement('div'); el.className = 'td-t3d-rbstrip'; }
  if(el.parentNode !== board) board.appendChild(el);
  return el;
}
/* Laid each frame the table moves (t3dRbMapFrame); unseen while your seat is not laid Rebirth's way. */
function t3dRbStripPlace(){
  var el = T3D.rbStrip, S = T3D.scene, me = TD.side || 'a', g = S && S.seats ? S.seats.get(me) : null;
  var d = g && g.geom, r = d && d.rbStrip;
  if(!el || !el.isConnected) return;
  var on = !!(r && g.group && g.group.visible && d.colX1 > d.colX0 && r.x1 > r.x0);
  if(el.classList.contains('td-t3d-off') === on) el.classList.toggle('td-t3d-off', !on);
  if(!on) return;
  t3dSvgFlat(el);
  /* as many of its pixels to the seat's unit as the column's page has */
  var col = document.querySelector('#tdBoard .td-half-mine > .td-play'), k = ((col && col.offsetWidth) || 172) / (d.colX1 - d.colX0);
  var wpx = Math.max(60, Math.round((r.x1 - r.x0) * k));
  if(el._wpx !== wpx){ el._wpx = wpx; el.style.width = wpx + 'px'; }
  var w = el.offsetWidth || wpx, h = el.offsetHeight || 1, cw = w / k, ch = h / k, room = r.y0 - r.y1;
  /* where the room over the piles is short, smaller, its shape kept */
  if(room > 0 && ch > room){ cw *= room / ch; ch = room; }
  var cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, z = d.colZ != null ? d.colZ : .012;
  var q = [t3dWorldScr(me, cx - cw / 2, cy + ch / 2, z), t3dWorldScr(me, cx + cw / 2, cy + ch / 2, z),
           t3dWorldScr(me, cx + cw / 2, cy - ch / 2, z), t3dWorldScr(me, cx - cw / 2, cy - ch / 2, z)];
  if(!q[0] || !q[1] || !q[2] || !q[3]) return;
  T3D.rbStripRect = { x0: cx - cw / 2, x1: cx + cw / 2, y0: cy + ch / 2, y1: cy - ch / 2 };
  var st = t3dHomography(w, h, q);
  if(el._st !== st){ el._st = st; el.style.transform = st; }
  t3dHandCut(el, q, w, h);
}

/* At a table, the eye of each part of a board that nobody else sees into (cat_testdeck.js tdEyeHTML: the Hand's and the
   decks', on their rails on the flat table, which the table does not draw), the part's name beside it: in your column it
   offers to show yours (cat_table.js tblShowMenu), lit while you do; in another player's (Kingdoms: in Rebirth the
   others' boards are their own strip, rails and eyes and all) it asks to see theirs (tblAskMenu), lit while they show it.
   A DM only has no Hand or Deck. */
function t3dEyesHTML(board, foe){
  if(typeof tdEyeHTML !== 'function' || typeof tblOn !== 'function' || !tblOn() || !board) return '';
  if(!foe && t3dRbRole() === 'dm') return '';
  var out = '';
  tdZones().forEach(function(z){
    if(!tdZoneInHalf(z) || !(z.id === 'hand' || z.kind === 'pile')) return;
    var b = tdEyeHTML(z, foe, !!(foe && board.revealed && board.revealed[z.id]));
    if(b) out += "<span class='td-t3d-eye'>" + b + "<span class='td-t3d-eye-t'>" + e(z.short || z.label) + "</span></span>";
  });
  return out ? "<div class='td-t3d-eyes'>" + out + "</div>" : '';
}
function t3dEyesEl(row, board){
  var el = row.querySelector(':scope > .td-t3d-eyebox'), html = t3dEyesHTML(board, false);
  if(!html){ if(el) el.remove(); return; }
  if(!el){ el = document.createElement('div'); el.className = 'td-t3d-eyebox'; row.appendChild(el); }
  if(el._html !== html){ el._html = html; el.innerHTML = html; }
}

/* ---- the map on the felt ----
   The Field's lane on the table, under its name row, is the map's place: its page (the Field's .td-gview) is laid there
   by a projective transform, at a size whose proportions are the lane's and at which a card on it is the size a card
   is on the table (every card one size, HANDOFF §76); its own canvas is the lane's picture under the cards. */
function t3dRbView(){
  var b = document.getElementById('tdBoard'), f = b ? t3dMineZone(b, 'field') : null;
  return f ? f.querySelector(':scope > .td-gview') : null;
}
function t3dRbOnMap(){ return t3dRb() && t3dActive() && !!t3dRbView(); }
/* The map's place on your seat (x0 left, x1 right, y0 top, y1 bottom), or null: the whole seat (t3dRbGeom). At a table
   the Field is the same box on every screen, RB_FIELD_ASPECT (3) times as wide as it is tall (cat_rbtable.js, HANDOFF
   §84.3): the box that fits the seat past your column, along its top (its parts lie over the rest, at the bottom). */
function t3dRbMapRect(){
  var S = T3D.scene, me = TD.side || 'a', L = S && S.seatLayout(me), f = L && L.lanes && L.lanes[0];
  if(!f || !L.u) return null;
  var r = { x0: f.x0, x1: f.x1, y0: f.y0, y1: f.y1, u: L.u };
  /* in Table mode the whole seat, the Field in it in its own shape (cat_tablemode.js tmLay) */
  if(t3dRbTable() && !TM.on){
    var A = (typeof RB_FIELD_ASPECT !== 'undefined') ? RB_FIELD_ASPECT : 3, w = r.x1 - r.x0, h = r.y0 - r.y1;
    if(w > h * A){ var cx = (r.x0 + r.x1) / 2; r.x0 = cx - h * A / 2; r.x1 = cx + h * A / 2; }
    else r.y1 = r.y0 - w / A;
  }
  return r;
}
/* A page card's width on the map, in pixels: the width the flat table gives a card for this window (t3dFlatCw), so the
   map's page is laid as the flat Field is, its buttons, counters and labels in the flat table's proportion to a card
   (t3dRbSync sets it on the map); else the board's --td-cw. */
function t3dRbCw(board){
  if(TM.on){ var sz = t3dRbMapSize(board); if(sz) return tmPan(sz.w, sz.h).cw; }
  if(T3D.cw > 0) return T3D.cw;
  var half = t3dMineHalf(board || document.getElementById('tdBoard')), cw = 0;
  try{ cw = parseFloat(getComputedStyle(half || board).getPropertyValue('--td-cw')) || 0; }catch(_){}
  return cw > 0 ? cw : 132;
}
/* The map's page size, in pixels: the lane's proportions, wide enough that a page card (the board's --td-cw) is to the
   map what a 3D card is to the lane. */
function t3dRbMapSize(board){
  var r = t3dRbMapRect(), S = T3D.scene, me = TD.side || 'a', L = S && S.seatLayout(me), f = L && L.lanes && L.lanes[0];
  if(!r || !f) return null;
  if(TM.on) return { w: window.innerWidth, h: Math.round(window.innerWidth * (r.y0 - r.y1) / (r.x1 - r.x0)) };
  var cw = t3dRbCw(board);
  /* at a table the board's own box: RB_FIELD_W (14) cards wide */
  if(t3dRbTable()){
    var A = (typeof RB_FIELD_ASPECT !== 'undefined') ? RB_FIELD_ASPECT : 3, N = (typeof RB_FIELD_W !== 'undefined') ? RB_FIELD_W : 14;
    return { w: Math.round(cw * N), h: Math.round(cw * N / A) };
  }
  var ch = t3dRbCardH0(f), mw = r.x1 - r.x0, mh = r.y0 - r.y1;
  if(!(ch > 0) || !(mw > 0) || !(mh > 0)) return null;
  var W = Math.round(cw * mw / (ch * T3D_CARD_ASP));
  return { w: W, h: Math.round(W * mh / mw) };
}
/* A card's height on the map, unzoomed: the table's card height (t3dGeom's), else ConJure's. */
function t3dRbCardH0(f){
  return (f && f.cardH0) || (f && f.cardH && !f.cardFix ? f.cardH : 0) || T3D.gh || 3.5;
}
/* The map's own zoom (cat_rbgrid.js GF.view: yours alone). */
function t3dRbZoom(){ return (typeof GF !== 'undefined' && GF.view && GF.view.z > 1.0001) ? GF.view.z : 1; }
/* The map's cards lie under the box, zoomed in or not (make_conjure3d.py ADAPT: a card's zs, the share of its depth it
   keeps): ConJure grows a card alike in all three ways, so one zoomed in four times stood four times as tall and was
   drawn over the box laid on the table, the Essence in it and your Hand (the author: "the card image gets rendered over
   TOP the cards in your hand, essence, and the black background fill"); and even unzoomed its face, its glow and the
   counters on it stood a little over the box (T3D_RB_PANEL_Z). Each is as deep as T3D_RB_FLAT_Z at most (its face, its
   glow and its counters under the box, the box's cards and piles over them), whatever its size. Off Rebirth's table, as
   ConJure has it. */
var T3D_RB_FLAT_Z = .7;                                       /* a map card's depth, in its own units, at most */
function t3dRbFlat(off){
  var S = T3D.scene, vm = T3D.vm;
  if(!S || !S.seats) return;
  var on = {};
  if(!off && vm && vm.seats) vm.seats.forEach(function(s){
    ((s.lanes && s.lanes.creatures) || []).forEach(function(c){ on['c|' + c.uid] = 1; });
  });
  S.seats.forEach(function(g){
    if(!g.cards) return;
    g.cards.forEach(function(e, k){
      var sx = e.obj && e.obj.scale ? e.obj.scale.x : 0;
      var want = (on[k] && sx > T3D_RB_FLAT_Z) ? Math.round(T3D_RB_FLAT_Z / sx * 1000) / 1000 : 0;
      if((e.zs || 0) !== want){ e.zs = want; S.dirty = true; }
    });
  });
}

/* Called as the table follows the board (t3dSync). */
function t3dRbSync(board){
  board.classList.toggle('td-t3d-rb', t3dRb());
  if(!t3dRb()){ t3dRbRailOut(); return; }
  var view = t3dRbView();
  if(!view){ t3dRbMatHide(); t3dRbOthers(board); return; }
  view.classList.add('td-t3d-map');
  var cwp = t3dRbCw(board) + 'px';
  if(view.style.getPropertyValue('--td-cw') !== cwp){
    view.style.setProperty('--td-cw', cwp);
    view.style.setProperty('--td-ch', (t3dRbCw(board) * 1.39609) + 'px');
  }
  var sz = t3dRbMapSize(board);
  if(sz){
    var w = sz.w + 'px', h = sz.h + 'px';
    if(board.style.getPropertyValue('--t3d-mapw') !== w) board.style.setProperty('--t3d-mapw', w);
    if(board.style.getPropertyValue('--t3d-maph') !== h) board.style.setProperty('--t3d-maph', h);
  }
  t3dRbBar(board);
  t3dRbOthers(board);
  if(TM.on) tmLay(view);
  t3dRbMat(view);
  t3dRbMapFrame();
  /* the map drawn again only for a new page or a new size: its drawing asks the table to follow it (t3dMapDrawn), so
     drawing it on every follow went round for ever, the table and the map each laid out again every other frame */
  var key = cwp + '|' + (sz ? sz.w + 'x' + sz.h : '');
  if((view !== T3D.rbView || key !== T3D.rbViewKey) && typeof tdGfApplySoon === 'function') tdGfApplySoon();
  T3D.rbView = view; T3D.rbViewKey = key;
}
function t3dRbDrop(){
  var b = document.getElementById('tdBoard');
  if(b){
    b.classList.remove('td-t3d-rb');
    b.style.removeProperty('--t3d-mapw'); b.style.removeProperty('--t3d-maph');
    b.querySelectorAll('.td-t3d-map').forEach(function(v){ v.classList.remove('td-t3d-map'); v.style.transform = ''; v.style.removeProperty('--td-cw'); v.style.removeProperty('--td-ch'); });
    b.style.removeProperty('--t3d-gbarh'); b.style.removeProperty('--t3d-othersh');
    b.querySelectorAll('.rb-others.td-t3d-others').forEach(function(el){ el.classList.remove('td-t3d-others'); el.style.left = el.style.top = el.style.width = ''; el._t3dAt = ''; });
    b.querySelectorAll('.td-gbar.td-t3d-gbar').forEach(function(el){
      el.classList.remove('td-t3d-gbar'); el.style.left = el.style.top = el.style.width = ''; el._t3dAt = '';
      t3dRbBarUnsplit(el);
    });
    t3dRbRailOut();
  }
  if(b) b.querySelectorAll('.td-gview').forEach(function(v){ if(v._t3dCp){ v._t3dCp = ''; v.style.clipPath = ''; } });
  if(typeof dunTableDrop === 'function') dunTableDrop();
  if(T3D.mapMesh){
    try{ T3D.mapMesh.removeFromParent(); T3D.mapMesh.geometry.dispose(); T3D.mapMesh.material.dispose(); if(T3D.mapTex) T3D.mapTex.dispose(); }catch(_){}
  }
  if(T3D.panel){
    var p = T3D.panel;
    try{ p.mesh.removeFromParent(); p.mesh.geometry.dispose(); p.mesh.material.dispose(); p.tex.dispose(); }catch(_){}
  }
  if(globalThis.__cjHandBox){ globalThis.__cjHandBox = null; if(T3D.scene && T3D.scene.invalidate) T3D.scene.invalidate(); }
  t3dRbMatBack();
  t3dRbFlat(true);
  T3D.mapMesh = null; T3D.mapTex = null; T3D.mapCan = null; T3D.mapTexWH = ''; T3D.mapM = null; T3D.mapZ = 1; T3D.gbar = null; T3D.others = null;
  T3D.panel = null; T3D.colRect = null;
  if(T3D.rbStrip){ t3dHandCutOff(T3D.rbStrip); if(T3D.rbStrip.parentNode) T3D.rbStrip.parentNode.removeChild(T3D.rbStrip); }
  T3D.rbStrip = null; T3D.rbStripRect = null;
}

/* ---- your seat as Rebirth lays it (the author) ----
   "make the Field take up the WHOLE screen, and the other stuff just floats superimposed on top of it (as you move your
   view around the board the other stuff just stays in view)": the Field, its map, is the whole of your seat (at a
   table, the shared Field's box past your column, as wide as the rest of the seat, along its top: its spots are every
   screen's, cat_rbtable.js); over it, staying where they are as the map pans and zooms, one box in the shape of an L
   along the bottom left (the author: "put all of them in the same box ... move the left column to the bottom ... and
   connect it to the combined box so it creates an L shape"):
   - the bottom of the L along the table's bottom edge, from the column's left: the Deck and the Grave (a DM's piles the
     same) at its foot with your Hand's dropdown and its Shown / Hidden over them (t3dRbStripPlace), then the Essence (a
     DM's drawn row the same), then the Passives at its right (cat_testdeck.js gear: Background, Ongoing, Armament,
     Consumable; its own section as on the flat table, while it holds a card; the author named it, session 101), a thin
     line between each;
   - your column standing on it at the left (cat_table3d.js t3dColPlace, colBottom) (the author, session 101: "move
     the left hand column stuff UP ... THEN move the "Hand" dropdown and the "Show" button to be ABOVE the "Deck" and
     "Grave" spots");
   - your Hand at the right of the box (ConJure's fan held to that room: t3dRbHandBox).
   The box is one panel in the column's own look (t3dRbPanels) a little over the map, the column's own page laid on it,
   its cards, piles, names and counts over it (lane.lift, pile.z: make_conjure3d.py ADAPT); a card of the map that goes
   under it is under it, seen through it as the map is; the map's own page (its tokens, the buttons on its cards) is cut
   away under the box and your Hand, where the table and the column take the pointer (t3dRbHoles). */
var T3D_RB_PANEL_Z = .08;                                     /* the box's height over the map, in the seat's units */
var T3D_RB_LIFT = .12;                                        /* the parts' on it: over the box, the map's cards under */
var T3D_RB_BAR = .62;                                         /* the box's share of the room past the column; the rest the Hand's */
var T3D_RB_GEAR_MAX = .4;                                     /* the Passives' share of the cards' room in it, at most */
var T3D_RB_GEAR_MORE = 1.15;                                  /* and that much more of it, taken from the Essence (the author) */
function t3dRbGeom(d, ctx, cardH, colW){
  if(!t3dRb() || !ctx || !ctx.home || !d || !d.lanes || d.lanes.length < 3 || !d.piles) return null;
  var w = d.w, h = d.h, u = d.u, m = d.m, P = .12 * u, GAP = .2 * u, P2 = .3 * u, SEP = .3 * u;
  /* a table not yet given its size lays out once with no room (its unit below nothing): ConJure's own until it has */
  if(!(u > 0 && w > 0 && h > 0)) return null;
  /* Table mode: the map alone, the whole of the seat; the rest far off the table, past the camera's reach */
  if(TM.on){
    var off = function(l){ return Object.assign({}, l, { x0: 1e4, x1: 1e4 + .01, y0: -1e4, y1: -1e4 - .01 }); };
    return Object.assign({}, d, {
      lanes: [t3dRbLane(Object.assign({}, d.lanes[0], { x0: -w / 2, x1: w / 2, y0: h / 2, y1: -h / 2, cardH: cardH }), cardH), off(d.lanes[1]), off(d.lanes[2])],
      piles: d.piles.map(function(p){ return Object.assign({}, p, { x: 1e4, y: -1e4, yUp: -1e4 }); }), flip: false,
      fanX0: 0, colX0: 0, colX1: 0, colY0: 0, colY1: 0, colBottom: true, colZ: 0
    });
  }
  var left = -w / 2 + m, top = h / 2 - m, bot = -h / 2 + m, xr = w / 2 - m, C = d.lanes;
  /* at a table the shared Field's spots are the same on every screen (cat_rbtable.js tdRbFreeSpot), so none may lie
     under your column: its box starts past it */
  var map = t3dRbLane(Object.assign({}, C[0], { x0: t3dRbTable() ? left + colW + GAP : -w / 2, x1: w / 2, y0: h / 2, y1: -h / 2, cardH: cardH }), cardH);
  /* at a table every card is one size (HANDOFF §76): the Essence's and the Armament's as the shared Field's */
  var ch = (t3dRbTable() && map.cardH0) ? map.cardH0 : (cardH || 3.5), cw = ch * T3D_CARD_ASP;
  var laneH = .57 * u + ch + .2 * u;
  /* the column a little in from the seat's left edge (at the bottom of the screen the seat runs past the window's edge),
     standing on the bottom of the L, which runs from the column's left under it (the author: "move the left hand column
     stuff UP and expand the row for the essence and ongoing/armament cards to take up that new space under it"): the
     row as wide as it was past the column, and the column's width more */
  var cx0 = left + .5 * u, bar = { x0: cx0, y1: bot, y0: bot + laneH + 2 * P };
  var want = Math.max(4 * cw, (xr - (cx0 + colW)) * T3D_RB_BAR) + colW;
  /* the piles at six tenths of the cards' height (ConJure's own are a third of it, small beside them) */
  var pk = (d.ph > 0) ? Math.max(1, .6 * ch / d.ph) : 1, pw = d.pw * pk, ph = d.ph * pk, pg = d.pg * pk, cols = 1;
  d.piles.forEach(function(p){ var a = t3dPileAt(p.kind); if(a[0] >= 0) cols = Math.max(cols, a[0] + 1); });
  var pilesW = 2 * P2 + cols * pw + (cols - 1) * pg;
  var gz = TD.board && TD.board.zones && TD.board.zones.gear, gearOn = t3dRbRole() !== 'dm' && !!(gz && gz.length);
  /* the cards' room, the Essence's and the Passives': the Passives as wide as its cards (at least one, at most its
     share), and 15% more (the author: "increase the amount of room the "Armament" section has by 15% by taking the
     space away from the "Essence" section"), the Essence the rest (each closes its cards up to fit: cat_table3d.js
     t3dSlotFit) */
  var room = want - 2 * P - pilesW - SEP - (gearOn ? SEP : 0);
  var gw = gearOn ? T3D_RB_GEAR_MORE * Math.min(room * T3D_RB_GEAR_MAX, Math.max(1.15 * cw, gz.length * cw * 1.06)) : 0;
  var ew = Math.max(1.2 * cw, room - gw);
  /* the row from its left (the author: "move the "Hand" dropdown, "Shown", and Deck and Grave to the left side of the
     row"): the Deck and the Grave down at the row's foot, their bottoms with the cards', and over them your Hand's
     dropdown and its Shown / Hidden (t3dRbStripPlace), all under your column; then the Essence; then the Passives */
  var px0 = bar.x0, py = bar.y1 + P + .2 * u + ph / 2;
  var piles = d.piles.map(function(p){
    var x = px0 + P2 + pw / 2 + Math.max(0, t3dPileAt(p.kind)[0]) * (pw + pg);
    return Object.assign({}, p, { x: x, y: py, yUp: py + .12 * u, z: T3D_RB_LIFT });
  });
  var strip = { x0: px0 + P2, x1: px0 + pilesW - P2, y0: bar.y0 - P, y1: py + ph / 2 + .25 * u };
  var ess = Object.assign({}, C[1], { x0: px0 + pilesW + SEP, x1: px0 + pilesW + SEP + ew, y0: bar.y0 - P, y1: bar.y1 + P, cardH: ch, lift: T3D_RB_LIFT, fit: true });
  var gear = gearOn ? Object.assign({}, C[2], { x0: ess.x1 + SEP, x1: ess.x1 + SEP + gw, y0: ess.y0, y1: ess.y1, cardH: ch, lift: T3D_RB_LIFT, fit: true })
                    : Object.assign({}, C[2], { x0: 1e4, x1: 1e4 + .01, y0: -1e4, y1: -1e4 - .01 });
  bar.x1 = (gearOn ? gear.x1 : ess.x1) + P;
  /* the thin lines between the parts */
  var seps = [px0 + pilesW + SEP / 2];
  if(gearOn) seps.push(ess.x1 + SEP / 2);
  return Object.assign({}, d, {
    lanes: [map, ess, gear], piles: piles, pw: pw, ph: ph, pg: pg, flip: false, fanX0: cx0 + colW - .3 * u,
    colX0: cx0, colX1: cx0 + colW, colY0: top, colY1: bar.y0, colBottom: true, colZ: T3D_RB_PANEL_Z + .001,
    rbBox: { bar: bar, seps: seps }, rbHand: { x0: bar.x1 + GAP, x1: xr, y: bot }, rbStrip: strip
  });
}
/* The box under the column and the bottom of the L, in your column's own look (testdeck.css .td-play: #0b0b0f at 70%, a
   1px #ffffff1a edge, 12px round its corners, at the column's scale), one piece in the shape of an L, a little over
   the map: drawn after it and before the lanes' frames, so the map is seen through it and the parts on it are over it.
   The column's own page lies on it, its own box unseen (testdeck.css). */
var T3D_RB_PANEL_PX = 40;                                     /* the box's picture: its pixels to the seat's unit */
function t3dRbPanels(){
  var T = T3D.lib && T3D.lib.three, S = T3D.scene, g = S && S.seats ? S.seats.get(TD.side || 'a') : null;
  var d = g && g.geom, box = d && d.rbBox, p = T3D.panel;
  if(!T || !g || !g.group) return;
  if(!box){ if(p) p.mesh.visible = false; return; }
  var b = box.bar, c = T3D.colRect;
  /* the column's part: from its own left to its right (colX1), as tall as it is laid, standing on the bottom of the L */
  var L = { x0: c ? Math.min(c.x0, b.x0) : b.x0, top: c ? Math.max(c.y0, b.y0) : b.y0 };
  var bb = { x0: L.x0, x1: b.x1, y0: L.top, y1: Math.min(b.y1, c ? c.y1 : b.y1) };
  var W = bb.x1 - bb.x0, H = bb.y0 - bb.y1;
  if(!(W > 0 && H > 0)) return;
  if(!p){
    var can = document.createElement('canvas'), tex = new T.CanvasTexture(can);
    tex.colorSpace = 'srgb';
    /* its depth written where it is drawn (the map's cards under it stay under it), not round its corners */
    var mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true, depthWrite: true, alphaTest: .02 });
    p = T3D.panel = { can: can, tex: tex, mesh: new T.Mesh(new T.PlaneGeometry(1, 1), mat), key: '' };
    p.mesh.renderOrder = -9.6;
  }
  if(p.mesh.parent !== g.group) g.group.add(p.mesh);
  var r2 = function(v){ return Math.round(v * 100); };
  var key = [bb.x0, bb.x1, bb.y0, bb.y1, b.x0, b.y0, d.colX1].concat(box.seps).map(r2).join(',') + '|' + r2(d.colX1 - d.colX0);
  if(p.key !== key){ p.key = key; t3dRbPanelDraw(p, bb, b, box.seps, d.colX1 - d.colX0, d.u, d.colX1); }
  p.mesh.visible = true;
  p.mesh.position.set((bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2, T3D_RB_PANEL_Z);
  p.mesh.scale.set(W, H, 1);
}
function t3dRbPanelDraw(p, bb, bar, seps, colW, u, cx1){
  var W = bb.x1 - bb.x0, H = bb.y0 - bb.y1, k = Math.min(T3D_RB_PANEL_PX, 2048 / Math.max(W, H, .01));
  var cw = Math.max(8, Math.round(W * k)), chh = Math.max(8, Math.round(H * k));
  /* a new size is a new texture (three.js keeps a texture the size it was first sent: t3dRbTexFit) */
  if(p.can.width !== cw || p.can.height !== chh){ p.can.width = cw; p.can.height = chh; p.tex.dispose(); }
  var x = p.can.getContext('2d');
  if(!x) return;
  var col = document.querySelector('#tdBoard .td-half-mine > .td-play'), cpx = (col && col.offsetWidth) || 172;
  var px = Math.max(0, k * colW / cpx), rad = 12 * px, b = Math.max(1, px);
  /* the seat's units to the picture's pixels, the edge's half inside it */
  var X = function(v){ return b / 2 + (v - bb.x0) / W * (cw - b); }, Y = function(v){ return b / 2 + (bb.y0 - v) / H * (chh - b); };
  var pts = bb.y0 > bar.y0 + .01
    ? [[X(bb.x0), Y(bb.y0)], [X(cx1), Y(bb.y0)], [X(cx1), Y(bar.y0)], [X(bar.x1), Y(bar.y0)], [X(bar.x1), Y(bb.y1)], [X(bb.x0), Y(bb.y1)]]
    : [[X(bb.x0), Y(bar.y0)], [X(bar.x1), Y(bar.y0)], [X(bar.x1), Y(bb.y1)], [X(bb.x0), Y(bb.y1)]];
  x.clearRect(0, 0, cw, chh);
  x.beginPath();
  var n = pts.length, s = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
  x.moveTo(s[0], s[1]);
  for(var i = 0; i < n; i++){
    var a = pts[i], c = pts[(i + 1) % n], e = Math.min(rad, Math.hypot(c[0] - a[0], c[1] - a[1]) / 2, Math.hypot(a[0] - pts[(i + n - 1) % n][0], a[1] - pts[(i + n - 1) % n][1]) / 2);
    x.arcTo(a[0], a[1], c[0], c[1], Math.max(0, e));
  }
  x.closePath();
  x.fillStyle = 'rgba(11,11,15,.7)';
  x.fill();
  x.lineWidth = b;
  x.strokeStyle = 'rgba(255,255,255,.1)';
  x.stroke();
  /* the thin lines between the Essence, the Armament and the piles */
  x.beginPath();
  seps.forEach(function(v){ x.moveTo(X(v), Y(bar.y0) + 8 * px); x.lineTo(X(v), Y(bar.y1) - 8 * px); });
  x.stroke();
  p.tex.needsUpdate = true;
}
/* Where the Field's own buttons (at a table, Unlock and Lock for your cards on the shared Field: cat_table3d.js t3dBars)
   start: at the map's top, past where your column is laid, as its name is unseen; null where the seat is not laid so. */
function t3dRbBarAt(){
  var S = T3D.scene, g = S && S.seats ? S.seats.get(TD.side || 'a') : null, d = g && g.geom, r = d && d.rbBox ? t3dRbMapRect() : null;
  return r ? { x: Math.max(r.x0, d.colX1) + .3 * d.u, y: r.y0 - .2 * d.u } : null;
}
/* The Field's own frame, name and count unseen (the map is the Field); the other lanes' names and counts over the box,
   their dashed frames only while a card is being dragged (where it may go), else the box is one box (the author). */
function t3dRbDecor(){
  var S = T3D.scene, g = S && S.seats ? S.seats.get(TD.side || 'a') : null;
  if(!g || !g.geom || !(g.geom.rbBox || TM.on)) return;
  var hand = S.hand, drag = !!(T3D.drag || (typeof _tdDrag !== 'undefined' && _tdDrag && _tdDrag.uid) || (hand && hand.gestures && hand.gestures.drag));
  [g.zones, g.labels, g.counts].forEach(function(a, j){
    if(!a) return;
    if(a[0] && a[0].visible) a[0].visible = false;
    for(var i = 1; i < a.length; i++){
      if(!a[i]) continue;
      if(a[i].renderOrder !== 1) a[i].renderOrder = 1;
      if(j === 0 && a[i].visible !== drag) a[i].visible = drag;
    }
  });
}
function t3dRbHandBox(){
  var S = T3D.scene, me = TD.side || 'a', g = S && S.seats ? S.seats.get(me) : null, hr = g && g.geom && g.geom.rbHand, box = null;
  if(hr && S.canvas){
    var cv = S.canvas.getBoundingClientRect(), a = t3dWorldScr(me, hr.x0, hr.y, 0), b = t3dWorldScr(me, hr.x1, hr.y, 0);
    if(a && b && cv.width > 0){
      var f0 = Math.max(0, (a.x - cv.left) / cv.width), f1 = Math.min(1, (b.x - cv.left) / cv.width), k = t3dRbHandK(S, cv);
      if(f1 - f0 > .1) box = { cx: Math.round(((f0 + f1) / 2 - .5) / k * 1000) / 1000, w: Math.round((f1 - f0) / k * 1000) / 1000 };
    }
  }
  var was = globalThis.__cjHandBox || null;
  if(was ? (box && was.cx === box.cx && was.w === box.w) : !box) return;
  globalThis.__cjHandBox = box;
  if(S && S.invalidate) S.invalidate();
  t3dSoon();
}
/* How far the fan moves on the screen for a share of the table's width it is moved by: a little more than one, as the
   Hand stands nearer the eye than the frame it is laid in (ConJure's perspective). Read from the fan once it has been
   still for T3D_RB_HAND_STILL, no card of it pointed at or held, and then kept for as long as the table is that size.
   Read again and again, it was read while the fan was still easing into place (a pixel a frame and less): a wrong
   reading moved the fan, which was read again as it moved, and the Hand went back and forth by itself (the author: "the
   cards in your hand on the Rebirth table glitch going back and forth randomly"). */
var T3D_RB_HAND_K = 1.15;                                     /* until it is read */
var T3D_RB_HAND_STILL = 500;                                  /* ms */
function t3dRbHandK(S, cv){
  var was = globalThis.__cjHandBox, hand = S.hand, k = T3D.handK || T3D_RB_HAND_K, now = performance.now();
  var size = Math.round(cv.width) + 'x' + Math.round(cv.height);
  if(T3D.handKAt === size) return k;
  if(!was || Math.abs(was.cx) < .05 || !hand || hand.hover || (hand.gestures && hand.gestures.drag)){ T3D.handMid = null; return k; }
  var r = t3dRbHandRect();
  if(!r) return k;
  var mid = (r.l + r.r) / 2;
  if(T3D.handMid == null || Math.abs(mid - T3D.handMid) > .5){ T3D.handMid = mid; T3D.handStill = now; return k; }
  if(now - T3D.handStill < T3D_RB_HAND_STILL) return k;
  var km = (mid - (cv.left + cv.width / 2)) / (was.cx * cv.width);
  T3D.handKAt = size;
  if(km > .6 && km < 1.8) T3D.handK = km;
  return T3D.handK || k;
}
/* Your Hand's cards on the screen, with room over them for a card that rises (pointed at, or the tucked Hand rising),
   down to the table's bottom; null without a Hand. */
function t3dRbHandRect(){
  var S = T3D.scene, hand = S && S.hand, list = (TD.board && TD.board.zones && TD.board.zones.hand) || [];
  if(!hand || !list.length || !S.canvas) return null;
  var l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
  list.forEach(function(it){
    var q = null;
    try{ q = hand.screenQuad(it.uid); }catch(_){}
    (q || []).forEach(function(p){ l = Math.min(l, p[0]); r = Math.max(r, p[0]); t = Math.min(t, p[1]); b = Math.max(b, p[1]); });
  });
  if(!isFinite(l)) return null;
  return { l: l - 8, r: r + 8, t: t - 40, b: Math.max(b, S.canvas.getBoundingClientRect().bottom) + 8 };
}
/* Where the map's page is cut away, in its own pixels (w by h, laid on r): under the box (your column and the bottom
   of the L) and your Hand. Holes never overlap (the clip path's even-odd rule would fill them again). */
function t3dRbHoles(view, r, w, h){
  var S = T3D.scene, g = S && S.seats ? S.seats.get(TD.side || 'a') : null, d = g && g.geom, out = [];
  if(!d || !d.rbBox) return out;
  var X = function(x){ return (x - r.x0) / (r.x1 - r.x0) * w; }, Y = function(y){ return (r.y0 - y) / (r.y0 - r.y1) * h; };
  var add = function(x0, y0, x1, y1){
    x0 = Math.max(0, Math.min(w, x0)); x1 = Math.max(0, Math.min(w, x1));
    y0 = Math.max(0, Math.min(h, y0)); y1 = Math.max(0, Math.min(h, y1));
    if(x1 - x0 > .5 && y1 - y0 > .5) out.push([x0, y0, x1, y1]);
  };
  /* a part of the box where it is seen: at its own height over the map (T3D_RB_PANEL_Z), through the table's perspective,
     onto the map's page (laid just over the map), and a pixel round; cut at the map's plane it fell short of the box's
     edges, and the map's page (a card's glow and its effects, its Resolve) was seen over the box there */
  var me = TD.side || 'a';
  var world = function(q){
    if(!q) return;
    var pts = [[q.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [q.x0, q.y1]].map(function(p){
      var s = t3dWorldScr(me, p[0], p[1], T3D_RB_PANEL_Z);
      return s ? t3dMapLocal(view, s.x, s.y) : null;
    });
    if(pts.every(function(p){ return !!p; })){
      var xs = pts.map(function(p){ return p.x; }), ys = pts.map(function(p){ return p.y; });
      add(Math.min.apply(null, xs) - 1, Math.min.apply(null, ys) - 1, Math.max.apply(null, xs) + 1, Math.max.apply(null, ys) + 1);
    } else add(X(q.x0), Y(q.y0), X(q.x1), Y(q.y1));
  };
  /* the bottom of the L and the column's part on it, as the box is drawn (t3dRbPanels): the column's cut down to the
     bottom's top, the two never overlapping */
  var bar = d.rbBox.bar, c = T3D.colRect;
  var Lx0 = c ? Math.min(c.x0, bar.x0) : bar.x0, Ltop = c ? Math.max(c.y0, bar.y0) : bar.y0, foot = Math.min(bar.y1, c ? c.y1 : bar.y1);
  var n0 = out.length;
  world({ x0: Lx0, x1: bar.x1, y0: bar.y0, y1: foot });
  var barTop = out.length > n0 ? out[out.length - 1][1] : null;
  if(c && Ltop > bar.y0 + .01){
    var n1 = out.length;
    world({ x0: Lx0, x1: d.colX1, y0: Ltop, y1: bar.y0 });
    if(out.length > n1 && barTop != null){
      var q = out[out.length - 1];
      q[3] = Math.min(q[3], barTop);
      if(q[3] - q[1] <= .5) out.pop();
    }
  }
  var hb = t3dRbHandRect();
  if(hb){
    var c = [t3dMapLocal(view, hb.l, hb.t), t3dMapLocal(view, hb.r, hb.t), t3dMapLocal(view, hb.r, hb.b), t3dMapLocal(view, hb.l, hb.b)];
    if(c[0] && c[1] && c[2] && c[3]){
      var x0 = Math.max(Math.min(c[0].x, c[3].x), X(bar.x1) + 1);
      add(x0, Math.min(c[0].y, c[1].y), Math.max(c[1].x, c[2].x), Math.max(c[2].y, c[3].y));
    }
  }
  return out;
}
function t3dRbClip(view, holes, w, h){
  var f = function(v){ return Math.round(v * 10) / 10; }, cp = '';
  if(holes.length) cp = "path(evenodd, 'M0 0H" + f(w) + 'V' + f(h) + 'H0Z' + holes.map(function(q){
    return 'M' + f(q[0]) + ' ' + f(q[1]) + 'H' + f(q[2]) + 'V' + f(q[3]) + 'H' + f(q[0]) + 'Z';
  }).join('') + "')";
  if(view._t3dCp !== cp){ view._t3dCp = cp; view.style.clipPath = cp; }
}

/* The map's bar, the board's own, along the top of the table, under the turn rail (40px: testdeck.css). */
var T3D_RAIL_PX = 40;
function t3dRbBar(board){
  var fz = t3dMineZone(board, 'field'), bar = fz ? fz.querySelector(':scope > .td-gbar') : null;
  T3D.gbar = bar || null;
  if(!bar) return;
  bar.classList.add('td-t3d-gbar');
  t3dRbBarSplit(bar);
  t3dRbBarPlace();
}
/* ---- at a table, the others' Hands and Essence (cat_rbtable.js .rb-others), the board's own, in a strip along the top
   under the map's bar: everything they do there they do here (the eye, a Reward given by a drag onto a Hand, the zoom) ---- */
function t3dRbOthers(board){
  var el = board.querySelector(':scope > .rb-table > .rb-others');
  T3D.others = el || null;
  if(!el){ if(board.style.getPropertyValue('--t3d-othersh')){ board.style.removeProperty('--t3d-othersh'); t3dSoon(); } return; }
  var fresh = !el.classList.contains('td-t3d-others') || !el.querySelector(':scope > .td-t3d-obar');
  el.classList.add('td-t3d-others');
  /* the board draws the strip afresh each time: dressed again, and its Hands fitted to the one row */
  if(fresh){ t3dRbOthersDress(el); if(typeof tdFitHands === 'function') tdFitHands(el); }
  t3dRbOthersPlace();
}
/* ---- at a table, the others' Hands in one row (the author) ----
   "only their hand shows up, and the Essence ONLY show up as the small gems of the corresponding colors next to their
   name AND when they're locked they're greyed out ... all of the other players hands ONLY to one row (they just
   compress on the same row), with a Show/Hide button on the left of that row ... AND there's a drop down that says All
   then the rest of the options are each of the other players": each player's Hand (their Armament with it, as the
   Hand's area has it) shares the row, its cards closing up to fit (tdFitHands); their Essence is not drawn, only a
   gem of each Essence's colours by their name (the board's own gem, boardfx.css .td-fx-gem, greyed as a locked one
   is); at the row's left, Show / Hide for the whole row and the list, All or one player, whose Hand then has the
   whole row. Both kept in this browser. Each player's name, turned to read upward as the Hand's own label does, and
   their gems, in columns five tall, stand at the left of their Hand's label (the author; testdeck.css). */
var T3D_OTHERS_PREF = 'conjure-t3d-others';
function t3dRbOthersPref(){
  try{ var v = JSON.parse(localStorage.getItem(T3D_OTHERS_PREF) || '{}'); return v && typeof v === 'object' ? v : {}; }catch(_){ return {}; }
}
function t3dRbOthersSave(v){ try{ localStorage.setItem(T3D_OTHERS_PREF, JSON.stringify(v)); }catch(_){} }
function t3dRbOthersDress(el){
  var boards = typeof tdRbOthers === 'function' ? tdRbOthers() : [], pref = t3dRbOthersPref();
  var seats = boards.map(function(b){ return tdRbSideOf(b); }), focus = seats.indexOf(pref.focus) >= 0 ? pref.focus : '';
  boards.forEach(function(b){
    var seat = tdRbSideOf(b), o = el.querySelector(':scope > .rb-other' + tdSel(seat, 'data-seat'));
    if(!o) return;
    var nm = o.querySelector(':scope > .rb-oname');
    if(nm && !o.querySelector(':scope > .td-t3d-ogems')) nm.insertAdjacentHTML('afterend', t3dRbGemsHTML(b));
    o.classList.toggle('td-t3d-oout', !!focus && seat !== focus);
  });
  if(!el.querySelector(':scope > .td-t3d-obar')) el.insertAdjacentHTML('afterbegin', t3dRbOthersBarHTML(boards, focus, !!pref.hide));
  el.classList.toggle('td-t3d-ohid', !!pref.hide);
}
/* A gem of each Essence's colours (two for a dual one), in the rainbow's order, greyed while it is locked. */
function t3dRbGemsHTML(b){
  var cols = function(it){ var c = typeof tdFxEssCols === 'function' ? tdFxEssCols(it.card) : []; return c.length ? c : ['grey']; };
  var order = (typeof TD_COLOR_NAMES !== 'undefined' ? TD_COLOR_NAMES : []).map(function(n){ return String(n).toLowerCase(); });
  var rank = function(it){ var i = order.indexOf(cols(it)[0]); return i < 0 ? order.length : i; };
  var list = ((b && b.zones && b.zones.essarea) || []).filter(function(it){
    return it && it.card && !it.anon && (typeof tdIsAnyEssence !== 'function' || tdIsAnyEssence(it.card));
  }).sort(function(a, c){ return rank(a) - rank(c); });
  var col = typeof TDFX_COL !== 'undefined' ? TDFX_COL : {};
  return "<span class='td-t3d-ogems'>" + list.map(function(it){
    var c = cols(it);
    return "<i class='td-t3d-ogem" + (it.locked ? ' is-locked' : '') + "' style='--g1:" + (col[c[0]] || '#9aa0aa') + ';--g2:' + (col[c[1] || c[0]] || '#9aa0aa') + "'"
      + " title='" + e(it.card.name + (it.locked ? ' (locked)' : '')) + "'></i>";
  }).join('') + "</span>";
}
function t3dRbOthersBarHTML(boards, focus, hid){
  var opt = function(v, t){ return "<option value='" + e(v) + "'" + (v === focus ? ' selected' : '') + ">" + e(t) + "</option>"; };
  return "<div class='td-t3d-obar'>"
    + "<button type='button' class='td-t3d-obtn' onclick='t3dRbOthersHide()' aria-pressed='" + (hid ? 'false' : 'true') + "'"
    + " title='" + e(hid ? "Show the other players' Hands" : "Hide the other players' Hands") + "'>" + (hid ? 'Show' : 'Hide') + "</button>"
    + "<select class='td-t3d-osel' onchange='t3dRbOthersFocus(this.value)' aria-label='" + e('Whose Hand to show') + "'"
    + " title='" + e("Every player's Hand, or one player's across the whole row") + "'>"
    + opt('', 'All') + boards.map(function(b){ var s = tdRbSideOf(b); return opt(s, b.name || (typeof tblSeatName === 'function' ? tblSeatName(s) : s)); }).join('')
    + "</select></div>";
}
window.t3dRbOthersHide = function(){ var p = t3dRbOthersPref(); p.hide = !p.hide; t3dRbOthersSave(p); t3dRbOthersApply(); };
/* one player chosen shows the row again */
window.t3dRbOthersFocus = function(v){ var p = t3dRbOthersPref(); p.focus = v || ''; if(v) p.hide = false; t3dRbOthersSave(p); t3dRbOthersApply(); };
function t3dRbOthersApply(){
  var el = T3D.others;
  if(!el || !el.isConnected) return;
  var bar = el.querySelector(':scope > .td-t3d-obar');
  if(bar) bar.remove();
  t3dRbOthersDress(el);
  if(typeof tdFitHands === 'function') tdFitHands(el);
  t3dRbOthersPlace();
}
function t3dRbOthersPlace(){
  var el = T3D.others, board = el && el.isConnected ? document.getElementById('tdBoard') : null;
  if(!board) return;
  var r = board.getBoundingClientRect(), gh = parseFloat(board.style.getPropertyValue('--t3d-gbarh')) || 38;
  var l = Math.round(r.left + 6), t = Math.round(r.top + t3dRbRailPx() + gh), w = Math.round(r.width - 12), key = l + ',' + t + ',' + w;
  if(el._t3dAt !== key){ el._t3dAt = key; el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.width = w + 'px'; }
  var h = (el.offsetHeight || 0) + 6 + 'px';
  if(board.style.getPropertyValue('--t3d-othersh') !== h){
    board.style.setProperty('--t3d-othersh', h); t3dSoon();
    if(typeof tdGfWinsOffBar === 'function') setTimeout(tdGfWinsOffBar, 0);
  }
}
/* The bar and the others' strip together, for the windows kept clear of them (cat_rbgrid.js tdGfBarRect): null but at a
   table on the 3D table. */
function t3dRbTopRect(){
  if(!t3dActive() || !T3D.gbar || !T3D.gbar.isConnected || !T3D.others || !T3D.others.isConnected) return null;
  var a = T3D.gbar.getBoundingClientRect(), b = T3D.others.getBoundingClientRect();
  if(!a.height || !b.height) return null;
  var l = Math.min(a.left, b.left), r = Math.max(a.right, b.right);
  return { left: l, top: a.top, right: r, bottom: b.bottom, width: r - l, height: b.bottom - a.top };
}
window.t3dRbTopRect = t3dRbTopRect;
function t3dRbBarPlace(){
  var bar = T3D.gbar, board = bar && bar.isConnected ? document.getElementById('tdBoard') : null;
  if(!board){ t3dRbRailOut(); return; }
  var r = board.getBoundingClientRect(), l = Math.round(r.left + 6), w = Math.round(r.width - 12);
  var rail = T3D.railEl, mid = bar.querySelector(':scope > .td-t3d-gmid');
  t3dRbRailSet(board, !!(mid && rail && rail.isConnected && rail.innerHTML));
  var t = Math.round(r.top + t3dRbRailPx()), key = l + ',' + t + ',' + w;
  if(bar._t3dAt !== key){
    bar._t3dAt = key; bar.style.left = l + 'px'; bar.style.top = t + 'px'; bar.style.width = w + 'px';
    /* the Record Log and the DM Tools, where nobody has moved them, kept clear of it (cat_rbgrid.js) */
    if(typeof tdGfWinsOffBar === 'function') setTimeout(tdGfWinsOffBar, 0);
  }
  /* the rail over the room kept for it in the middle of the bar's row, that room its width */
  if(T3D.railIn){
    var rw = rail.offsetWidth + 'px';
    if(bar.style.getPropertyValue('--t3d-railw') !== rw) bar.style.setProperty('--t3d-railw', rw);
    var hr = mid.getBoundingClientRect(), x = Math.round(hr.left - r.left) + 'px', y = Math.round(hr.top - r.top) + 'px', rh = Math.round(hr.height) + 'px';
    if(rail.style.left !== x) rail.style.left = x;
    if(rail.style.top !== y) rail.style.top = y;
    if(rail.style.height !== rh) rail.style.height = rh;
  }
  var h = (bar.offsetHeight || 34) + 4 + 'px';
  if(board.style.getPropertyValue('--t3d-gbarh') !== h){ board.style.setProperty('--t3d-gbarh', h); t3dSoon(); }
}
/* ---- the turn rail in the map's bar's row (the author: "move the turn order indicator to the SAME row as the row of
   buttons starting with Squares, Hexes, table size 24x16 ... THEN move the Keyword Special Color Dice Tray buttons
   to the RIGHT of the turn indicator AND make sure the turn indicator STAYS CENTERED in that row ..., and move the
   other stuff to keep it centered") ----
   The bar (the board's own, drawn afresh with the board) is split in three: the room for the rail in the middle, the
   rail its width, laid over it; the same room either side of it. Keyword, Special, Color and the Dice Tray (the bar's
   .td-gmk), with the DM's Persistent tokens and Notes, start just right of the rail; the DM's map tools (Squares,
   Hexes, the size, Grid lines and the fog) are at the left; the rest (your icon, My token,
   + Token, the Ruler and Fit) go to whichever side has less, at the right end or at the left. A side with more than
   its room goes on to a second line, the rail in the middle of both. Its buttons keep everything they do (the board
   finds them by what they are, not where). */
function t3dRbBarSplit(bar){
  if(bar.querySelector(':scope > .td-t3d-gmid')) return;
  var kids = [].slice.call(bar.children), mk = bar.querySelector(':scope > .td-gmk'), i = kids.indexOf(mk);
  if(i < 0) return;
  var sp = bar.querySelector(':scope > .td-gsp'), j = sp ? kids.indexOf(sp) : kids.length;
  var tools = kids.slice(0, i), near = kids.slice(i, j), tail = kids.slice(sp ? j + 1 : j);
  var wide = function(list){ return list.reduce(function(n, k){ return n + k.getBoundingClientRect().width + 6; }, 0); };
  var right = wide(near) <= wide(tools);
  var L = document.createElement('div'), M = document.createElement('div'), R = document.createElement('div');
  L.className = 'td-t3d-gl'; M.className = 'td-t3d-gmid'; R.className = 'td-t3d-gr';
  M.setAttribute('aria-hidden', 'true');
  tools.forEach(function(k){ L.appendChild(k); });
  near.forEach(function(k){ R.appendChild(k); });
  if(sp) (right ? R : L).appendChild(sp);
  tail.forEach(function(k){ (right ? R : L).appendChild(k); });
  bar.appendChild(L); bar.appendChild(M); bar.appendChild(R);
  bar._t3dKids = kids;
  bar.classList.add('td-t3d-gsplit');
}
/* Off the 3D table: the bar as the board drew it, its buttons in their own order. */
function t3dRbBarUnsplit(bar){
  if(!bar.classList.contains('td-t3d-gsplit')) return;
  (bar._t3dKids || []).forEach(function(k){ bar.appendChild(k); });
  bar.querySelectorAll(':scope > :is(.td-t3d-gl,.td-t3d-gmid,.td-t3d-gr)').forEach(function(k){ k.remove(); });
  bar.classList.remove('td-t3d-gsplit');
  bar.style.removeProperty('--t3d-railw');
  bar._t3dKids = null;
}
function t3dRbRailPx(){ return T3D.railIn ? 0 : T3D_RAIL_PX; }
function t3dRbRailSet(board, on){
  on = !!on;
  if(T3D.railIn === on) return;
  T3D.railIn = on;
  board.classList.toggle('td-t3d-railin', on);
  if(!on && T3D.railEl){ T3D.railEl.style.left = T3D.railEl.style.top = T3D.railEl.style.height = ''; }
  t3dSoon();
}
function t3dRbRailOut(){
  var board = document.getElementById('tdBoard');
  if(board && T3D.railIn) t3dRbRailSet(board, false);
}

/* ---- the map's picture under the cards: its own canvas, the Field lane's picture on the table ---- */
function t3dRbMat(view){
  var lib = T3D.lib, S = T3D.scene, T = lib && lib.three, me = TD.side || 'a';
  var can = view.querySelector(':scope > .td-gcan'), g = S && S.seats ? S.seats.get(me) : null;
  if(!T || !can || !g || !g.group) return;
  if(!T3D.mapMesh){
    T3D.mapTex = new T.CanvasTexture(can);
    T3D.mapTex.colorSpace = 'srgb';
    /* The map is drawn into the table, not over it (the author: "I want the field area to be IN the table, NOT super
       imposed on top"): its canvas leaves its grid's squares clear on the 3D table (testdeck.css: no fill), so the
       table's own surface (ConJure's mat: its colour, its glow at the rim, its shade) is the Field's ground, wherever
       the map is moved or zoomed; what is drawn on it (the grid's lines, the paint, a picture, the walls, the fog) takes
       the table's shade, darker toward its foot as the table is (T3D_RB_SHADE of the mat's own: t3dRbMatPlace). */
    var mat = new T.MeshBasicMaterial({ map: T3D.mapTex, toneMapped: false, transparent: true, depthWrite: false });
    T3D.mapShade = { uShadeY: { value: { x: 0, y: 1 } }, uShadeK: { value: T3D_RB_SHADE } };      /* a vec2 as x and y */
    mat.onBeforeCompile = function(sh){
      sh.uniforms.uShadeY = T3D.mapShade.uShadeY;
      sh.uniforms.uShadeK = T3D.mapShade.uShadeK;
      sh.fragmentShader = 'uniform vec2 uShadeY;uniform float uShadeK;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.031, .031, .047), uShadeK * mix(.74, .36, '
        + 'clamp(mix(uShadeY.x, uShadeY.y, vMapUv.y), 0., 1.)));');
    };
    T3D.mapMesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
    /* over the seat's mat (ConJure's: -10), under the lanes' frames (-9), the piles' outlines (-8) and all the rest; the
       parts' panels next (t3dRbPanels) */
    T3D.mapMesh.renderOrder = -9.8;
    T3D.mapCan = can;
  }
  if(T3D.mapMesh.parent !== g.group) g.group.add(T3D.mapMesh);
  /* a board drawn afresh draws the map's canvas afresh: the picture is read from the new one */
  if(T3D.mapCan !== can){ T3D.mapCan = can; T3D.mapTex.image = can; t3dRbTexFit(can); }
  t3dRbMatPlace();
}
/* The map's picture sent to the table again. three.js keeps a picture the size it was first sent (WebGL's texStorage2D
   is fixed): a canvas drawn at another size (a zoom of the browser, a new window size, the map's own size) would be
   cut to the old size, its top left stale and its grid off the cards (the author: "the top is glitched and the visual
   grid doesn't line up with where the actual grid is ... when you change your zoom"). A new size is a new texture. */
function t3dRbTexFit(can){
  if(!T3D.mapTex || !can) return;
  var k = can.width + 'x' + can.height;
  if(T3D.mapTexWH !== k){ if(T3D.mapTexWH) T3D.mapTex.dispose(); T3D.mapTexWH = k; }
  T3D.mapTex.needsUpdate = true;
}
var T3D_RB_SHADE = .4;                                         /* the share of the table's shade the map's drawing takes */
function t3dRbMatPlace(){
  var m = T3D.mapMesh, r = t3dRbMapRect();
  if(!m || !r) return;
  m.visible = true;
  m.position.set((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, .0015);
  m.scale.set(r.x1 - r.x0, r.y0 - r.y1, 1);
  /* the map's foot and top as heights up the table's mat (its own shade runs from its foot to its top) */
  var mat = t3dRbMatOf(m.parent);
  t3dRbMatGrey(mat);
  if(mat && T3D.mapShade){
    var h = mat.scale.y || 1, y0 = mat.position.y - h / 2;
    T3D.mapShade.uShadeY.value.x = (r.y1 - y0) / h; T3D.mapShade.uShadeY.value.y = (r.y0 - y0) / h;
  }
}
/* Rebirth's table is grey, as the map was (the author: "you can make the table grey instead of whatever color so it
   looks similar to the original"): ConJure's mat (its seat's art washed in its colour, a rim glowing in it, a border)
   with a plain grey for its art, chosen so the mat, under ConJure's own shade, is about the dark grey the map was on
   the 3D table (#0c0e12 to #16181c), darker toward its foot and lighter toward its top as the table is; its rim and
   border grey too. ConJure sets its art and border again as it follows the game, so this is set again every frame,
   before the table is drawn (t3dPlace); its rim's colour is the seat's sleeves' too, so the mat is given a grey of its
   own in its place. What was there is put back as Rebirth's table is left (t3dRbMatBack). */
var T3D_RB_MAT_ART = [50, 57, 77];                             /* the art: through ConJure's shade, #0f1014 to #191c24 */
var T3D_RB_MAT_RIM = .42, T3D_RB_MAT_EDGE = [.5, .52, .56, .9];
function t3dRbMatGrey(mat){
  var U = mat && mat.material && mat.material.uniforms, T = T3D.lib && T3D.lib.three;
  if(!U || !T || !U.uArt || !U.uBorder || !U.uAccM) return;
  if(!T3D.rbMatTex){
    var c = document.createElement('canvas'); c.width = c.height = 4;
    var x = c.getContext('2d'); x.fillStyle = 'rgb(' + T3D_RB_MAT_ART.join(',') + ')'; x.fillRect(0, 0, 4, 4);
    T3D.rbMatTex = new T.CanvasTexture(c);
  }
  if(!mat._t3dWas) mat._t3dWas = { acc: U.uAccM, art: U.uArt.value, asp: U.uArtAsp ? U.uArtAsp.value : null };
  if(!mat._t3dAcc){ var a = U.uAccM.value.clone(); a.set(T3D_RB_MAT_RIM, T3D_RB_MAT_RIM, T3D_RB_MAT_RIM); mat._t3dAcc = { value: a }; }
  if(U.uAccM !== mat._t3dAcc) U.uAccM = mat._t3dAcc;
  if(U.uArt.value !== T3D.rbMatTex) U.uArt.value = T3D.rbMatTex;
  var e = T3D_RB_MAT_EDGE, b = U.uBorder.value;
  if(b.x !== e[0] || b.y !== e[1] || b.z !== e[2] || b.w !== e[3]) b.set(e[0], e[1], e[2], e[3]);
  if(!T3D.rbMatOn) T3D.rbMatOn = [];
  if(T3D.rbMatOn.indexOf(mat) < 0) T3D.rbMatOn.push(mat);
}
/* Rebirth's table left: every mat greyed has its own again (ConJure sets its border and art again as it follows the
   game; its rim's colour is put back here). */
function t3dRbMatBack(){
  (T3D.rbMatOn || []).forEach(function(mat){
    var U = mat.material && mat.material.uniforms, w = mat._t3dWas;
    if(!U || !w) return;
    U.uAccM = w.acc;
    if(U.uArt.value === T3D.rbMatTex) U.uArt.value = w.art;
    if(U.uArtAsp && w.asp != null) U.uArtAsp.value = w.asp;
    mat._t3dWas = null;
  });
  T3D.rbMatOn = [];
  if(T3D.rbMatTex){ try{ T3D.rbMatTex.dispose(); }catch(_){} T3D.rbMatTex = null; }
}
/* ConJure's mat of a seat (its picture under everything of the seat: renderOrder -10, with its art). */
function t3dRbMatOf(group){
  if(!group) return null;
  if(group._t3dMat && group._t3dMat.parent === group) return group._t3dMat;
  var out = null;
  group.children.forEach(function(o){ if(!out && o.renderOrder === -10 && o.material && o.material.uniforms && o.material.uniforms.uArt) out = o; });
  group._t3dMat = out;
  return out;
}
function t3dRbMatHide(){ if(T3D.mapMesh) T3D.mapMesh.visible = false; }
/* The map drew itself (cat_rbgrid.js tdGfDraw): its picture on the table is drawn again, and a zoom or a pan lays the
   cards on it out again at once, at their new size and place, with the grid in the same frame: put there, not eased
   there, or they slide behind the grid as it moves (the author: "REALLY ... BAD glitching whenever you zoom in and
   out"). Anything else it drew (the paint, the fog, its picture come) leaves the cards where they are. */
function t3dMapDrawn(view){
  if(!t3dActive() || !view || !view.classList.contains('td-t3d-map')) return;
  if(T3D.mapTex){
    if(T3D.mapCan !== view.querySelector(':scope > .td-gcan')){ T3D.mapCan = view.querySelector(':scope > .td-gcan'); T3D.mapTex.image = T3D.mapCan; }
    t3dRbTexFit(T3D.mapCan);
  }
  if(T3D.scene) T3D.scene.dirty = true;
  var v = typeof GF !== 'undefined' && GF.view ? GF.view : null, at = v ? [v.z, v.cx, v.cy].map(function(n){ return (+n || 0).toFixed(5); }).join(',') : '';
  if(at === T3D.mapAt) return;
  T3D.mapAt = at;
  if(!T3D.scene) return;
  try{ T3D.scene.update(t3dInput()); }catch(e){ return t3dSoon(); }
  t3dRbMapSnap();
  t3dSoon();
}
/* Your seat's cards on the map at their places now (ConJure eases a card to its place: cur after tgt). */
function t3dRbMapSnap(){
  var g = T3D.scene && T3D.scene.seats ? T3D.scene.seats.get(TD.side || 'a') : null;
  if(!g || !g.cards) return;
  g.cards.forEach(function(c){
    if(!c || !c.card || c.card.lane !== 'creatures' || !c.cur || !c.tgt || c.held || c.slam) return;
    c.cur.x = c.tgt.x; c.cur.y = c.tgt.y; c.cur.z = c.tgt.z; c.cur.s = c.tgt.s; c.cur.rz = c.tgt.rz;
    c.pileMove = null; c.turn = null;
  });
  T3D.scene.dirty = true;
}
window.t3dMapDrawn = t3dMapDrawn;

/* ---- the map's page over its place, every frame the table moves ---- */
function t3dRbMapFrame(){
  if(!t3dRb() || !T3D.scene) return;
  var view = t3dRbView(), r = t3dRbMapRect(), me = TD.side || 'a';
  t3dRbBarPlace();
  t3dRbOthersPlace();
  t3dRbPanels();
  t3dRbStripPlace();
  t3dRbDecor();
  t3dRbHandBox();
  t3dRbFlat();
  if(!view || !r) return;
  t3dRbMatPlace();
  if(typeof dunTableFrame === 'function') dunTableFrame(view, r);
  /* the map's tokens and the counters on its cards, in their metal (cat_table3d.js t3dSvgFlat) */
  [].forEach.call(view.querySelectorAll('.td-gtok, .td-cardtok'), t3dSvgFlat);
  var w = view.offsetWidth || 1, h = view.offsetHeight || 1, z = .004;
  var q = [t3dWorldScr(me, r.x0, r.y0, z), t3dWorldScr(me, r.x1, r.y0, z), t3dWorldScr(me, r.x1, r.y1, z), t3dWorldScr(me, r.x0, r.y1, z)];
  if(!q[0] || !q[1] || !q[2] || !q[3]) return;
  var st = t3dHomography(w, h, q);
  T3D.mapM = t3dSquareTo(q);
  T3D.mapWH = { w: w, h: h };
  if(view._t3dSt !== st || view.style.transform !== st){ view._t3dSt = st; view.style.transform = st; }
  t3dRbClip(view, t3dRbHoles(view, r, w, h), w, h);
  /* your Hand's cards over it cut out (cat_table3d.js t3dHandCut), its spill past its edge kept */
  t3dHandCut(view, q, w, h, 64);
}
/* Where a point of the screen is on the map's page, in its own pixels (cat_rbgrid.js tdGfLocal), or null where the map
   is not laid on the table. */
function t3dMapLocal(view, x, y){
  if(!t3dActive() || !view || !view.classList || !view.classList.contains('td-t3d-map') || !T3D.mapM || !T3D.mapWH) return null;
  var p = t3dUnmapPt(T3D.mapM, x, y);
  return p ? { x: p.u * T3D.mapWH.w, y: p.v * T3D.mapWH.h, w: T3D.mapWH.w, h: T3D.mapWH.h } : null;
}
window.t3dMapLocal = t3dMapLocal;
/* And back: a point of the map's page on the screen. */
function t3dMapScreen(view, lx, ly){
  if(!t3dActive() || !view || !view.classList || !view.classList.contains('td-t3d-map') || !T3D.mapM || !T3D.mapWH) return null;
  return t3dMapPt(T3D.mapM, lx / T3D.mapWH.w, ly / T3D.mapWH.h);
}
window.t3dMapScreen = t3dMapScreen;
/* The map's page unturned for a moment (cat_rbgrid.js tdGfUnscaled: the board measures its cards' places). */
function t3dMapUnlay(fn){
  var view = t3dRbView();
  if(!view || !view.classList.contains('td-t3d-map') || !view.style.transform) return fn();
  var was = view.style.transform;
  view.style.transform = '';
  try{ return fn(); } finally { view.style.transform = was; }
}
window.t3dMapUnlay = t3dMapUnlay;

/* ---- the cards on the map: each 3D card where the board lays out its page card ----
   Through the map's zoom and pan (cat_rbgrid.js tdGfXf: a spot x of the pan is at tx + z·x in the view), as a share of
   the view, onto the map's place on the table. Zoomed in, the cards are larger (the lane's cards held to the page card's
   size: cardFix); one whose middle is outside the view is not drawn. */
function t3dRbCardEl(uid){
  var view = t3dRbView();
  if(!view) return null;
  var k = String(uid).indexOf(T3D_RB_SEP), q = function(s){ return window.CSS && CSS.escape ? CSS.escape(s) : s; };
  if(k > 0) return view.querySelector('.rb-flayer[data-seat="' + q(uid.slice(0, k)) + '"] .td-card[data-uid="' + q(uid.slice(k + 1)) + '"]');
  if(t3dRbTable()) return view.querySelector('.rb-flayer-mine .td-card[data-uid="' + q(uid) + '"]');
  return view.querySelector(':scope > .td-gpan .td-card[data-uid="' + q(uid) + '"]');
}
function t3dRbSlot(slot, stack, lane, lay){
  var c = stack && stack[0];
  if(!c || !lane || !lane.rbMap) return null;
  var el = t3dRbCardEl(c.uid), view = t3dRbView(), r = t3dRbMapRect();
  if(!el || !view || !r) return Object.assign({}, slot, { hide: true });
  var pan = view.querySelector(':scope > .td-gpan'), W = (pan && pan.offsetWidth) || view.offsetWidth, H = (pan && pan.offsetHeight) || view.offsetHeight;
  if(!W || !H) return null;
  var f = typeof tdGfXf === 'function' ? tdGfXf(W, H) : { z: 1, tx: 0, ty: 0 };
  /* the page card's middle, laid out (its own left and top in the pan, unturned), then through the pan */
  var ox = 0, oy = 0, n = el;
  while(n && n !== pan){ ox += n.offsetLeft; oy += n.offsetTop; n = n.offsetParent; }
  var px = ox + el.offsetWidth / 2, py = oy + el.offsetHeight / 2;
  var vx = f.tx + f.z * px, vy = f.ty + f.z * py;
  var vw = tdGfVw(pan), vh = tdGfVh(pan), out = vx < 0 || vy < 0 || vx > vw || vy > vh || (TM.on && !!el.closest('.tm-cov'));
  var mw = r.x1 - r.x0, mh = r.y0 - r.y1;
  /* level on the map: ConJure lifts each card of a lane a little over the one before (BjDOMHQZ2.js: a fiftieth of a
     card's height each), which puts a card off its square in the table's perspective and over the parts' panels; the
     map's cards keep only its few hundredths (eight deep), their order kept */
  var o = lay && lay.slots ? lay.slots.indexOf(slot) : -1, down = (o > 0 && lay.zh > 0) ? .02 * o * lay.zh / T3D_LAYER_Z : 0;
  return Object.assign({}, slot, { x: r.x0 + vx / vw * mw, y: r.y0 - vy / vh * mh, hide: out, layer: (slot.layer || 0) - down });
}
/* The Field lane's cards, at the page card's size (t3dGeom): the table's card height, times the map's zoom. */
function t3dRbLane(lane, cardH){
  if(!t3dRb() || cardH == null) return lane;
  var z = t3dRbZoom(), h0 = cardH;
  /* at a table a card is its share of the box: its height over the box's (1.396 / 14 x 3) of the map's place */
  if(t3dRbTable()){
    var A = (typeof RB_FIELD_ASPECT !== 'undefined') ? RB_FIELD_ASPECT : 3, N = (typeof RB_FIELD_W !== 'undefined') ? RB_FIELD_W : 14;
    var w = lane.x1 - lane.x0, h = lane.y0 - lane.y1;
    var mh = Math.min(h, w / A);
    if(mh > 0) h0 = 1.39609 * A / N * mh;
  }
  if(TM.on) h0 = Math.min(lane.x1 - lane.x0, (lane.y0 - lane.y1) * TM.asp) * TM.f / T3D_CARD_ASP;
  return Object.assign({}, lane, { rbMap: true, cardFix: true, cardH: h0 * z, cardH0: h0 });
}

/* ---- drops ----
   A card the board's own drag carries off the map (cat_testdeck.js tdBindDrag endDrag) and lets go over the table: put
   in the lane, on the pile or in your hand there, as a drop on the table is (t3dDropCard). False where it is not over the
   table (the board finds the zone under it). */
function t3dBoardDrop(d, ev){
  if(!t3dActive() || !T3D.host || !d || !ev) return false;
  var top = document.elementFromPoint(ev.clientX, ev.clientY);
  if(!top || (top !== T3D.host && !T3D.host.contains(top))) return false;
  if(t3dRbDmDrop(d.uid, ev.clientX, ev.clientY)) return true;
  if(!t3dDropCard(d.uid, ev.clientX, ev.clientY, null)) tdRender();
  return true;
}
window.t3dBoardDrop = t3dBoardDrop;
/* A card let go over the map from the table (a lane, a pile, your hand): its top left corner where its middle is let go,
   in percent of the map's page, through its zoom (tdPctIn, which asks the map: cat_rbgrid.js tdGfPctIn). */
function t3dRbPlace(uid, x, y){
  var view = t3dRbView();
  if(!view || typeof tdPctIn !== 'function') return null;
  var loc = t3dMapLocal(view, x, y);
  if(!loc || loc.x < 0 || loc.y < 0 || loc.x > loc.w || loc.y > loc.h) return null;
  var cw = t3dRbCw(), chh = cw * 1.39609;
  /* tdPctIn takes the ghost's top left and the card's own size: its middle is where it is let go (tdGfPctIn) */
  var p = tdPctIn(view, x - cw / 2, y - chh / 2, cw, chh);
  return p ? { x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 } : null;
}
/* A DM's card dragged on the table and let go: over the page (the others' strip, the DM Tools) the board's own drop
   (cat_rbdm.js tdDmBoardDrop: given to that player, into a DM zone of the window); a reward let go on your hand, for a
   DM who plays too, taken into it (tdDmGive), as on the flat table. True when it was taken care of. */
function t3dRbDmDrop(uid, x, y){
  if(!t3dRb() || typeof tdDmMine !== 'function' || !tdDmMine()) return false;
  var at = tdFind(uid);
  if(!at || !at.item.dm) return false;
  var el = document.elementFromPoint(x, y);
  if(el && T3D.host && el !== T3D.host && !T3D.host.contains(el) && typeof tdDmBoardDrop === 'function')
    return tdDmBoardDrop({ uid: uid }, el);
  var hand = T3D.scene && T3D.scene.hand, onHand = false;
  try{ onHand = !!(hand && hand.claims && hand.claims(x, y)); }catch(_){}
  if(onHand && TD.board.role === 'dmp' && typeof tdDmIsReward === 'function' && tdDmIsReward(TD.board, at.item)){
    if(!tdDmGive(uid, TD.side)) tdRender();
    return true;
  }
  return false;
}
/* Is a point of the screen over the map? */
function t3dRbOver(x, y){
  var view = t3dRbView(), loc = view ? t3dMapLocal(view, x, y) : null;
  return !!loc && loc.x >= 0 && loc.y >= 0 && loc.x <= loc.w && loc.y <= loc.h;
}
