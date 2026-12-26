/* ---------- CONJURE'S 3D TABLE ON THE MAIN BOARD (session 101) ----------
   The author: ConJure's table, in full 3D and in its own layout, over the board's own functions. ConJure's table scene
   (src/conjure3d.html, ConJure's BjDOMHQZ2.js class hQ, adapted: tools/conjure3d/make_conjure3d.py ADAPT) draws every
   seat as ConJure draws it, under its perspective camera: the mats, the lanes, the pile row, the fanned hand. It is
   given the board's own state (T3D.vm, built from TD.board and the opponents' halves) and every card's own face
   (cat_stage3d.js td3Face: cat_export.js faceToBlob, a picture of the face as the site draws it).

   The board's zones stay in the page, unseen (testdeck.css #tdBoard.td-3d), so each of its functions still runs as it
   always has: what the 3D table is pointed at, pressed or dropped on is handed to them (tdMove, tdOpenMenu,
   tdOpenPileMenu), and the shortcuts and the Alt zoom ask t3dElAt which card is under the pointer; pointing at a card
   opens the board's flat zoom, ConJure's own standing down (t3dZoomMove). Each seat has a column
   laid on its mat's left (its name and hand, its life's hexagon; on yours, your life's adjusters, Shuffle, Undo, +1, -1,
   Copy, Keyword, Special, Color and the hand's dropdown: t3dCols), the Field's and the Essence's Unlock and Lock lie on
   their lanes (t3dBars), the turn rail runs centred along the top, and the Dice Tray stands in the top row (t3dPlaceMk).

   ConJure's lanes and piles are the site's zones, under the site's names (t3dGeom lays them out):
     Field -> its first lane (creatures), Essence (the area) -> its second (lands); its third (perms) stands down;
     Main Deck, Essence Deck, Wish Deck -> face-down piles (deck, essdeck, wish), Grave, Suspended and Banished -> face-up
     piles (its graveyard, a pile of the site's, its exile), and in Kingdoms the Lord -> its command pile.
   Always the full 3D: no performance mode (the author), no "lite" scene, the perspective camera.
   Rebirth's board is laid by cat_table3d_rb.js; an Encounter's or a Rewards page's board, a spectator's and a phone's keep
   the page's own (t3dWanted). Where there is no WebGL the page's board shows. */
var T3D = { scene: null, lib: null, host: null, piles: '', unhand: null, failed: false, faces: new Map(), due: false,
            down: null, drag: null, hover: null, hoverPile: '', sized: 0, riders: [], mats: [], rideRaf: 0, skin: null,
            skinFor: null, gh: 0, meDown: 0, fitN: 0, near: false, railEl: null, lifeWas: null, cols: {},
            cw: 0, bw: 0, cwKey: '', zoomEl: null, zoomOn: false, zoomT: 0, zoomHeld: false, faceTry: {}, faceLast: new Map() };
var T3D_LANES = ['field', 'essarea'];                        /* ConJure's lanes 0, 1 (its third stands down: t3dGeom; Rebirth's
                                                                Armament: cat_table3d_rb.js t3dRbLaneZone) */
var T3D_LANE_KIND = { field: 'creatures', essarea: 'lands' };
/* Suspended is a pile beside Banished (the author), face up as the Grave is */
var T3D_PILE_ZONE = { deck: 'deck', essdeck: 'essdeck', wish: 'wish', grave: 'grave', susp: 'susp', exile: 'banish', cmdr: 'lord' };
/* The zone a pile stands for, and a lane: the main game's, or Rebirth's (cat_table3d_rb.js: a DM's piles and drawn row). */
function t3dPileZone(kind){ var z = typeof t3dRbPileZone === 'function' ? t3dRbPileZone(kind) : null; return z || T3D_PILE_ZONE[kind]; }
function t3dLaneZone(i){ var z = typeof t3dRbLaneZone === 'function' ? t3dRbLaneZone(i) : null; return z || T3D_LANES[i] || 'field'; }
function t3dLaneIndex(zone){ for(var i = 0; i < 3; i++) if(t3dLaneZone(i) === zone) return i; return -1; }
var T3D_TINT = { red: [196, 92, 92], yellow: [212, 184, 0], green: [92, 158, 110], blue: [123, 156, 218], violet: [178, 152, 240] };

function t3dLib(){ return typeof window.cjTableRun === 'function' ? window.cjTableRun() : null; }
var T3D_TPAD = 18;                                            /* the room over the seats, in pixels (ConJure's: 56) */
/* The table's own switch (the top row's 3D Table button): ConJure's 3D table, or the board as it was (Classic). Kept
   in this browser. On unless switched off. */
var T3D_PREF = 'conjure-table3d';
function t3dPref(){ try{ return localStorage.getItem(T3D_PREF) !== 'off'; }catch(_){ return true; } }
function t3dToggle(){
  var on = !t3dPref();
  try{ if(on) localStorage.removeItem(T3D_PREF); else localStorage.setItem(T3D_PREF, 'off'); }catch(_){}
  if(!on) t3dDrop();
  if(typeof tdRender === 'function') tdRender();
  if(typeof tdRenderBar === 'function') tdRenderBar();
  if(typeof toast === 'function') toast(on ? '3D table' : 'Classic table');
}
window.t3dToggle = t3dToggle;
/* The button, on the main version's board only, and only where the 3D table can be drawn. */
function t3dBtnHTML(){
  if(T3D.failed || typeof window.cjTableRun !== 'function') return '';
  var on = t3dPref();
  return tdTopBtn('table3d', 't3dToggle()', '3D Table', on ? 'Switch to the classic table' : "Switch to ConJure's 3D table",
                  on ? 'on' : '', 'tdT3dBtn', " aria-pressed='" + (on ? 'true' : 'false') + "'");
}
window.t3dBtnHTML = t3dBtnHTML;
/* The main version's board and Rebirth's, on your own and at a table (cat_table3d_rb.js); not an Encounter's or a pool
   page's, nor a spectator's (no board of their own). */
function t3dWanted(){
  if(T3D.failed || typeof TD === 'undefined' || !TD.board || TD.watching || !t3dPref()) return false;
  if(typeof tdIsPool === 'function' && tdIsPool()) return false;
  /* a phone keeps the page's own board (cat_mobile.js), laid out for it */
  if(typeof catIsPhone === 'function' && catIsPhone()) return false;
  return !!document.getElementById('tdBoard');
}
function t3dActive(){ return !!T3D.scene && !T3D.failed; }
/* Your half in the page: the board's own, or at a Rebirth table inside its table (cat_rbtable.js .rb-table). */
function t3dMineHalf(board){
  return board ? (board.querySelector(':scope > .td-half-mine') || board.querySelector(':scope > .rb-table > .td-half-mine')) : null;
}
/* One of your zones in the page; at a Rebirth table the Field is the table's shared one (cat_rbtable.js .rb-field). */
function t3dMineZone(board, z){
  if(z === 'field' && board){ var f = board.querySelector(':scope > .rb-table > .rb-field'); if(f) return f; }
  var h = t3dMineHalf(board);
  return h ? h.querySelector(".td-zone[data-zone='" + z + "']") : null;
}
window.t3dActive = t3dActive;

