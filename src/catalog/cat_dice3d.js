/* ---------- THE DICE (session 101) ----------
   ConJure's own dice (src/conjure3d.html: its DiceEngine, looks and dice sounds, from Desktop\ConJure), in the look a
   player picks on the Templates page's Dice section, where they can be rolled to see them, and thrown in the Dice Tray
   (the author). ConJure's engine throws at most 25 (twelve before an ADAPT): the tray throws a roll's first 25 dice, each its own kind
   (the author: "I want the ACTUAL dice to roll"), and counts and lists the rest; none is a crit or a high roll (the
   author: the dice "DON'T need the crit or high roll effect"). The look is this browser's, one for each game, as the
   card back is. */
/* colors: the colours in the look's list ('game', the game's colours; 'stones', Gemstone's); grads: it lists the gradients
   too, the gradient painted over the die ('paint') or its skin's colours following it ('skin') (the author, session 101:
   "add all of the easy, A and B ... skip Prism and Opal"; one list since session 110, cjDiceChoices) */
var CJ_DICE = [
  { key: 'default', name: 'Default', colors: 'game', grads: 'paint' },
  { key: 'glass', name: 'Glass', colors: 'game', grads: 'paint' },
  { key: 'crystal', name: 'Crystal', colors: 'game', grads: 'paint' },
  { key: 'gilded', name: 'Gilded', colors: 'game', grads: 'paint' },
  { key: 'obsidian', name: 'Obsidian', colors: 'game', white: 1 },
  { key: 'prism', name: 'Prism' },
  { key: 'voidstone', name: 'Voidstone', colors: 'game', white: 1 }
];
/* and after them the looks made in the Dice Workshop (cat_dicelooks.js), each by its own key once */
(window.CJ_DICE_LOOKS || []).forEach(function(l){
  if(l && /^[a-z0-9-]+$/i.test(String(l.key || '')) && !CJ_DICE.some(function(d){ return d.key === l.key; }))
    CJ_DICE.push({ key: l.key, name: String(l.name || l.key), added: l });
});
/* and after them Card Tabletop's dice skins (the play-table prototype's, mockups/play_table_fx; in the bundle as
   tools/cjdice/source/dice_skins.js), the author: "add those dice as types to the existing dice choices". The prototype's
   six Crystal stones are one choice, Gemstone (ConJure's own Crystal is a choice already), its stone picked in its
   list; every skin but Opal takes a colour or a gradient (cjDiceChoices). white: the look's numbers are always white
   (the author, session 110: Obsidian, Voidstone, Lava and Lair). */
[
  { key: 'skin-classic', name: 'Classic', skin: 'classic', colors: 'game', grads: 'skin' },
  { key: 'skin-galaxy', name: 'Galaxy', skin: 'galaxy', colors: 'game', grads: 'skin' },
  { key: 'skin-gemstone', name: 'Gemstone', skin: 'crystal', colors: 'stones', grads: 'skin' },
  { key: 'skin-lava', name: 'Lava', skin: 'lava', colors: 'game', grads: 'skin', white: 1 },
  { key: 'skin-frost', name: 'Frost', skin: 'frost', colors: 'game', grads: 'skin' },
  { key: 'skin-opal', name: 'Opal', skin: 'opal' },
  { key: 'skin-marble', name: 'Marble', skin: 'marble', colors: 'game', grads: 'skin' },
  { key: 'skin-neon', name: 'Neon', skin: 'neon', colors: 'game', grads: 'skin' },
  { key: 'skin-ghost', name: 'Ghost', skin: 'ghost', colors: 'game', grads: 'skin' },
  { key: 'skin-molten', name: 'Hammered', skin: 'molten', colors: 'game', grads: 'skin' },
  { key: 'skin-aurora', name: 'Aurora', skin: 'aurora', colors: 'game', grads: 'skin' },
  { key: 'skin-lair', name: 'Lair', skin: 'lair', colors: 'game', grads: 'skin', white: 1 }
].forEach(function(d){ if(!CJ_DICE.some(function(x){ return x.key === d.key; })) CJ_DICE.push(d); });
/* a skin's look: ConJure's Default under it, its inner glow, bloom and gold edge lines off (the skin is the whole die) */
function cjDiceSkinBase(id){ return { cjSkin: id, mass: 'none', bloom: 0, edgeOpacity: 0, numeralGlow: 0 }; }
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
/* "Default" (the author): each kind in its own colour, its Dice Tray button's (cat_testdeck.js TD_DIE_COLOR through the
   game's colours, tdColorFill: D4 Red, D6 Orange, D8 Yellow, D10 Green, D12 Blue, D20 Indigo), as the flat dice were;
   ConJure's Default glass coloured, glowing, edged and ringed in it; or every kind in the one colour picked in its Color
   list (cjDiceColor). A look of its own for each kind and colour, made once; ConJure's Default where the colours are
   not to hand. Not a Handling Check's, whose dice keep their own. */
var _cjKindLooks = {};
/* a kind's colour as a hex: the colour picked (one of the game's), else the kind's own; null where none is to hand */
function cjDiceColorHex(n, pick){
  var name = pick && pick !== 'default' ? pick : (typeof TD_DIE_COLOR !== 'undefined' ? TD_DIE_COLOR[n] : null);
  var hex = name && typeof tdColorFill === 'function' ? tdColorFill(name) : null;
  return /^#[0-9a-f]{6}$/i.test(String(hex || '')) ? hex : null;
}
function cjDiceKindLook(n, pick){
  var L = cjDiceLib(), hex = cjDiceColorHex(n, pick);
  if(!L || typeof L.addLook !== 'function' || !hex) return 'default';
  var key = 'cj-kind-' + n + '-' + hex.slice(1).toLowerCase();
  if(!_cjKindLooks[key]){
    /* the game's fills are pastels, which clear glass washes out: the glass in the colour made richer, deeper within */
    var body = cjHexHsl(hex, .78, .64), deep = cjHexHsl(hex, .85, .48);
    L.addLook(key, 'default', { tint: body, attenColor: deep, attenDist: 3.2, bloomColor: deep, edgeColor: body, ringColor: body,
                                massColor: body, fxColor: body });
    _cjKindLooks[key] = 1;
  }
  return key;
}
/* (the author, session 101) ConJure's Glass, Crystal, Gilded, Obsidian and Voidstone in one of the game's colours, or
   each kind in its own under "Default": the colours each look is made of, [saturation at least, lightness] of the
   colour's hue for each */
