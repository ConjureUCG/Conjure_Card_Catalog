/* ---------- THE 3D TABLE (session 101) ----------
   ConJure's table draws its cards as 3D slabs over the page's own cards, with its slab stage (src/conjure3d.html,
   ConJure's Qi8rIccT2.js unchanged); the board does the same (the author: ConJure's full 3D look, the board's own
   functions). The board stays as it is: its zones in its own lines and colours, every button, menu, counter and drag.
   Each card stays in its place, unseen, and still takes every click and drag; the stage draws a slab over it with the
   card's own face (cat_export.js faceToBlob: drawn once for a card and look, kept) and follows it as it moves. What sits
   on a card (its counters, marks and buttons) stays over the slab. Pointing at a card lifts it toward you in the seat's
   glow, as ConJure's table does. Where there is no WebGL the board's own cards show.
   A back (a deck's top card, a face-down card) is a slab too, wearing the board's own picture of the back (its
   cbk-tok still: the card back or sleeve picked on the Templates page). */
var TD3 = { stage: null, layer: null, map: new Map(), faces: new Map(), chain: Promise.resolve(), obs: null, due: false, dead: false,
            partial: new Set() };

function td3Lib(){ return typeof window.cjStageRun === 'function' ? window.cjStageRun() : null; }
function td3Hash(s){ var h = 2166136261; for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
/* The address of a card's art as it stands now: '' until the card's picture can be named (the editor, which names it,
   reads after the board's first drawing; a saved game's cards before the catalogue is read). */
function td3ArtKey(c){
  try{ return typeof window.edCardArtSrc === 'function' ? String(window.edCardArtSrc(c) || '') : ''; }catch(_){ return ''; }
}
/* A card's face as a picture, one at a time (each is a whole face drawn off the screen), kept by the card, the look and
   its art's address (td3ArtKey: a face drawn before its art could be named is not kept for one that can). */
function td3Face(c){
  var look = typeof window.edFrameLook === 'function' ? JSON.stringify(window.edFrameLook()) : '';
  var k = td3Hash(JSON.stringify(c) + '|' + look + '|' + td3ArtKey(c)), f = TD3.faces.get(k);
  if(!f){
    f = TD3.chain = TD3.chain.then(function(){ return faceToBlob(c, 1.5, 'image/webp', 0.92); })
      .then(function(r){
        var url = URL.createObjectURL(r.blob);
        /* drawn before its picture could be read (still on its way, or not yet given to the card): marked, so whoever
           shows it can ask again a little later (td3FaceForget, cat_table3d.js t3dFaceLater) (the author) */
        var art = typeof window.edCardArtSrc === 'function' ? window.edCardArtSrc(c) : '';
        /* (art given inline, a data: URL, is drawn as it is: there is nothing to read) */
        if(r.missingArt || (art && !r.pics && String(art).indexOf('data:') !== 0)){
          TD3.partial.add(url);
          td3Say(c, 'drawn without its art (' + ((r.why && r.why.join(', ')) || 'the picture was not read') + ')');
        }
        return url;
      });
    TD3.chain = f.catch(function(){});
    f.catch(function(err){ TD3.faces.delete(k); td3Say(c, 'not drawn (' + ((err && err.message) || err) + ')'); });
    TD3.faces.set(k, f);
  }
  return f;
}
/* Why a card's face on the 3D table has no art, said once a card in the browser's console (not on the page), so it can
   be told: a picture that could not be read, or a face that could not be drawn. */
var TD3_SAID = {};
function td3Say(c, what){
  var n = (c && c.name) || 'a card';
  if(TD3_SAID[n + what]) return;
  TD3_SAID[n + what] = true;
  try{ console.warn('3D table: the face of ' + n + ' was ' + what); }catch(_){}
}
/* A face drawn without its picture is drawn afresh when next asked for. */
function td3FaceForget(c){
  var look = typeof window.edFrameLook === 'function' ? JSON.stringify(window.edFrameLook()) : '';
  TD3.faces.delete(td3Hash(JSON.stringify(c) + '|' + look + '|' + td3ArtKey(c)));
}
/* The seat's colour, for the glow. */
function td3Glow(){
  var v = '';
  try{ v = getComputedStyle(document.body).getPropertyValue('--seat-a').trim(); }catch(_){}
  var m = /^#?([0-9a-f]{6})$/i.exec(v), n = parseInt(m ? m[1] : 'e8c96a', 16);
  return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], a: 0.9 };
}
/* turn: the slab takes the card's own turn (a locked card's quarter turn), as ConJure's table asks of its stage */
function td3Spec(c, url){
  return { face: { name: c.name }, turn: true,
           src: { art: function(){ return { normal: url }; }, pending: function(){ return false; }, defOf: function(){ return void 0; } } };
}
function td3Bind(el, rec){
  el.addEventListener('pointerenter', function(){ if(rec.h) rec.h.set(Object.assign({}, rec.spec, { lift: true, glow: td3Glow() })); });
  el.addEventListener('pointerleave', function(){ if(rec.h) rec.h.set(rec.spec); });
}
/* The stage stops, and the board's own cards show again. */
function td3Off(){
  TD3.dead = true;
  TD3.map.forEach(function(rec){ try{ if(rec.h) rec.h.remove(); }catch(_){} });
  TD3.map.clear();
  try{ if(TD3.stage && TD3.stage.dispose) TD3.stage.dispose(); }catch(_){}
  if(TD3.layer && TD3.layer.parentNode) TD3.layer.parentNode.removeChild(TD3.layer);
  document.querySelectorAll('#tdBoard .td-card[data-face]').forEach(function(el){ el.removeAttribute('data-face'); });
}
/* Every face-up card on the board gets its slab; a card gone takes its slab with it. */
/* The stage steps aside (the main board's 3D table draws its cards itself), ready to come back. */
function td3Park(){
  if(!TD3.stage && !TD3.map.size) return;
  TD3.map.forEach(function(rec){ try{ if(rec.h) rec.h.remove(); }catch(_){} });
  TD3.map.clear();
  try{ if(TD3.stage && TD3.stage.dispose) TD3.stage.dispose(); }catch(_){}
  if(TD3.layer && TD3.layer.parentNode) TD3.layer.parentNode.removeChild(TD3.layer);
  TD3.stage = TD3.layer = null;
  document.querySelectorAll('#tdBoard .td-card[data-face]').forEach(function(el){ el.removeAttribute('data-face'); });
}
function td3Sync(){
  TD3.due = false;
  var board = document.getElementById('tdBoard');
  if(!board) return;
  /* ConJure's 3D table, on the main board (cat_table3d.js) */
  if(typeof t3dSync === 'function' && t3dSync()){ td3Park(); return; }
  if(TD3.dead) return;
  var cards = board.querySelectorAll('.td-card');
  if(!TD3.stage){
    if(!cards.length) return;
    var Stage = td3Lib();
    if(!Stage){ TD3.dead = true; return; }
    try{ TD3.stage = new Stage(board, { onFail: td3Off }); }catch(e){ TD3.dead = true; return; }
    TD3.layer = board.querySelector(':scope > .mf-slabstage-layer');
    /* over the zones' own grounds, under each card and what sits on it (testdeck.css) */
    if(TD3.layer) TD3.layer.style.zIndex = '1';
  }
  /* the board drew itself again: the stage's layer goes back in its place */
  if(TD3.layer && !TD3.layer.isConnected) board.insertBefore(TD3.layer, board.firstChild);
  TD3.map.forEach(function(rec, el){ if(!el.isConnected){ try{ if(rec.h) rec.h.remove(); }catch(_){} TD3.map.delete(el); } });
  cards.forEach(function(el){
    if(TD3.map.has(el)) return;
    var back = el.querySelector(':scope > .td-back');
    if(back){ td3Back(el, back); return; }
    if(!el.querySelector(':scope > .td-face')) return;
    /* the watcher can run once the board is gone (a table left or handed over): no board, no card to find */
    var at = (TD.board && typeof tdFind === 'function') ? tdFind(el.getAttribute('data-uid')) : null, c = at && at.item && at.item.card;
    if(!c) return;
    var rec = { h: null, spec: null };
    TD3.map.set(el, rec);
    td3Face(c).then(function(url){
      if(!el.isConnected || TD3.map.get(el) !== rec || TD3.dead) return;
      rec.spec = td3Spec(c, url);
      rec.h = TD3.stage.add(el, rec.spec);
      td3Bind(el, rec);
    }).catch(function(){ if(TD3.map.get(el) === rec) TD3.map.delete(el); });
  });
}
/* a back: the picture the board draws it with (a still, as a data URL); none yet (a gradient), no slab */
function td3Back(el, back){
  var m = /url\(["']?(data:image\/[^"')]+)["']?\)/.exec(getComputedStyle(back).backgroundImage || '');
  if(!m) return;
  var rec = { h: null, spec: td3Spec({ name: 'back ' + (back.className.match(/cbk-tok-[\w-]+/) || ['?'])[0] }, m[1]) };
  TD3.map.set(el, rec);
  rec.h = TD3.stage.add(el, rec.spec);
  td3Bind(el, rec);
}
function td3Watch(){
  var board = document.getElementById('tdBoard');
  if(!board || TD3.obs) return;
  TD3.obs = new MutationObserver(function(recs){
    /* the 3D table's own changes to its part of the board are not the board drawing itself */
    if(typeof T3D !== 'undefined' && T3D.host && recs.every(function(m){ return T3D.host.contains(m.target); })) return;
    /* nor is its picture of an SVG on a piece it lays (cat_table3d.js t3dSvgPic) */
    if(recs.every(function(m){
      return !m.removedNodes.length && m.addedNodes.length && [].every.call(m.addedNodes, function(n){ return n.classList && n.classList.contains('t3d-svgpic'); });
    })) return;
    /* nor are the map's tokens laid again: the table's cards are as they were, and it finds its tokens in the page (cat_rbgrid.js tdGfMoved) */
    if(typeof T3D !== 'undefined' && T3D.scene && T3D.host && T3D.host.isConnected && recs.every(function(m){ return m.target.classList && m.target.classList.contains('td-gbox'); })){ T3D.scene.dirty = true; return; }
    /* the board drawn afresh took the 3D table out of it: it is put back now, before the page is painted, not in the next
       frame (a frame of the flat board and its grey map under the table's place, at a table each time another player's
       move was drawn: the author, "MAKES EVERYTHING break") */
    if(!TD3.now && typeof T3D !== 'undefined' && T3D.host && !T3D.host.isConnected && T3D.scene && typeof t3dActive === 'function' && t3dActive()){
      /* once a frame: a sync that leaves it out (the table dropped) is not run again and again */
      TD3.now = true;
      requestAnimationFrame(function(){ TD3.now = false; });
      td3Sync();
      return;
    }
    if(TD3.due) return;
    TD3.due = true;
    requestAnimationFrame(td3Sync);
  });
  TD3.obs.observe(board, { childList: true, subtree: true });
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', td3Watch); else td3Watch();