/* ---- the state ConJure's scene is given ---- */
function t3dRgb(css, dflt){
  var m = /^#?([0-9a-f]{6})$/i.exec(String(css || '').trim());
  if(!m) return dflt;
  var n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function t3dMineRgb(){
  var v = '';
  try{ v = getComputedStyle(document.body).getPropertyValue('--seat-a'); }catch(_){}
  return t3dRgb(v, [232, 201, 106]);
}
/* A card's face, when its picture is ready (else the name-plate ConJure draws while it is not). Kept by the card and the
   address of its art as it stands (td3ArtKey): a face drawn before the card's art could be named (the board drawn from a
   saved game before the cards and their pictures were read) is drawn again once it can be, with its art; the face drawn
   before stays meanwhile (T3D.faceLast), so nothing blinks. */
function t3dFaceOf(item){
  if(!item || !item.card) return null;
  var base = td3Hash(JSON.stringify(item.card)), k = base + '|' + td3ArtKey(item.card);
  var f = T3D.faces.get(k);
  if(f === undefined){
    T3D.faces.set(k, null);
    var card = item.card;
    td3Face(card).then(function(url){ T3D.faces.set(k, url); T3D.faceLast.set(base, url); t3dSoon(); t3dFaceLater(k, card, url); })
      .catch(function(){ T3D.faces.delete(k); });
    return T3D.faceLast.get(base) || null;
  }
  return f || T3D.faceLast.get(base) || null;
}
/* A face drawn before its picture could be read (the art still on its way when the opening hand was drawn) is drawn
   again a little later, and again, until it has it (the author): the one shown meanwhile stays, so nothing blinks; one
   drawn again still without it is not shown at all (each new picture plays the card's arrival on the table, which in
   the hand read as cards shining at random: the author). */
var T3D_FACE_TRIES = 6;
function t3dFaceLater(k, card, url){
  if(!(typeof TD3 !== 'undefined' && TD3.partial && TD3.partial.has(url))){ delete T3D.faceTry[k]; return; }
  var n = T3D.faceTry[k] || 0;
  if(n >= T3D_FACE_TRIES) return;
  T3D.faceTry[k] = n + 1;
  setTimeout(function(){
    if(typeof td3FaceForget === 'function') td3FaceForget(card);
    td3Face(card).then(function(u){
      if(TD3.partial.has(u) && T3D.faces.get(k)){ t3dFaceLater(k, card, u); return; }
      T3D.faces.set(k, u); T3D.faceLast.set(k.split('|')[0], u); t3dSoon(); t3dFaceLater(k, card, u);
    }).catch(function(){});
  }, 1200 * Math.pow(2, n));
}
function t3dName(item){ return (item && item.card && item.card.name) || 'Card'; }
/* A card in a lane, as ConJure's scene reads one. */
function t3dCard(item, lane, i, me){
  var d = item.decl, face = t3dFace(item, me);
  return { uid: item.uid, creature: false, face: face, lane: lane, order: i, slamPT: t3dSlamPT(item), fxPal: t3dFxPal(item),
           /* where a player put it in a free zone (the Field, the Essence): its top left corner in percent (t3dSlot) */
           at: (item.auto === false && item.x != null) ? { x: +item.x, y: +item.y } : null,
           tapped: !!item.locked, faceDown: !face, token: false, commander: false, sick: false,
           power: null, toughness: null, printedPower: null, printedToughness: null, tribes: [], colors: [], plus: 0,
           loyalty: null, walker: null, counters: [], damage: 0,
           /* an attack or a thaumaturgy declared lights it as ConJure lights an attacker; a block as a blocker */
           attacking: d === 'atk' || d === 'thm', attackTarget: null, blocking: d === 'blk',
           blocked: false, attached: [], keywords: [], sickShown: false, haste: false, tapMana: [], dfc: null,
           ptFrom: [], anim: null, dmgOut: null };
}
/* A lane's cards; one Connected beneath another rides under it (ConJure's attached), as on the board. The cards nobody
   placed come first, in a row as ConJure lays them; those a player put somewhere after them, drawn there (t3dSlot). */
function t3dLane(list, lane, me){
  var out = [], byUid = {}, placed = [];
  list.forEach(function(it, i){
    if(it.connectedTo) return;
    var c = t3dCard(it, lane, i, me);
    byUid[it.uid] = c;
    (c.at ? placed : out).push(c);
  });
  out = out.concat(placed);
  list.forEach(function(it, i){
    if(!it.connectedTo) return;
    var host = byUid[it.connectedTo], c = t3dCard(it, lane, i, me);
    if(host) host.attached.push(c); else out.push(c);
  });
  return out;
}
/* What ConJure's scene draws a card's face from: its name, and the picture of the site's face once drawn (art below).
   Another player's face-down card has none (its back shows). Your own shows you its face, as the board does, its
   "Face Down" mark riding on it (t3dRiders): the secret is that its identity never reaches the other machine. */
function t3dFace(item, me){
  if(!item.card || item.anon || (item.down && !me)) return null;
  return { name: t3dName(item), __u: t3dFaceOf(item) };
}
/* A card on a pile (its top, the next few under it), face up. */
function t3dPileCard(item){
  var f = t3dFace(item, true) || { name: t3dName(item), __u: null };
  return { uid: item.uid, name: f.name, face: f, __u: f.__u };
}
function t3dPile(list){
  list = list || [];
  var n = list.length, top = n ? list[n - 1] : null, next = [];
  for(var i = n - 2; i >= 0 && next.length < 4; i--) next.push(t3dPileCard(list[i]));
  return { count: n, top: top ? t3dPileCard(top) : null, next: next };
}
function t3dSeat(board, id, me, name, active){
  var z = board.zones || {}, L = function(k){ return z[k] || []; };
  var lord = L('lord');
  var s = {
    id: id, name: name, life: (board.counters && +board.counters.life) || 0, poison: 0, accent: me ? '--p1' : '--p2',
    alive: true, me: me, active: !!active,
    hand: L('hand').length, library: L('deck').length, decks: { essdeck: L('essdeck').length, wish: L('wish').length },
    graveyard: t3dPile(L('grave')), exile: t3dPile(L('banish')), libraryTop: null,
    command: { cards: lord.map(t3dPileCard), uids: lord.map(function(i){ return i.uid; }), tax: 0 },
    lanes: { creatures: t3dLane(L('field'), 'creatures', me), lands: t3dLane(L('essarea'), 'lands', me), perms: [] },
    susp: t3dPile(L('susp')),
    identity: [], commander: null, warded: false, commanderDamage: {}
  };
  /* Rebirth's own (cat_table3d_rb.js): a DM's piles and drawn row, a table's shared Field */
  return typeof t3dRbSeat === 'function' ? t3dRbSeat(s, board, me) : s;
}
/* The seats: yours first, then each opponent's half. Their ids are the board's sides. */
function t3dVm(){
  var me = TD.side || 'a', turn = typeof tdTurnBoard === 'function' ? tdTurnBoard() : TD.board;
  var foes = typeof tdFoeList === 'function' ? tdFoeList() : [];
  /* at a Rebirth table the others' Hands and Essence are the board's own, along the top (cat_table3d_rb.js) */
  if(typeof t3dRbTable === 'function' && t3dRbTable()) foes = [];
  var seats = [t3dSeat(TD.board, me, true, 'You', turn === TD.board)];
  foes.forEach(function(f){
    if(f && f.side && f.side !== me) seats.push(t3dSeat(f, f.side, false, f.name || 'Opponent', turn === f || (turn && turn.side === f.side)));
  });
  return { me: me, turn: 1, phase: 'main1', combat: false, seats: seats,
           opponents: seats.slice(1).map(function(s){ return s.id; }) };
}
function t3dAccents(vm){
  var out = {}, skin = t3dSkin();
  vm.seats.forEach(function(s){
    /* each seat in its player's colour, yours too (cat_testdeck.js tdSeatColor: the author's sixteen) */
    var k = typeof tdSeatColor === 'function' ? tdSeatColor(s.id) : '';
    out[s.id] = { accent: k && typeof tdPcolRgb === 'function' ? tdPcolRgb(k) : (s.me ? t3dMineRgb() : T3D_TINT.blue), sleeveMode: 0, col: k };
    if(skin) out[s.id].skin = skin;
  });
  T3D.acc = out;                                      /* the columns' name discs wear the same colours (t3dWhoHTML) */
  return out;
}
/* The back (tdBackKind: the Templates page's choice) on every seat's piles, face-down cards and hand, as the board draws
   every face-down card with it. A sleeve is handed to the table's seat sleeve as the site draws it (its gradient
   included); a classic back's picture goes under ConJure's Plain sleeve (tools/sleeves ConjureSleeves.skin,
   .pictureSkin; make_conjure3d.py ADAPT, syncSeat). Null until it is ready: ConJure's own sleeve shows meanwhile. */
function t3dSkin(){
  var k = typeof tdBackKind === 'function' ? tdBackKind() : '';
  if(T3D.skinFor === k) return T3D.skin;
  T3D.skinFor = k; T3D.skin = null;
  var S = window.ConjureSleeves;
  if(!k || !S || typeof S.skin !== 'function') return null;
  var sl = typeof cjSleeveOf === 'function' ? cjSleeveOf(k) : null;
  if(sl){
    if(typeof cjSleevesLib === 'function') cjSleevesLib();          /* the site's gradients, handed over once */
    try{ T3D.skin = S.skin(sl.fam, sl.grad, 'site|' + k); }catch(_){ T3D.skin = null; }
    return T3D.skin;
  }
  var url = t3dBackUrl(k);
  if(url){
    var img = new Image();
    img.onload = function(){
      if(T3D.skinFor !== k) return;
      try{ T3D.skin = S.pictureSkin(img, 'site|' + k); }catch(_){ T3D.skin = null; }
      t3dSoon();
    };
    img.src = url;
  }
  return null;
}
/* A classic back's picture: the still every face-down card on the board wears (card_backs.css .cbk-tok-<key>). */
function t3dBackUrl(k){
  var el = document.createElement('div');
  el.className = 'cbk-tok cbk-tok-' + k;
  el.style.cssText = 'position:absolute;left:-9999px;top:0;width:4px;height:4px';
  document.body.appendChild(el);
  var bg = '';
  try{ bg = getComputedStyle(el).backgroundImage; }catch(_){}
  el.remove();
  var m = /^url\((["']?)(.*)\1\)$/.exec(String(bg || '').trim());
  return m ? m[2] : '';
}
function t3dHand(){
  /* the Hand alone: Rebirth's Armament is its own section on the table (cat_table3d_rb.js t3dRbGeom, the author) */
  var hand = TM.on ? [] : (TD.board.zones && TD.board.zones.hand) || [];
  return { cards: hand.map(function(it){
             return { uid: it.uid, face: t3dFace(it, true) || { name: t3dName(it), __u: null }, kind: 'c', tag: null, token: false };
           }),
           selecting: false, rise: false, casting: null, castAside: false, hidden: false,
           drops: { timeline: false, abilities: false }, gy: false, asking: false, tilt: 1,
           defOf: function(){ return void 0; }, inExile: function(){ return false; } };
}
function t3dInput(){
  var vm = t3dVm();
  T3D.vm = vm;
  return { vm: vm, quiet: false,
           /* the scene asks with the face (a lane's card, the hand's) or the card (a pile's): the site's picture of it */
           art: function(c){ return c && c.__u ? { normal: c.__u } : null; },
           /* while a face is still being drawn, ConJure's own "loading" card shows, not a blank name plate */
           pending: function(c){ return !!c && !c.__u; },
           dev: { mobile: false, duel: null }, key: '2x2', focus: 0, panDrag: null, handLine: null, hand: t3dHand(),
           camera: 'perspective', lite: false, reducedMotion: false, motionLevel: 'calm', seats: t3dAccents(vm),
           /* your seat carried down behind your hand (t3dFitMat; make_conjure3d.py ADAPT, the layout's meDown) */
           meDown: T3D.meDown || 0,
           colorsOf: function(){ return []; }, defOf: function(){ return void 0; },
           combat: { active: false, declarations: [], declaredBy: [], damageDealt: false, damageToPlayers: [] },
           staged: new Set() };
}

/* ---- the scene: made once, kept in the board across its redraws ---- */
function t3dPileKinds(){
  /* Rebirth's: the Deck and the Grave, a DM's DM Deck and DM Grave (cat_table3d_rb.js) */
  if(typeof t3dRb === 'function' && t3dRb()) return t3dRbPileKinds();
  var k = ['exile', 'susp', 'grave', 'wish', 'essdeck', 'deck'];   /* ConJure's order: the rightmost first */
  if(typeof tdHasLord === 'function' && tdHasLord()) k.unshift('cmdr');
  return k;
}
/* The piles a scene is made for, and their names: Kingdoms' Lord, Rebirth's and a Rebirth DM's (cat_table3d_rb.js) */
function t3dPileKey(){ return t3dPileKinds().join(',') + '|' + (typeof t3dRbRole === 'function' ? t3dRbRole() : ''); }
function t3dNames(lib){
  var z = {};
  (typeof tdZones === 'function' ? tdZones() : []).forEach(function(d){ z[d.id] = d.short || d.label; });
  lib.laneLabels.creatures = z.field || 'Field';
  lib.laneLabels.lands = z.essarea || 'Essence';
  lib.laneLabels.perms = '';
  ['deck', 'essdeck', 'wish', 'grave', 'susp'].forEach(function(k){ lib.pileNames[k] = z[k] || k; });
  lib.pileNames.exile = z.banish || 'Banished';
  lib.pileNames.cmdr = 'Lord';
  if(typeof t3dRbNames === 'function') t3dRbNames(lib);
}
function t3dMake(board){
  var lib = t3dLib();
  if(!lib){ T3D.failed = true; return false; }
  T3D.lib = lib;
  var kinds = t3dPileKinds();
  lib.piles.splice(0, lib.piles.length);
  kinds.forEach(function(k){ lib.piles.push(k); });
  T3D.piles = t3dPileKey();
  t3dNames(lib);
  /* the site's layout of every seat, and its column in place of the seat plates (t3dGeom, t3dCols); the seats reach up
     to the turn rail, leaving room for the hand of backs over a board turned over at the top (the author) */
  if(lib.layout){ lib.layout.geom = t3dGeom; lib.layout.slot = t3dSlot; lib.layout.noHeader = true; lib.layout.noZoom = true; }
  /* Rebirth's or the main game's piles: the scene is made for one (t3dSync makes it again for the other) */
  if(lib.frame) lib.frame.tpad = T3D_TPAD;
  var host = document.createElement('div');
  host.className = 'td-t3d';
  board.appendChild(host);
  T3D.host = host;
  t3dSize(board);
  try{
    T3D.scene = new lib.Scene3D(host, false, false);
  }catch(e){
    if(window.console) console.warn('ConJure 3D table: ' + (e && e.message));
    host.remove(); T3D.host = null; T3D.failed = true; return false;
  }
  var hand = T3D.scene.hand;
  if(hand){
    hand.setIntentSink(t3dHandIntent);
    T3D.unhand = lib.bindHand(host, hand);
  }
  /* The page's pieces over the table are laid as the table is drawn, through that frame's own camera (t3dPlace): laid a
     frame apart they shook loose of it while ConJure's camera shook as a card landed (the author: "the left column
     glitch[es] out of place whenever I play a Character") */
  var S = T3D.scene, draw0 = S.draw;
  S.draw = function(){
    try{ t3dPlace(); }catch(e){ if(window.console) console.warn('ConJure 3D table: ' + (e && e.message)); }
    return draw0.apply(this, arguments);
  };
  S.beforeBoard = function(R, k, cam){
    try{ dunTableBoard(R, k, cam); }catch(e){ if(window.console) console.warn('ConJure 3D table: ' + (e && e.message)); }
  };
  t3dBindPointer(host);
  return true;
}
function t3dDrop(){
  if(T3D.rideRaf) cancelAnimationFrame(T3D.rideRaf);
  T3D.rideRaf = 0; T3D.riders = []; T3D.mats = []; T3D.bars = [];
  document.querySelectorAll('#tdBoard .td-t3d-ride').forEach(function(el){ el.classList.remove('td-t3d-ride'); el.style.transform = ''; });
  document.querySelectorAll('#tdBoard .td-t3d-mat').forEach(function(el){ el.classList.remove('td-t3d-mat'); el.style.transform = ''; });
  document.querySelectorAll('#tdBoard .td-t3d-lay').forEach(function(el){ el.classList.remove('td-t3d-lay'); el.style.transform = ''; });
  (T3D.cutEls || []).forEach(function(el){ t3dHandCutOff(el); });
  T3D.cutEls = [];
  t3dGemsDrop();
  if(typeof t3dRbDrop === 'function') t3dRbDrop();
  try{ if(T3D.unhand) T3D.unhand(); }catch(_){}
  try{ if(T3D.scene) T3D.scene.dispose(); }catch(_){}
  if(T3D.host && T3D.host.parentNode) T3D.host.parentNode.removeChild(T3D.host);
  T3D.scene = T3D.host = T3D.unhand = null;
  if(T3D.railEl && T3D.railEl.parentNode) T3D.railEl.parentNode.removeChild(T3D.railEl);
  Object.keys(T3D.cols).forEach(function(id){ var c = T3D.cols[id]; if(c.parentNode) c.parentNode.removeChild(c); });
  T3D.cols = {};
  t3dMkDrop();
  t3dZoomOff();
  var au = document.getElementById('tdT3dAutos'); if(au) au.remove();
  T3D.meDown = 0; T3D.fitN = 0; T3D.near = false;
  var b = document.getElementById('tdBoard');
  if(b) b.classList.remove('td-3d');
}
/* The table fills the room under the board's top. */
function t3dSize(board){
  var top = board.getBoundingClientRect().top + (window.scrollY || 0);
  var h = TM.on ? window.innerHeight : Math.max(560, Math.round(window.innerHeight - Math.max(0, top - (window.scrollY || 0)) - 12));
  if(h !== T3D.sized){ T3D.sized = h; board.style.setProperty('--td3d-h', h + 'px'); }
}
function t3dSoon(){
  if(T3D.due) return;
  T3D.due = true;
  requestAnimationFrame(function(){ T3D.due = false; t3dSync(); });
}
/* Called when the board has drawn itself (cat_stage3d.js's watch): the table follows. */
function t3dSync(){
  if(tmMirrors()) return tmAs(t3dSync, []);
  var board = document.getElementById('tdBoard');
  T3D.syncN = (T3D.syncN || 0) + 1;              /* the page drawn afresh: what is cut out of it is cut again (t3dHandCut) */
  if(!t3dWanted() || !board){ if(T3D.scene) t3dDrop(); else t3dMkDrop(); return false; }
  /* Kingdoms' Lord adds a pile: the scene is made again for it */
  if(T3D.scene && T3D.piles !== t3dPileKey()) t3dDrop();
  if(!T3D.scene && !t3dMake(board)){ t3dMkDrop(); return false; }
  t3dFlatCw(board);
  board.classList.add('td-3d');
  t3dPlaceMk(typeof tdCtrHost === 'function' ? tdCtrHost() : null);
  if(T3D.host && T3D.host.parentNode !== board) board.appendChild(T3D.host);
  t3dSize(board);
  try{ T3D.scene.update(t3dInput()); }catch(e){
    if(window.console) console.warn('ConJure 3D table: ' + (e && e.message));
  }
  t3dFxFlush();                                  /* what was done, told to the table now it has drawn it (t3dFx) */
  t3dRiders(board);
  t3dMats(board);
  t3dGems(board);
  t3dFitMat();
  t3dTuckApply();
  t3dRail(board);
  t3dLifeCue(board);
  t3dCols(board);
  t3dColsFrame();
  t3dBars(board);
  if(typeof t3dRbSync === 'function') t3dRbSync(board);
  t3dRailClear();
  t3dPills(board);
  return true;
}

/* ---- the turn: ConJure's phase rail along the top of the table, on the board's own turn (the author) ----
   ConJure's turn bar (the turn's number, whose it is) and its phase chips, in its look (testdeck.css .td-t3d-rail, from
   ConJure's .phaserail), over the board's own steps and phases (tdSteps). A chip goes to its phase (tdSetPhase), the
   arrow passes the phase (tdPassPhase; in another player's Battle, your priority), the double arrow every phase left in
   the step (tdPassStep, the turn holder's), and the gear holds the automatics: each phase's Pass automatically, and
   Unlock and Draw automatically. The board's own tracker stays in the page, unseen; the rail is drawn from the same
   state whenever the board or its tracker is. */
function t3dRail(board){
  var el = T3D.railEl;
  if(!el){
    el = document.createElement('div');
    el.className = 'td-t3d-rail';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Turn tracker');
    el.addEventListener('click', t3dRailClick);
    T3D.railEl = el;
  }
  if(el.parentNode !== board) board.appendChild(el);
  var html = t3dRailHTML();
  if(html !== el._html){ el._html = html; el.innerHTML = html; }
}
function t3dRailHTML(){
  if(typeof tdTurnOn !== 'function' || !tdTurnOn()) return '';
  var tb = tdTurnBoard(), ro = tb !== TD.board, t = tdTurnOf(tb), steps = tdSteps();
  var who = !ro ? 'Your turn'
    : (typeof TBL !== 'undefined' && TBL.turn && typeof tblSeatName === 'function') ? tblSeatName(TBL.turn) + "'s turn" : 'Their turn';
  var flat = [], cur = 0;
  steps.forEach(function(st){ st.phases.forEach(function(ph, i){
    if(st.id === t.step && i === t.phase) cur = flat.length;
    flat.push({ st: st, ph: ph, i: i });
  }); });
  var chips = steps.map(function(st){
    return "<span class='td-t3d-step'>" + e(st.label) + "</span>" + st.phases.map(function(ph, i){
      var k = 0;
      for(var j = 0; j < flat.length; j++) if(flat[j].st === st && flat[j].i === i){ k = j; break; }
      var cls = k < cur ? ' past' : k === cur ? ' now' : k === cur + 1 ? ' next' : '';
      var auto = typeof tdPassAutoGet === 'function' && tdPassAutoGet(st.id, ph.id);
      return "<button type='button' class='td-t3d-ph" + cls + (auto ? ' auto' : '') + (ro ? ' ro' : '') + "'"
        + " data-act='ph' data-step='" + e(st.id) + "' data-ph='" + i + "'"
        + (k === cur ? " aria-current='step'" : '')
        + " title='" + e(ph.label + ' phase' + (auto ? ' (passed automatically)' : '')) + "'>" + e(ph.label) + "</button>";
    }).join('');
  }).join('');
  var now = flat[cur], passedMine = ro && t.step === 'battle' && typeof tdPassers === 'function' && tdPassers(t)[TD.side];
  var pass = !ro || t.step === 'battle'
    ? (passedMine ? "<span class='td-t3d-passed' title='" + e('You have passed ' + now.ph.label) + "'>Passed</span>"
       : "<button type='button' class='td-t3d-next' data-act='pass' aria-label='Pass' title='"
         + e(ro ? 'Pass priority - ' + now.ph.label + ' is done for you' : 'Pass the ' + now.ph.label + ' phase') + "'>&#8594;</button>")
    : '';
  var passStep = !ro ? "<button type='button' class='td-t3d-next' data-act='step' aria-label='Pass the step' title='"
    + e('Pass every remaining phase of the ' + now.st.label + ' step - this turn only') + "'>&#187;</button>" : '';
  var wait = typeof tdTurnWaitHTML === 'function' ? tdTurnWaitHTML(t) : '';
  return "<div class='td-t3d-turn'><span class='td-t3d-turn-n'>Turn " + t.n + "</span>"
    + "<span class='td-t3d-turn-who" + (ro ? '' : ' mine') + "'>" + e(who) + "</span>" + wait + "</div>"
    + "<div class='td-t3d-steps'>" + chips + "</div>" + pass + passStep
    + "<button type='button' class='td-t3d-next td-t3d-gear' data-act='autos' aria-haspopup='dialog' aria-label='Automatic passes'"
    + " title='Automatic passes: Unlock, Draw, and each phase'>&#9881;</button>";
}
function t3dRailClick(ev){
  var b = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
  if(!b) return;
  var act = b.getAttribute('data-act');
  if(act === 'ph') tdSetPhase(b.getAttribute('data-step'), +b.getAttribute('data-ph') || 0);
  else if(act === 'pass') tdPassPhase();
  else if(act === 'step') tdPassStep();
  else if(act === 'autos') t3dAutos(b);
}
/* The automatics, in a panel under the gear (ConJure's glass): the board's own switches, kept where they always were. */
function t3dAutos(anchor){
  var open = document.getElementById('tdT3dAutos');
  if(open){ open.remove(); return; }
  var p = document.createElement('div');
  p.id = 'tdT3dAutos';
  p.className = 'td-t3d-autos';
  p.setAttribute('role', 'dialog');
  p.setAttribute('aria-label', 'Automatic passes');
  var draw = function(){
    p.innerHTML = tdSteps().map(function(st){
      return "<div class='td-t3d-au-step'>" + e(st.label) + "</div>" + st.phases.map(function(ph){
        var on = tdPassAutoGet(st.id, ph.id), rows = "<div class='td-t3d-au'><button type='button' class='" + (on ? 'on' : '') + "'"
          + " data-au='pass' data-step='" + e(st.id) + "' data-ph='" + e(ph.id) + "' aria-pressed='" + on + "'>" + (on ? 'On' : 'Off') + "</button>"
          + "<span>Pass " + e(ph.label) + " automatically</span></div>";
        if(ph.toggle){
          var a = tdAutoGet(ph.toggle);
          rows += "<div class='td-t3d-au'><button type='button' class='" + (a ? 'on' : '') + "' data-au='auto' data-k='" + e(ph.toggle) + "'"
            + " aria-pressed='" + a + "'>" + (a ? 'On' : 'Off') + "</button><span>"
            + (ph.toggle === 'unlock' ? 'Unlock automatically' : 'Draw automatically') + "</span></div>";
        }
        return rows;
      }).join('');
    }).join('');
  };
  draw();
  p.addEventListener('click', function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest('button[data-au]') : null;
    if(!b) return;
    if(b.getAttribute('data-au') === 'pass') tdPassAutoToggle(b.getAttribute('data-step'), b.getAttribute('data-ph'));
    else tdAutoToggle(b.getAttribute('data-k'));
    draw();
    t3dSoon();
  });
  document.body.appendChild(p);
  var r = anchor.getBoundingClientRect();
  p.style.top = Math.round(r.bottom + 6) + 'px';
  p.style.left = Math.round(Math.max(8, r.right - p.offsetWidth)) + 'px';
  var away = function(ev){
    if(ev.type === 'keydown' && ev.key !== 'Escape') return;
    if(ev.type === 'pointerdown' && (p.contains(ev.target) || anchor.contains(ev.target))) return;
    p.remove();
    document.removeEventListener('pointerdown', away, true);
    document.removeEventListener('keydown', away, true);
  };
  document.addEventListener('pointerdown', away, true);
  document.addEventListener('keydown', away, true);
}
/* Your life's hexagon glows green as it rises and red as it falls, as ConJure's life does (testdeck.css); another
   player's in their column the same (t3dCols). */
function t3dLifeCue(board){
  var v = TD.board && TD.board.counters ? +TD.board.counters.life : NaN, was = T3D.lifeWas;
  T3D.lifeWas = v;
  if(was == null || !isFinite(v) || v === was) return;
  var n = board.querySelector(".td-half-mine .td-ctr-stat[data-ctr='life'] .td-ctr-valbox");
  if(!n) return;
  n.classList.add(v > was ? 'is-up' : 'is-down');
  clearTimeout(T3D.lifeT);
  T3D.lifeT = setTimeout(function(){
    var m = board.querySelector(".td-half-mine .td-ctr-stat[data-ctr='life'] .td-ctr-valbox");
    if(m) m.classList.remove('is-up', 'is-down');
  }, 700);
}

/* ---- your seat reaches down behind your hand, to the bottom of the screen (the author) ----
   Its bottom edge is lowered until it meets the bottom of the table's view: the room the hand stands in is the seat's,
   its piles in the mat beside the hand (t3dGeom). Measured from where the view's bottom meets the table and settled in
   a step or two; again on a resize. */
var T3D_FIT_PX = 0;                                           /* the mat's bottom edge this far inside the view */
function t3dFitMat(){
  var S = T3D.scene, me = TD.side || 'a', g = S && S.seats ? S.seats.get(me) : null;
  var w = S ? S.seatWorld(me) : null;
  if(!g || !g.rect || !w) return;
  var cv = S.canvas.getBoundingClientRect();
  var p = t3dSeatXY(me, cv.left + cv.width / 2, cv.bottom - T3D_FIT_PX);
  if(!p) return;
  /* a line across the table stays level on the screen (the camera only tilts), so the middle of the view's bottom will do.
     The seat eases to its new place (rect, drawn; tgt, where it goes): its bottom edge is where the target puts it. */
  var floor = w.y + p.Y, to = g.tgt || g.rect;
  var want = Math.max(0, (T3D.meDown || 0) + ((to.y - to.h / 2) - floor));
  if(Math.abs(want - (T3D.meDown || 0)) > 0.02 && T3D.fitN < 8){
    T3D.meDown = want; T3D.fitN++;
    t3dSoon();
  } else T3D.fitN = 0;
}

/* ---- your hand: tucked half below the table's bottom edge, rising as the pointer nears it (the author) ----
   Three ways, a dropdown at the bottom of your column, kept in this browser: Default (tucked until the pointer comes near), Always show,
   Always hide. Tucked, a card pointed at still rises whole (ConJure's hover lift), so a tucked hand plays as before. The
   hand eases between the two as it eases into its other heights (make_conjure3d.py ADAPT, BsESmjpb.js hr: drop.tuck). */
var T3D_TUCK = 46;                                            /* percent of a hand card's height lowered: about half of it */
var T3D_HAND_PREF = 'conjure-t3d-hand';                       /* 'show', 'hide'; Default when absent */
function t3dHandMode(){
  var v = null;
  try{ v = localStorage.getItem(T3D_HAND_PREF); }catch(_){}
  return v === 'show' || v === 'hide' ? v : 'auto';
}
function t3dSetHandMode(m){
  try{ if(m === 'show' || m === 'hide') localStorage.setItem(T3D_HAND_PREF, m); else localStorage.removeItem(T3D_HAND_PREF); }catch(_){}
  t3dHandModeSync();
  t3dTuckApply();
}
window.t3dSetHandMode = t3dSetHandMode;
function t3dTuckApply(){
  var hand = T3D.scene && T3D.scene.hand;
  if(!hand || !hand.drop) return;
  var m = t3dHandMode(), v = (m === 'show' || (m === 'auto' && T3D.near)) ? 0 : T3D_TUCK;
  if(hand.drop.tuck !== v){ hand.drop.tuck = v; T3D.scene.invalidate(); }
}
/* Near the hand: over its cards' span (with some room either side) and below a line a little above their tops. The line
   is higher to stay than to come (40px over the risen hand, 70px over the tucked one), so the hand does not flicker at
   its edge. */
function t3dHandNear(x, y){
  var S = T3D.scene, hand = S && S.hand, list = (TD.board && TD.board.zones && TD.board.zones.hand) || [];
  if(!hand || !list.length) return false;
  var l = Infinity, r = -Infinity, t = Infinity;
  list.forEach(function(it){
    var q = null;
    try{ q = hand.screenQuad(it.uid); }catch(_){}
    (q || []).forEach(function(p){ l = Math.min(l, p[0]); r = Math.max(r, p[0]); t = Math.min(t, p[1]); });
  });
  if(!isFinite(t)) return false;
  var cv = S.canvas.getBoundingClientRect();
  return x >= l - 60 && x <= r + 60 && y >= t - (T3D.near ? 40 : 70) && y <= cv.bottom + 40;
}
(function(){
  var seen = function(ev){
    if(!T3D.scene || T3D.failed || t3dHandMode() !== 'auto') return;
    var hand = T3D.scene.hand, g = hand && hand.gestures;
    var near = !!(g && g.drag) || t3dHandNear(ev.clientX, ev.clientY);   /* a card being dragged from it keeps it up */
    if(near !== T3D.near){ T3D.near = near; t3dTuckApply(); }
  };
  window.addEventListener('pointermove', seen, { passive: true });
  document.addEventListener('pointerleave', function(){ if(T3D.near){ T3D.near = false; t3dTuckApply(); } });
  window.addEventListener('blur', function(){ if(T3D.near){ T3D.near = false; t3dTuckApply(); } });
})();
var T3D_HAND_MODES = [['auto', 'Default', 'Tuck your hand away until the pointer comes near'], ['show', 'Always show', 'Always show your hand'],
                      ['hide', 'Always hide', 'Always keep your hand tucked away (a card pointed at still rises)']];
function t3dHandModeSync(){
  var sel = document.querySelector('#tdBoard .td-t3d-handsel select'), m = t3dHandMode();
  if(sel && sel.value !== m) sel.value = m;
}

/* ---- the page's own cards ride on their 3D cards ----
   Every Field and Essence card of the page is laid over its 3D card by a perspective transform onto the four
   corners the table draws it at, every frame while the table moves (testdeck.css .td-t3d-ride), its face and ground
   unseen. What sits on a card rides with it, where it always is on the card, and takes its clicks and menus as it always
   does: its counters, an Action's Resolve button, the "Face Down" and "Revealed" marks, the board's effects (the
   declaration's symbol and stat, the attack's keyword looks, an Essence's gem, the play bursts; ConJure draws the glow).
   And whatever measures a card on the screen (the arrows, the block lines, the effects' sparks, another player's
   pointer) finds it where the table draws it. */
function t3dRiders(board){
  var list = [];
  /* Rebirth's Field is its map, whose page cards lie in the map's own page over the table (cat_table3d_rb.js) */
  var mapped = typeof t3dRb === 'function' && t3dRb();
  board.querySelectorAll(':scope > .td-half .td-zone .td-card[data-uid], :scope > .td-side > .td-half .td-zone .td-card[data-uid], :scope > .rb-table > .td-half-mine .td-zone .td-card[data-uid]').forEach(function(el){
    var zone = el.closest('.td-zone'), z = zone && zone.getAttribute('data-zone');
    if(t3dLaneIndex(z) < 0 || (mapped && z === 'field')){
      if(el.classList.contains('td-t3d-ride')){ el.classList.remove('td-t3d-ride'); el.style.transform = ''; }
      return;
    }
    el.classList.add('td-t3d-ride');
    var r = { el: el, uid: el.getAttribute('data-uid'), seat: t3dSeatOfEl(el), m: null };
    t3dRide(r);                                     /* placed now: an unplaced one would show at the window's corner */
    list.push(r);
  });
  /* An Action or Spell's place beside it (cat_playfx.js .td-pfx-rest: its Resolve button, its circle and ground), a box
     the card's size where it rests, rides on the same 3D card. */
  board.querySelectorAll(':scope > .td-half .td-zone .td-pfx-rest[data-for], :scope > .td-side > .td-half .td-zone .td-pfx-rest[data-for], :scope > .rb-table > .td-half-mine .td-zone .td-pfx-rest[data-for]').forEach(function(el){
    var zone = el.closest('.td-zone'), zz = zone && zone.getAttribute('data-zone');
    if(t3dLaneIndex(zz) < 0 || (mapped && zz === 'field')) return;
    el.classList.add('td-t3d-ride');
    var r = { el: el, uid: el.getAttribute('data-for'), seat: t3dSeatOfEl(el), m: null };
    t3dRide(r);
    list.push(r);
  });
  T3D.riders = list;
  if(!T3D.rideRaf) T3D.rideRaf = requestAnimationFrame(t3dRideFrame);
}
/* The seat a page element is drawn for: its half's. */
function t3dSeatOfEl(el){
  var half = el && el.closest ? el.closest('.td-half') : null;
  return half && half.classList.contains('td-half-foe') ? half.getAttribute('data-seat') : (TD.side || 'a');
}
/* The 3D card's corners as the screen's top left, top right, bottom right, bottom left. */
function t3dRideQuad(uid, seat){
  var q = t3dCardQuad(uid, seat);
  return q ? [q[3], q[2], q[1], q[0]] : null;
}
/* The transform taking a w by h box onto four points (a projective map, as matrix3d). */
function t3dHomography(w, h, p){
  var x0 = p[0].x, y0 = p[0].y, x1 = p[1].x, y1 = p[1].y, x2 = p[2].x, y2 = p[2].y, x3 = p[3].x, y3 = p[3].y;
  var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  var den = dx1 * dy2 - dx2 * dy1, g = 0, k = 0;
  if(Math.abs(den) > 1e-9){ g = (dx3 * dy2 - dx2 * dy3) / den; k = (dx1 * dy3 - dx3 * dy1) / den; }
  var a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  return 'matrix3d(' + [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1]
    .map(function(v){ return +v.toFixed(6); }).join(',') + ')';
}
/* The board's ghost of a card leaving (cat_boardfx.js tdFxGhostOf: the death's tip and burn, a Resolve's flash) is drawn
   in a holder carrying the card's own transform, so it tips and burns where the table drew the card, in perspective. */
function t3dGhostHolder(el){
  if(!t3dActive() || !el || !el.classList || !el.classList.contains('td-t3d-ride') || !el.style.transform) return null;
  var h = document.createElement('div');
  h.className = 'td-t3d-ghosthold';
  h.style.width = (el.offsetWidth || 1) + 'px';
  h.style.height = (el.offsetHeight || 1) + 'px';
  h.style.transform = el.style.transform;
  document.body.appendChild(h);
  return h;
}
window.t3dGhostHolder = t3dGhostHolder;
/* Written only when it moved: most frames nothing does. */
function t3dRide(r){
  if(!r.el.isConnected) return;
  var q = t3dRideQuad(r.uid, r.seat), w = r.el.offsetWidth || 1, h = r.el.offsetHeight || 1;
  var m = q ? t3dHomography(w, h, q) : 'scale(0)';
  if(m !== r.m){ r.m = m; r.el.style.transform = m; }
  t3dHandCut(r.el, q, w, h);
  /* the counters seen on it (its face is the table's) */
  var toks = r.el.querySelectorAll('.td-cardtok');
  for(var i = 0; i < toks.length; i++) t3dSvgFlat(toks[i]);
}
/* ---- an SVG's metal on a piece laid in perspective ----
   Chrome paints an inline SVG's gradients as one flat colour under a perspective transform (every page piece laid on
   the table is: t3dHomography): a stat's orb lost its metal and its shine (the author: "the rendering on the stat icons
   fills seems to be glitch"; in the author's Chrome on playconjure.com the orbs were flat, while the same orb drawn as
   a picture, or with a CSS gradient, under the same transform, was whole). So an SVG with a gradient on a laid piece is
   drawn as a picture of itself (an SVG image, painted apart from the page and then laid), its words left as they are
   (the page's fonts and styles are not a picture's), when it is new: a stat's orb is made new when it changes. */
var T3D_SVG_PX = 6;                                            /* a picture's pixels to the drawing's unit */
var T3D_SVG_PAD = 8;                                           /* its room past its box (an orb's outline and glow), in its units */
function t3dSvgFlat(root){
  if(!root || !root.querySelectorAll) return;
  var list = root.querySelectorAll('svg:not([data-t3d-img])');
  for(var i = 0; i < list.length; i++) t3dSvgPic(list[i]);
}
function t3dSvgPic(svg){
  svg.setAttribute('data-t3d-img', '0');
  /* one held in another is drawn with it; one with no gradient is drawn whole already */
  if(svg.ownerSVGElement || !svg.querySelector('linearGradient, radialGradient')) return;
  var vb = svg.viewBox && svg.viewBox.baseVal, W = vb && vb.width ? vb.width : (+svg.getAttribute('width') || 0);
  var H = vb && vb.height ? vb.height : (+svg.getAttribute('height') || 0);
  if(!(W > 0 && H > 0)) return;
  var x0 = vb && vb.width ? vb.x : 0, y0 = vb && vb.height ? vb.y : 0, P = T3D_SVG_PAD, NS = 'http://www.w3.org/2000/svg';
  var c = svg.cloneNode(true);
  [].forEach.call(c.querySelectorAll('text'), function(t){ t.remove(); });
  c.removeAttribute('class'); c.removeAttribute('style'); c.removeAttribute('data-t3d-img');
  c.setAttribute('xmlns', NS);
  c.setAttribute('viewBox', [x0 - P, y0 - P, W + 2 * P, H + 2 * P].join(' '));
  c.setAttribute('width', String((W + 2 * P) * T3D_SVG_PX));
  c.setAttribute('height', String((H + 2 * P) * T3D_SVG_PX));
  var url;
  try{ url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); }catch(_){ return; }
  var im = document.createElementNS(NS, 'image');
  im.setAttribute('href', url);
  im.setAttribute('x', String(x0 - P)); im.setAttribute('y', String(y0 - P));
  im.setAttribute('width', String(W + 2 * P)); im.setAttribute('height', String(H + 2 * P));
  im.setAttribute('preserveAspectRatio', 'none');
  im.setAttribute('class', 't3d-svgpic');
  im.setAttribute('pointer-events', 'none');                   /* its room past the box is not the drawing's to take */
  /* the drawing itself unseen once the picture is there (kept, as it is read; no frame with neither), its words over it */
  var shapes = svg.querySelectorAll('path, rect, circle, ellipse, line, polyline, polygon, use, image');
  im.addEventListener('load', function(){
    [].forEach.call(shapes, function(k){ k.setAttribute('visibility', 'hidden'); });
  }, { once: true });
  svg.insertBefore(im, svg.firstChild);
  svg.setAttribute('data-t3d-img', '1');
}
/* Every frame: laid as the table draws it (t3dMake's hook), else here, where the table did not draw this frame (it draws
   only what moved). */
function t3dRideFrame(ts){
  T3D.rideRaf = 0;
  if(!T3D.scene) return;
  if(T3D.scene.lastDraw !== ts) t3dPlace();
  T3D.rideRaf = requestAnimationFrame(t3dRideFrame);
}
/* The page's pieces laid over the table where it draws them now: the cards' own page cards, the loose counters and their
   dice, the columns, the lanes' buttons, Rebirth's map, the turn rail clear of the log. */
function t3dPlace(){
  if(!T3D.scene || T3D.placing) return;
  if(tmMirrors()) return tmAs(t3dPlace, []);
  T3D.placing = true;
  try{
    T3D.cvRect = T3D.scene.canvas.getBoundingClientRect();     /* one measure for the frame (t3dScr) */
    T3D.handQs = t3dHandQuads();
    (T3D.riders || []).forEach(t3dRide);
    if(typeof t3dMatFrame === 'function') t3dMatFrame();
    t3dGemFrame();
    t3dColsFrame();
    t3dBarsFrame();
    if(typeof t3dRbMapFrame === 'function') t3dRbMapFrame();
    t3dRailClear();
  } finally {
    T3D.placing = false; T3D.cvRect = null;
  }
}

/* ---- your Hand over everything (the author: "make sure the cards in your Hand are rendered OVER everything else") ----
   ConJure draws your Hand in the table's own picture, and the page's pieces laid over the table lie over that picture:
   an Essence's gem, a card's counters or its Resolve button showed over a card of your Hand you were looking at. So a
   piece a card of your Hand crosses has that card's shape cut out of it (a mask, in the piece's own box, through its
   perspective), and the card shows through it. */
function t3dHandQuads(){
  var hand = T3D.scene && T3D.scene.hand, out = [];
  if(!hand || !hand.cards || typeof hand.screenQuad !== 'function') return out;
  hand.cards.forEach(function(c){
    var q = null;
    try{ q = c && c.uid != null ? hand.screenQuad(c.uid) : null; }catch(_){ q = null; }
    if(!q || q.length !== 4) return;
    var p = q.map(function(a){ return { x: a[0], y: a[1] }; });
    var xs = p.map(function(a){ return a.x; }), ys = p.map(function(a){ return a.y; });
    out.push({ p: p, l: Math.min.apply(null, xs), r: Math.max.apply(null, xs), t: Math.min.apply(null, ys), b: Math.max.apply(null, ys) });
  });
  return out;
}
/* A piece (its box w by h, laid on the screen's four points q: top left, top right, bottom right, bottom left) with your
   Hand's cards over it cut out, or whole where none is. A piece the page keeps unseen, only some of what is in it shown
   (a card's own page card: its counters, its gem, its Resolve button; Rebirth's map: its page and its cursors), has the
   cut made in each piece of it that is seen (t3dCutTargets), a mask taking no hold on an unseen one. What a piece shows
   past its box (a gem's glow, a badge over its edge) is kept: the mask reaches past it all round. */
var T3D_CUT_SEEN = '.td-cardtok,.td-resolve,.td-pfx-u,.td-pfx-o,.td-fx-icon,.td-fx-stat,.td-fx-fangs,.td-fx-banner,.td-fx-shadow,'
                 + '.td-fx-vw,.td-fx-gem,.td-downmark,.td-shownmark,.td-glab,.td-fx-circle,.td-pfx-gb,.td-pfx-gf';
function t3dHandCut(el, q, w, h, reach){
  var hs = T3D.handQs || [], polys = [];
  if(q && q[0] && q[1] && q[2] && q[3] && hs.length){
    var l = Math.min(q[0].x, q[1].x, q[2].x, q[3].x), r = Math.max(q[0].x, q[1].x, q[2].x, q[3].x),
        t = Math.min(q[0].y, q[1].y, q[2].y, q[3].y), b = Math.max(q[0].y, q[1].y, q[2].y, q[3].y);
    var m = null;
    for(var i = 0; i < hs.length; i++){
      var H = hs[i];
      if(H.r < l - 40 || H.l > r + 40 || H.b < t - 40 || H.t > b + 40) continue;
      m = m || t3dSquareTo([q[0], q[1], q[2], q[3]]);
      if(!m) break;
      var pts = [];
      for(var j = 0; j < 4; j++){
        var uv = t3dUnmapPt(m, H.p[j].x, H.p[j].y);
        if(!uv || !isFinite(uv.u) || !isFinite(uv.v)){ pts = null; break; }
        pts.push({ x: uv.u * w, y: uv.v * h });
      }
      if(pts) polys.push(pts);
    }
  }
  var key = polys.length ? (T3D.syncN || 0) + '|' + w + 'x' + h + '|' + polys.map(function(p){
    return p.map(function(a){ return a.x.toFixed(1) + ',' + a.y.toFixed(1); }).join(' ');
  }).join(';') : '';
  if((el._t3dCut || '') === key) return;
  el._t3dCut = key;
  (el._t3dCutOn || []).forEach(t3dMaskOff);
  el._t3dCutOn = [];
  if(!key) return;
  t3dCutTargets(el, w, h).forEach(function(tg){
    var R = reach != null ? reach : Math.max(24, Math.min(160, Math.max(tg.w, tg.h)));
    t3dMaskOn(tg.el, polys.map(function(p){ return p.map(tg.from); }), tg.w, tg.h, R);
    el._t3dCutOn.push(tg.el);
  });
  if(!T3D.cutEls) T3D.cutEls = [];
  if(T3D.cutEls.indexOf(el) < 0) T3D.cutEls.push(el);
}
/* The pieces of el that are seen, each with the way from el's own box into its own (its place in el, its own turn). */
function t3dCutTargets(el, w, h){
  var id = function(p){ return p; };
  if(getComputedStyle(el).visibility === 'visible') return [{ el: el, w: w, h: h, from: id }];
  var list = [].slice.call(el.querySelectorAll(':scope > .td-gpan, :scope > .td-gover, ' + T3D_CUT_SEEN));
  list = list.filter(function(k){
    for(var n = k.parentElement; n && n !== el; n = n.parentElement) if(list.indexOf(n) >= 0) return false;
    return k.offsetWidth > 0 || k.offsetHeight > 0;
  });
  return list.map(function(k){
    var ox = 0, oy = 0, n = k;
    while(n && n !== el){ ox += n.offsetLeft; oy += n.offsetTop; n = n.offsetParent; }
    var cs = getComputedStyle(k), M = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, mm = /^matrix\(([^)]*)\)/.exec(cs.transform || '');
    if(mm){ var v = mm[1].split(',').map(parseFloat); M = { a: v[0], b: v[1], c: v[2], d: v[3], e: v[4], f: v[5] }; }
    var o = (cs.transformOrigin || '0 0').split(' ').map(parseFloat), det = M.a * M.d - M.b * M.c || 1;
    var oX = o[0] || 0, oY = o[1] || 0;
    return { el: k, w: k.offsetWidth || 1, h: k.offsetHeight || 1, from: function(p){
      /* el's box to k's: off its place, about its origin, its turn undone */
      var x = p.x - ox - oX - M.e, y = p.y - oy - oY - M.f;
      return { x: oX + (M.d * x - M.c * y) / det, y: oY + (-M.b * x + M.a * y) / det };
    } };
  });
}
/* A mask on el (its box w by h) with the polygons (el's own pixels) cut out, reaching R past its box all round. */
function t3dMaskOn(el, polys, w, h, R){
  var W = w + 2 * R, H = h + 2 * R, d = polys.map(function(p){
    return 'M' + p.map(function(a){ return (a.x + R).toFixed(1) + ' ' + (a.y + R).toFixed(1); }).join('L') + 'Z';
  }).join('');
  var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + W + "' height='" + H + "'><mask id='k'><rect width='" + W
          + "' height='" + H + "' fill='#fff'/><path d='" + d + "' fill='#000'/></mask><rect width='" + W + "' height='"
          + H + "' fill='#fff' mask='url(#k)'/></svg>";
  var u = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")', st = el.style;
  st.webkitMaskImage = st.maskImage = u;
  st.webkitMaskSize = st.maskSize = W + 'px ' + H + 'px';
  st.webkitMaskPosition = st.maskPosition = (-R) + 'px ' + (-R) + 'px';
  st.webkitMaskRepeat = st.maskRepeat = 'no-repeat';
  st.maskClip = 'no-clip';
}
function t3dMaskOff(el){
  var st = el.style;
  st.webkitMaskImage = st.maskImage = st.webkitMaskSize = st.maskSize = st.webkitMaskPosition = st.maskPosition = '';
  st.webkitMaskRepeat = st.maskRepeat = st.maskClip = '';
}
function t3dHandCutOff(el){
  (el._t3dCutOn || []).forEach(t3dMaskOff);
  el._t3dCutOn = [];
  el._t3dCut = '';
  if(T3D.cutEls){ var i = T3D.cutEls.indexOf(el); if(i >= 0) T3D.cutEls.splice(i, 1); }
}
/* ---- the site's layout of a seat (the author), over ConJure's (make_conjure3d.py ADAPT: the layout's hook) ----
   ConJure works a seat's lanes, piles and plates out of its size; the site then moves them:
   - on yours, a column at the mat's left (your name and hand, your life's hexagon, your controls: t3dCols); on another
     player's, a column at the left of their Essence area (their name and hand, their hexagon), their Field the mat's
     whole width; ConJure's name and life plates stand down;
   - two lanes: the Field across the top, the Essence under it, to the piles;
   - the piles inside the mat at the Essence's right, in two rows of three (the author): Deck, Essence, Wish; under them
     Grave, Suspended, Banished; in Kingdoms the Lord at their left;
   - ConJure's third lane stands down, off the table;
   - another player's board turned over (their Field at the bottom, nearest you, their Essence and piles over it), and
     their hand of backs along its top (make_conjure3d.py ADAPT, the fan). */
var T3D_COL_U = 3.4;                                          /* your column's width, in the seat's units */
var T3D_COL_U_RB = 4.4;                                       /* Rebirth's, holding its three stats (testdeck.css: 172px) */
var T3D_CARD_GROW = 1.5, T3D_CARD_ASP = .716;                 /* the cards half again their flat size; a card's width to height */
/* Rebirth's flat board is one player's, its cards already large: on the table they are the size they are there */
var T3D_CARD_GROW_RB = 1;
/* each pile's place in its block: its column from the left, its row from the top (the Lord between the rows) */
var T3D_PILE_AT = { deck: [0, 0], essdeck: [1, 0], wish: [2, 0], grave: [0, 1], susp: [1, 1], exile: [2, 1], cmdr: [-1, .5] };
function t3dGeom(d, ctx){
  if(!d || !d.lanes || d.lanes.length < 3 || d.mobP || !d.piles) return d;
  var w = d.w, h = d.h, u = d.u, m = d.m, g = .07 * u, flip = !ctx.home;
  /* yours: the column at the left of both lanes; another player's: at the left of their Essence area alone, their Field
     the mat's whole width (the author) */
  var colW = ((typeof t3dRb === 'function' && t3dRb()) ? T3D_COL_U_RB : T3D_COL_U) * u, x0 = -w / 2 + m + colW + 2 * g, fx0 = flip ? -w / 2 + m : x0, xr = w / 2 - m;
  var top = h / 2 - m, bot = -h / 2 + m;
  var C0 = d.lanes[0], C1 = d.lanes[1], C2 = d.lanes[2];
  /* the Field's share of the height as ConJure gives it */
  var share = (C0.y0 - C0.y1) / Math.max(.001, (C0.y0 - C0.y1) + (C1.y0 - C1.y1));
  var span = top - bot - 2 * g, ys = top - span * share - g;
  var pw = d.pw, ph = d.ph, pg = d.pg, lord = d.piles.some(function(p){ return p.kind === 'cmdr'; });
  /* the piles' block: as many columns and rows as their places take (three by two; Rebirth's two side by side) */
  var cols = 1, rows = 1;
  d.piles.forEach(function(p){ var a = t3dPileAt(p.kind); if(a[0] >= 0){ cols = Math.max(cols, a[0] + 1); rows = Math.max(rows, Math.floor(a[1]) + 1); } });
  var rowW = cols * pw + (cols - 1) * pg + (lord ? pw + pg : 0);
  /* the Essence band holds the rows of piles, and a little */
  if(ys - g - bot < rows * ph + (rows - 1) * pg + .3 * u) ys = bot + rows * ph + (rows - 1) * pg + .3 * u + g;
  var py = (bot + ys - g) / 2, bx = xr - cols * pw - (cols - 1) * pg;
  /* the cards the size they are on the flat table for this window, half again (the author; t3dFlatCw), not the lane's
     height: a card's width there is that share of the board's width, here of the table's */
  var grow = (typeof t3dRb === 'function' && t3dRb()) ? T3D_CARD_GROW_RB : T3D_CARD_GROW;
  var cardH = (T3D.cw && T3D.bw && ctx.ww) ? grow * (T3D.cw / T3D.bw) * ctx.ww / T3D_CARD_ASP : null;
  /* Rebirth lays your seat its own way: the Field's map the whole of it, the rest over it (cat_table3d_rb.js) */
  if(typeof t3dRbGeom === 'function'){ var rbL = t3dRbGeom(d, ctx, cardH, colW); if(rbL) return rbL; }
  var lanes = [
    /* Rebirth's Field is its map: its cards the size the map's page draws them (cat_table3d_rb.js t3dRbLane) */
    (typeof t3dRbLane === 'function' ? t3dRbLane : function(l){ return l; })(Object.assign({}, C0, { x0: fx0, x1: xr, y0: top, y1: ys + g, cardH: cardH }), cardH),
    Object.assign({}, C1, { x0: x0, x1: xr - rowW - 2 * g, y0: ys - g, y1: bot, cardH: cardH }),
    /* far off the table, past the camera's reach: its frame, name and count are never seen */
    Object.assign({}, C2, { x0: 1e4, x1: 1e4 + .01, y0: -1e4, y1: -1e4 - .01 })
  ];
  /* at a Rebirth table every card is one size (HANDOFF §76): the Essence's as the shared Field's (cat_table3d_rb.js) */
  if(lanes[0].rbMap && lanes[0].cardH0 && typeof t3dRbTable === 'function' && t3dRbTable()) lanes[1] = Object.assign({}, lanes[1], { cardH: lanes[0].cardH0 });
  /* two rows of three (the author): Deck, Essence, Wish; under them Grave, Suspended, Banished; the Lord at their left.
     A pile pointed at lifts a little, as yours does on ConJure's table. */
  var piles = d.piles.map(function(p){
    var at = t3dPileAt(p.kind);
    var x = bx + pw / 2 + at[0] * (pw + pg), y = py + ((rows - 1) / 2 - at[1]) * (ph + pg);
    return Object.assign({}, p, { x: x, y: y, yUp: y + .12 * u });
  });
  if(flip){
    lanes = lanes.map(function(l, i){ return i === 2 ? l : Object.assign({}, l, { y0: -l.y1, y1: -l.y0, flipL: true }); });
    piles = piles.map(function(p){ return Object.assign({}, p, { y: -p.y, yUp: -p.yUp }); });
  }
  /* the column's place: beside both lanes on yours; beside the Essence area on another player's (turned over, at the top) */
  var out = { lanes: lanes, piles: piles, flip: flip, fanX0: x0 - .3 * u, colX0: -w / 2 + m, colX1: -w / 2 + m + colW };
  if(flip) Object.assign(out, { colY0: -bot, colY1: -(ys - g) });
  else Object.assign(out, { colY0: top, colY1: bot });
  return Object.assign({}, d, out);
}

/* ---- each seat's column: its life hexagon, its name, its hand (the author) ----
   Laid on the column of the seat's mat (t3dGeom), a part of the table, every frame the table moves (t3dColPlace). Yours
   is the play panel itself (the board's own .td-play: your life, its adjusters, Shuffle and Undo, +1, -1 and Copy, all as they
   always are), your name and hand put in it; another player's is drawn here, turned over with their board. */
var T3D_COL_W = 134;                                          /* the column's own width, in pixels, before it is scaled */
function t3dInitials(name){ return String(name || '?').trim().charAt(0) || '?'; }
/* A seat's disc: its player's colour (T3D.acc), their initial in a dark or a white ink as the colour needs; on Rebirth their
   icon's letters (cat_rbgrid.js). Yours is a button that opens your colour's picker (the author: "when the player clicks
   on their icon"; cat_testdeck.js tdColorPopOpen, Rebirth's icon picker on Rebirth). */
function t3dWhoHTML(seat){
  var A = T3D.acc && T3D.acc[seat.id], acc = A ? A.accent : null;
  var bg = acc ? 'rgb(' + acc.join(',') + ')' : 'var(--go)';
  var ink = A && A.col && typeof tdPcolInk === 'function' ? tdPcolInk(A.col) : '#12100a';
  var txt = t3dInitials(seat.name);
  if(REBIRTH && typeof tdGfIconNow === 'function' && typeof tdGfIconOf === 'function'){
    var ic = seat.me ? tdGfIconNow() : tdGfIconOf(seat.id, seat.name);
    if(ic && ic.txt) txt = ic.txt;
  }
  var st = " style='--av:" + bg + ";--avi:" + ink + "'";
  var av = seat.me && !TD.watching
    ? "<button type='button' class='td-t3d-av td-t3d-avme' data-pcolpick='1'" + st
      + " title='" + e(REBIRTH ? 'Your icon and colour: press to change them' : 'Your colour: press to change it') + "'"
      + " aria-label='" + e((REBIRTH ? 'Your icon and colour' : 'Your colour') + ': press to change') + "'>" + e(txt) + "</button>"
    : "<span class='td-t3d-av'" + st + ">" + e(txt) + "</span>";
  /* the name over the life, the hand's size at its right on the same row (the author) */
  return "<div class='td-t3d-who'>" + av
    + "<span class='td-t3d-nm'>" + e(seat.name) + "</span>"
    + "<span class='td-t3d-hand' title='" + e('Cards in hand') + "'><span aria-hidden='true'>&#9995;</span> " + seat.hand + "</span></div>";
}
/* Your life is typed in its hexagon (the author): the board's own set field (cat_testdeck.js .td-ctr-set: Enter sets it,
   Escape leaves it, the arrows step it) lies over the hexagon, unseen, and the hexagon itself shows what is typed, drawn
   as it draws your life (tdStatOrbBox), so its look is the same; left, it shows your life again. */
function t3dLifeIn(row){
  var st = row.querySelector(":scope > .td-ctr-stat[data-ctr='life']"), inp = st && st.querySelector('.td-ctr-set');
  if(!inp || inp._t3d) return;
  inp._t3d = true;
  inp.classList.add('td-t3d-lifein');
  inp.setAttribute('title', 'Type your life and press Enter');
  var draw = function(v){
    var box = st.querySelector('.td-ctr-orbbox'), html = typeof tdStatOrbBox === 'function' ? tdStatOrbBox('life', v) : '';
    if(!box || !html) return;
    var t = document.createElement('div');
    t.innerHTML = html;
    if(t.firstElementChild) box.replaceWith(t.firstElementChild);
  };
  var life = function(){ return (TD.board && TD.board.counters && TD.board.counters.life != null) ? TD.board.counters.life : ''; };
  inp.addEventListener('focus', function(){
    if(inp.value === '') inp.value = String(life());
    st.classList.add('td-t3d-typing');
    try{ inp.select(); }catch(_){}
  });
  inp.addEventListener('input', function(){ draw(inp.value.trim()); });
  inp.addEventListener('blur', function(){
    inp.value = '';
    st.classList.remove('td-t3d-typing');
    if(st.isConnected) draw(life());
  });
}
/* Your hand's three ways, a dropdown at the bottom of your column (the author; Rebirth's over its Deck and Grave:
   cat_table3d_rb.js t3dRbStrip): Default, Always show, Always hide. */
function t3dHandSelEl(row){
  var el = row.querySelector(':scope > .td-t3d-handsel');
  if(!el){
    el = document.createElement('label');
    el.className = 'td-t3d-handsel';
    el.innerHTML = "<span class='td-t3d-hs-lab'>Hand</span><select aria-label='Your hand'>" + T3D_HAND_MODES.map(function(m){
      return "<option value='" + m[0] + "' title='" + e(m[2]) + "'>" + e(m[1]) + "</option>";
    }).join('') + "</select>";
    el.querySelector('select').addEventListener('change', function(ev){ t3dSetHandMode(ev.target.value); });
    row.appendChild(el);
  }
  var sel = el.querySelector('select'), m = t3dHandMode();
  if(sel.value !== m) sel.value = m;
  return el;
}
function t3dCols(board){
  var vm = T3D.vm, seen = {};
  if(!vm) return;
  vm.seats.forEach(function(st){
    if(st.me){
      var mh = t3dMineHalf(board), row = mh ? mh.querySelector('.td-play .td-ctr-row') : null;
      if(!row) return;
      var who = row.querySelector(':scope > .td-t3d-mine');
      if(!who){ who = document.createElement('div'); who.className = 'td-t3d-mine'; row.appendChild(who); }
      var html = t3dWhoHTML(st);
      if(who._html !== html){ who._html = html; who.innerHTML = html; }
      /* your colour's window, if open, kept under your disc as the column is drawn again (cat_testdeck.js) */
      if(typeof tdColorPopKeep === 'function') tdColorPopKeep(who.querySelector('[data-pcolpick]'));
      /* Rebirth's Hand dropdown and Shown / Hidden lie over its Deck and Grave (cat_table3d_rb.js t3dRbStrip), ConJure's
         in your column */
      var hs = (typeof t3dRbStrip === 'function' && t3dRbStrip(board)) || row;
      t3dHandSelEl(hs);
      t3dLifeIn(row);
      if(typeof t3dStatsIn === 'function') t3dStatsIn(row);
      if(typeof t3dShowEl === 'function') t3dShowEl(hs);
      if(typeof t3dEyesEl === 'function') t3dEyesEl(row, TD.board);
      return;
    }
    seen[st.id] = 1;
    var el = T3D.cols[st.id];
    if(!el){
      el = document.createElement('div');
      el.className = 'td-t3d-col';
      el.setAttribute('data-seat', st.id);
      T3D.cols[st.id] = el;
    }
    if(el.parentNode !== board) board.appendChild(el);
    var fb = typeof tdFoeOf === 'function' ? tdFoeOf(st.id) : null;
    var who = t3dWhoHTML(st), eyes = typeof t3dEyesHTML === 'function' ? t3dEyesHTML(fb, true) : '';
    /* drawn again only when what it shows changed: its orb is made with names of its own each time it is made (its
       gradients' ids), so compared whole it was new at every follow of the board, and drawn again, which the board's
       watch took for the board drawing itself (cat_stage3d.js td3Watch), and the table followed again: every frame */
    var key = who + '|' + st.name + '|' + st.life + '|' + eyes;
    if(el._html !== key){
      var orb = typeof tdStatOrbBox === 'function' ? tdStatOrbBox('life', st.life) : '';
      el._html = key;
      el.innerHTML = who + "<div class='td-t3d-col-life' title='" + e(st.name + ': ' + st.life + ' life') + "'>" + orb + "</div>" + eyes;
      var was = el._life;
      el._life = st.life;
      if(was != null && was !== st.life){
        var lb = el.querySelector('.td-t3d-col-life');
        if(lb) lb.classList.add(st.life > was ? 'is-up' : 'is-down');
        clearTimeout(el._lifeT);
        el._lifeT = setTimeout(function(){ var l2 = el.querySelector('.td-t3d-col-life'); if(l2) l2.classList.remove('is-up', 'is-down'); }, 700);
      }
    }
  });
  Object.keys(T3D.cols).forEach(function(id){
    if(!seen[id]){ var el = T3D.cols[id]; if(el.parentNode) el.parentNode.removeChild(el); delete T3D.cols[id]; }
  });
}
/* The column lies on the seat's mat, a part of the table (the author): the panel is mapped onto the column's place on
   the table by a projective transform (as a loose counter is: t3dHomography), so it tilts and recedes with the table
   and moves with it. It keeps its own shape, as wide as the column or narrower where the room is short: yours from the
   column's top (the top left of your Field) down to the bottom of the screen at most; another player's at the left of
   their Essence area (the author), in the middle of it. */
var T3D_HAND_ROOM = 6;                                        /* yours ends this far over the bottom of the screen */
function t3dColPlace(el, seat, mine){
  var S = T3D.scene, g = S.seats ? S.seats.get(seat) : null, d = g && g.geom;
  if(!d || !g.group.visible) return;
  t3dSvgFlat(el);
  /* Rebirth's lies on its box, a little over the map (cat_table3d_rb.js t3dRbGeom: colZ) */
  var w = el.offsetWidth || T3D_COL_W, h = el.offsetHeight || 1, z = d.colZ != null ? d.colZ : .012, q;
  if(d.colX0 == null) return;
  var x0 = d.colX0, x1 = d.colX1, top = d.colY0, bot = d.colY1;
  /* clear of the Hand at the bottom; Rebirth's stands on the bottom edge, the Hand at the right (colBottom) */
  if(mine && !d.colBottom){
    var cv = S.canvas.getBoundingClientRect(), a = t3dWorldScr(seat, (x0 + x1) / 2, bot, 0);
    var p = a ? t3dSeatXY(seat, a.x, Math.min(a.y, cv.bottom - T3D_HAND_ROOM)) : null;
    if(p && p.Y > bot) bot = Math.min(top - .5, p.Y);
  }
  var cw = x1 - x0, ch = cw * h / w;
  if(ch > top - bot){ ch = Math.max(.01, top - bot); cw = ch * w / h; }
  /* yours from the top of the column (Rebirth's from its foot: the author); another player's in the middle of its place */
  var cx = (x0 + x1) / 2, y0 = mine ? (d.colBottom ? bot + ch : top) : (top + bot) / 2 + ch / 2, L = cx - cw / 2, R = cx + cw / 2, B = y0 - ch;
  q = [t3dWorldScr(seat, L, y0, z), t3dWorldScr(seat, R, y0, z), t3dWorldScr(seat, R, B, z), t3dWorldScr(seat, L, B, z)];
  if(!q[0] || !q[1] || !q[2] || !q[3]) return;
  /* yours, where it is on the mat (Rebirth's map is cut away under it: cat_table3d_rb.js t3dRbHoles) */
  if(mine) T3D.colRect = { x0: L, x1: R, y0: y0, y1: B };
  var st = t3dHomography(w, h, q);
  if(el._st !== st){ el._st = st; el.style.transform = st; }
  t3dHandCut(el, q, w, h);
}
function t3dColsFrame(){
  var board = T3D.host && T3D.host.parentNode;
  if(!board || !T3D.vm || !T3D.scene) return;
  T3D.vm.seats.forEach(function(st){
    var mh = st.me ? t3dMineHalf(board) : null, el = st.me ? (mh ? mh.querySelector(':scope > .td-play') : null) : T3D.cols[st.id];
    if(el) t3dColPlace(el, st.id, st.me);
  });
}

/* ---- the Field's and the Essence's own buttons, laid on the table (the author) ----
   Unlock and Lock (cat_testdeck.js .td-zacts: every card of the lane at once) and, on the Essence, the tally of the
   Essence you control (.td-esstally): the board's own, kept where the board draws them and laid on the lane's name row
   on the table, after its name and count, as a counter on a card is (a projective transform), the pair first. Pressed,
   they do as they always have. */
var T3D_BAR_H = .42;                                          /* their height on the table, in the seat's units */
var T3D_BAR_ZONES = ['field', 'essarea'];                     /* ConJure's lanes 0 and 1 */
function t3dBars(board){
  var list = [];
  T3D_BAR_ZONES.forEach(function(z, li){
    var zone = t3dMineZone(board, (typeof t3dLaneZone === 'function') ? t3dLaneZone(li) : z);
    if(!zone) return;
    [].forEach.call(zone.querySelectorAll(':scope > .td-zacts, :scope > .td-esstally'), function(el){
      el.classList.add('td-t3d-lay');
      list.push({ el: el, lane: li, m: null });
    });
  });
  T3D.bars = list;
  t3dBarsFrame();
}
function t3dBarsFrame(){
  var S = T3D.scene, me = TD.side || 'a', g = S && S.seats ? S.seats.get(me) : null, L = S ? S.seatLayout(me) : null;
  if(!g || !L || !T3D.bars || !T3D.bars.length) return;
  var u = L.u, at = {};
  T3D.bars.forEach(function(r){
    if(!r.el.isConnected) return;
    var ln = L.lanes[r.lane];
    if(!ln) return;
    /* Rebirth's Field is its map, its name unseen: its buttons at the map's top, past your column (cat_table3d_rb.js) */
    var rbAt = (r.lane === 0 && typeof t3dRbBarAt === 'function') ? t3dRbBarAt() : null;
    if(at[r.lane] == null){
      /* past the name and its count, as ConJure lays them (its label's measured width: deco tw) */
      var tw = g.deco && g.deco[r.lane] ? (g.deco[r.lane].tw || 0) : 0, n = .36 * u;
      at[r.lane] = rbAt ? rbAt.x : ln.x0 + .2 * u + (tw + 22) * n / 64 + 2.2 * n;
    }
    var w = r.el.offsetWidth || 1, h = r.el.offsetHeight || 1, H = T3D_BAR_H * u, W = H * w / h, x0 = at[r.lane], y0 = rbAt ? rbAt.y : ln.y0 - .04 * u;
    at[r.lane] += W + .2 * u;
    var z = .01 + (ln.lift || 0);                                /* with its lane, where that lies higher */
    var q = [t3dWorldScr(me, x0, y0, z), t3dWorldScr(me, x0 + W, y0, z), t3dWorldScr(me, x0 + W, y0 - H, z), t3dWorldScr(me, x0, y0 - H, z)];
    var m = q[0] && q[1] && q[2] && q[3] ? t3dHomography(w, h, q) : 'scale(0)';
    if(m !== r.m){ r.m = m; r.el.style.transform = m; }
    t3dHandCut(r.el, m === 'scale(0)' ? null : q, w, h);
    t3dSvgFlat(r.el);
  });
}

/* ---- the turn rail clears the Record Log (cat_testdeck.js .td-feed, a window over the board): centred in the room
   the log leaves it, so none of its controls is under the log ---- */
function t3dRailClear(){
  var el = T3D.railEl, feed = document.querySelector('.td-feed');
  if(!el || !el.parentNode) return;
  /* in the middle of Rebirth's bar (cat_table3d_rb.js t3dRbRailRow) it is its own width: the windows keep clear of the bar */
  if(T3D.railIn){ if(el._pad){ el._pad = ''; el.style.padding = ''; } return; }
  var l = 9, r = 9;
  if(feed && !feed.hidden && getComputedStyle(feed).display !== 'none' && getComputedStyle(feed).visibility !== 'hidden'){
    var fr = feed.getBoundingClientRect(), rr = el.getBoundingClientRect();
    if(fr.width && fr.top < rr.bottom && fr.bottom > rr.top && fr.right > rr.left && fr.left < rr.right){
      if(fr.left + fr.width / 2 > rr.left + rr.width / 2) r = Math.max(9, Math.round(rr.right - fr.left + 8));
      else l = Math.max(9, Math.round(fr.right - rr.left + 8));
    }
  }
  var pad = '0 ' + r + 'px 0 ' + l + 'px';
  if(el._pad !== pad){ el._pad = pad; el.style.padding = pad; }
}

/* ---- the Dice Tray in the top row, left of Record Log (the author) ----
   The board's own button, as it is, moved into a place of its own in the row as the counters are drawn (cat_testdeck.js
   tdRenderCounters asks), before anything looks it up by its id. Keyword, Special and Color stay in your column, over the
   hand's dropdown. */
function t3dMkSlot(){
  var slot = document.getElementById('tdT3dMk');
  if(slot) return slot;
  var tools = document.getElementById('tdTblTools');
  if(!tools || !tools.parentNode) return null;
  slot = document.createElement('span');
  slot.className = 'td-th td-t3d-mk';
  slot.id = 'tdT3dMk';
  /* the row the panel's rules dress it by (.td-mkrow-drops .td-dicebtn) */
  slot.innerHTML = "<span class='td-mkrow td-mkrow-drops'></span>";
  tools.parentNode.insertBefore(slot, tools);
  return slot;
}
function t3dPlaceMk(host){
  if(!host || !(t3dActive() || t3dWanted())) return;
  var dice = host.querySelector('.td-ctr-make .td-mkrow-drops > .td-dicebtn'), slot = dice ? t3dMkSlot() : null;
  if(!slot) return;
  var row = slot.querySelector('.td-mkrow-drops');
  row.innerHTML = '';
  row.appendChild(dice);
  if(typeof tdTopRowFit === 'function') tdTopRowFit();
}
window.t3dPlaceMk = t3dPlaceMk;
/* The classic board: back where it was, at the end of the panel's row of lists. */
function t3dMkDrop(){
  var slot = document.getElementById('tdT3dMk');
  if(!slot) return;
  var dice = slot.querySelector('.td-dicebtn'), host = typeof tdCtrHost === 'function' ? tdCtrHost() : null;
  var drops = host ? host.querySelector('.td-ctr-make .td-mkrow-drops') : null;
  if(dice && drops && !drops.querySelector('.td-dicebtn')) drops.appendChild(dice);
  slot.remove();
  if(typeof tdTopRowFit === 'function') tdTopRowFit();
}

/* A card on one of the table's piles (Suspended, the Grave, Banished, the decks), as the box the table draws that pile
   in: an effect that flies a card to where it went (cat_boardfx.js tdFxRect: Crystallize to Suspended) lands on it. */
function t3dPileBoxOf(el){
  if(!t3dActive() || !el || !el.getAttribute || el.classList.contains('td-t3d-ride')) return null;
  var zone = el.closest ? el.closest('.td-zone') : null, z = zone && zone.getAttribute('data-zone');
  if(!el.getAttribute('data-uid') || !z || t3dLaneIndex(z) >= 0) return null;
  var seat = t3dSeatOfEl(el), r = t3dPileRect(seat, z);
  if(!r) return null;
  var q = [t3dWorldScr(seat, r.x0, r.y0, .01), t3dWorldScr(seat, r.x1, r.y0, .01), t3dWorldScr(seat, r.x1, r.y1, .01),
           t3dWorldScr(seat, r.x0, r.y1, .01)];
  if(!q[0] || !q[1] || !q[2] || !q[3]) return null;
  var xs = q.map(function(p){ return p.x; }), ys = q.map(function(p){ return p.y; });
  var l = Math.min.apply(null, xs), t = Math.min.apply(null, ys), w = Math.max.apply(null, xs) - l, h = Math.max.apply(null, ys) - t;
  return { x: l, y: t, w: w, h: h, cx: l + w / 2, cy: t + h / 2 };
}
window.t3dPileBoxOf = t3dPileBoxOf;

/* ---- the Field and the Essence are free, as on the flat table (the author) ----
   A card a player put somewhere keeps its place (cat_testdeck.js: its top left corner in percent of the zone, x and y,
   placed by a person: auto false), drawn there in its lane on the table (make_conjure3d.py ADAPT, the lane's slots);
   on a board turned over, from the lane's bottom. A drag on the table, or a card dropped from the hand, puts it where it
   is let go (t3dPlaceAt), as a drop does on the flat table. */
var T3D_LAYER_Z = .1;                                         /* ConJure's step of a slot's layer (D5FDHq4B2.js layerZ) */
function t3dSlot(slot, stack, lane, lay){
  if(lane && lane.rbMap && typeof t3dRbSlot === 'function') return t3dRbSlot(slot, stack, lane, lay);
  var s = t3dSlotAt(slot, stack, lane, lay);
  if(!s && lane && lane.fit) s = t3dSlotFit(slot, lane, lay);
  /* a lane lying higher over the table (Rebirth's Essence and Armament on their panels: cat_table3d_rb.js t3dRbGeom)
     lifts its cards with it */
  if(lane && lane.lift){ var b = s || slot; s = Object.assign({}, b, { layer: (b.layer || 0) + lane.lift / T3D_LAYER_Z }); }
  return s;
}
/* A card with no place of its own in a lane that keeps its cards inside it (Rebirth's Essence and Armament on their
   panels, cat_table3d_rb.js t3dRbGeom): in a row from the left, closing up to fit as the flat table's do, never past
   the lane's end (ConJure's own row runs on past it, cut off). */
function t3dSlotFit(slot, lane, lay){
  var n = lay && lay.slots ? lay.slots.length : 0, o = n ? lay.slots.indexOf(slot) : -1;
  if(o < 0 || !(lay.zh > 0)) return null;
  var w = lay.zh * T3D_CARD_ASP, lw = lane.x1 - lane.x0, step = n > 1 ? Math.min(w * 1.06, (lw - w) / (n - 1)) : 0;
  return Object.assign({}, slot, { x: lane.x0 + w / 2 + o * Math.max(0, step), hide: false });
}
function t3dSlotAt(slot, stack, lane, lay){
  var c = stack && stack[0], at = c && c.at;
  if(!at || !lane || !lay || !(lay.zh > 0)) return null;
  var h = lay.zh, w = h * T3D_CARD_ASP, lw = lane.x1 - lane.x0, lh = lane.y0 - lane.y1;
  var left = Math.max(lane.x0, Math.min(lane.x1 - w, lane.x0 + at.x / 100 * lw)), cy;
  if(lane.flipL) cy = Math.max(lane.y1, Math.min(lane.y0 - h, lane.y1 + at.y / 100 * lh)) + h / 2;
  else cy = Math.min(lane.y0, Math.max(lane.y1 + h, lane.y0 - at.y / 100 * lh)) - h / 2;
  return Object.assign({}, slot, { x: left + w / 2, y: cy, hide: false });
}
var T3D_FREE_LANE = { field: 0, essarea: 1 };
/* Where a card let go at (x, y) goes in your lane: its top left corner in percent of the lane, from the point it was held
   by (grab: the card's middle less the point, in the seat's units). Null where the zone is not a free lane. */
function t3dPlaceAt(uid, zone, x, y, grab){
  var li = T3D_FREE_LANE[zone], me = TD.side || 'a', S = T3D.scene;
  if(li == null || !S) return null;
  var L = S.seatLayout(me), ln = L && L.lanes && L.lanes[li], p = t3dSeatXY(me, x, y);
  if(!ln || !p) return null;
  var cw = t3dCardWorld(uid, me), h = ln.cardH || (cw && cw.height) || 2 * L.u, w = h * T3D_CARD_ASP;
  var cx = p.X + (grab ? grab.dx : 0), cy = p.Y + (grab ? grab.dy : 0), lw = ln.x1 - ln.x0, lh = ln.y0 - ln.y1;
  var left = Math.max(ln.x0, Math.min(ln.x1 - w, cx - w / 2)), top = Math.min(ln.y0, Math.max(ln.y1 + h, cy + h / 2));
  var r2 = function(v){ return Math.round(v * 100) / 100; };
  return { x: r2(Math.max(0, (left - ln.x0) / lw * 100)), y: r2(Math.max(0, (ln.y0 - top) / lh * 100)) };
}
/* A card let go on the table: put where it was let go in a free lane (its own lane too), else moved to that zone. */
function t3dDropCard(uid, x, y, grab){
  var at = tdFind(uid), to = t3dDropZone(x, y);
  if(!at || !to) return false;
  var spot = (to === 'field' && typeof t3dRb === 'function' && t3dRb()) ? t3dRbPlace(uid, x, y)
           : (to === 'field' || to === 'essarea') ? t3dPlaceAt(uid, to, x, y, grab) : null;
  if(!spot) return t3dMoveTo(uid, to);
  if(typeof tdCanGo === 'function' && at.zone !== to && !tdCanGo(at.item, to, at.zone)){
    if(typeof toast === 'function') toast(tdRefusedWords(at.item, to));
    return false;
  }
  tdMove(uid, to, { x: spot.x, y: spot.y, placed: true });
  tdRender();
  return true;
}

/* ---- the cards' size: the flat table's (the author) ----
   The width the flat table gives a card for this window and these seats (cat_testdeck.js tdFitTable), measured on the
   board as it would be drawn flat, once for each size of window: the board's look for a moment in the one task, its
   easings held (testdeck.css .td-fitflat), so nothing of it is ever seen. The layout grows it half again (t3dGeom). */
function t3dFlatCw(board){
  if(typeof tdFitTable !== 'function') return;
  var key = (TM.on ? 'tm' : '') + window.innerWidth + 'x' + window.innerHeight + ':' + board.querySelectorAll('.td-half').length;
  if(T3D.cwKey === key && T3D.cw) return;
  var on = board.classList.contains('td-3d');
  board.classList.add('td-fitflat');
  if(on) board.classList.remove('td-3d');
  /* measured afresh: the fit tries its last answer first, and on the 3D table that is its largest */
  if(typeof _tdFit !== 'undefined' && _tdFit) _tdFit = { cw: _tdFit.cw, two: _tdFit.two, key: '' };
  var cw = 0, bw = 0;
  try{ cw = tdFitTable(); bw = board.clientWidth; }catch(_){}
  if(on) board.classList.add('td-3d');
  void board.offsetWidth;
  board.classList.remove('td-fitflat');
  if(cw > 0 && bw > 0){ T3D.cw = cw; T3D.bw = bw; T3D.cwKey = key; }
}

/* ---- the flat zoom on the 3D table (the author) ----
   ConJure's own zoom (the card pointed at lifted and grown on the table) stands down (layout.noZoom); the board's flat
   zoom opens instead (cat_testdeck.js tdAltShow: the face with its keywords, counters and stats, a Keyword or Special
   counter's own window), over any card pointed at on the table (not in your hand) after a moment's rest, as Alt opens it
   on the flat table, following the pointer and leaning as it does. Not while a button is held or a menu is open; Alt
   still opens it at once. A pile that shows its back (a Deck, the Essence Deck, the Wish, the DM Deck) opens the card
   back's own zoom (tdAltShowBack, the back or sleeve picked on the Templates page), as a face-down card does (the
   author), leaning with the pointer over the pile as a card's zoom leans over the card (t3dBackRect; the author). */
var T3D_ZOOM_MS = 160;                                        /* the rest before it opens */
function t3dZoomMove(ev){
  if(!t3dActive() || typeof tdAltShow !== 'function' || (typeof _tdAlt !== 'undefined' && _tdAlt.on)) return;
  if(ev.buttons || T3D.drag || T3D.zoomHeld){ t3dZoomOff(); return; }
  var board = T3D.host && T3D.host.parentNode, el = null, back = null;
  if(board && !document.getElementById('tdMenu')){
    var t3 = t3dElAt(ev.clientX, ev.clientY);
    el = t3 !== void 0 ? (t3 && t3.closest ? t3.closest(TD_ALT_SEL) : null)
                       : (ev.target && ev.target.closest ? ev.target.closest(TD_ALT_SEL) : null);
    if(el && !board.contains(el)) el = null;
    /* not your hand's cards: they rise to be seen (the author); Alt still opens theirs */
    if(el && el.closest(".td-zone[data-zone='hand']")) el = null;
    if(t3 === null && typeof tdAltShowBack === 'function'){ back = t3dBackKey(ev.clientX, ev.clientY); if(back) el = T3D.host; }
  }
  if(typeof _tdAlt !== 'undefined'){ _tdAlt.x = ev.clientX; _tdAlt.y = ev.clientY; }
  if(!el){ t3dZoomOff(); return; }
  if(T3D.zoomEl === el && T3D.zoomBack === back && T3D.zoomOn){ tdAltPlace(); t3dZoomTilt(el, back); return; }
  T3D.zoomEl = el; T3D.zoomBack = back;
  clearTimeout(T3D.zoomT);
  var open = function(){
    if(T3D.zoomEl !== el || T3D.zoomBack !== back || !el.isConnected || (typeof _tdAlt !== 'undefined' && _tdAlt.on)) return;
    if(back) tdAltShowBack(); else tdAltShow(el);
    T3D.zoomOn = !!document.getElementById('tdZoom');
    if(T3D.zoomOn){ tdAltPlace(); t3dZoomTilt(el, back); }
  };
  if(T3D.zoomOn) open(); else T3D.zoomT = setTimeout(open, T3D_ZOOM_MS);
}
/* The zoom leans by the card pointed at, or for a back by its pile's box on the screen. */
function t3dZoomTilt(el, back){
  if(!back){ tdAltTilt(el); return; }
  var r = t3dBackRect(back);
  if(r) tdAltTilt(el, r);
}
/* A pile's box on the screen (back: its seat and zone, as t3dBackKey gives them), or null. */
function t3dBackRect(back){
  var i = back ? back.lastIndexOf('|') : -1;
  if(i < 0 || !T3D.scene) return null;
  var seat = back.slice(0, i), p = t3dPileRect(seat, back.slice(i + 1));
  if(!p) return null;
  var q = [t3dWorldScr(seat, p.x0, p.y0), t3dWorldScr(seat, p.x1, p.y0), t3dWorldScr(seat, p.x1, p.y1), t3dWorldScr(seat, p.x0, p.y1)];
  if(q.some(function(c){ return !c; })) return null;
  var xs = q.map(function(c){ return c.x; }), ys = q.map(function(c){ return c.y; });
  var l = Math.min.apply(null, xs), t = Math.min.apply(null, ys);
  return { left: l, top: t, width: Math.max.apply(null, xs) - l, height: Math.max.apply(null, ys) - t };
}
/* The pile under a point that shows its back, with cards in it (its seat and zone), or null. */
function t3dBackKey(x, y){
  var h = t3dHit(x, y);
  if(!h || h.kind !== 'pile' || !h.zone) return null;
  var z = typeof tdZoneById === 'function' ? tdZoneById(h.zone) : null;
  if(!(z && z.kind === 'pile') && h.zone !== 'dmdeck') return null;
  var b = t3dMine(h.seat) ? TD.board : (typeof tdFoeOf === 'function' ? tdFoeOf(h.seat) : null);
  var list = b && b.zones ? b.zones[h.zone] : null;
  return list && list.length ? h.seat + '|' + h.zone : null;
}
function t3dZoomOff(){
  clearTimeout(T3D.zoomT);
  T3D.zoomEl = null; T3D.zoomBack = null;
  if(T3D.zoomOn && !(typeof _tdAlt !== 'undefined' && _tdAlt.on) && typeof tdAltHide === 'function') tdAltHide();
  T3D.zoomOn = false;
}
window.addEventListener('pointermove', t3dZoomMove, true);
/* a press takes it away until the button is let go: a drag, a menu, a pick */
window.addEventListener('pointerdown', function(){ if(T3D.zoomOn || T3D.zoomT){ t3dZoomOff(); } T3D.zoomHeld = true; }, true);
window.addEventListener('pointerup', function(){ T3D.zoomHeld = false; }, true);
window.addEventListener('pointercancel', function(){ T3D.zoomHeld = false; }, true);
window.addEventListener('wheel', function(){ if(T3D.zoomOn) t3dZoomOff(); }, { capture: true, passive: true });
document.addEventListener('mouseleave', t3dZoomOff);

/* ---- a Keyword or Special counter on the table stands up from it, as the dice do (the author; testdeck.css) ----
   Its sides take the darker of its own Outline colour, which its pill holds: given to the wrapper its shadow is on. */
function t3dPills(board){
  [].forEach.call(board.querySelectorAll('.td-token-kw .kw-pill'), function(p){
    var w = p.parentNode, o = p.style.getPropertyValue('--kw-o');
    if(w && w.classList.contains('kw-shadow') && o && w.style.getPropertyValue('--k3-o') !== o) w.style.setProperty('--k3-o', o);
  });
}

/* ---- the mat: a seat's own frame, mapped onto the screen ----
   A seat's mat lies flat on the table, so the screen shows it through one projective map (a homography): (u, v) from
   its top left (0, 0) to its bottom right (1, 1) onto the four corners drawn, and back. The board keeps a loose
   counter's place in percent of its half (cat_testdeck.js .td-tokens); on the 3D table that is percent of the seat's
   mat, and what another player's pointer is over is sent as a fraction of a lane, a pile or the mat, as the board sends
   a fraction of a zone or a half. */
function t3dWorldScr(seat, x, y, z){
  var w = T3D.scene.seatWorld(seat);
  return w ? t3dScr({ x: w.x + x, y: w.y + y, z: z || 0 }) : null;
}
/* The map from the unit square onto four points (top left, top right, bottom right, bottom left), as [a..h]. */
function t3dSquareTo(p){
  var x0 = p[0].x, y0 = p[0].y, x1 = p[1].x, y1 = p[1].y, x2 = p[2].x, y2 = p[2].y, x3 = p[3].x, y3 = p[3].y;
  var sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, g = 0, h = 0;
  if(Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9){
    var dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
    if(Math.abs(den) < 1e-12) return null;
    g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den;
  }
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}
function t3dMapPt(m, u, v){
  var w = m[6] * u + m[7] * v + 1;
  return { x: (m[0] * u + m[1] * v + m[2]) / w, y: (m[3] * u + m[4] * v + m[5]) / w };
}
/* The way back: the screen to (u, v). */
function t3dUnmapPt(m, x, y){
  var a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7];
  var A = e - f * h, B = c * h - b, C = b * f - c * e, D = f * g - d, E = a - c * g, F = c * d - a * f,
      G = d * h - e * g, H = b * g - a * h, I = a * e - b * d;
  var w = G * x + H * y + I;
  if(Math.abs(w) < 1e-12) return null;
  return { u: (A * x + B * y + C) / w, v: (D * x + E * y + F) / w };
}
/* A rectangle of the seat's own frame (x0 left, x1 right, y0 top, y1 bottom; +y is up the table) as a map. */
function t3dRectMap(seat, x0, x1, y0, y1, z){
  var tl = t3dWorldScr(seat, x0, y0, z), tr = t3dWorldScr(seat, x1, y0, z), br = t3dWorldScr(seat, x1, y1, z), bl = t3dWorldScr(seat, x0, y1, z);
  return tl && tr && br && bl ? t3dSquareTo([tl, tr, br, bl]) : null;
}
function t3dMatMap(seat){
  var w = T3D.scene.seatWorld(seat);
  return w ? t3dRectMap(seat, -w.w / 2, w.w / 2, w.h / 2, -w.h / 2, 0) : null;
}
/* Where a point of the screen is on a seat's mat, (0..1, 0..1) inside it. */
function t3dMatUV(seat, x, y){
  var m = t3dMatMap(seat);
  return m ? t3dUnmapPt(m, x, y) : null;
}

