/* ---------- THE DICE (session 101) ----------
   ConJure's own dice (src/conjure3d.html: its DiceEngine, looks and dice sounds, from Desktop\ConJure), in the look a
   player picks on the Templates page's Dice section, where they can be rolled to see them, and thrown in the Dice Tray
   (the author). ConJure's engine throws at most twelve: the tray throws a roll's first twelve dice, each its own kind
   (the author: "I want the ACTUAL dice to roll"), and counts and lists the rest; none is a crit or a high roll (the
   author: the dice "DON'T need the crit or high roll effect"). The look is this browser's, one for each game, as the
   card back is. */
var CJ_DICE = [
  { key: 'default', name: 'Default', colors: 'game' },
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
/* and after them Card Tabletop's dice skins (the play-table prototype's, mockups/play_table_fx; in the bundle as
   tools/cjdice/source/dice_skins.js), the author: "add those dice as types to the existing dice choices". The prototype's
   six Crystal stones are one choice, Gemstone (ConJure's own Crystal is a choice already), its stone picked in its Color
   list; Classic, Ghost and Gemstone take a colour (cjDiceColorChoices). */
[
  { key: 'skin-classic', name: 'Classic', skin: 'classic', colors: 'game' },
  { key: 'skin-galaxy', name: 'Galaxy', skin: 'galaxy' },
  { key: 'skin-gemstone', name: 'Gemstone', skin: 'crystal', colors: 'stones' },
  { key: 'skin-lava', name: 'Lava', skin: 'lava' },
  { key: 'skin-frost', name: 'Frost', skin: 'frost' },
  { key: 'skin-opal', name: 'Opal', skin: 'opal' },
  { key: 'skin-marble', name: 'Marble', skin: 'marble' },
  { key: 'skin-neon', name: 'Neon', skin: 'neon' },
  { key: 'skin-ghost', name: 'Ghost', skin: 'ghost', colors: 'game' },
  { key: 'skin-molten', name: 'Molten', skin: 'molten' },
  { key: 'skin-aurora', name: 'Aurora', skin: 'aurora' },
  { key: 'skin-lair', name: 'Lair', skin: 'lair' }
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
   picked for it (its own under "Default"); else none (the throw's) */
function cjDiceLooksFor(kinds, key){
  var d = cjDiceOf(key), pick = cjDiceColor(key);
  if(key === 'default') return kinds.map(function(n){ return cjDiceKindLook(n, pick); });
  if(d && d.skin && d.colors) return kinds.map(function(n){ return cjDiceSkinLook(d, n, pick); });
  return null;
}
/* a skin's die of a kind in a colour: its stone (Gemstone's stones) or a colour, the kind's own under "Default" */
function cjDiceSkinLook(d, n, pick){
  var L = cjDiceLib(), v = null;
  if(!L || typeof L.addLook !== 'function') return d.key;
  if(d.colors === 'stones' && pick !== 'default') v = { cjGem: pick };
  else { var hex = cjDiceColorHex(n, pick); if(!hex) return d.key; v = { cjColor: hex }; }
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
/* a look's Color list, [value, name] each, "Default" first; null for a look that keeps its own colours */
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
/* the colour picked for a look: one of its list, else "default"; '' for a look without a list */
function cjDiceColor(k){
  var ch = cjDiceColorChoices(k), v = cjDiceColors()[k];
  if(!ch) return '';
  return ch.some(function(c){ return c[0] === v; }) ? v : 'default';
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
    if(!made) made = L.create(layer, cjDiceKey()).then(function(e){ if(dead){ try{ e.dispose(); }catch(_){} return null; } eng = e; return e; });
    return made;
  }
  return {
    roll: function(die, values, opts){
      opts = opts || {};
      return engine().then(function(e){
        if(!e || dead) return null;
        return L.roll(e, die, values, opts.look || cjDiceKey(), Object.assign({}, opts, { rect: box.getBoundingClientRect(), reduced: !!opts.reduced }));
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
   the tray's. Returns {set, kind, roll, stop}, or null where there is no WebGL. */
function cjDicePreview(box, k){
  var d = cjDiceIn(box);
  if(!d) return null;
  var cur = cjDiceOf(k) ? k : cjDiceKey(), kind = 20;
  return {
    set: function(nk){ if(cjDiceOf(nk)) cur = nk; },
    kind: function(n){ if(CJ_DICE_KINDS.indexOf(n) >= 0) kind = n; },
    roll: function(){
      var v = [1 + Math.floor(Math.random() * kind), 1 + Math.floor(Math.random() * kind)];
      var o = { look: cur, result: v[0] + v[1], plain: true }, looks = cjDiceLooksFor([kind, kind], cur);
      if(looks) o.looks = looks;
      return d.roll(kind, v, o);
    },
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
