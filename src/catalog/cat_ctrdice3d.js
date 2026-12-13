/* (session 101) The 3D table's +1, -1 and Color counters as dice (the author: "use the Glass dice as a base for the
   counters"; "use the D6 and replace the numbers with the symbols, +1, -1").
   Each is ConJure's own D6 (its engine's shape, ConjureDice.dieShape: the body, bevelled, and its faces' places) in its
   Glass look (ConjureDice.look('glass'), made a material as the engine makes a die's: D3JwaNv02.js Ot and applyLook),
   tinted for the counter: a +1 green as an emerald, a -1 red as a ruby, a Color counter its colour. On its top face
   alone, in place of a number, the counter's mark (the author): "+1" or "−1" in the dice's numeral colour, or the
   colour's symbol, each with a faint glow round it; its other faces are bare glass. It is built from three.js's own classes, handed in (T: the 3D table's bundle, ConjureTable.three),
   so it lies in the table's one scene, lit by its lights; cat_table3d.js (t3dGems) puts one where each counter is drawn
   and moves it as the counter moves. The Dice Workshop (tools/dice_workshop) builds the same dice from this file, and
   its "Counter dice" restyles them for the site (cat_dicelooks.js CJ_CTR_DICE, read here: saved). */
var CJCtrDice = (function(){
  'use strict';

  /* ---- the look ----
     The Glass look's own keys and numbers (tools/cjdice/source/assets/CkG6G5Ja2.js, preset glass), read from the
     engine where it is loaded; a counter changes its colours alone: tint (the glass's colour) and attenColor (the
     colour light takes going through it), and its face's glow. */
  var GLASS = { tint: '#EFE6FF', attenColor: '#8B5CF0', attenDist: 6.5, transmission: 1, ior: 1.78, thickness: 3.2,
                roughness: .42, metalness: 0, clearcoat: 1, clearcoatRough: .05, iridescence: .4, irThick: 400, env: 1.5,
                tintAmt: 1, sheen: 0, sheenColor: '#F5ECD0', sheenRough: .4, specular: 1, numeralColor: '#F5ECD0',
                numeralGlow: .1 };
  /* the engine's own settings a die's material is made with (D3JwaNv02.js z: the glass, its frost) */
  var ENGINE = { frost: .4, translucency: 1, depth: 4.2, gloss: .85, tint: 1 };
  /* the counters' colours, and the face's glow (its strength and spread, the mark's share of the face) */
  var KINDS = {
    plus: { tint: '#E4FFEE', attenColor: '#14B65F', glow: '#7DFFB2' },
    minus: { tint: '#FFE6EB', attenColor: '#E3173F', glow: '#FF7F98' }
  };
  var FACE = { glowAmt: .55, glowBlur: .07, mark: .7 };
  /* a Color counter's glass and glow: its colour taken toward white by these */
  var COLOR_MIX = { tintMix: .78, glowMix: .45 };
  /* What the Dice Workshop saved for the site (cat_dicelooks.js CJ_CTR_DICE, its "Counter dice"), each part over the
     above: plus and minus (tint, attenColor, glow, numeralColor: the mark's colour), color (tintMix, glowMix,
     numeralColor), face (glowAmt, glowBlur, mark) and glass (the Glass look's own keys this draws: ior, metalness,
     iridescence, irThick, sheen, sheenColor, sheenRough, specular, env, attenDist). */
  function saved(part){
    var s = (typeof CJ_CTR_DICE !== 'undefined' && CJ_CTR_DICE) || (typeof window !== 'undefined' && window.CJ_CTR_DICE) || null;
    return (s && s[part] && typeof s[part] === 'object') ? s[part] : {};
  }
  function glassLook(){
    var L = typeof window !== 'undefined' && window.ConjureDice && window.ConjureDice.look ? window.ConjureDice.look('glass') : null;
    return Object.assign({}, GLASS, L || {});
  }
  /* A counter's look: the Glass look in the counter's colours. kind: 'plus', 'minus', or a colour's fill (#rrggbb). */
  function lookOf(kind, over){
    var l = Object.assign(glassLook(), saved('glass')), k = KINDS[kind];
    if(k) k = Object.assign({}, k, saved(kind));
    else {
      var c = hex(kind), cm = Object.assign({}, COLOR_MIX, saved('color'));
      var mix = function(t){ return '#' + c.map(function(v){ return ('0' + Math.round(v + (255 - v) * t).toString(16)).slice(-2); }).join(''); };
      k = { tint: mix(+cm.tintMix), attenColor: '#' + c.map(function(v){ return ('0' + v.toString(16)).slice(-2); }).join(''), glow: mix(+cm.glowMix) };
      if(cm.numeralColor) k.numeralColor = cm.numeralColor;
    }
    Object.assign(l, FACE, saved('face'), k);
    return over ? Object.assign(l, over) : l;
  }
  function hex(s){
    s = String(s || '#888').replace('#', '');
    if(s.length === 3) s = s.replace(/(.)/g, '$1$1');
    var n = parseInt(s.slice(0, 6), 16);
    return isNaN(n) ? [136, 136, 136] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  /* A look made a material's settings, as the engine makes a die's (Ot, applyLook). */
  function apply(T, m, look){
    m.transmission = ENGINE.translucency;
    m.ior = look.ior;
    m.thickness = ENGINE.depth;
    m.roughness = .03 + .6 * ENGINE.frost;
    m.metalness = look.metalness;
    m.clearcoat = ENGINE.gloss;
    m.clearcoatRoughness = .04;
    m.iridescence = look.iridescence;
    if(m.iridescenceThicknessRange) m.iridescenceThicknessRange[1] = look.irThick != null ? look.irThick : 400;
    m.sheen = look.sheen || 0;
    m.sheenRoughness = look.sheenRough != null ? look.sheenRough : .4;
    if(m.sheenColor) m.sheenColor.set(look.sheenColor || '#F5ECD0');
    m.specularIntensity = look.specular != null ? look.specular : 1;
    m.envMapIntensity = look.env * .8 * (.3 + .7 * ENGINE.translucency);
    m.color.set(look.tint);
    m.attenuationColor.set(look.attenColor);
    m.attenuationDistance = look.attenDist / Math.max(.15, ENGINE.tint);
    m.emissive.setRGB(0, 0, 0);
    m.emissiveIntensity = 0;
  }

  /* ---- the light the dice see: the engine's own room (D3JwaNv02.js setupEnv, its "house"), made once ----
     A lilac sky over a dark floor with three soft windows, as an equirectangular picture; three.js makes it the
     material's reflections. The dice's room has y up and the table z, so the room is turned to match (envMapRotation). */
  var ENV = null;
  function envMap(T){
    if(ENV) return ENV;
    if(typeof document === 'undefined') return null;
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    [[0, '#C9A7FF'], [.35, '#6B4BAE'], [.62, '#241A3A'], [1, '#0B0B11']].forEach(function(s){ g.addColorStop(s[0], s[1]); });
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    [[140, 60, 105, 'rgba(255,246,220,.95)'], [390, 92, 120, 'rgba(169,124,240,.85)'], [280, 190, 90, 'rgba(90,124,240,.45)']].forEach(function(b){
      var r = x.createRadialGradient(b[0], b[1], 0, b[0], b[1], b[2]);
      r.addColorStop(0, b[3]); r.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = r; x.fillRect(b[0] - b[2], b[1] - b[2], b[2] * 2, b[2] * 2);
    });
    var t = new T.CanvasTexture(c);
    t.mapping = 303;                                   /* THREE.EquirectangularReflectionMapping */
    t.colorSpace = 'srgb';
    ENV = t;
    return t;
  }
  var ENV_TURN = -Math.PI / 2;                         /* the room's y to the table's z */

  /* ---- the mark on a face: the counter's "+1" or "−1", or its colour's symbol, with a faint glow round it ---- */
  function markTex(T, spec, look, onPaint){
    var N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    var x = c.getContext('2d'), tex = new T.CanvasTexture(c);
    tex.colorSpace = 'srgb';
    var draw = function(img){
      x.clearRect(0, 0, N, N);
      var blur = Math.max(2, look.glowBlur * N);
      if(img){
        var s = N * look.mark, o = (N - s) / 2;
        x.save(); x.shadowColor = rgba(look.glow, look.glowAmt); x.shadowBlur = blur; x.drawImage(img, o, o, s, s); x.restore();
        x.drawImage(img, o, o, s, s);
      } else if(spec.text){
        var fam = spec.font || 'serif', px = N * .6;
        x.font = '700 ' + px + 'px ' + fam;
        var w = x.measureText(spec.text).width;
        if(w > N * look.mark * 1.15){ px *= N * look.mark * 1.15 / w; x.font = '700 ' + px + 'px ' + fam; }
        x.textAlign = 'center'; x.textBaseline = 'middle';
        x.save(); x.shadowColor = rgba(look.glow, look.glowAmt); x.shadowBlur = blur; x.fillStyle = rgba(look.glow, .85);
        x.fillText(spec.text, N / 2, N * .53); x.restore();
        x.fillStyle = look.numeralColor; x.fillText(spec.text, N / 2, N * .53);
      }
      tex.needsUpdate = true;
      if(onPaint) onPaint();
    };
    if(spec.img){
      var im = new Image();
      im.onload = function(){ draw(im); };
      im.onerror = function(){ draw(null); };
      im.src = spec.img;
    }
    draw(null);
    return tex;
  }
  function rgba(h, a){ var c = hex(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)) + ')'; }

  /* a soft shadow under the die, so it rests on the table (as the engine lays one under each die) */
  var SHADOW = null;
  function shadowTex(T){
    if(SHADOW) return SHADOW;
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(.55, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    SHADOW = new T.CanvasTexture(c); SHADOW.colorSpace = 'srgb';
    return SHADOW;
  }

  /* A counter's die: spec { kind ('plus', 'minus', or a colour's fill), text (its mark) or img (its symbol), font,
     look (a look's keys over the counter's), die (its kind: 6), flat (its height's share of its width: 1, a die; the
     table's counters a quarter, the author) }. Its width (setSize) is its edge on the table; its bottom rests at the
     group's z 0, the top face up and upright to +y. Returns { obj, look, setSize, setLift, dispose }, or null where the
     dice are not loaded. */
  function make(T, spec, onPaint){
    spec = spec || {};
    var D = typeof window !== 'undefined' ? window.ConjureDice : null;
    if(!D || !D.dieShape) return null;
    var kind = spec.die || 6, rec = D.dieShape(kind), look = lookOf(spec.kind, spec.look);
    var mat = rec.mat.clone();
    apply(T, mat, look);
    mat.envMap = envMap(T);
    if(mat.envMapRotation) mat.envMapRotation.set(ENV_TURN, 0, 0);
    var group = new T.Group(), die = new T.Group(), body = new T.Mesh(rec.body, mat);
    die.add(body);
    /* the top face up, its mark upright: the face whose normal is most nearly +z, turned so its "up" is +y */
    var top = 0;
    rec.faceN.forEach(function(n, i){ if(n.z > rec.faceN[top].z) top = i; });
    /* the mark on the top face alone (the author), where the engine sets a face's numeral (ConjureDice glyph2D,
       applyValues: the face's own place, a hair over it) */
    var tex = markTex(T, spec, look, onPaint), fmat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    var fs = 2 * rec.inR2D * .94, fgeo = new T.PlaneGeometry(fs, fs), M = rec.faceM[top], mark = new T.Mesh(fgeo, fmat);
    mark.matrixAutoUpdate = false;
    mark.matrix.copy(M).multiply(new M.constructor().makeTranslation(0, 0, .003));
    mark.renderOrder = 2;
    die.add(mark);
    var v = rec.faceV[top];
    die.rotation.z = Math.PI / 2 - Math.atan2(v.y, v.x);
    var edge = 2 * rec.inr;                             /* the die's width, face to face, in its own units */
    var flat = spec.flat > 0 ? Math.min(1, spec.flat) : 1;
    die.position.z = flat * rec.inr / edge;
    die.scale.set(1 / edge, 1 / edge, flat / edge);     /* the group one unit wide, as tall as its flat share */
    group.add(die);
    var smat = new T.MeshBasicMaterial({ map: shadowTex(T), transparent: true, depthWrite: false, toneMapped: false });
    var splane = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), smat);
    splane.position.z = .003;
    group.add(splane);
    var size = 1, lift = 0;
    return {
      obj: group, look: look, body: body, die: die,
      /* its width on the table: the light goes through it as through the engine's die (whose glass's reach is set for a
         die of its own size, rec.size) */
      setSize: function(w){
        if(w === size) return;
        size = w;
        group.scale.setScalar(w);
        mat.attenuationDistance = look.attenDist / Math.max(.15, ENGINE.tint) * (w / edge) / rec.size;
      },
      /* picked up (a drag): raised and tipped a little, the shadow left on the table, wider and fainter */
      setLift: function(h, tip){
        lift = h;
        die.position.z = flat * rec.inr / edge + h;
        die.rotation.x = tip || 0;
        splane.scale.setScalar(1 + h * 1.2); smat.opacity = Math.max(.25, 1 - h * 1.4);
      },
      dispose: function(){
        group.removeFromParent();
        mat.dispose(); fmat.dispose(); tex.dispose(); fgeo.dispose(); smat.dispose(); splane.geometry.dispose();
      }
    };
  }

  return { GLASS: GLASS, ENGINE: ENGINE, KINDS: KINDS, FACE: FACE, COLOR_MIX: COLOR_MIX, glassLook: glassLook, lookOf: lookOf, apply: apply, envMap: envMap, make: make,
           ENV_TURN: ENV_TURN };
})();
if(typeof window !== 'undefined') window.CJCtrDice = CJCtrDice;