var CJ_DICE_TINTS = {
  glass: { tint: [.6, .9], attenColor: [.9, .6], edgeColor: [.8, .66], bloomColor: [.9, .6], massColor: [.8, .66], ringColor: [.8, .66] },
  crystal: { tint: [.7, .9], attenColor: [.85, .7], edgeColor: [.85, .72], massColor: [.85, .7], bloomColor: [.85, .7], heroColor: [.8, .93], ringColor: [.85, .72] },
  gilded: { tint: [.65, .55], bloomColor: [.7, .55], edgeColor: [.5, .88], numeralColor: [.5, .93], heroColor: [.5, .93], ringColor: [.65, .6] },
  obsidian: { tint: [.35, .1], numeralColor: [.9, .7], heroColor: [.9, .82], edgeColor: [.95, .6], massColor: [.95, .6], bloomColor: [.95, .6], ringColor: [.95, .6] },
  voidstone: { tint: [.5, .13], attenColor: [.8, .55], numeralColor: [.9, .82], heroColor: [.9, .9], edgeColor: [.75, .66], massColor: [.75, .66], bloomColor: [.8, .55], ringColor: [.75, .66] }
};
function cjDiceTintLook(d, n, pick){
  var L = cjDiceLib(), hex = cjDiceColorHex(n, pick), r = CJ_DICE_TINTS[d.key];
  if(!L || typeof L.addLook !== 'function' || !hex || !r) return d.key;
  var key = 'cj-' + d.key + '-' + n + '-' + hex.slice(1).toLowerCase();
  if(!_cjKindLooks[key]){
    var v = {};
    Object.keys(r).forEach(function(f){ v[f] = cjHexHsl(hex, r[f][0], r[f][1]); });
    L.addLook(key, d.key, v);
    _cjKindLooks[key] = 1;
  }
  return key;
}
/* a colour's hue at least this saturated, at this lightness */
function cjHexHsl(hex, sMin, l){
  var n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0, s0 = 0, l0 = (mx + mn) / 2;
  if(d){
    s0 = d / (1 - Math.abs(2 * l0 - 1));
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; if(h < 0) h += 360;
  }
  var s = Math.max(s0, sMin), c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  var q = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + q.map(function(v){ return ('0' + Math.round((v + m) * 255).toString(16)).slice(-2); }).join('');
}
/* each die's look for a throw of these kinds in the look picked: under a look that takes a colour, each kind in the colour
   picked for it (its own under "Default"); a skin in a gradient, the skin's colours following it (cjDiceGradLook); a look
   with a gradient painted over it, the look made for the paint (cjDicePaintLook); else none (the throw's) */
function cjDiceLooksFor(kinds, key){
  var d = cjDiceOf(key), pick = cjDiceColor(key);
  if(!d) return null;
  var gk = key === 'prism' ? cjPrismLook() : cjDicePaintOf(key) ? cjDicePaintLook(key) : cjDiceGradStops(key) && d.grads === 'skin' ? cjDiceGradLook(d) : '';
  if(gk) return kinds.map(function(){ return gk; });
  if(!pick || cjDiceGradStops(key)) return null;
  if(key === 'default') return kinds.map(function(n){ return cjDiceKindLook(n, pick); });
  if(d.skin && d.colors) return kinds.map(function(n){ return cjDiceSkinLook(d, n, pick); });
  if(CJ_DICE_TINTS[key]) return kinds.map(function(n){ return cjDiceTintLook(d, n, pick); });
  return null;
}
/* a skin in the gradient picked for it: the skin's look with the gradient's stops (dice_skins.js skinParams cjGrad) */
function cjDiceGradLook(d){
  var L = cjDiceLib(), g = cjDiceGrad(d.key), st = cjDiceGradStops(d.key);
  if(!L || typeof L.addLook !== 'function' || !st) return '';
  var key = d.key + '-g-' + g;
  /* (session 110) Prism's pale colours lit came out white and green: here they are pure, and on Classic, a plain body in
     strong light, any gradient at a third of its light */
  var plain = d.skin === 'classic';
  if(plain || /^(prism|transcendent)$/.test(g)) st = st.map(function(h){ return cjDicePaintHex(h, plain ? .3 : .8, plain ? .8 : 1); });
  if(!_cjKindLooks[key]){ L.addLook(key, d.key, { cjGrad: st.slice() }); _cjKindLooks[key] = 1; }
  return key;
}
/* a skin's die of a kind in a colour: its stone (Gemstone's stones) or a colour, the kind's own under "Default" */
function cjDiceSkinLook(d, n, pick){
  var L = cjDiceLib(), v = null;
  if(!L || typeof L.addLook !== 'function') return d.key;
  if(d.colors === 'stones' && pick !== 'default') v = { cjGem: pick };
  else { var hex = cjDiceColorHex(n, pick); if(!hex) return d.key; v = { cjColor: hex }; }
  /* Classic's Blue and Green dice with black numbers (the author), picked or a D10's and D12's under "Default" */
  var name = pick && pick !== 'default' ? pick : (typeof TD_DIE_COLOR !== 'undefined' ? TD_DIE_COLOR[n] : '');
  if(d.skin === 'classic' && (name === 'Blue' || name === 'Green')) v.cjNumDark = 1;
  var key = d.key + '-' + n + '-' + (v.cjGem || v.cjColor.slice(1).toLowerCase());
  if(!_cjKindLooks[key]){ L.addLook(key, d.key, v); _cjKindLooks[key] = 1; }
  return key;
}
/* A look made to take a colour (the author: "you can do that for ANY dice type that allowed custom colors ... but don't
   force colors on dice that aren't made for them"): ConJure's Default (its glass tinted), Classic (the prototype's dice
   in a seat's colour) and Ghost (tinted by a sleeve there) in one of the game's colours, and Gemstone in one of its
   stones; "Default" is each kind in its own colour (the author). The other looks keep their own colours. Kept in this
   browser, one for each look, for each game, as a sleeve look's gradient is. */
var CJ_DICE_COLOR_STORE = 'conjure_dice_colors' + (window.REBIRTH ? '_rebirth' : '');
/* the bundle's stones (dice_skins.js STONES), named here so the list is drawn before the bundle runs */
var CJ_DICE_STONES = [['amethyst', 'Amethyst'], ['sapphire', 'Sapphire'], ['emerald', 'Emerald'], ['ruby', 'Ruby'],
  ['citrine', 'Citrine'], ['diamond', 'Diamond']];
/* a look's colours or stones, [value, name] each, "Default" first (each kind its own colour) and picked where nothing else
   is; null for a look that keeps its own colours. "Original" is gone (the author, session 110): a browser that kept it
   falls to "Default". */
function cjDiceColorChoices(k){
  var d = cjDiceOf(k), kind = d && d.colors;
  if(kind === 'stones') return [['default', 'Default']].concat(CJ_DICE_STONES);
  if(kind !== 'game') return null;
  var names = typeof COLORS !== 'undefined' && COLORS.length ? COLORS : ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Indigo', 'Violet'];
  return [['default', 'Default']].concat(names.map(function(c){ return [c, c]; }));
}
function cjDiceColors(){
  try{ var o = JSON.parse(localStorage.getItem(CJ_DICE_COLOR_STORE) || '{}'); return o && typeof o === 'object' ? o : {}; }catch(_){ return {}; }
}
/* the colour picked for a look: one of its list, else "Default"; '' for a look without a list */
function cjDiceColor(k){
  var ch = cjDiceColorChoices(k), v = cjDiceColors()[k];
  if(!ch) return '';
  return ch.some(function(c){ return c[0] === v; }) ? v : ch[0][0];
}
function cjDiceSetColor(k, v){
  var ch = cjDiceColorChoices(k);
  if(!ch || !ch.some(function(c){ return c[0] === v; })) return false;
  var o = cjDiceColors();
  o[k] = v;
  try{ localStorage.setItem(CJ_DICE_COLOR_STORE, JSON.stringify(o)); }catch(_){}
  return true;
}
function cjDiceSet(k){
  if(!cjDiceOf(k)) return false;
  try{ localStorage.setItem(CJ_DICE_STORE, k); }catch(_){}
  return true;
}
/* A look that wears a sleeve (cat_dicelooks.js: sleeve, sleeveGrad) takes the gradient a player picks for it on the
   Templates page's Dice section, as a sleeve on the Card Back does (the author): kept in this browser, one for each
   look, for each game. A gradient is one of the site's highlight sets (cat_sleeves.js cjSleeveOf checks it). With none
   picked ("Default"), each kind of die wears the sleeve in its own colour (cjDiceSleeveKind; the author, session 112),
   and "Classic", the sleeve's own colours, is gone: a browser that kept it falls to "Default". */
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
/* (the author, session 101) a look made for one (CJ_DICE grads) takes a gradient too; one picked is over its colour */
function cjDiceHlSets(){ var h = typeof window.edHlSets === 'function' ? window.edHlSets() : null; return h && h.sets ? h.sets : null; }
/* the gradient picked for a sleeve's look, or '' under "Default" */
function cjDiceSleevePick(k){
  var fam = cjDiceSleeve(k), g = cjDiceGrads()[k];
  if(typeof window.cjGradNow === 'function') g = window.cjGradNow(g);
  return fam && g && g !== 'none' && /^[a-z]+$/.test(g) && cjDiceGradOk(fam, g) ? g : '';
}
/* a kind's colour as a gradient for a sleeve, dark at its ends and light in its middle, as the site's metals run; null where
   the colours are not to hand (the look is then in the gradient it was made in). ink: its numbers', light enough to read */
