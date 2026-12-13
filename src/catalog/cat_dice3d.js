/* ---------- THE DICE (session 101) ----------
   ConJure's own dice (src/conjure3d.html: its DiceEngine, looks and dice sounds, from Desktop\ConJure), in the look a
   player picks on the Templates page's Dice section, where they can be rolled to see them, and thrown in the Dice Tray
   (the author). ConJure's engine throws one kind of die at a time, at most twelve: the tray throws the first kind of a
   roll and counts and lists the rest (the author). The look is this browser's, one for each game, as the card back is. */
var CJ_DICE = [
  { key: 'default', name: 'Default' },
  { key: 'glass', name: 'Glass' },
  { key: 'crystal', name: 'Crystal' },
  { key: 'gilded', name: 'Gilded' },
  { key: 'obsidian', name: 'Obsidian' },
  { key: 'prism', name: 'Prism' },
  { key: 'voidstone', name: 'Voidstone' }
];
/* and after them the looks made in the Dice Workshop (cat_dicelooks.js), each by its own key once */
(window.CJ_DICE_LOOKS || []).forEach(function(l){
  if(l && /^[a-z0-9-]+$/i.test(String(l.key || '')) && !CJ_DICE.some(function(d){ return d.key === l.key; }))
    CJ_DICE.push({ key: l.key, name: String(l.name || l.key), added: l });
});
var CJ_DICE_STORE = 'conjure_dice' + (window.REBIRTH ? '_rebirth' : '');
var CJ_DICE_KINDS = [4, 6, 8, 10, 12, 20];

function cjDiceOf(k){
  for(var i = 0; i < CJ_DICE.length; i++) if(CJ_DICE[i].key === k) return CJ_DICE[i];
  return null;
}
function cjDiceKey(){
  var k = null;
  try{ k = localStorage.getItem(CJ_DICE_STORE); }catch(_){}
  return cjDiceOf(k) ? k : 'default';
}
function cjDiceSet(k){
  if(!cjDiceOf(k)) return false;
  try{ localStorage.setItem(CJ_DICE_STORE, k); }catch(_){}
  return true;
}
/* A look that wears a sleeve (cat_dicelooks.js: sleeve, sleeveGrad) takes the gradient a player picks for it on the
   Templates page's Dice section, as a sleeve on the Card Back does (the author): kept in this browser, one for each
   look, for each game; else the look's own. A gradient is one of the site's highlight sets (cat_sleeves.js cjSleeveOf
   checks it), 'none' the sleeve's own colours (Classic). */
var CJ_DICE_GRAD_STORE = 'conjure_dice_grads' + (window.REBIRTH ? '_rebirth' : '');
function cjDiceGrads(){
  try{ var o = JSON.parse(localStorage.getItem(CJ_DICE_GRAD_STORE) || '{}'); return o && typeof o === 'object' ? o : {}; }catch(_){ return {}; }
}
/* the sleeve a look wears, or '' */
function cjDiceSleeve(k){
  var d = cjDiceOf(k), l = d && d.added && d.added.look;
  return l && l.sleeve && l.sleeve !== 'none' ? String(l.sleeve) : '';
}
function cjDiceGradOk(fam, g){
  return typeof window.cjSleeveOf !== 'function' || !!window.cjSleeveOf('sl-' + fam + '-' + g);
}
/* the gradient a look's sleeve is in: the one picked for it, else its own; '' for a look without a sleeve */
function cjDiceGrad(k){
  var fam = cjDiceSleeve(k);
  if(!fam) return '';
  var g = cjDiceGrads()[k];
  if(g && /^[a-z]+$/.test(g) && cjDiceGradOk(fam, g)) return g;
  return String(cjDiceOf(k).added.look.sleeveGrad || 'none');
}
function cjDiceSetGrad(k, g){
  var fam = cjDiceSleeve(k);
  if(!fam || !/^[a-z]+$/.test(String(g || '')) || !cjDiceGradOk(fam, g)) return false;
  var o = cjDiceGrads();
  o[k] = g;
  try{ localStorage.setItem(CJ_DICE_GRAD_STORE, JSON.stringify(o)); }catch(_){}
  var L = typeof window.cjDiceRun === 'function' ? window.cjDiceRun() : null;
  if(L && CJ_DICE_ADDED) cjDiceAddTo(L, cjDiceOf(k));
  return true;
}
function cjDiceAddTo(L, d){
  if(!d || !d.added || typeof L.addLook !== 'function') return;
  var look = Object.assign({}, d.added.look);
  if(cjDiceSleeve(d.key)) look.sleeveGrad = cjDiceGrad(d.key);
  L.addLook(d.key, d.added.base, look);
}
/* The library (src/conjure3d.html), or null where there is no WebGL. The Dice Workshop's looks are given to it once, in
   the gradients picked for them, with the site's gradients handed to the sleeves first (cat_sleeves.js cjSleevesLib),
   so a die's sleeve is in the same colours as a card back's. */
var CJ_DICE_ADDED = false;
function cjDiceLib(){
  var L = typeof window.cjDiceRun === 'function' ? window.cjDiceRun() : null;
  if(L && !CJ_DICE_ADDED && typeof L.addLook === 'function'){
    CJ_DICE_ADDED = true;
    try{ if(typeof window.cjSleevesLib === 'function') window.cjSleevesLib(); }catch(_){}
    CJ_DICE.forEach(function(d){ if(d.added) cjDiceAddTo(L, d); });
  }
  return L;
}
/* Dice in a box: ConJure's engine made in its own layer over the box, on first use. Returns {roll, stop}, or null where
   there is no WebGL. roll(die, values, opts) throws that many of one kind with those faces in the picked look (or
   opts.look), and resolves when they have landed; opts.result is the number its readout shows. */
function cjDiceIn(box){
  var L = cjDiceLib();
  if(!box || !L) return null;
  var layer = document.createElement('div'), eng = null, made = null, dead = false;
  layer.className = 'cj-dice-layer';
  box.appendChild(layer);
  function engine(){
    if(!made) made = L.create(layer, cjDiceKey()).then(function(e){ if(dead){ try{ e.dispose(); }catch(_){} return null; } eng = e; return e; });
    return made;
  }
  return {
    roll: function(die, values, opts){
      opts = opts || {};
      return engine().then(function(e){
        if(!e || dead) return null;
        return L.roll(e, die, values, opts.look || cjDiceKey(), { rect: box.getBoundingClientRect(), result: opts.result, reduced: !!opts.reduced });
      });
    },
    stop: function(){
      dead = true;
      if(eng){ try{ eng.dispose(); }catch(_){} eng = null; }
      if(layer.parentNode) layer.parentNode.removeChild(layer);
    }
  };
}
/* The Templates page's preview: dice of one kind (D20 at first) in the picked look; Roll throws two of them. Returns
   {set, kind, roll, stop}, or null where there is no WebGL. */
function cjDicePreview(box, k){
  var d = cjDiceIn(box);
  if(!d) return null;
  var cur = cjDiceOf(k) ? k : cjDiceKey(), kind = 20;
  return {
    set: function(nk){ if(cjDiceOf(nk)) cur = nk; },
    kind: function(n){ if(CJ_DICE_KINDS.indexOf(n) >= 0) kind = n; },
    roll: function(){
      var v = [1 + Math.floor(Math.random() * kind), 1 + Math.floor(Math.random() * kind)];
      return d.roll(kind, v, { look: cur, result: v[0] + v[1] });
    },
    stop: d.stop
  };
}