/* ---- loose counters lie on the mat ----
   A counter not on a card (the board's .td-tokens layer, the +1, -1, Keyword, Special and Color buttons' pieces) is laid
   flat on its seat's mat at its place, in ConJure's look (testdeck.css), and keeps its menu, its Alt window, its
   tooltip and Ctrl+drag onto a card (the board's own handlers: it is the target). A plain drag moves it over the mat
   (t3dTakesPress), and the drop is the board's action (tokMove), logged, undoable and sent. Its size on the table is
   fixed against a card: its box's height (34px) is a little over a fifth of a card's, as ConJure's counter pill is. */
var T3D_TOK_H = 34, T3D_TOK_OF_CARD = 0.22;
function t3dMats(board){
  var list = [];
  board.querySelectorAll(':scope > .td-half > .td-tokens > .td-token[data-tok], :scope > .td-side > .td-half > .td-tokens > .td-token[data-tok]').forEach(function(el){
    el.classList.add('td-t3d-mat');
    var r = { el: el, uid: el.getAttribute('data-tok'), seat: t3dSeatOfEl(el), board: tdBoardOfEl(el), m: null };
    t3dMatRide(r);
    list.push(r);
  });
  T3D.mats = list;
}
function t3dTokOf(r){
  var list = (r.board && r.board.tokens) || [];
  for(var i = 0; i < list.length; i++) if(list[i].uid === r.uid) return list[i];
  return null;
}
function t3dMatRide(r){
  if(!r.el.isConnected) return;
  var t = t3dTokOf(r), w = T3D.scene.seatWorld(r.seat), m = 'scale(0)';
  if(t && w && !t.on){
    var bw = r.el.offsetWidth || 36, bh = r.el.offsetHeight || T3D_TOK_H, k = T3D_TOK_OF_CARD * (T3D.gh || 3.5) / T3D_TOK_H;
    var x0 = -w.w / 2 + tdNum(t.x) / 100 * w.w, y0 = w.h / 2 - tdNum(t.y) / 100 * w.h;
    /* one that is a die: over the die's top face (t3dGemHit), so all of the die takes a press */
    var q = t3dGemHit(r.seat, r.uid) ||
            [t3dWorldScr(r.seat, x0, y0, .02), t3dWorldScr(r.seat, x0 + bw * k, y0, .02),
             t3dWorldScr(r.seat, x0 + bw * k, y0 - bh * k, .02), t3dWorldScr(r.seat, x0, y0 - bh * k, .02)];
    if(q[0] && q[1] && q[2] && q[3]) m = t3dHomography(bw, bh, q);
  }
  if(m !== r.m){ r.m = m; r.el.style.transform = m; }
  t3dHandCut(r.el, m === 'scale(0)' ? null : q, bw, bh);
}
function t3dMatFrame(){ (T3D.mats || []).forEach(t3dMatRide); }