function cjDiceSleeveKind(n, ink){
  var hex = cjDiceColorHex(n, 'default');
  return hex ? (ink ? [[.85, .74], [.8, .9], [.85, .72]] : [[.9, .14], [.9, .36], [.88, .52], [.82, .74], [.88, .46], [.9, .22]])
    .map(function(v){ return cjHexHsl(hex, v[0], v[1]); }) : null;
}
/* the gradient a look's sleeve is in: the one picked for it, else the one the look was made in; a look made for a gradient,
   the one picked or 'none'; '' for any other look */
function cjDiceGrad(k){
  var fam = cjDiceSleeve(k), d = cjDiceOf(k), g = cjDiceGrads()[k], sets;
  if(typeof window.cjGradNow === 'function') g = window.cjGradNow(g);
  if(fam) return cjDiceSleevePick(k) || String(d.added.look.sleeveGrad || 'none');
  if(!d || !d.grads) return '';
  sets = cjDiceHlSets();
  return g && /^[a-z]+$/.test(g) && sets && Array.isArray(sets[g]) ? g : 'none';
}
/* the stops of the gradient a look is in (its sleeve's or its own), or null for none */
function cjDiceGradStops(k){
  var g = cjDiceGrad(k), sets = cjDiceHlSets(), st = g && g !== 'none' && sets ? sets[g] : null;
  return Array.isArray(st) && st.length >= 2 && st.every(function(c){ return /^#[0-9a-f]{6}$/i.test(String(c)); }) ? st : null;
}
function cjDiceSetGrad(k, g){
  var fam = cjDiceSleeve(k), d = cjDiceOf(k), sets = cjDiceHlSets();
  var own = fam && g === '';   /* back to the gradient the look was made in */
  if(!own && !/^[a-z]+$/.test(String(g || ''))) return false;
  if(fam){ if(!own && (g === 'none' || !cjDiceGradOk(fam, g))) return false; }
  else if(!d || !d.grads || (g !== 'none' && !(sets && Array.isArray(sets[g])))) return false;
  var o = cjDiceGrads();
  if(own) delete o[k]; else o[k] = g;
  try{ localStorage.setItem(CJ_DICE_GRAD_STORE, JSON.stringify(o)); }catch(_){}
  var L = typeof window.cjDiceRun === 'function' ? window.cjDiceRun() : null;
  if(L && CJ_DICE_ADDED && fam) cjDiceAddTo(L, d);
  return true;
}
/* ---- one list for each look (the author, session 110): "Default", then its colours (Gemstone's stones), then a section of the
   gradients; no "None", no "Original" and (session 112) no "Classic". [{name: the section's or '', items: [[value, name]]}]; a gradient's value is 'g:' and its key;
   null for a look with nothing to pick (Prism, Opal). grads: the gradients' keys in their lists' order. */
function cjDiceChoices(k, grads){
  var fam = cjDiceSleeve(k), d = cjDiceOf(k), top = fam ? [['default', 'Default']] : cjDiceColorChoices(k), out;
  if(!d || !top) return null;
  out = [{ name: '', items: top }];
  if(fam || d.grads) out.push({ name: 'Gradients', items: (grads || []).map(function(g){ return ['g:' + g, typeof window.cjGradName === 'function' ? window.cjGradName(g) : g]; }) });
  return out;
}
/* what is picked in it */
function cjDicePick(k){
  var g = cjDiceGrad(k);
  if(cjDiceSleeve(k)) return cjDiceSleevePick(k) ? 'g:' + g : 'default';
  return g && g !== 'none' ? 'g:' + g : cjDiceColor(k);
}
function cjDiceSetPick(k, v){
  v = String(v || '');
  if(v.slice(0, 2) === 'g:') return cjDiceSetGrad(k, v.slice(2));
  if(cjDiceSleeve(k)) return v === 'default' && cjDiceSetGrad(k, '');
  if(!cjDiceSetColor(k, v)) return false;
  if(cjDiceOf(k).grads) cjDiceSetGrad(k, 'none');
  return true;
}
/* (the author: Default, Glass, Crystal and Gilded) a gradient painted over the die as a sleeve's picture is, ConJure's
   way with a commander's art (the engine's skin: the picture over the body, its glow in the picture's colour); one
   picture for each gradient. Shown as a sleeve's is (the glue's dress): how much glass each look keeps, how much the
   picture glows. */
var CJ_DICE_PAINT = { 'default': { glass: .35, glow: .3 }, glass: { glass: .35, glow: .3 }, crystal: { glass: .4, glow: .3 }, gilded: { glass: 0, glow: .25 } };
/* the stops painted over a look's dice, or null */
function cjDicePaintOf(k){
  var d = cjDiceOf(k);
  return d && d.grads === 'paint' ? cjDiceGradStops(k) : null;
}
/* the look under the paint: its core and its bloom low, which were white over the colours */
function cjDicePaintLook(k){
  var L = cjDiceLib(), key = 'cj-paint-' + k;
  if(!L || typeof L.addLook !== 'function') return '';
  if(!_cjKindLooks[key]){
    L.addLook(key, k, { massIntensity: .08, bloom: .1 });
    _cjKindLooks[key] = 1;
  }
  return key;
}
var _cjGradPaint = {};
/* a colour with some of its light (.3 unless given) and most of its grey taken out (rich, .8; a grey keeps its own), in
   linear light */
function cjDicePaintHex(h, light, rich){
  var n = parseInt(h.slice(1), 16), a = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function(v){ v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
  var grey = Math.min(a[0], a[1], a[2]), top = Math.max(a[0], a[1], a[2]), cut = grey * (rich || .8) * (rich === 1 ? 1 : top ? 1 - grey / top : 0);
  return '#' + a.map(function(v){ v = (v - cut) * (light || .3); v = v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055;
    return ('0' + Math.round(Math.max(0, v) * 255).toString(16)).slice(-2); }).join('');
}
function cjDiceGradPaint(st){
  var k = st.join(',');
  if(_cjGradPaint[k]) return _cjGradPaint[k];
  var N = 512, c = document.createElement('canvas'), x = c.getContext('2d'), G = x.createLinearGradient(0, 0, N, N), r = 0, g = 0, b = 0;
  c.width = c.height = N;
  /* (session 110) the dice's lights are strong and washed bright colours out to white: each is painted richer and at under a
     third of its light, so that lit it is the colour in the list; and the run is drawn over the picture's middle, which is
     all a face shows, and back again outside it */
  var rich = st.map(function(h){ return cjDicePaintHex(h); }), N1 = st.length - 1;
  for(var j = -N1; j <= 2 * N1; j++){
    var at = .26 + .48 * j / N1;
    if(at >= 0 && at <= 1) G.addColorStop(at, rich[N1 - Math.abs(N1 - Math.abs(j))]);
  }
  st.forEach(function(h){
    var n = parseInt(h.slice(1), 16); r += n >> 16 & 255; g += n >> 8 & 255; b += n & 255;
  });
  x.fillStyle = G; x.fillRect(0, 0, N, N);
  return (_cjGradPaint[k] = { fill: c, fillKey: 'cjg|' + k, accent: [r, g, b].map(function(v){ return Math.round(v / st.length); }) });
}
function cjDiceAddTo(L, d){
  if(!d || !d.added || typeof L.addLook !== 'function') return;
  var look = Object.assign({}, d.added.look);
  if(cjDiceSleeve(d.key)) look.sleeveGrad = cjDiceGrad(d.key);
  L.addLook(d.key, d.added.base, look);
}
/* The library (src/conjure3d.html), or null where there is no WebGL. The Dice Workshop's looks are given to it once, in
   the gradients picked for them, with the site's gradients handed to the sleeves first (cat_sleeves.js cjSleevesLib),
   so a die's sleeve is in the same colours as a card back's; and the skins' looks (cjDiceSkinBase). */
var CJ_DICE_ADDED = false;
function cjDiceLib(){
  var L = typeof window.cjDiceRun === 'function' ? window.cjDiceRun() : null;
  if(L && !CJ_DICE_ADDED && typeof L.addLook === 'function'){
    CJ_DICE_ADDED = true;
    try{ if(typeof window.cjSleevesLib === 'function') window.cjSleevesLib(); }catch(_){}
    CJ_DICE.forEach(function(d){
      if(d.added) cjDiceAddTo(L, d);
      else if(d.skin) L.addLook(d.key, 'default', cjDiceSkinBase(d.skin));
    });
  }
  return L;
}
/* ---------- OUTLINED NUMBERS OVER THE GLOW (session 101) ----------
   The author: "For the Crystal, Obsidian, Prism, Voidstone, Molten Metal, Phantom Foil dice could you add a thin dark
   outline and an additional slightly small soft dark gradient outline around the numbers AND render the numbers (With
   the new outline) for that dice above the glow". Each face's number is a picture of ConJure's own shape for it (the
   engine's glyph, laid flat), in the look's number colour, with a thin dark outline and a soft dark halo round it,
   drawn over the die's glow (its core and bloom, which ConJure draws over everything), as the Handling Check's numbers
   are (cjHcNumDecals); the engine's own numbers then draw nothing. Unlit, so the studio lights no longer blow the
   numbers out. Sizes in a face's inner radius. */
var CJ_DICE_INK = ['crystal', 'obsidian', 'prism', 'voidstone', 'sleeve-molten', 'sleeve-phantom'];
/* (the author, session 101) and in the same way the numbers of every die in a highlight gradient, filled with the
   gradient, outlined and haloed in its colours made very dark (dark: how much of each is left); and (session 110) white
   numbers in every colour and gradient on Obsidian, Voidstone, Lava and Lair (CJ_DICE white), Lava's with the dark brown
   of its crust round them (lava: the line's colour) */
var CJ_INK = { line: .05, halo: .2, haloA: .8, ink: '#08060c', reach: 1.2, lava: '#2a170c', dark: .2 };
var _cjInkTex = {};
/* each die's number picture for a throw of these values in a look (and a look for each die): {fill, line} or {grad}; null
   for a look whose numbers are ConJure's own */
function cjDiceInkFor(key, looks, n, kinds){
  var d = cjDiceOf(key), L = cjDiceLib(), st = d ? cjDiceGradStops(key) : null, out = [];
  /* a sleeve in each kind's own colour: its numbers in that die's, light */
  var own = d && kinds && cjDiceSleeve(key) && !cjDiceSleevePick(key);
  if(!d || !L) return null;
  if(!st && !own && !d.white && CJ_DICE_INK.indexOf(key) < 0) return null;
  for(var i = 0; i < n; i++){
    var lk = looks && looks[i] ? looks[i] : key, fill = '';
    if(d.white){ out.push({ fill: '#ffffff', line: d.skin === 'lava' ? CJ_INK.lava : CJ_INK.ink }); continue; }
    var ks = own ? cjDiceSleeveKind(kinds[i], true) : null;
    if(ks || st){ out.push({ grad: ks || st }); continue; }
    try{ fill = L.look(lk).numeralColor; }catch(_){ fill = ''; }
    out.push({ fill: /^#[0-9a-f]{6}$/i.test(String(fill || '')) ? fill : '#f5ecd0', line: CJ_INK.ink });
  }
  return out;
}
/* a colour as rgba, each of its channels by k */
function cjInkRgba(hex, k, a){
  var n = parseInt(hex.slice(1), 16);
  return 'rgba(' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(function(v){ return Math.round(v * k); }).join(',') + ',' + a + ')';
}
/* a face's number as a picture: the glyph's outline (its triangles facing out of the face, laid flat) filled in the
   number colour over a thin dark line and a soft dark halo; in a gradient, filled with it across the number, its line
   and halo the gradient made dark, the halo a few widening strokes, as a canvas's shadow has one colour */
function cjInkTex(T, d, i, ink){
  var g = d.glyphs[i] && d.glyphs[i].geometry, P = g && g.attributes && g.attributes.position;
  if(!P) return null;
  var key = d.type + '|' + (d.arr ? d.arr[i] : i) + '|' + (ink.grad ? ink.grad.join(',') : ink.fill + '/' + ink.line) + '|' + P.count;
  if(_cjInkTex[key]) return _cjInkTex[key];
  var N = 256, R = d.rec.inR2D * CJ_INK.reach, k = N / (2 * R), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = N;
  var Nr = g.attributes.normal, ix = g.index, n = ix ? ix.count : P.count, path = new Path2D(), box = [N, N, 0, 0];
  var at = function(j){ return ix ? ix.getX(j) : j; };
  var pt = function(j, f){ var u = N / 2 + P.getX(j) * k, v = N / 2 - P.getY(j) * k;
    box = [Math.min(box[0], u), Math.min(box[1], v), Math.max(box[2], u), Math.max(box[3], v)]; f.call(path, u, v); };
  for(var t = 0; t + 2 < n; t += 3){
    var a = at(t), b = at(t + 1), q = at(t + 2);
    if(Nr && (Nr.getZ(a) + Nr.getZ(b) + Nr.getZ(q)) / 3 < .3) continue;
    pt(a, path.moveTo); pt(b, path.lineTo); pt(q, path.lineTo);
    path.closePath();
  }
  var r = d.rec.inR2D * k;
  x.lineJoin = 'round';
  if(ink.grad){
    var grad = function(f){
      var G = x.createLinearGradient(box[0], box[1], Math.max(box[2], box[0] + 1), Math.max(box[3], box[1] + 1));
      ink.grad.forEach(function(h, j){ G.addColorStop(j / (ink.grad.length - 1), f(h)); });
      return G;
    };
    x.strokeStyle = grad(function(h){ return cjInkRgba(h, CJ_INK.dark, 1); });
    for(var w = 1; w <= 6; w++){ x.globalAlpha = CJ_INK.haloA * .25; x.lineWidth = r * (CJ_INK.line * 2 + CJ_INK.halo * 1.6 * w / 6); x.stroke(path); }
    x.globalAlpha = 1;
    x.lineWidth = r * CJ_INK.line * 2; x.stroke(path);
    x.fillStyle = grad(function(h){ return h; }); x.fill(path);
  } else {
    x.save();
    x.shadowColor = cjInkRgba(ink.line, 1, CJ_INK.haloA); x.shadowBlur = r * CJ_INK.halo;
    x.fillStyle = ink.line; x.strokeStyle = ink.line; x.lineWidth = r * CJ_INK.line * 2;
    x.stroke(path); x.fill(path);
    x.restore();
    x.strokeStyle = ink.line; x.lineWidth = r * CJ_INK.line * 2; x.stroke(path);
    x.fillStyle = ink.fill; x.fill(path);
  }
  var tex = new T.CanvasTexture(c);
  tex.colorSpace = 'srgb';
  return (_cjInkTex[key] = tex);
}
/* ---------- PRISM'S COLOUR (session 111) ----------
   ConJure's own Prism is clear glass whose light is one green (#4FE0A8), in the glass and in the cloud in its middle.
   The author: "just turn them back and try to adjust the color on the old one so it's more of a rainbow instead of
   green". So the dice are ConJure's own in everything, and only that green is changed: where it would colour a spot, the
   rainbow's colour for the spot does, one run of it across the die. lit: how light the glass is where a colour is not;
   run: how much of the rainbow in a die's radius; tint: how strongly the glass is coloured, ConJure's own thickness over
   its own distance. */
var CJ_PRISM = { run: .7, lit: .1, tint: .8, cloud: 1.3 };
function cjPrismGlsl(){
  return 'varying vec3 cjPrismP;\nvec3 cjPrismAt(vec3 p){ float t = dot(p, normalize(vec3(.62, .7, .34))) * ' + CJ_PRISM.run.toFixed(3) +
    '; return .5 + .5 * cos(6.28318 * (t + vec3(.02, -.313, -.646))); }\n';
}
/* ConJure's Prism, its green out of the glass (cjPrismOn's colours are in its place) and out of the ring a die lands in */
function cjPrismLook(){
  var L = cjDiceLib(), key = 'cj-prism';
  if(!L || typeof L.addLook !== 'function') return '';
  if(!_cjKindLooks[key]){ L.addLook(key, 'prism', { attenColor: '#FFFFFF', massColor: '#FFFFFF', ringColor: '#C9A2FF' }); _cjKindLooks[key] = 1; }
  return key;
}
function cjPrismOff(e){
  (e && e.dice || []).forEach(function(d){
    (d.__prism || []).forEach(function(o){ o.mat.onBeforeCompile = o.base; o.mat.customProgramCacheKey = o.key; o.mat.needsUpdate = true; });
    d.__prism = null;
  });
}
function cjPrismPatch(mat, key, patch){
  var o = { mat: mat, base: mat.onBeforeCompile, key: mat.customProgramCacheKey };
  mat.onBeforeCompile = function(sh, r){ if(o.base) o.base.call(this, sh, r); patch(sh); };
  mat.customProgramCacheKey = function(){ return (o.key ? o.key.call(this) : '') + key; };
  mat.needsUpdate = true;
  return o;
}
function cjPrismOn(e){
  (e && e.dice || []).forEach(function(d){
    if(!d || d.__prism || !d.mat || !d.mass) return;
    d.__prism = [
      cjPrismPatch(d.mat, '|cj-prism-1', function(sh){
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 cjPrismP;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ncjPrismP = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + cjPrismGlsl())
          .replace('#include <transmission_fragment>', '#include <transmission_fragment>\ntotalDiffuse *= pow(mix(vec3(' + CJ_PRISM.lit.toFixed(3) +
            '), vec3(1.), cjPrismAt(cjPrismP)), vec3(' + CJ_PRISM.tint.toFixed(3) + '));');
      }),
      cjPrismPatch(d.mass.material, '|cj-prism-2', function(sh){
        sh.fragmentShader = cjPrismGlsl().replace('varying vec3 cjPrismP;\n', '') + sh.fragmentShader
          .replace('vec3 col = uColor;', 'vec3 col = cjPrismAt(vPos) * ' + CJ_PRISM.cloud.toFixed(3) + ';');
      })
    ];
  });
}
function cjInkClear(e){
  (e && e.dice || []).forEach(function(d){
    (d.__ink || []).forEach(function(m){ if(m.parent) m.parent.remove(m); m.material.dispose(); });
    d.__ink = [];
    [d.numMat, d.numSide, d.heroMat].forEach(function(m){ if(m && m.colorWrite === false){ m.colorWrite = true; m.depthWrite = true; } });
  });
}
/* every die of the throw its numbers as pictures (inks: each die's, cjDiceInkFor), put on once the engine has readied
   the throw's materials (its precompile, which a mesh added while it runs would trip), or at once with motion reduced */
function cjInkDecals(e, inks){
  var TL = typeof window.cjTableRun === 'function' ? window.cjTableRun() : null, T = TL && TL.three;
  if(!T || !e || !inks || !inks.length) return;
  cjInkClear(e);
  e.dice.forEach(function(d, di){
    var ink = inks[di] || inks[inks.length - 1];
    if(!d || !ink || !d.rec || !d.rec.faceM || !d.glyphs || !d.glyphs[0]) return;
    var host = d.glyphs[0].parent, s = 2 * d.rec.inR2D * CJ_INK.reach;
    [d.numMat, d.numSide, d.heroMat].forEach(function(m){ if(m){ m.colorWrite = false; m.depthWrite = false; } });
    d.__ink = [];
    d.rec.faceM.forEach(function(M, i){
      var tex = cjInkTex(T, d, i, ink);
      if(!tex) return;
      var mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
      var mesh = new T.Mesh(d.rec.__inkPlane || (d.rec.__inkPlane = new T.PlaneGeometry(s, s)), mat);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(M).multiply(new M.constructor().makeTranslation(0, 0, .006));
      mesh.renderOrder = 8;
      /* fading and cut as the die is */
      mesh.onBeforeRender = function(){ mat.opacity = d.mat ? d.mat.opacity : 1; mat.clippingPlanes = d.mat ? d.mat.clippingPlanes : null; };
      host.add(mesh);
      d.__ink.push(mesh);
    });
  });
}
/* Dice in a box: ConJure's engine made in its own layer over the box, on first use. Returns {roll, flip, stop}, or null
   where there is no WebGL; flip(heads) tosses ConJure's coin. roll(die, values, opts) throws those faces in the picked look (or opts.look), die one kind for all
   or a kind for each, and resolves when they have landed; opts.result is the number its readout shows, opts.plain no
   crit and no high roll; the rest of opts goes to ConJure's dice as it is (tools/cjdice/source/cjdice_entry.js roll:
   tiers, crit, looks, skins). */
function cjDiceIn(box){
  var L = cjDiceLib();
  if(!box || !L) return null;
  var layer = document.createElement('div'), eng = null, made = null, dead = false;
  layer.className = 'cj-dice-layer';
  box.appendChild(layer);
  function engine(){
    if(!made) made = L.create(layer, cjDiceKey()).then(function(e){
      if(dead){ try{ e.dispose(); }catch(_){} return null; }
      eng = e;
      /* the outlined numbers (cjInkDecals) once the throw's materials are ready */
      var pre = e.precompile;
      if(typeof pre === 'function') e.precompile = function(){
        if(e.__cjPrism) cjPrismOn(e);
        return pre.call(e).then(function(r){ if(e.__cjInk){ cjInkDecals(e, e.__cjInk); e.__cjInk = null; } return r; });
      };
      return e;
    });
    return made;
  }
  return {
    roll: function(die, values, opts){
      opts = opts || {};
      return engine().then(function(e){
        if(!e || dead) return null;
        var key = opts.look || cjDiceKey(), st = cjDicePaintOf(key), o = {};
        /* a look made for it in a gradient painted over each die (cjDiceGradPaint) */
        if(st && !opts.skins){
          var pic = cjDiceGradPaint(st);
          o.skins = values.map(function(){ return pic; });
          o.paint = CJ_DICE_PAINT[key] || CJ_DICE_PAINT['default'];
        }
        /* a sleeve under "Default": each die wears it in its own kind's colour (the author, session 112) */
        var kinds = values.map(function(v, i){ return Array.isArray(die) ? +die[i] || +die[0] : +die; }), fam = cjDiceSleeve(key);
        if(fam && !opts.skins && !cjDiceSleevePick(key) && typeof L.sleeveSkin === 'function')
          o.skins = kinds.map(function(n){ var ks = cjDiceSleeveKind(n); return ks ? L.sleeveSkin({ sleeve: fam, sleeveGrad: ks }) : null; });
        cjInkClear(e);
        cjPrismOff(e);
        e.__cjPrism = key === 'prism';
        e.__cjInk = cjDiceInkFor(key, opts.looks, Math.min(values.length, L.MAX || values.length), kinds);
        var done = L.roll(e, die, values, key, Object.assign({}, opts, o, { rect: box.getBoundingClientRect(), reduced: !!opts.reduced }));
        /* with motion reduced the engine throws at once, with no precompile */
        if(e.__cjPrism && e.lowMotion) cjPrismOn(e);
        if(e.__cjInk && e.lowMotion){ cjInkDecals(e, e.__cjInk); e.__cjInk = null; }
        return done;
      });
    },
    /* ConJure's coin, landing on the side given (the glue's flip); null where this bundle has none */
    flip: function(heads, opts){
      opts = opts || {};
      if(typeof L.flip !== 'function') return Promise.resolve(null);
      return engine().then(function(e){
        if(!e || dead) return null;
        return L.flip(e, !!heads, Object.assign({}, opts, { rect: box.getBoundingClientRect(), reduced: !!opts.reduced, look: opts.look || cjDiceKey() }));
      });
    },
    /* ConJure's engine, once it is made (the checks read its camera's zoom) */
    engine: function(){ return eng; },
    stop: function(){
      dead = true;
      if(eng){ try{ eng.dispose(); }catch(_){} eng = null; }
      if(layer.parentNode) layer.parentNode.removeChild(layer);
    }
  };
}
/* The Templates page's preview: dice of one kind (D20 at first) in the picked look; Roll throws two of them, plain as
   the tray's, or with All (the author, session 101) one of each kind (the wide preview has room for six at ConJure's
   own camera). Returns {set, kind, roll, stop}, or null where there is no WebGL. */
/* six dice need room: the camera draws back as the tray narrows (session 111, the tray in its half of the page) */
function cjDicePvZoom(box){ return Math.max(.5, Math.min(.92, (box.clientWidth || 800) / 700)); }
var CJ_DICE_PV = null;   /* the preview last made (the suites read its dice) */
function cjDicePreview(box, k){
  var d = cjDiceIn(box);
  if(!d) return null;
  var cur = cjDiceOf(k) ? k : cjDiceKey(), kind = 20;
  return CJ_DICE_PV = {
    set: function(nk){ if(cjDiceOf(nk)) cur = nk; },
    kind: function(n){ if(n === 'all' || CJ_DICE_KINDS.indexOf(n) >= 0) kind = n; },
    roll: function(){
      var kinds = kind === 'all' ? CJ_DICE_KINDS.slice() : [kind, kind];
      var v = kinds.map(function(n){ return 1 + Math.floor(Math.random() * n); });
      var o = { look: cur, result: v.reduce(function(a, b){ return a + b; }, 0), plain: true, zoom: kind === 'all' ? cjDicePvZoom(box) : 1 }, looks = cjDiceLooksFor(kinds, cur);
      if(looks) o.looks = looks;
      return d.roll(kind === 'all' ? kinds : kind, v, o);
    },
    /* ConJure's engine, once made (the suites read its dice) */
    engine: d.engine,
    stop: d.stop
  };
}

/* ---------- THE HANDLING CHECK in 3D (the author: the Handling Check Demo, tools/hc_demo, "add EVERYTHING") ----------
   Rebirth's two D4, one added and one taken away, thrown as ConJure's dice in the tray: the added one Holy, gold with a
   white cloud glowing in its middle under a pastel iridescent halo and a soft white ring; the other Demonic, dark red
   with a red glow in it, in a black smoke ring that pulses with a red one inside it (the flat check's colours,
   cat_testdeck.js TD_HC, TD_HC_IRID, TD_HC_GOLD, TD_HC_IRON). Each face's number is drawn over the glows (the author):
   the Demonic die's black with a bright white outline going into a bright red one in a very red glow, the Holy die's
   dark gold ink with the same white outline. Their signs and numbers over them, the result between them; a +3 is a High
   Roll, a -3 a red Low Roll (the author), nothing else a crit. They stay on the floor until the next throw, as the flat
   check's do. */
var CJ_HC_LOOKS = {
  'hc-holy': ['gilded', { tint: '#e3b12e', metalness: .7, roughness: .35, env: .8, iridescence: .35, irThick: 520,
                          numeralColor: '#241802', heroColor: '#241802', heroStyle: 'same', numShadow: .7, numDarken: .9,
                          edgeColor: '#fff6d8', edgeOpacity: .6, ringColor: '#fff6d8',
                          mass: 'ember', massColor: '#fff8ea', massIntensity: .85, massScale: .6 }],
  'hc-demonic': ['obsidian', { tint: '#5a0610', numeralColor: '#ffb0b0', heroColor: '#ffd0d0', numStyle: 'raised', numDarken: .2,
                               numShadow: .6, numeralGlow: 1, edgeColor: '#ff2a3a', edgeOpacity: .55, ringColor: '#ff2a3a',
                               mass: 'ember', massColor: '#c40018', massIntensity: 1.4, bloom: .35, bloomColor: '#c40018' }]
};
/* LOW ROLL: the banner's words and colours, and the burst's colour and the light it is lifted toward (red, never the
   holy die's gold and white: the author) */
/* the check's camera a quarter nearer, its dice a quarter larger (the author, session 101; the tray's other throws a
   quarter smaller: cat_testdeck.js TD_DICE3_ZOOM) */
var CJ_HC_ZOOM = 1.25;
var CJ_HC_LOW = { title: 'LOW ROLL', ink: '#c4182c', emissive: '#4a0008', glow: 0xff3040, accent: '#d8101f', light: '#ff2a3a' };
/* the numbers' outlines and glow, in a face's width */
var CJ_HC_NUM = {
  neg: { fill: '#000000', white: .06, red: .105, glow: .06 },
  pos: { fill: '#241802', white: .06, red: 0, glow: 0 }
};
var CJ_HC_ADDED = false;
function cjHcNumTex(T, v, k){
  var N = 256, c = document.createElement('canvas'), x = c.getContext('2d'), t = String(v), S = CJ_HC_NUM[k];
  c.width = c.height = N;
  x.font = '800 ' + Math.round(N * .5) + 'px Cinzel, serif';
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  var cx = N / 2, cy = N * .54;
  if(S.red){
    x.save(); x.shadowColor = '#ff0010'; x.shadowBlur = N * S.glow; x.strokeStyle = '#ff1020'; x.lineWidth = N * S.red;
    x.strokeText(t, cx, cy); x.strokeText(t, cx, cy); x.restore();
    x.strokeStyle = '#ff1a24'; x.lineWidth = N * S.red; x.strokeText(t, cx, cy);
  }
  x.strokeStyle = '#ffffff'; x.lineWidth = N * S.white; x.strokeText(t, cx, cy);
  x.fillStyle = S.fill; x.fillText(t, cx, cy);
  var tex = new T.CanvasTexture(c);
  tex.colorSpace = 'srgb';
  return tex;
}
function cjHcNumClear(d){
  if(!d) return;
  (d.__dec || []).forEach(function(m){ if(m.parent) m.parent.remove(m); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); });
  d.__dec = [];
}
/* each face's number a picture of its own over the engine's, which then draw nothing; put on once the engine has readied
   the throw's materials (its precompile, which a mesh added while it runs would trip), or at once with motion reduced */
function cjHcNumDecals(T, d, k){
  if(!T || !d || !d.rec || !d.rec.faceM || !d.glyphs || !d.glyphs[0]) return;
  cjHcNumClear(d);
  [d.numMat, d.numSide, d.heroMat].forEach(function(m){ if(m){ m.colorWrite = false; m.depthWrite = false; } });
  var host = d.glyphs[0].parent, s = 2 * d.rec.inR2D * .95;
  d.rec.faceM.forEach(function(M, i){
    var v = d.arr ? d.arr[i] : null;
    if(v == null) return;
    var mat = new T.MeshBasicMaterial({ map: cjHcNumTex(T, v, k), transparent: true, depthWrite: false, toneMapped: false });
    var mesh = new T.Mesh(new T.PlaneGeometry(s, s), mat);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(M).multiply(new M.constructor().makeTranslation(0, 0, .006));
    mesh.renderOrder = 8;
    host.add(mesh);
    d.__dec.push(mesh);
  });
}
/* a die's middle on the screen and its radius there */
function cjHcOnScreen(e, d, W, H){
  var p = d.group.position.clone().project(e.camera);
  var right = d.group.position.clone().set(1, 0, 0).applyQuaternion(e.camera.quaternion);
  var q = d.group.position.clone().addScaledVector(right, d.group.scale.x * .62).project(e.camera);
  var x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H, x2 = (q.x * .5 + .5) * W, y2 = (-q.y * .5 + .5) * H;
  return { x: x, y: y, R: Math.max(4, Math.hypot(x2 - x, y2 - y)) };
}
var _cjHcIrid = null;
function cjHcHalo(cx, d, k, t){
  var R = d.R, p = .5 + .5 * Math.sin(t * Math.PI * 2 / 3.6), S = Math.ceil(R * 3.6), C = S / 2;
  var oc = _cjHcIrid || (_cjHcIrid = document.createElement('canvas'));
  if(oc.width !== S){ oc.width = S; oc.height = S; }
  var o = oc.getContext('2d');
  o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, S, S);
  var g = typeof o.createConicGradient === 'function' ? o.createConicGradient(t * .35, C, C) : o.createLinearGradient(0, 0, S, S);
  TD_HC_IRID.forEach(function(c, i){ g.addColorStop(i / (TD_HC_IRID.length - 1), c); });
  o.fillStyle = g; o.fillRect(0, 0, S, S);
  o.globalCompositeOperation = 'destination-in';
  var m = o.createRadialGradient(C, C, R * .55, C, C, R * 1.75);
  m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.3, 'rgba(0,0,0,.9)'); m.addColorStop(.62, 'rgba(0,0,0,.45)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  o.fillStyle = m; o.fillRect(0, 0, S, S);
  cx.save();
  cx.globalAlpha = k * (.32 + .18 * p); cx.drawImage(oc, d.x - C, d.y - C);
  var w = cx.createRadialGradient(d.x, d.y, R * 1.15, d.x, d.y, R * 1.6);
  w.addColorStop(0, 'rgba(255,255,255,0)'); w.addColorStop(.45, 'rgba(255,255,255,' + (.22 + .14 * p) + ')'); w.addColorStop(1, 'rgba(255,255,255,0)');
  cx.globalAlpha = k; cx.fillStyle = w; cx.beginPath(); cx.arc(d.x, d.y, R * 1.6, 0, 7); cx.fill();
  cx.restore();
}
function cjHcSmoke(cx, d, k, t){
  var R = d.R, p = .5 + .5 * Math.sin(t * Math.PI * 2 / 3.6);
  var puff = function(n, rr, rb, col, a0, spin, wob){
    for(var i = 0; i < n; i++){
      var an = i / n * Math.PI * 2 + t * spin, r = R * (rr + wob * Math.sin(t * 1.3 + i * 1.7));
      var x = d.x + Math.cos(an) * r, y = d.y + Math.sin(an) * r, br = R * (rb + .06 * Math.sin(t * .9 + i * 2.3));
      var b = cx.createRadialGradient(x, y, 0, x, y, br);
      b.addColorStop(0, 'rgba(' + col + ',' + a0 + ')'); b.addColorStop(1, 'rgba(' + col + ',0)');
      cx.fillStyle = b; cx.beginPath(); cx.arc(x, y, br, 0, 7); cx.fill();
    }
  };
  cx.save();
  cx.globalAlpha = k * (.5 + .35 * p); puff(14, 1.28, .38, '0,0,0', .55, .16, .09);
  cx.globalAlpha = k * (.4 + .3 * (1 - p)); puff(11, 1, .24, '196,0,24', .5, -.22, .06);
  cx.restore();
}
function cjHcLabel(cx, d, h, v, k){
  cx.save();
  cx.globalAlpha = k;
  cx.font = '800 ' + Math.round(Math.max(22, Math.min(40, d.R * .55))) + 'px Cinzel, serif';
  cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
  var lab = h.sign + v, ly = d.y - d.R * 1.18 - 8;
  cx.lineJoin = 'round'; cx.lineWidth = 5; cx.strokeStyle = h.labInk; cx.strokeText(lab, d.x, ly);
  cx.fillStyle = h.lab; cx.fillText(lab, d.x, ly);
  cx.restore();
}
/* the result, always at the middle of the box (W by H), whatever the dice and their burst do around it: placed by
   the dice it moved with them and jumped about on a +3 or -3 (the author: "just CENTER the final result number") */
function cjHcTotal(cx, sum, k, t, W, H){
  var n = Math.min(3, Math.abs(sum)), p = .5 + .5 * Math.sin(t * Math.PI * 2 / 2.6);
  var x = W / 2, cy = H / 2, txt = sum > 0 ? '+' + sum : sum < 0 ? '\u2212' + n : '0', size = [56, 58, 61, 70][n];
  cx.save();
  cx.globalAlpha = k;
  cx.font = '800 ' + size + 'px Cinzel, serif'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
  var tm = cx.measureText(txt), asc = tm.actualBoundingBoxAscent || size * .7, dsc = tm.actualBoundingBoxDescent || 0;
  var y = cy + (asc - dsc) / 2;
  cx.lineJoin = 'round';
  if(!sum){
    cx.lineWidth = 6; cx.strokeStyle = '#000'; cx.strokeText(txt, x, y);
    cx.fillStyle = '#fff'; cx.fillText(txt, x, y);
    cx.restore(); return;
  }
  var up = sum > 0, stops = up ? TD_HC_GOLD : TD_HC_IRON;
  if(n === 3){
    var hl = cx.createRadialGradient(x, cy, 0, x, cy, 78);
    hl.addColorStop(0, up ? 'rgba(255,214,102,' + (.42 + .2 * p) + ')' : 'rgba(0,0,0,' + (.6 + .2 * p) + ')');
    hl.addColorStop(1, up ? 'rgba(255,214,102,0)' : 'rgba(0,0,0,0)');
    cx.fillStyle = hl; cx.beginPath(); cx.arc(x, cy, 78, 0, 7); cx.fill();
  }
  var g = cx.createLinearGradient(x - tm.width / 2, y - asc, x + tm.width / 2, y);
  stops.forEach(function(c, i){ g.addColorStop(i / (stops.length - 1), c); });
  cx.lineWidth = 3 + n; cx.strokeStyle = up ? '#4a3408' : '#000';
  cx.shadowColor = up ? 'rgba(255,214,102,' + [0, .4, .55, .95][n] + ')' : 'rgba(0,0,0,' + [0, .55, .7, 1][n] + ')';
  cx.shadowBlur = [0, 5, 10, 24 + 10 * p][n];
  cx.strokeText(txt, x, y);
  if(n === 3) cx.strokeText(txt, x, y);
  cx.shadowBlur = 0;
  cx.fillStyle = g;
  if(!up) cx.globalAlpha = k * [1, .95, .86, .74][n];
  cx.fillText(txt, x, y);
  cx.restore();
}
function cjHcFit(cv){
  var r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
  var x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height);
  return { x: x, w: r.width, h: r.height };
}
/* A Handling Check in a box: its own engine in its own layer over the box, on first use. Returns {roll(pos, neg),
   engine, stop}, or null where there is no WebGL; roll resolves when the dice have landed. */
function cjDiceHC(box){
  var L = cjDiceLib();
  if(!box || !L || typeof L.create !== 'function') return null;
  if(!CJ_HC_ADDED && typeof L.addLook === 'function'){
    CJ_HC_ADDED = true;
    Object.keys(CJ_HC_LOOKS).forEach(function(k){ L.addLook(k, CJ_HC_LOOKS[k][0], CJ_HC_LOOKS[k][1]); });
  }
  var TL = typeof window.cjTableRun === 'function' ? window.cjTableRun() : null, T = TL && TL.three;
  var layer = document.createElement('div'), eng = null, made = null, dead = false, back = null, front = null, cur = null, raf = 0;
  /* ConJure's readout is put away: the result is drawn at the middle of the box */
  layer.className = 'cj-dice-layer cj-dice-hc';
  box.appendChild(layer);
  /* clear, over a box that paints its canvases (testdeck.css .td-dice-box canvas) */
  var fx = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;background:none';
  function decals(e){ cjHcNumDecals(T, e.dice[0], 'pos'); cjHcNumDecals(T, e.dice[1], 'neg'); }
  function engine(){
    if(made) return made;
    made = L.create(layer, 'hc-holy').then(function(e){
      if(dead){ try{ e.dispose(); }catch(_){} return null; }
      eng = e;
      back = document.createElement('canvas'); back.style.cssText = fx;
      front = document.createElement('canvas'); front.style.cssText = fx + ';z-index:7';
      var cv = e.renderer && e.renderer.domElement;
      if(cv && cv.parentNode){ cv.parentNode.insertBefore(back, cv); cv.parentNode.insertBefore(front, cv.nextSibling); }
      else { layer.appendChild(back); layer.appendChild(front); }
      var pre = e.precompile;
      if(typeof pre === 'function') e.precompile = function(){
        return pre.call(e).then(function(){ if(cur && cur.dec){ cur.dec = false; decals(e); } });
      };
      return e;
    });
    return made;
  }
  /* the glows, the signs and the result, round the dice where they are on the screen; rolled up, nothing is drawn */
  function frame(){
    raf = 0;
    var e = eng;
    if(dead || !e || !back || !cur || !box.isConnected) return;
    raf = requestAnimationFrame(frame);
    if(!layer.offsetWidth || !layer.offsetHeight) return;
    e.dice.forEach(function(dd){ if(dd && dd.__dec) dd.__dec.forEach(function(m){ m.material.opacity = dd.mat ? dd.mat.opacity : 1; }); });
    var B = cjHcFit(back), F = cjHcFit(front), now = performance.now(), t = now / 1000;
    var ph = e.phase, shown = ph === 'present' || ph === 'hold';
    if(e.dice.length !== 2 || ph === 'rolling' || !e.root.classList.contains('is-active')){ cur.restAt = 0; return; }
    if(!shown) return;
    if(!cur.restAt) cur.restAt = now;
    var k = Math.min(1, (now - cur.restAt) / 900);
    var a = cjHcOnScreen(e, e.dice[0], B.w, B.h), b = cjHcOnScreen(e, e.dice[1], B.w, B.h);
    cjHcHalo(B.x, a, k, t);
    cjHcSmoke(B.x, b, k, t);
    cjHcLabel(F.x, a, TD_HC.pos, cur.pos, k);
    cjHcLabel(F.x, b, TD_HC.neg, cur.neg, k);
    if(ph === 'hold') cjHcTotal(F.x, cur.sum, Math.min(1, (now - cur.restAt) / 500), t, F.w, F.h);
  }
  return {
    roll: function(pos, neg, opts){
      opts = opts || {};
      return engine().then(function(e){
        if(!e || dead) return null;
        var sum = pos - neg, reduced = !!opts.reduced;
        cur = { pos: pos, neg: neg, sum: sum, restAt: 0, dec: !reduced };
        cjHcNumClear(e.dice[0]); cjHcNumClear(e.dice[1]);
        var o = { result: sum, rect: box.getBoundingClientRect(), reduced: reduced, looks: ['hc-holy', 'hc-demonic'],
                  tiers: [sum === 3 ? 3 : 0, sum === -3 ? 3 : 0], numFront: true, holdMs: Infinity, zoom: CJ_HC_ZOOM };
        if(sum === -3) o.crit = CJ_HC_LOW;
        var done = L.roll(e, [4, 4], [pos, neg], 'hc-holy', o);
        if(reduced) decals(e);
        if(!raf) raf = requestAnimationFrame(frame);
        return done;
      });
    },
    /* its engine, once made (the suites read its phase and dice) */
    engine: function(){ return eng; },
    stop: function(){
      dead = true;
      if(raf){ cancelAnimationFrame(raf); raf = 0; }
      if(eng){ try{ cjHcNumClear(eng.dice[0]); cjHcNumClear(eng.dice[1]); eng.dispose(); }catch(_){} eng = null; }
      if(layer.parentNode) layer.parentNode.removeChild(layer);
    }
  };
}