/* A plain press on one of your loose counters moves it over your mat (cat_testdeck.js tdBindDrag asks first). Its place
   follows the pointer as it goes, as the board's drag does, and goes back to where it was picked up before the drop is
   made the board's action. */
function t3dTakesPress(ev){
  if(!t3dActive() || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return false;
  var el = ev.target && ev.target.closest ? ev.target.closest('.td-token.td-t3d-mat') : null;
  if(!el || tdSideOfEl(el) === 'foe') return false;
  var at = typeof tdTokenFind === 'function' ? tdTokenFind(el.getAttribute('data-tok')) : null;
  var seat = TD.side || 'a', uv = t3dMatUV(seat, ev.clientX, ev.clientY);
  if(!at || at.token.on || !uv) return false;
  ev.preventDefault();
  var t = at.token, d = { id: ev.pointerId, el: el, token: t, sx: t.x, sy: t.y, moved: false,
                          ox: uv.u * 100 - tdNum(t.x), oy: uv.v * 100 - tdNum(t.y) };
  el.classList.add('td-tok-drag');
  try{ el.setPointerCapture(ev.pointerId); }catch(_){}
  var lean = { el: el, lastX: null, lean: 0 };
  var move = function(e){
    if(e.pointerId !== d.id) return;
    var p = t3dMatUV(seat, e.clientX, e.clientY);
    if(!p) return;
    d.moved = true;
    t3dLean(lean, e);
    t.x = Math.max(0, Math.min(97, p.u * 100 - d.ox));
    t.y = Math.max(0, Math.min(96, p.v * 100 - d.oy));
    (T3D.mats || []).forEach(function(r){ if(r.el === el) t3dMatRide(r); });
  };
  var end = function(e){
    if(e.pointerId !== d.id) return;
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
    el.classList.remove('td-tok-drag');
    clearTimeout(lean.settle);
    el._t3dLean = null;
    var nx = Math.round(tdNum(t.x) * 100) / 100, ny = Math.round(tdNum(t.y) * 100) / 100;
    t.x = d.sx; t.y = d.sy;
    if(e.type === 'pointerup' && d.moved && (nx !== d.sx || ny !== d.sy))
      tdDo({t:'tokMove', uid:t.uid, x:nx, y:ny, slide:true});
    t3dSoon();
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  return true;
}
window.t3dTakesPress = t3dTakesPress;
/* The board's lean (cat_testdeck.js tdWobble: its reach, its ease, its stillness before it eases back), kept on the
   counter for its die (t3dGemLeanOf) where the counter's own turn is its place on the table, or on a carried card
   (t3dCarry). */
function t3dLean(d, ev){
  if(d.lastX == null){ d.lastX = ev.clientX; d.lean = 0; }
  var vx = ev.clientX - d.lastX;
  d.lastX = ev.clientX;
  var want = Math.max(-TD_WOBBLE_MAX, Math.min(TD_WOBBLE_MAX, vx * 2.03));
  d.lean = d.lean + (want - d.lean) * TD_WOBBLE_EASE;
  if(d.el) d.el._t3dLean = d.lean;
  clearTimeout(d.settle);
  d.settle = setTimeout(function(){ d.lean = 0; if(d.el) d.el._t3dLean = 0; if(T3D.scene) T3D.scene.dirty = true; }, TD_WOBBLE_HOLD);
}
/* A spring that never swings past where it is going (critically damped): o[k] moves to want over dt seconds, its speed
   kept in o[k + 'V'], w how quickly (it is all but there in about 6 / w seconds), starting and ending gently. A dragged
   card or counter follows its lean with T3D_LEAN_FOLLOW and turns back upright with T3D_LEAN_BACK (the author: "a
   SMOOTH rotation back", not a snap). True while it still moves. */
var T3D_LEAN_FOLLOW = 15, T3D_LEAN_BACK = 8;
function t3dSpring(o, k, want, dt, w){
  var x = o[k] || 0, v = o[k + 'V'] || 0, n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
  for(var i = 0; i < n; i++){ v += (-2 * w * v - w * w * (x - want)) * h; x += v * h; }
  if(Math.abs(v) < 1e-4 && Math.abs(x - want) < 1e-4){ x = want; v = 0; }
  o[k] = x; o[k + 'V'] = v;
  return v !== 0;
}
/* Seconds since the last frame t3dDt was asked for by o (none the first time, never more than a 20th). */
function t3dDt(o){
  var now = performance.now(), dt = o.t ? Math.min(.05, Math.max(0, (now - o.t) / 1000)) : 0;
  o.t = now;
  return dt;
}
/* A new counter's place (cat_testdeck.js tdNewTokenSpot): the middle of your Field lane, staggered as the board's. */
function t3dTokenSpot(dx, dy){
  if(!t3dActive()) return null;
  var me = TD.side || 'a', L = T3D.scene.seatLayout(me), w = T3D.scene.seatWorld(me), f = L && L.lanes && L.lanes[0];
  if(!w || !f) return null;
  var cx = ((f.x0 + f.x1) / 2 + w.w / 2) / w.w * 100, cy = (w.h / 2 - (f.y0 + f.y1) / 2) / w.h * 100;
  return { x: Math.max(0, Math.min(96, cx + dx - 1)), y: Math.max(0, Math.min(94, cy + dy - 2)) };
}
window.t3dTokenSpot = t3dTokenSpot;
/* Where a counter taken off a card lands (cat_testdeck.js tdTokenDisconnect): where it is drawn on the card, as a place
   on your mat. */
function t3dTokenSpotOf(el){
  if(!t3dActive() || !el) return null;
  var r = el.getBoundingClientRect(), uv = t3dMatUV(TD.side || 'a', r.left + r.width / 2, r.top + r.height / 2);
  if(!uv) return null;
  return { x: Math.max(0, Math.min(97, uv.u * 100 - 1)), y: Math.max(0, Math.min(96, uv.v * 100 - 1.5)) };
}
window.t3dTokenSpotOf = t3dTokenSpotOf;

/* ---- the +1, -1, Color and Copy counters are glass on the table (the author; cat_ctrdice3d.js) ----
   Each is ConJure's Glass with the counter's mark on its top, a quarter as tall as it is wide (the author): a +1 (any
   counter of a number over nought) a D6 green as an emerald, a -1 a D6 red as a ruby, a Color counter a disc as wide and
   as tall in its colour with its symbol, a Copy counter a rounded rectangle in its purple with its sign and word, each
   glowing faintly. Only a loose one is a die, lying in the table's scene at its place on the mat (or on
   Rebirth's map); one on a card stays the board's own mark on the card, as the zoomed card shows it (the author). The
   counter itself stays where it is, unseen (testdeck.css .td-t3d-gem), laid over its die so a press anywhere on the
   die takes it (t3dMatRide, t3dGemHit), and keeps everything it does: a drag moves it and its die with it, picked up
   off the table, leaning with the pointer as the board's counters do (tdWobble) and set down at the drop; its menu,
   its Alt window, Ctrl+drag onto a card. A new one drops onto the table.
   A loose Keyword or Special counter is one too (the author: the Keyword Counters 3D Demo's flipped Enamel), no glass
   but its own pill made a slab of enamel, its letters floating over it (cat_ctrdice3d.js makeKw), as tall on the table
   as its pill was laid there; where the board drew it no pill (the editor's styles not loaded) it stays its page piece. */
var T3D_GEM_KINDS = { plus: 1, minus: 1, color: 1, emblem: 1, kw: 1 };
var T3D_GEM_OF_CARD = .26;            /* a loose die's width: that share of a card's height */
var T3D_GEM_FLAT = .25;               /* its height: that share of its width */
var T3D_GEM_HIT = 1.15;               /* its counter laid over it, that much wider (a press near its edge takes it) */
var T3D_GEM_COPY = { k: .75, aspect: 2 }; /* a Copy counter: its short side that share of a die's width, its length aspect times it */
function t3dGemSpec(t, el){
  if(t.kind === 'kw') return t3dKwSpec(t, el);
  var font = '';
  try{ font = getComputedStyle(el).fontFamily; }catch(_){}
  if(t.kind === 'color'){
    var img = tdColorOf(window.CICO, t.name) || '';
    return { kind: tdColorFill(t.name), img: img, text: img ? '' : String(t.name || '').charAt(0), font: font, flat: T3D_GEM_FLAT,
             shape: 'round' };
  }
  if(t.kind === 'emblem')
    return { kind: 'copy', text: 'Copy', icon: 'copy', font: font, flat: T3D_GEM_FLAT / T3D_GEM_COPY.k, shape: 'rect',
             aspect: T3D_GEM_COPY.aspect };
  var v = tdNum(t.value);
  return { kind: v < 0 ? 'minus' : 'plus', text: v < 0 ? '−' + Math.abs(v) : '+' + v, font: font, flat: T3D_GEM_FLAT };
}
/* A Keyword or Special counter's slab: its pill as the board drew it (cat_testdeck.js tdPillLook: its letters) in the
   editor's style for its name (edKwStyle, edKwGrad), or null where the board drew no pill. Its letters in the cards' own
   font (mcard_classic.css --card-font), as a keyword's pill is in a card's text and as the demo drew it (the author's
   pick; the board's pieces on the 3D table take Cinzel), their weight and size the pill's off the table, read from a
   copy of it laid out unseen. */
var T3D_KW_FONT = '"Book Antiqua", Georgia, serif';
function t3dKwSpec(t, el){
  var pill = el.querySelector('.kw-pill');
  if(!pill || typeof window.edKwStyle !== 'function' || typeof window.edKwGrad !== 'function') return null;
  var st = window.edKwStyle(t.name);
  if(!st) return null;
  var box = document.createElement('div'), cp = pill.cloneNode(true), cs;
  box.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none';
  box.appendChild(cp); document.body.appendChild(box);
  cs = getComputedStyle(cp);
  var mc = document.querySelector('.mcard'), fam = mc ? getComputedStyle(mc).getPropertyValue('--card-font').trim() : '';
  var spec = { kind: 'kw', text: String(pill.textContent || '').trim(), style: st, out: window.edKwGrad(st.o, st.oh, st.hl),
               fill: window.edKwGrad(st.f, st.fh, st.hl), family: fam || T3D_KW_FONT, weight: cs.fontWeight,
               px: parseFloat(cs.fontSize) || 15, anim: /\bkw-(gx|fx)-/.test(pill.className) };
  box.remove();
  return spec;
}
/* drawn before its font had loaded: drawn again once it has */
function t3dKwFontWait(spec, key){
  var f = spec.weight + ' 20px ' + spec.family;
  if(!document.fonts || !document.fonts.load || document.fonts.check(f)) return;
  document.fonts.load(f).then(function(){
    var g = T3D.gems && T3D.gems[key];
    if(g && g.kw && T3D.gemBoard && T3D.gemBoard.isConnected){ g.sig = ''; t3dGems(T3D.gemBoard); }
  }, function(){});
}
function t3dGemSig(t){
  if(t.kind === 'kw'){
    var st = typeof window.edKwStyle === 'function' ? window.edKwStyle(t.name) : null;
    return 'kw|' + t.name + '|' + (st ? JSON.stringify(st) : '');
  }
  return t.kind + '|' + (t.kind === 'color' ? t.name : t.kind === 'emblem' ? '' : tdNum(t.value));
}
/* a die's width on the table, a Copy counter's short side; a Keyword counter's height, its pill's laid there: on
   Rebirth's map its pill's on the map's page, through the map's zoom, as the map's cards are (the author: "the keyword
   counters seem to only not scale correctly") */
function t3dGemW(g){
  if(g.kw){
    var mz = g.onMap ? t3dGemMapScale() : 0;
    if(mz) return (g.el.offsetHeight || T3D_TOK_H) * mz;
    return T3D_TOK_OF_CARD * (T3D.gh || 3.5) * (g.el.offsetHeight || T3D_TOK_H) / T3D_TOK_H;
  }
  /* on the map, its cards' height at the zoom it is at now, not as last laid out */
  var h = t3dCardHOf(g.seat), L = g.onMap && T3D.scene ? T3D.scene.seatLayout(g.seat) : null, f = L && L.lanes && L.lanes[0];
  if(f && f.cardH0 > 0) h = f.cardH0 * (typeof t3dRbZoom === 'function' ? t3dRbZoom() : 1);
  return T3D_GEM_OF_CARD * h * (g.gem.aspect > 1 ? T3D_GEM_COPY.k : 1);
}
/* The table's units to a pixel of Rebirth's map, through its zoom (a pixel of its pan, as laid out), or 0. */
function t3dGemMapScale(){
  var r = typeof t3dRbMapRect === 'function' ? t3dRbMapRect() : null, view = typeof t3dRbView === 'function' ? t3dRbView() : null;
  var pan = view ? view.querySelector(':scope > .td-gpan') : null, W = pan ? pan.offsetWidth : 0;
  if(!r || !W || r.x1 === r.x0) return 0;
  return Math.abs(r.x1 - r.x0) / tdGfVw(pan) * (typeof t3dRbZoom === 'function' ? t3dRbZoom() : 1);
}
/* Where a counter on Rebirth's map lies (the seat's own units), worked out as a map card's place is (cat_table3d_rb.js
   t3dRbSlot): its page piece's middle, laid out in the map's pan (its own left and top, unturned), then through the
   map's zoom and pan and onto the map's place on the table. From the same numbers as the cards', in the same frame,
   so it does not trail them as the map zooms or pans (the author: "move glitching ... whenever you zoom in and out").
   Null where it is not on the map's pan; out where the map's view does not reach it. */
function t3dGemMapAt(el){
  var view = typeof t3dRbView === 'function' ? t3dRbView() : null, r = view && typeof t3dRbMapRect === 'function' ? t3dRbMapRect() : null;
  var pan = view ? view.querySelector(':scope > .td-gpan') : null;
  if(!r || !pan || !pan.contains(el)) return null;
  var W = pan.offsetWidth, H = pan.offsetHeight;
  if(!W || !H) return null;
  var f = typeof tdGfXf === 'function' ? tdGfXf(W, H) : { z: 1, tx: 0, ty: 0 }, ox = 0, oy = 0, n = el;
  while(n && n !== pan){ ox += n.offsetLeft; oy += n.offsetTop; n = n.offsetParent; }
  if(n !== pan) return null;
  var vx = f.tx + f.z * (ox + el.offsetWidth / 2), vy = f.ty + f.z * (oy + el.offsetHeight / 2);
  var vw = tdGfVw(pan), vh = tdGfVh(pan);
  return { x: r.x0 + vx / vw * (r.x1 - r.x0), y: r.y0 - vy / vh * (r.y0 - r.y1), out: vx < 0 || vy < 0 || vx > vw || vy > vh };
}
function t3dGems(board){
  var lib = T3D.lib, S = T3D.scene;
  if(!S || !S.scene || !lib || !lib.three || typeof CJCtrDice === 'undefined') return;
  if(!T3D.gems) T3D.gems = {};
  T3D.gemBoard = board;
  if(!T3D.gemLayer){ T3D.gemLayer = new lib.three.Group(); S.scene.add(T3D.gemLayer); }
  var seen = {}, list = [];
  board.querySelectorAll('.td-token[data-tok]').forEach(function(el){
    var loose = el.classList.contains('td-t3d-mat');
    /* a loose counter on Rebirth's shared Field lies on the map's page (cat_rbtable.js .rb-flayer .td-tokens); one on a
       card (its .td-cardtok) is not a die */
    var onMap = !loose && !el.closest('.td-card') && !!el.closest('.td-gview.td-t3d-map .td-tokens');
    var gone = function(){ el.classList.remove('td-t3d-gem'); el.style.scale = ''; };
    if(!loose && !onMap) return gone();
    var uid = el.getAttribute('data-tok'), seat = t3dSeatOfEl(el), bd = tdBoardOfEl(el);
    var t = t3dTokOf({ board: bd, uid: uid });
    if(!t || !T3D_GEM_KINDS[t.kind]) return gone();
    var key = seat + '|' + uid, sig = t3dGemSig(t), g = T3D.gems[key];
    if(g && g.sig !== sig){ g.gem.dispose(); g = null; }
    if(!g){
      var spec = t3dGemSpec(t, el), paint = function(){ if(T3D.scene) T3D.scene.dirty = true; };
      var gem = !spec ? null : spec.kind === 'kw' ? (CJCtrDice.makeKw ? CJCtrDice.makeKw(lib.three, spec) : null)
                : CJCtrDice.make(lib.three, spec, paint);
      if(!gem) return gone();
      g = { sig: sig, gem: gem, z: .9, vz: 0, wig: 0, vw: 0, kw: spec.kind === 'kw' };
      if(g.kw) t3dKwFontWait(spec, key);
      g.gem.obj.visible = false;
      T3D.gemLayer.add(g.gem.obj);
      T3D.gems[key] = g;
    }
    g.el = el; g.uid = uid; g.seat = onMap ? (TD.side || 'a') : seat; g.board = bd; g.onMap = onMap;
    el.classList.add('td-t3d-gem');
    seen[key] = 1;
    list.push(g);
  });
  Object.keys(T3D.gems).forEach(function(k){ if(!seen[k]){ T3D.gems[k].gem.dispose(); delete T3D.gems[k]; } });
  T3D.gemList = list;
  t3dGemFrame();
}
function t3dGemsDrop(){
  Object.keys(T3D.gems || {}).forEach(function(k){ T3D.gems[k].gem.dispose(); });
  T3D.gems = {}; T3D.gemList = [];
  if(T3D.gemLayer){ T3D.gemLayer.removeFromParent(); T3D.gemLayer = null; }
  T3D.gemBoard = null;
  document.querySelectorAll('#tdBoard .td-t3d-gem').forEach(function(el){ el.classList.remove('td-t3d-gem'); el.style.scale = ''; });
}
/* A card's height on a seat's table: its Field's (the flat table's size, half again: t3dGeom), else ConJure's. */
function t3dCardHOf(seat){
  var L = T3D.scene && T3D.scene.seatLayout(seat), f = L && L.lanes && L.lanes[0];
  return (f && f.cardH) || T3D.gh || 3.5;
}
/* Where a die lies (the table's world: its middle, its width, its turn), or null where its counter is not drawn. */
function t3dGemPlace(g){
  var S = T3D.scene, gh = T3D.gh || 3.5;
  if(!g.el.isConnected) return null;
  if(g.onMap) t3dGemMapHit(g);
  /* on Rebirth's map: where its page piece is laid on the map (t3dGemMapAt), else where it is on the screen, back onto
     the table; not drawn where the map's view does not reach it, as a map card is not */
  if(g.onMap){
    var mw = S.seatWorld(g.seat), at = t3dGemMapAt(g.el);
    if(at && at.out) return null;
    if(!at){
      var br = g.el.getBoundingClientRect(), sp = br.width ? t3dSeatXY(g.seat, br.left + br.width / 2, br.top + br.height / 2) : null;
      at = sp ? { x: sp.X, y: sp.Y } : null;
    }
    if(!at || !mw) return null;
    return { x: mw.x + at.x, y: mw.y + at.y, z: (mw.z || 0) + .006, s: t3dGemW(g), rz: 0,
             lift: g.el.classList.contains('td-tok-drag') };
  }
  var t = t3dTokOf({ board: g.board, uid: g.uid }), w = S.seatWorld(g.seat);
  if(!t || !w || t.on) return null;
  var bw = g.el.offsetWidth || 36, bh = g.el.offsetHeight || T3D_TOK_H, k = T3D_TOK_OF_CARD * gh / T3D_TOK_H;
  return { x: w.x - w.w / 2 + tdNum(t.x) / 100 * w.w + bw * k / 2, y: w.y + w.h / 2 - tdNum(t.y) / 100 * w.h - bh * k / 2,
           z: (w.z || 0), s: t3dGemW(g), rz: 0, lift: g.el.classList.contains('td-tok-drag') };
}
/* A loose counter's die on your mat: the screen's corners of the die's top face, a little wider (T3D_GEM_HIT), for its
   unseen counter to be laid over (t3dMatRide), or null where it has no die. */
function t3dGemHit(seat, uid){
  var g = T3D.gems && T3D.gems[seat + '|' + uid];
  if(!g || g.onMap || !g.gem.obj.visible) return null;
  var p = t3dGemPlace(g), w = T3D.scene.seatWorld(seat);
  if(!p || !w) return null;
  var r = p.s * T3D_GEM_HIT / 2, rx = r * (g.gem.aspect || 1), x = p.x - w.x, y = p.y - w.y;
  var flat = g.gem.flat != null ? g.gem.flat : T3D_GEM_FLAT / (g.gem.aspect > 1 ? T3D_GEM_COPY.k : 1);
  var z = p.z - (w.z || 0) + p.s * (flat + Math.max(0, g.z));
  var q = [t3dWorldScr(seat, x - rx, y + r, z), t3dWorldScr(seat, x + rx, y + r, z), t3dWorldScr(seat, x + rx, y - r, z), t3dWorldScr(seat, x - rx, y - r, z)];
  return q[0] && q[1] && q[2] && q[3] ? q : null;
}
/* A counter on Rebirth's map, sized on its page to its die's width (a little wider) so a press anywhere on the die takes
   it; scaled about its middle, which is where its die lies. In the map's pan, which the map's zoom scales already: its
   die's width in the pan's own pixels. */
function t3dGemMapHit(g){
  var k = t3dGemMapScale(), bw = g.el.offsetWidth, bh = g.el.offsetHeight, sc = '';
  if(k && bw && bh){
    var px = t3dGemW(g) * T3D_GEM_HIT / k;
    sc = (g.gem.aspect > 1 ? Math.min(px * g.gem.aspect / bw, px / bh) : px / Math.max(bw, bh)).toFixed(3);
  }
  if(g.el.style.scale !== sc) g.el.style.scale = sc;
}
/* A die's lean as its counter is dragged (the board's tdWobble, its degrees): the table's drag keeps it on the counter
   (t3dTakesPress), the board's sets it as the counter's turn (Rebirth's map). */
function t3dGemLeanOf(el){
  if(el._t3dLean != null) return el._t3dLean;
  var m = /rotate\((-?[\d.]+)deg\)/.exec(el.style.transform || '');
  return m ? +m[1] : 0;
}
/* Every frame: each die to its counter's place; a picked up one rises, a set down one settles, and a dragged one leans
   with the pointer and springs back upright (springs). An animated Keyword counter's colours flow (not while the page's
   effects are stilled: body.fx-still). */
function t3dGemFrame(){
  var list = T3D.gemList;
  if(!list || !list.length || !T3D.scene) return;
  var moved = false, dt = t3dDt(T3D.gemClock || (T3D.gemClock = {}));
  var now = performance.now() / 1000, still = document.body.classList.contains('fx-still');
  list.forEach(function(g){
    var o = g.gem.obj, p = t3dGemPlace(g);
    if(!p){ if(o.visible){ o.visible = false; moved = true; } return; }
    if(g.gem.anim && !still){ g.gem.step(now); moved = true; }
    var aim = p.lift ? .55 : 0;
    g.vz = (g.vz + (aim - g.z) * .16) * .74;
    g.z += g.vz;
    if(Math.abs(g.vz) < 1e-4 && Math.abs(aim - g.z) < 1e-3){ g.z = aim; g.vz = 0; }
    var lean = t3dGemLeanOf(g.el) * Math.PI / 180;
    t3dSpring(g, 'wig', lean, dt, lean ? T3D_LEAN_FOLLOW : T3D_LEAN_BACK);
    var key = [p.x, p.y, p.z, p.s, p.rz, g.z, g.wig].map(function(v){ return v.toFixed(4); }).join(',');
    if(key === g.at && o.visible) return;
    g.at = key; moved = true;
    o.visible = true;
    o.position.set(p.x, p.y, p.z);
    /* the board's lean is clockwise on the screen; the table's turns go the other way. A little rock with it. */
    o.rotation.set(0, g.wig * .35, p.rz - g.wig);
    g.gem.setSize(p.s);
    g.gem.setLift(Math.max(0, g.z), p.lift ? .22 : 0);
  });
  if(moved) T3D.scene.dirty = true;
}

/* ---- Connect, block lines and arrows: the board's gestures, with the table's card as their target ----
   The board (cat_testdeck.js tdBindDrag) starts them on a card and ends them on another; over the 3D table the target
   is its canvas, so the card is the one the table draws there (t3dElAt). */
function t3dPressTarget(ev){
  if(!t3dActive() || !T3D.host || !ev.target || !T3D.host.contains(ev.target)) return ev.target;
  return t3dElAt(ev.clientX, ev.clientY) || ev.target;
}
window.t3dPressTarget = t3dPressTarget;

/* ---- another player's pointer: what it is over, sent; what theirs is over, drawn (cat_testdeck.js tdPointerAt,
   tdPointerPoint) ---- */
function t3dBoardOf(seat){
  return t3dMine(seat) ? TD.board : (typeof tdFoeOf === 'function' ? tdFoeOf(seat) : null);
}
function t3dLaneRect(seat, zone){
  var L = T3D.scene.seatLayout(seat), i = t3dLaneIndex(zone);
  return L && L.lanes && i >= 0 ? L.lanes[i] : null;
}
function t3dPileRect(seat, zone){
  var L = T3D.scene.seatLayout(seat);
  if(!L || !L.piles) return null;
  var pw = L.pileW || L.pw, ph = L.pileH || L.ph;
  for(var i = 0; i < L.piles.length; i++){
    var p = L.piles[i];
    if(t3dPileZone(p.kind) === zone) return { x0: p.x - pw / 2, x1: p.x + pw / 2, y0: p.y + ph / 2, y1: p.y - ph / 2 };
  }
  return null;
}
function t3dFrameMap(seat, zone){
  var r = zone ? (t3dLaneRect(seat, zone) || t3dPileRect(seat, zone)) : null;
  if(r) return t3dRectMap(seat, r.x0, r.x1, r.y0, r.y1, 0);
  return zone ? null : t3dMatMap(seat);
}
function t3dPointerAt(x, y){
  if(!t3dActive() || !T3D.host) return void 0;
  var top = document.elementFromPoint(x, y);
  if(!top || (top !== T3D.host && !T3D.host.contains(top))) return void 0;
  var h = t3dHit(x, y);
  if(h.kind === 'none' || h.kind === 'card' && !t3dBoardOf(h.seat)) return null;
  var r4 = function(n){ return Math.round(Math.max(-0.5, Math.min(1.5, n)) * 1e4) / 1e4; };
  var at = { seat: h.seat, zone: '' };
  if(h.kind === 'card'){
    var found = typeof tdFindIn === 'function' ? tdFindIn(t3dBoardOf(h.seat), h.uid) : null;
    at.zone = found ? found.zone : '';
    var cq = t3dRideQuad(h.uid, h.seat), cm = cq ? t3dSquareTo(cq) : null, cf = cm ? t3dUnmapPt(cm, x, y) : null;
    if(cf){ at.uid = h.uid; at.ux = r4(cf.u); at.uy = r4(cf.v); }
  } else if(h.kind === 'lane' || h.kind === 'pile') at.zone = h.zone;
  var fm = t3dFrameMap(h.seat, at.zone) || t3dMatMap(h.seat), zf = fm ? t3dUnmapPt(fm, x, y) : null;
  if(!zf) return null;
  if(!t3dFrameMap(h.seat, at.zone)) at.zone = '';
  at.fx = r4(zf.u); at.fy = r4(zf.v);
  return at;
}
window.t3dPointerAt = t3dPointerAt;
function t3dPointerPoint(p){
  if(!t3dActive()) return void 0;
  if(!p || !T3D.scene.seatWorld(p.seat || '')) return null;
  if(p.uid){
    var q = t3dRideQuad(p.uid, p.seat), cm = q ? t3dSquareTo(q) : null;
    if(cm) return t3dMapPt(cm, +p.ux || 0, +p.uy || 0);
  }
  var fm = t3dFrameMap(p.seat, p.zone || '') || t3dMatMap(p.seat);
  return fm ? t3dMapPt(fm, +p.fx || 0, +p.fy || 0) : null;
}
window.t3dPointerPoint = t3dPointerPoint;
window.addEventListener('resize', function(){ if(T3D.scene){ T3D.fitN = 0; t3dSoon(); } });

/* ---- where things are on the screen ---- */
function t3dScr(p){
  var s = T3D.scene, r = T3D.cvRect || s.canvas.getBoundingClientRect(), q = s.toScreen(p);
  return { x: r.left + q.x, y: r.top + q.y };
}
function t3dInside(poly, x, y){
  var c = false;
  for(var i = 0, j = poly.length - 1; i < poly.length; j = i++){
    var a = poly[i], b = poly[j];
    if(((a.y > y) !== (b.y > y)) && (x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x)) c = !c;
  }
  return c;
}
/* A card's outline on the screen (its four corners, as drawn: turned, lifted). */
var T3D_ASPECT = 63 / 88;
/* Where a seat's card is (the scene's cardWorld, asked of that seat: two halves can hold one uid, and the scene's own
   finds the first). Its height is ConJure's card height (read once from the scene) at the card's scale. */
function t3dCardWorld(uid, seat){
  var S = T3D.scene, g = seat != null && S.seats ? S.seats.get(seat) : null;
  if(!g || !g.cards) return S.cardWorld(uid);
  var c = g.cards.get('c|' + uid);
  if(!c || !c.cur || !c.obj || !g.group.visible || !c.obj.visible) return null;
  if(!T3D.gh){
    var w0 = S.cardWorld(uid);
    if(!w0 || !c.cur.s) return w0;
    T3D.gh = w0.height / c.cur.s;
  }
  var n = g.group.position, r = c.obj.position;
  return { pos: { x: n.x + r.x, y: n.y + r.y, z: n.z + r.z }, height: T3D.gh * c.cur.s, rz: c.cur.rz };
}
function t3dCardQuad(uid, seat){
  var w = t3dCardWorld(uid, seat);
  if(!w) return null;
  var hh = w.height / 2, hw = hh * T3D_ASPECT, c = Math.cos(w.rz), s = Math.sin(w.rz);
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(function(p){
    return t3dScr({ x: w.pos.x + p[0] * c - p[1] * s, y: w.pos.y + p[0] * s + p[1] * c, z: w.pos.z });
  });
}
/* What is under a point of the screen: a card (its seat and uid), a pile (its seat and kind), a lane, a seat, nothing.
   The piles, lanes and mats are found in each seat's own frame (t3dSeatXY): the scene's laneAt answers only for a lane
   that runs over (its pan). */
function t3dHit(x, y){
  var s = T3D.scene, vm = T3D.vm;
  if(!s || !vm) return { kind: 'none' };
  /* the one on top where cards overlap: a Connected card lies under its host, a lifted card over its lane */
  var top = null;
  for(var i = 0; i < vm.seats.length; i++){
    var id = vm.seats[i].id, uids = s.cardsOf(id) || [];
    for(var j = 0; j < uids.length; j++){
      if(uids[j] === T3D.hitSkip) continue;            /* the card being carried (t3dCarry) */
      var w = t3dCardWorld(uids[j], id), q = w ? t3dCardQuad(uids[j], id) : null;
      if(q && t3dInside(q, x, y) && (!top || w.pos.z >= top.z)) top = { kind: 'card', seat: id, uid: uids[j], quad: q, z: w.pos.z };
    }
  }
  if(top) return top;
  var at = vm.seats.map(function(st){ return { id: st.id, p: t3dSeatXY(st.id, x, y), L: s.seatLayout(st.id) }; });
  for(var k = 0; k < at.length; k++){
    var a = at[k], L = a.L;
    if(!a.p || !L || !L.piles) continue;
    var pw = L.pileW || L.pw, ph = L.pileH || L.ph;
    for(var m = 0; m < L.piles.length; m++){
      var pl = L.piles[m];
      if(Math.abs(a.p.X - pl.x) <= pw / 2 && Math.abs(a.p.Y - pl.y) <= ph / 2)
        return { kind: 'pile', seat: a.id, pile: pl.kind, zone: t3dPileZone(pl.kind) };
    }
  }
  for(var n = 0; n < at.length; n++){
    var b = at[n];
    if(!b.p || b.p.u < 0 || b.p.u > 1 || b.p.v < 0 || b.p.v > 1) continue;
    var lanes = (b.L && b.L.lanes) || [];
    /* the last first: Rebirth's parts lie over its Field, which is the whole seat (cat_table3d_rb.js t3dRbGeom) */
    for(var r = lanes.length - 1; r >= 0; r--){
      var ln = lanes[r];
      if(b.p.X >= ln.x0 && b.p.X <= ln.x1 && b.p.Y <= ln.y0 && b.p.Y >= ln.y1)
        return { kind: 'lane', seat: b.id, zone: t3dLaneZone(r) };
    }
    return { kind: 'seat', seat: b.id };
  }
  return { kind: 'none' };
}
/* A point of the screen in a seat's own frame: X, Y from the mat's middle (+Y up the table), and u, v on the mat. */
function t3dSeatXY(seat, x, y){
  var w = T3D.scene.seatWorld(seat), uv = w ? t3dMatUV(seat, x, y) : null;
  return uv ? { X: -w.w / 2 + uv.u * w.w, Y: w.h / 2 - uv.v * w.h, u: uv.u, v: uv.v } : null;
}
function t3dMine(seat){ return seat === (TD.side || 'a'); }
function t3dZoneOf(uid){ var at = tdFind(uid); return at ? at.zone : null; }

/* The page's own card for a uid (unseen, still in the page), for the functions that read one: the shortcuts, the Alt
   zoom. Two halves can hold the same uid, so the seat names the half. */
function t3dCardEl(seat, uid){
  var half = t3dMine(seat) ? '#tdBoard .td-half-mine' : '#tdBoard .td-half-foe[data-seat="' + seat + '"]';
  var sel = '.td-card[data-uid="' + (window.CSS && CSS.escape ? CSS.escape(uid) : uid) + '"]';
  return document.querySelector(half + ' ' + sel) || document.querySelector('#tdBoard ' + sel);
}
/* For cat_testdeck.js: undefined when the 3D table is not under the point (ask the page), else the page's card there or
   null. */
function t3dElAt(x, y){
  if(!t3dActive() || !T3D.host) return void 0;
  var top = document.elementFromPoint(x, y);
  if(!top || (top !== T3D.host && !T3D.host.contains(top))) return void 0;
  var hu = t3dHandAt(x, y);
  if(hu) return t3dCardEl(TD.side || 'a', hu);
  var h = t3dHit(x, y);
  return h.kind === 'card' ? t3dCardEl(h.seat, h.uid) : null;
}
window.t3dElAt = t3dElAt;
/* A card's box on the screen (for the Alt zoom's tilt), or null when it is not one of the 3D table's. */
function t3dRectOf(el){
  if(!t3dActive() || !el || !el.dataset || !el.dataset.uid) return null;
  var q = t3dCardQuad(el.dataset.uid, t3dSeatOfEl(el));
  if(!q) return null;
  var xs = q.map(function(p){ return p.x; }), ys = q.map(function(p){ return p.y; });
  var l = Math.min.apply(null, xs), t = Math.min.apply(null, ys);
  return { left: l, top: t, width: Math.max.apply(null, xs) - l, height: Math.max.apply(null, ys) - t };
}
window.t3dRectOf = t3dRectOf;
/* The hand's card under a point (ConJure's hand picks it), or null. */
function t3dHandAt(x, y){
  var hand = T3D.scene && T3D.scene.hand;
  try{
    if(hand && hand.claims && hand.claims(x, y)){
      var g = hand.gestures, p = g && g.host && g.host.pick ? g.host.pick(x, y) : null;
      return p ? p.uid : (hand.hover ? hand.hover.uid : null);
    }
  }catch(_){}
  return null;
}

/* ---- where a card dropped goes ---- */
/* The zone under a point of your own seat: a lane, a pile, your hand's band; none elsewhere. */
function t3dDropZone(x, y){
  var hand = T3D.scene && T3D.scene.hand;
  try{ if(hand && hand.claims && hand.claims(x, y)) return 'hand'; }catch(_){}
  var h = t3dHit(x, y);
  if(!t3dMine(h.seat)) return null;
  if(h.kind === 'card') return t3dZoneOf(h.uid);
  if(h.kind === 'pile' || h.kind === 'lane') return h.zone;
  if(h.kind === 'seat') return 'field';
  return null;
}
function t3dMoveTo(uid, toId){
  var at = tdFind(uid);
  /* Rebirth's Hand's area: an Armament, Ongoing, Character or Background card goes to its own end (cat_testdeck.js) */
  if(at && toId && typeof tdHandAreaZone === 'function') toId = tdHandAreaZone(at.item, toId);
  if(!at || !toId || toId === at.zone) return false;
  if(typeof tdCanGo === 'function' && !tdCanGo(at.item, toId, at.zone)){
    if(typeof toast === 'function') toast(tdRefusedWords(at.item, toId));
    return false;
  }
  tdMove(uid, toId, {});
  tdRender();
  return true;
}

/* ---- the hand: ConJure's own (its fan, its hover, its drag), its intents handed to the board ---- */
function t3dHandIntent(e){
  if(!e || !e.uid) return;
  if(e.kind === 'menu'){ tdOpenMenu(e.uid, e.x, e.y); return; }
  if(e.kind === 'dropOnBoard'){ t3dDropCard(e.uid, e.x, e.y, null); return; }
  /* a double-click plays it, as on ConJure's table */
  if(e.kind === 'play'){ t3dMoveTo(e.uid, 'field'); return; }
}

/* ---- the board's own cards and piles: pressed, dragged, pointed at ---- */
/* A card dragged is the table's own card, picked up off the table and carried under the pointer as it goes (the
   author: "when you drag cards around the table it ACTUALLY moves the card with the cursor"), leaning with it as the
   board's cards do (tdWobble's lean, about the table's up) and tipping a little the way it is going; let go, it is put
   where it lands and eases there from where it was carried (ConJure's holdCard: a held card is drawn over the table).
   A pile's top card the table does not draw as a card of its own, so a picture of it follows the pointer (t3dGhost), as
   one does past the table's edge. */
var T3D_CARRY_LIFT = .16;                 /* carried this far over the table, in its card's heights */
function t3dCarry(uid, seat, grab, x, y){
  var S = T3D.scene, rest = null;
  if(!S || typeof S.holdCard !== 'function' || typeof S.cardRest !== 'function') return null;
  try{ rest = S.cardRest(uid); }catch(_){ rest = null; }
  if(!rest || !(rest.s > 0)) return null;
  var c = { uid: uid, seat: seat, grab: grab || { dx: 0, dy: 0 }, x: x, y: y, lx: x, ly: y, rx: 0, ry: 0, wig: 0,
            s: rest.s, rz: rest.rz || 0, z: rest.z || 0, lean: { el: null, lastX: null, lean: 0 } };
  try{ c.release = S.holdCard(uid, function(){ return t3dCarryPose(c); }); }catch(_){ return null; }
  /* under the pointer now: what it is over is what lies under it (t3dHit), for the piles that open and for the drop */
  clearTimeout(T3D.hitSkipT);
  T3D.hitSkip = uid;
  return c;
}
function t3dCarryPose(c){
  var S = T3D.scene, w = S && S.seatWorld(c.seat);
  if(!w) return null;
  var zl = c.z - (w.z || 0) + T3D_CARRY_LIFT * (T3D.gh || 3.5) * c.s;
  var m = t3dRectMap(c.seat, -w.w / 2, w.w / 2, w.h / 2, -w.h / 2, zl), uv = m ? t3dUnmapPt(m, c.x, c.y) : null;
  if(!uv) return null;
  /* the way it is going (the screen's pixels a second) tips it a little, its leading edge up; it leans as the board's
     cards do; still again, it turns back flat and upright smoothly (t3dSpring) */
  var dt = t3dDt(c), vx = dt ? (c.x - c.lx) / dt : 0, vy = dt ? (c.y - c.ly) / dt : 0;
  c.lx = c.x; c.ly = c.y;
  var cl = function(v, k){ return Math.max(-k, Math.min(k, v)); };
  var ty = cl(-vx * .0002, .3), tx = cl(-vy * .0002, .3), lean = c.lean.lean * Math.PI / 180;
  var going = t3dSpring(c, 'ry', ty, dt, ty ? T3D_LEAN_FOLLOW : T3D_LEAN_BACK);
  going = t3dSpring(c, 'rx', tx, dt, tx ? T3D_LEAN_FOLLOW : T3D_LEAN_BACK) || going;
  going = t3dSpring(c, 'wig', lean, dt, lean ? T3D_LEAN_FOLLOW : T3D_LEAN_BACK) || going;
  /* the table draws when asked: asked again while the card is still turning back */
  if(going && !c.raf) c.raf = requestAnimationFrame(function(){ c.raf = 0; if(c.release && T3D.scene) T3D.scene.dirty = true; });
  return { x: w.x - w.w / 2 + uv.u * w.w + c.grab.dx, y: w.y + w.h / 2 - uv.v * w.h + c.grab.dy, z: (w.z || 0) + zl,
           rx: c.rx, ry: c.ry, rz: c.rz - c.wig, s: c.s };
}
function t3dCarryEnd(c){
  if(!c || !c.release) return;
  clearTimeout(c.lean.settle);
  try{ c.release(); }catch(_){}
  c.release = null;
  /* still passed over by the drop that follows at once, then pointed at as any card */
  clearTimeout(T3D.hitSkipT);
  T3D.hitSkipT = setTimeout(function(){ T3D.hitSkip = null; }, 0);
}
/* The board's own drag of a card on Rebirth's map (cat_testdeck.js tdBindDrag: its ghost, its drop) carries the map's 3D
   card the same way, its ghost unseen while it is over the table. Pressed: where on the card (t3dCarryBoard); moved: the
   card picked up, then carried (t3dCarryMove); let go: set down before the board's drop (t3dCarryDone). */
function t3dCarryBoard(d, card, ev){
  if(!t3dActive() || !d || !card || !card.closest || !card.closest('.td-gview.td-t3d-map')) return;
  var key = typeof t3dRbKeyOf === 'function' ? t3dRbKeyOf(card) : card.getAttribute('data-uid'), seat = TD.side || 'a', rest = null;
  /* where the card rests, as its page card is pressed there (one still on its way in is drawn elsewhere) */
  try{ rest = key ? T3D.scene.cardRest(key) : null; }catch(_){ rest = null; }
  var pp = rest ? t3dSeatXY(seat, ev.clientX, ev.clientY) : null, g = T3D.scene.seats.get(seat);
  if(!rest || !pp || !g) return;
  var dx = (rest.x - g.group.position.x) - pp.X, dy = (rest.y - g.group.position.y) - pp.Y, ch = (T3D.gh || 3.5) * (rest.s || 1);
  if(Math.hypot(dx, dy) > ch) dx = dy = 0;
  d.carryAt = { key: key, seat: seat, grab: { dx: dx, dy: dy } };
}
window.t3dCarryBoard = t3dCarryBoard;
function t3dCarryMove(d, ev){
  if(!d || !d.carryAt || !T3D.host) return;
  if(!d.carry){
    d.carry = t3dCarry(d.carryAt.key, d.carryAt.seat, d.carryAt.grab, ev.clientX, ev.clientY);
    if(!d.carry){ d.carryAt = null; return; }
  }
  d.carry.x = ev.clientX; d.carry.y = ev.clientY;
  t3dLean(d.carry.lean, ev);
  var hr = T3D.host.getBoundingClientRect(), off = ev.clientX < hr.left || ev.clientX > hr.right || ev.clientY < hr.top || ev.clientY > hr.bottom;
  if(d.ghost) d.ghost.style.opacity = off ? '' : '0';
  if(T3D.scene) T3D.scene.dirty = true;
}
window.t3dCarryMove = t3dCarryMove;
function t3dCarryDone(d){
  if(d && d.carry){ t3dCarryEnd(d.carry); d.carry = null; }
}
window.t3dCarryDone = t3dCarryDone;
function t3dGhost(uid, x, y){
  var at = tdFind(uid), url = at ? t3dFaceOf(at.item) : null, g = document.createElement('div');
  g.className = 'td-t3d-ghost' + (at && at.item.down ? ' down' : '');
  if(url && !(at && at.item.down)) g.style.backgroundImage = 'url("' + url + '")';
  document.body.appendChild(g);
  g.style.left = x + 'px'; g.style.top = y + 'px';
  return g;
}
function t3dBindPointer(host){
  var claimed = function(ev){
    var hand = T3D.scene && T3D.scene.hand, g = hand && hand.gestures;
    try{ return !!(g && (g.owns(ev.pointerId) || g.drag)) || !!(hand && hand.claims && hand.claims(ev.clientX, ev.clientY)); }
    catch(_){ return false; }
  };
  host.addEventListener('pointerdown', function(ev){
    if(ev.button !== 0 || !T3D.scene || claimed(ev)) return;
    /* Ctrl (Connect, a block line), Shift (an arrow) and a pending pick are the board's (tdBindDrag, t3dPressTarget) */
    if(ev.ctrlKey || ev.metaKey || ev.shiftKey || window._tdConnectFrom || window._tdTokConnectFrom) return;
    var h = t3dHit(ev.clientX, ev.clientY), uid = null;
    if(!t3dMine(h.seat)) return;                    /* nothing on another player's half moves */
    if(h.kind === 'card') uid = h.uid;
    else if(h.kind === 'pile' && h.zone){
      /* a pile's top card; the DM Deck's is the top of the deck the DM Tools are on (cat_rbdm.js) */
      var list = h.zone === 'dmdeck' && typeof t3dRbDmLeft === 'function' ? t3dRbDmLeft() : ((TD.board.zones && TD.board.zones[h.zone]) || []);
      uid = list.length ? list[list.length - 1].uid : null;
      if(!uid && h.zone === 'dmdeck' && typeof tdDmPileClick === 'function'){ tdDmPileClick(); return; }
    }
    if(!uid) return;
    /* where on the card it was pressed, so it lands under the pointer as it was held */
    var grab = null, cw = h.kind === 'card' ? t3dCardWorld(uid, h.seat) : null, pp = cw ? t3dSeatXY(h.seat, ev.clientX, ev.clientY) : null;
    if(cw && pp){ var gp = T3D.scene.seats.get(h.seat).group.position; grab = { dx: (cw.pos.x - gp.x) - pp.X, dy: (cw.pos.y - gp.y) - pp.Y }; }
    T3D.down = { id: ev.pointerId, uid: uid, x: ev.clientX, y: ev.clientY, grab: grab, seat: h.seat, zone: h.kind === 'pile' ? h.zone : '' };
    try{ host.setPointerCapture(ev.pointerId); }catch(_){}
  });
  host.addEventListener('pointermove', function(ev){
    var d = T3D.down;
    if(d && d.id === ev.pointerId){
      if(!T3D.drag && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 6){
        /* the table's card itself where it is one (t3dCarry), else a picture of it */
        var carry = d.grab ? t3dCarry(d.uid, d.seat, d.grab, ev.clientX, ev.clientY) : null;
        T3D.drag = { uid: d.uid, carry: carry, ghost: carry ? null : t3dGhost(d.uid, ev.clientX, ev.clientY) };
        host.classList.add('td-t3d-dragging');
      }
      if(T3D.drag){
        var dg = T3D.drag;
        if(dg.carry){
          dg.carry.x = ev.clientX; dg.carry.y = ev.clientY;
          t3dLean(dg.carry.lean, ev);
          /* past the table's edge the card cannot follow: its picture does */
          var hr = host.getBoundingClientRect(), off = ev.clientX < hr.left || ev.clientX > hr.right || ev.clientY < hr.top || ev.clientY > hr.bottom;
          if(off && !dg.ghost) dg.ghost = t3dGhost(dg.uid, ev.clientX, ev.clientY);
          if(dg.ghost) dg.ghost.style.display = off ? '' : 'none';
          if(T3D.scene) T3D.scene.dirty = true;
        }
        if(dg.ghost){
          dg.ghost.style.left = ev.clientX + 'px';
          dg.ghost.style.top = ev.clientY + 'px';
        }
        t3dPointAt(ev.clientX, ev.clientY);         /* a pile it would land on opens, as one pointed at does */
      }
      return;
    }
    if(ev.pointerType !== 'mouse' || ev.buttons || claimed(ev)) return;
    t3dPointAt(ev.clientX, ev.clientY);
  });
  var end = function(ev){
    var d = T3D.down, drag = T3D.drag;
    if(!d || d.id !== ev.pointerId) return;
    T3D.down = T3D.drag = null;
    host.classList.remove('td-t3d-dragging');
    if(drag && drag.ghost) drag.ghost.remove();
    /* set down where it was carried; the drop then puts it in its place (or back where it was) from there */
    if(drag) t3dCarryEnd(drag.carry);
    if(drag) t3dPointAt(null, null);
    if(drag && ev.type === 'pointerup'){
      /* a Rebirth DM's card let go off the table: on a player's board in the strip (given), in the DM Tools, or a reward
         on a DM player's own hand (taken), as on the flat table (cat_rbdm.js tdDmBoardDrop; cat_table3d_rb.js) */
      if(!(typeof t3dRbDmDrop === 'function' && t3dRbDmDrop(drag.uid, ev.clientX, ev.clientY)))
        t3dDropCard(drag.uid, ev.clientX, ev.clientY, d.grab);
    }
    /* a click on the DM Deck opens the DM Tools, as on the flat table (cat_rbdm.js tdDmPileClick) */
    else if(!drag && ev.type === 'pointerup' && d.zone === 'dmdeck' && typeof tdDmPileClick === 'function') tdDmPileClick();
  };
  host.addEventListener('pointerup', end);
  host.addEventListener('pointercancel', end);
  host.addEventListener('pointerleave', function(){ t3dPointAt(null, null); });
  host.addEventListener('contextmenu', function(ev){
    if(!T3D.scene || claimed(ev)) return;
    var h = t3dHit(ev.clientX, ev.clientY);
    ev.preventDefault();
    ev.stopPropagation();
    if(!t3dMine(h.seat)){ if(typeof tdCloseMenu === 'function') tdCloseMenu(); return; }   /* no menu on another's half */
    if(h.kind === 'card') tdOpenMenu(h.uid, ev.clientX, ev.clientY);
    else if(h.kind === 'pile' && h.zone){
      if(h.zone === 'lord'){ var lord = TD.board.zones.lord || []; if(lord.length) tdOpenMenu(lord[0].uid, ev.clientX, ev.clientY); }
      else tdOpenPileMenu(h.zone, ev.clientX, ev.clientY);
    }
  });
}
/* Pointing at a pile opens it a little, as on ConJure's table (its grave and exile fan out). */
function t3dPointAt(x, y){
  var s = T3D.scene;
  if(!s) return;
  var h = x == null ? { kind: 'none' } : t3dHit(x, y);
  var key = h.kind === 'pile' ? h.seat + '|' + h.pile : '';
  if(key !== T3D.hoverPile){
    T3D.hoverPile = key;
    try{ if(key) s.setHoverPile(h.seat, h.pile, { uv: { x: 0.5, y: 0.5 }, card: 0, gate: true }); else s.setHoverPile(null, null); }catch(_){}
    s.invalidate();
  }
  if(T3D.host) T3D.host.style.cursor = T3D.drag ? '' : (h.kind === 'card' || h.kind === 'pile') && t3dMine(h.seat) ? 'grab' : '';
}

/* ---- ConJure's own effects for what happens on the board (the author) ----
   On the 3D table these take the place of the board's own (cat_boardfx.js tdFxAction asks t3dFx first), on every
   screen, each played as ConJure's game plays it (its cues, after the table has the card for an arrival, before it
   loses it for a departure):
   - a Character played lands as ConJure's creatures do, slamming down with its dust, its ring, the camera's shake and
     a jolt to the cards beside it; one with an Attack, Health, Arcane or Mana Cost of 8 or more lands as a huge one
     (t3dSlamPT: the slam's weight). Swift's wind and swords and Arrive's starfall still come with it;
   - a Mythic card arrives as ConJure's The Ur-Dragon does, a Unique one as its Ugin, Eye of the Storms, an Absolute
     one as its Eldrazi (in the place of the board's Mythic glow, Unique comet and Absolute diamonds);
   - an Action or a Spell played (Ongoing too) brings ConJure's elves' arrival with its own effects;
   - a Character from the Field to the Grave dies as ConJure's creatures do; any card banished from the Field is exiled
     as theirs (an Action or a Spell resolved keeps the board's own);
   - a card connected under another flies there as ConJure's Equipment does, stacking as they do. */
var T3D_HUGE = 8;
var T3D_FX_NAMES = { mythic: 'The Ur-Dragon', unique: 'Ugin, Eye of the Storms' };
/* A card's printed Attack, Health, Arcane or Mana Cost at T3D_HUGE or over. */
function t3dHuge(c){
  if(!c) return false;
  var n = function(v){ var x = parseFloat(v); return isFinite(x) ? x : 0; }, orbs = [];
  if(n(c.cmc) >= T3D_HUGE) return true;
  try{ orbs = window.edCardOrbs ? window.edCardOrbs(c) : (c.orbs || []); }catch(_){ orbs = c.orbs || []; }
  return (orbs || []).some(function(o){ return !!o && /attack|health|arcane/i.test(o.type || '') && n(o.value) >= T3D_HUGE; });
}
/* The weight of a card's slam as it lands (make_conjure3d.py ADAPT: the lane card's slamPT), a power and a toughness as
   ConJure weighs a creature's: a Character's as the demo's creature (3/3), a huge one's as its 8/8; none for the rest. */
function t3dSlamPT(item){
  var c = item && item.card;
  if(!c || item.down || item.anon || !(typeof tdIsCharacterCard === 'function' && tdIsCharacterCard(c))) return void 0;
  return t3dHuge(c) ? [T3D_HUGE, T3D_HUGE] : [3, 3];
}
/* A card's colours for ConJure's effects (make_conjure3d.py ADAPT: the lane card's fxPal), as its elves' greens are
   laid out: its colour, a deeper one, a brighter one and a pale one, from the board's own palette for the card
   (cat_boardfx.js tdFxPalette), a card of several colours taking them in turn; none for a card face down. */
function t3dFxPal(item){
  var c = item && item.card;
  if(!c || item.down || item.anon || typeof tdFxPalette !== 'function') return null;
  var cs = tdFxPalette(c), n = cs.length;
  var rgb = function(h, to, t){
    var v = parseInt(String(h).slice(1), 16), out = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    return out.map(function(x){ return +((x + (to - x) * t) / 255).toFixed(3); });
  };
  return [rgb(cs[0], 255, .12), rgb(cs[1 % n], 0, .22), rgb(cs[(n > 2 ? 2 : n - 1)], 255, .3), rgb(cs[0], 255, .62)];
}
/* The table's key for a board's card (another player's on Rebirth's shared map is under their seat's name), and the
   seat the table holds it in. */
function t3dFxKey(board, uid){
  if(typeof t3dRbTable === 'function' && t3dRbTable() && board && board !== TD.board && typeof tdRbSideOf === 'function')
    return tdRbSideOf(board) + T3D_RB_SEP + uid;
  return uid;
}
function t3dFxSeat(key){
  var S = T3D.scene, out = null;
  if(!S || !S.seats) return null;
  S.seats.forEach(function(g, id){ if(!out && g.cards && g.cards.has('c|' + key)) out = id; });
  return out;
}
function t3dFxCue(c){ try{ T3D.scene.cue(c); }catch(_){} }
/* A cue for once the table has drawn what was done (t3dSync: t3dFxFlush). */
function t3dFxLate(c, extras){
  if(!T3D.cueLate) T3D.cueLate = [];
  T3D.cueLate.push({ c: c, x: extras || null, at: Date.now() });
  t3dSoon();
}
function t3dFxFlush(){
  var q = T3D.cueLate;
  if(!q || !q.length || !T3D.scene) return;
  var now = Date.now(), keep = [];
  T3D.cueLate = [];
  q.forEach(function(p){
    var seat = t3dFxSeat(p.c.uid);
    if(!seat){ if(now - p.at < 2500) keep.push(p); return; }
    p.c.seat = seat;
    t3dFxCue(p.c);
    if(p.x) t3dFxExtrasRun(p.c.uid, p.x);
  });
  T3D.cueLate = keep.concat(T3D.cueLate);
}
/* A card played: its arrival as ConJure's game tells the table of it. */
function t3dFxEnter(board, it, c, chr){
  var myth = typeof tdFxHasSuper === 'function' && tdFxHasSuper(c, 'mythic');
  var uni = typeof tdCardHasKw === 'function' && tdCardHasKw(it, 'Unique', board);
  var abs = typeof tdCardHasKw === 'function' && tdCardHasKw(it, 'Absolute', board);
  var tribes = [];
  if(abs) tribes.push('eldrazi');
  if(!chr) tribes.push('elf');
  return { kind: 'enter', uid: t3dFxKey(board, it.uid), seat: null,
           name: myth ? T3D_FX_NAMES.mythic : uni ? T3D_FX_NAMES.unique : (c.name || 'Card'),
           land: false, token: false, power: null, toughness: null, from: 'hand', tribes: tribes };
}
/* Swift's wind before its landing and its swords after; Arrive's starfall onto where it lands (cat_boardfx.js), drawn
   where the table lands it. */
function t3dFxExtras(board, it, c){
  var swift = tdCardHasKw(it, 'Swift', board), arrive = tdCardHasKw(it, 'Arrive', board);
  return (swift || arrive) && !(typeof tdFxReduced === 'function' && tdFxReduced())
    ? { swift: swift, arrive: arrive, pal: tdFxPalette(c), ms: t3dHuge(c) ? 1120 : 930 } : null;
}
function t3dFxExtrasRun(key, x){
  var b = t3dRestBox(key);
  if(!b) return;
  if(x.swift && typeof tdFxWind === 'function') tdFxWind(b);
  if(x.arrive && typeof tdFxStarfall === 'function') tdFxStarfall(b, x.pal);
  setTimeout(function(){
    var e = t3dRestBox(key) || b;
    if(x.arrive && typeof tdFxRing === 'function') tdFxRing(e.cx, e.cy, '#ffffff', { r0: 5, r1: 120 * e.w / 132, w: 6, life: .4 });
    if(x.swift && typeof tdFxSwiftSwords === 'function') tdFxSwiftSwords(e);
  }, x.ms);
}
/* Where a card comes to rest on the screen, as the board's effects measure a card (tdFxRect). */
function t3dRestBox(key){
  var S = T3D.scene, r = null;
  try{ r = S && S.cardRest(key); }catch(_){ r = null; }
  if(!r) return null;
  var h = (T3D.gh || 3.5) * (r.s || 1) / 2, w = h * T3D_ASPECT, c = Math.cos(r.rz || 0), s = Math.sin(r.rz || 0), xs = [], ys = [];
  [[-w, h], [w, h], [w, -h], [-w, -h]].forEach(function(p){
    var q = t3dScr({ x: r.x + p[0] * c - p[1] * s, y: r.y + p[0] * s + p[1] * c, z: r.z || 0 });
    xs.push(q.x); ys.push(q.y);
  });
  var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), x1 = Math.max.apply(null, xs), y1 = Math.max.apply(null, ys);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
/* Asked by the board (cat_boardfx.js tdFxAction) after an action is applied, before the board is drawn again: true
   where the table has played what the board would have (the board then plays nothing of its own for it). */
function t3dFx(board, a, before){
  if(!t3dActive() || !T3D.scene || !a || !board) return false;
  var played = (a.t === 'move' && a.to === 'field' && before && before !== 'field') || (a.t === 'appear' && a.zone === 'field' && !a.anon);
  if(played){
    var at = tdFindIn(board, a.uid), it = at && at.item, c = it && it.card;
    if(!c || it.down || it.anon) return false;
    var chr = tdIsCharacterCard(c), kind = typeof tdPfxKind === 'function' ? tdPfxKind(c) : '';
    if(!chr && !kind) return false;
    t3dFxLate(t3dFxEnter(board, it, c, chr), chr ? t3dFxExtras(board, it, c) : null);
    /* a Character's arrival is the table's alone; an Action's or a Spell's keeps the board's own as well */
    return chr;
  }
  /* A Character to the Grave dies as a creature does; any card banished is exiled. An Action or a Spell resolved to
     the Grave keeps the board's own (cat_playfx.js tdPfxResolved). */
  if(a.t === 'move' && before === 'field' && (a.to === 'grave' || a.to === 'banish')){
    var gone = tdFindIn(board, a.uid), gc = gone && gone.item.card;
    if(!gc || gone.item.anon) return false;
    if(a.to === 'grave' && !tdIsCharacterCard(gc)) return false;
    var key = t3dFxKey(board, a.uid), seat = t3dFxSeat(key);
    if(!seat) return false;
    t3dFxCue({ kind: 'leave', uid: key, seat: seat, to: a.to === 'grave' ? 'graveyard' : 'exile', dies: a.to === 'grave' });
    return true;
  }
  if(a.t === 'connect' && a.to){
    t3dFxLate({ kind: 'attach', uid: t3dFxKey(board, a.uid), seat: null, host: t3dFxKey(board, a.to), from: null, aura: false });
    return false;
  }
  return false;
}
window.t3dFx = t3dFx;
