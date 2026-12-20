/* (session 101) The 3D table's +1, -1, Color and Copy counters as glass (the author: "use the Glass dice as a base for
   the counters"; "use the D6 and replace the numbers with the symbols, +1, -1"; a Color counter a circle "same height,
   length, and width", the Copy counter the +1's and -1's look as "a rectangle" with "rounded edges" in its purple).
   A +1 or -1 is ConJure's D6; a Color counter a disc and a Copy counter a rounded rectangle, cut from the same glass
   (slabGeo).
   Each is ConJure's own D6 (its engine's shape, ConjureDice.dieShape: the body, bevelled, and its faces' places) in its
   Glass look (ConjureDice.look('glass'), made a material as the engine makes a die's: D3JwaNv02.js Ot and applyLook),
   tinted for the counter: a +1 green as an emerald, a -1 red as a ruby, a Color counter its colour. On its top face
   alone, in place of a number, the counter's mark (the author): "+1" or "−1" in the dice's numeral colour, or the
   colour's symbol, each with a faint glow round it; its other faces are bare glass. It is built from three.js's own classes, handed in (T: the 3D table's bundle, ConjureTable.three),
   so it lies in the table's one scene, lit by its lights; cat_table3d.js (t3dGems) puts one where each counter is drawn
   and moves it as the counter moves. The Dice Workshop (tools/dice_workshop) builds the same dice from this file, and
   its "Counter dice" restyles them for the site (cat_dicelooks.js CJ_CTR_DICE, read here: saved).
   A Keyword or Special counter is no glass but enamel in its own pill's shape and colours, its letters floating over it
   (makeKw, below: the author's pick from the Keyword Counters 3D Demo, tools/kwctr_demo). */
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
    minus: { tint: '#FFE6EB', attenColor: '#E3173F', glow: '#FF7F98' },
    /* the Copy counter's purple (testdeck.css .td-token-emblem: its #3a3460 body, its #b9aef0 edge), white letters */
    copy: { tint: '#E9E5FF', attenColor: '#4C3FA8', glow: '#B9AEF0', numeralColor: '#FFFFFF' }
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

  /* ---- the mark on a face: the counter's "+1" or "−1", its colour's symbol, or the Copy counter's two squares and word,
     with a faint glow round it; aspect times as wide as it is tall (a rectangle's top) ---- */
  function markTex(T, spec, look, onPaint, aspect){
    var N = 256, W = Math.round(N * Math.max(1, aspect || 1)), c = document.createElement('canvas');
    c.width = W; c.height = N;
    var x = c.getContext('2d'), tex = new T.CanvasTexture(c);
    tex.colorSpace = 'srgb';
    var draw = function(img){
      x.clearRect(0, 0, W, N);
      var blur = Math.max(2, look.glowBlur * N);
      if(img){
        var s = N * look.mark, o = (N - s) / 2;
        x.save(); x.shadowColor = rgba(look.glow, look.glowAmt); x.shadowBlur = blur; x.drawImage(img, (W - s) / 2, o, s, s); x.restore();
        x.drawImage(img, (W - s) / 2, o, s, s);
      } else if(spec.text){
        var fam = spec.font || 'serif', px = N * .6, room = W > N ? W * .86 : N * look.mark * 1.15;
        x.font = '700 ' + px + 'px ' + fam;
        var ic = spec.icon === 'copy' ? 1 : 0, w = x.measureText(spec.text).width + ic * px * 1.05;
        if(w > room){ px *= room / w; x.font = '700 ' + px + 'px ' + fam; w = room; }
        var x0 = W / 2 - w / 2 + ic * px * 1.05, y0 = N * .53;
        x.textAlign = ic ? 'left' : 'center'; x.textBaseline = 'middle';
        var paint = function(fill){
          x.fillStyle = fill; x.strokeStyle = fill;
          if(ic) copyIcon(x, W / 2 - w / 2, y0, px * .78, px * .085);
          x.fillText(spec.text, ic ? x0 : W / 2, y0);
        };
        x.save(); x.shadowColor = rgba(look.glow, look.glowAmt); x.shadowBlur = blur; paint(rgba(look.glow, .85)); x.restore();
        paint(look.numeralColor);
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
  /* the Copy counter's sign (testdeck.css: the ⧉ before its word), drawn: two squares, one over the other's corner */
  function copyIcon(x, left, mid, s, lw){
    var q = s * .7, r = s * .12;
    x.lineWidth = lw;
    [[left + s - q, mid - s / 2], [left, mid - s / 2 + s - q]].forEach(function(p, i){
      x.beginPath();
      if(x.roundRect) x.roundRect(p[0], p[1], q, q, r); else x.rect(p[0], p[1], q, q);
      if(i) x.fill(); else x.stroke();
    });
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

  /* A Color counter is a disc and a Copy counter a rounded rectangle (the author), cut from the same glass as the die:
     the shape drawn in the table's plane and raised (three.js's ExtrudeGeometry, handed in as T.ExtrudeGeometry and
     T.Shape), its edges rounded as the die's are bevelled. One unit across its short side (a disc's width), as tall as
     its flat share, its bottom at z 0; a rectangle aspect times as long as it is wide, along x. */
  var SLAB = { bevel: .045, round: .26, segs: 4, curve: 48 };
  function slabGeo(T, shape, aspect, flat){
    var b = Math.min(SLAB.bevel, flat * .3), s = new T.Shape(), hw = aspect / 2 - b, hh = .5 - b;
    if(shape === 'round') s.absarc(0, 0, hh, 0, Math.PI * 2, false);
    else {
      var r = Math.min(hh, SLAB.round);
      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
      s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
      s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
      s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
    }
    var g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, flat - 2 * b), bevelEnabled: true, bevelThickness: b,
                                       bevelSize: b, bevelSegments: SLAB.segs, curveSegments: SLAB.curve });
    g.translate(0, 0, b);
    return g;
  }

  /* A counter's die: spec { kind ('plus', 'minus', 'copy', or a colour's fill), text (its mark) or img (its symbol), icon
     ('copy': the Copy counter's two squares before its word), font, look (a look's keys over the counter's), die (its
     kind: 6), flat (its height's share of its width: 1, a die; the table's counters a quarter, the author), shape ('die',
     'round' or 'rect': SLAB above), aspect (a rectangle's length over its width) }. Its width (setSize) is its edge on the
     table (a rectangle's short side); its bottom rests at the group's z 0, the top face up and upright to +y. Returns
     { obj, look, aspect, setSize, setLift, dispose }, or null where the dice are not loaded. */
  function make(T, spec, onPaint){
    spec = spec || {};
    var D = typeof window !== 'undefined' ? window.ConjureDice : null;
    if(!D || !D.dieShape) return null;
    var kind = spec.die || 6, rec = D.dieShape(kind), look = lookOf(spec.kind, spec.look);
    var cut = (spec.shape === 'round' || spec.shape === 'rect') && !!T.ExtrudeGeometry && !!T.Shape;
    var aspect = cut && spec.shape === 'rect' ? Math.max(1, +spec.aspect || 2) : 1;
    var mat = rec.mat.clone();
    apply(T, mat, look);
    mat.envMap = envMap(T);
    if(mat.envMapRotation) mat.envMapRotation.set(ENV_TURN, 0, 0);
    var edge = 2 * rec.inr;                             /* the die's width, face to face, in its own units */
    var flat = spec.flat > 0 ? Math.min(1, spec.flat) : 1;
    var group = new T.Group(), die = new T.Group(), body, tex, fmat, fgeo, mark, base;
    if(cut){
      /* the glass as deep as the die's, in this unit's measure */
      mat.thickness = ENGINE.depth / edge;
      body = new T.Mesh(slabGeo(T, spec.shape, aspect, flat), mat);
      die.add(body);
      /* the mark on its top, a hair over it, inside its rounded edge */
      tex = markTex(T, spec, look, onPaint, aspect);
      fmat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
      var inset = SLAB.bevel * 1.5;
      fgeo = new T.PlaneGeometry(aspect - 2 * inset, 1 - 2 * inset);
      mark = new T.Mesh(fgeo, fmat);
      mark.position.z = flat + .003;
      mark.renderOrder = 2;
      die.add(mark);
      base = 0;
    } else {
      body = new T.Mesh(rec.body, mat);
      die.add(body);
      /* the top face up, its mark upright: the face whose normal is most nearly +z, turned so its "up" is +y */
      var top = 0;
      rec.faceN.forEach(function(n, i){ if(n.z > rec.faceN[top].z) top = i; });
      /* the mark on the top face alone (the author), where the engine sets a face's numeral (ConjureDice glyph2D,
         applyValues: the face's own place, a hair over it) */
      tex = markTex(T, spec, look, onPaint, 1);
      fmat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
      var fs = 2 * rec.inR2D * .94, M = rec.faceM[top];
      fgeo = new T.PlaneGeometry(fs, fs);
      mark = new T.Mesh(fgeo, fmat);
      mark.matrixAutoUpdate = false;
      mark.matrix.copy(M).multiply(new M.constructor().makeTranslation(0, 0, .003));
      mark.renderOrder = 2;
      die.add(mark);
      var v = rec.faceV[top];
      die.rotation.z = Math.PI / 2 - Math.atan2(v.y, v.x);
      base = flat * rec.inr / edge;
      die.scale.set(1 / edge, 1 / edge, flat / edge);   /* the group one unit wide, as tall as its flat share */
    }
    die.position.z = base;
    group.add(die);
    var smat = new T.MeshBasicMaterial({ map: shadowTex(T), transparent: true, depthWrite: false, toneMapped: false });
    var splane = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), smat);
    splane.position.z = .003;
    splane.scale.set(aspect, 1, 1);
    group.add(splane);
    var size = 1, lift = 0;
    return {
      obj: group, look: look, body: body, die: die, aspect: aspect,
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
        die.position.z = base + h;
        die.rotation.x = tip || 0;
        splane.scale.set(aspect * (1 + h * 1.2), 1 + h * 1.2, 1); smat.opacity = Math.max(.25, 1 - h * 1.4);
      },
      dispose: function(){
        group.removeFromParent();
        mat.dispose(); fmat.dispose(); tex.dispose(); fgeo.dispose(); smat.dispose(); splane.geometry.dispose();
        if(cut) body.geometry.dispose();                 /* its own shape; a die's is the engine's, shared */
      }
    };
  }

  /* ---- A Keyword or Special counter (the author: the Keyword Counters 3D Demo's "Enamel, gradients flipped") ----
     A slab cut in its pill's shape (pill, box, point, left point, double point, slant: ed2_style.css .kw-pill), half
     again as deep as first tried, its top the pill drawn from its own style (its outline and fill gradients in its
     highlight set, its outline's width) under a soft enamel sheen lit by the table's lights, its sides in the darker of
     its outline colours, its gradients slanting at 45 degrees the way the pill's own do, turned half round and moved a
     quarter of its width to the left (the author), an animated set's colours flowing (step). Its letters float a little
     over its top, in its text colour with the ring round them in its outline colour, their soft shadow on the top. */
  var KW = { em: 96, h: 1.28, depth: .48, float: .12, bevel: .05, ang: 315, shift: -.25, flow: .06,
             /* its top's and letters' enamel under the table's lights (lit: tint, its sheen): a little below full, with a
                softer sheen, so the table's lights do not wash a pale or white top out to plain white (the author: "the
                bloom ... washes out some of the colors"; the sheen it had was clearcoat .35, specular 1, tint 1) */
             lit: { tint: .75, roughness: .65, clearcoat: .2, coatRough: .5, spec: .6 } };
  function kwStops(css){
    var out = [], re = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))\s+([\d.]+)%/g, m;
    while((m = re.exec(String(css || '')))) out.push([m[1], +m[2] / 100]);
    return out.length ? out : [['#2b3242', 0], ['#6b7891', .46], ['#2b3242', 1]];
  }
  function kwLum(h){ var c = hex(h); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  /* the pill's outline in em, its top left at 0, 0 */
  function kwOutline(shape, W, H){
    var p = function(pts){ return { pts: pts }; };
    if(shape === 'point') return p([[0, 0], [W - .45, 0], [W, H / 2], [W - .45, H], [0, H]]);
    if(shape === 'lpoint') return p([[.45, 0], [W, 0], [W, H], [.45, H], [0, H / 2]]);
    if(shape === 'dpoint') return p([[.45, 0], [W - .45, 0], [W, H / 2], [W - .45, H], [.45, H], [0, H / 2]]);
    if(shape === 'slant') return p([[.42, 0], [W, 0], [W - .42, H], [0, H]]);
    return { round: shape === 'box' ? .12 : Math.min(.8, H / 2) };
  }
  /* the room either side of its letters, in em */
  function kwPad(shape){
    if(shape === 'point') return [.5, .95];
    if(shape === 'lpoint') return [.95, .5];
    if(shape === 'dpoint') return [.95, .95];
    if(shape === 'slant') return [.8, .8];
    return [.5, .5];
  }
  function kwPath(x, o, W, H, s){
    x.beginPath();
    if(o.pts){
      o.pts.forEach(function(q, i){ if(i) x.lineTo(q[0] * s, q[1] * s); else x.moveTo(q[0] * s, q[1] * s); });
      x.closePath();
      return;
    }
    var r = o.round * s, x1 = W * s, y1 = H * s;
    x.moveTo(r, 0); x.lineTo(x1 - r, 0); x.arcTo(x1, 0, x1, r, r); x.lineTo(x1, y1 - r);
    x.arcTo(x1, y1, x1 - r, y1, r); x.lineTo(r, y1); x.arcTo(0, y1, 0, y1 - r, r); x.lineTo(0, r);
    x.arcTo(0, 0, r, 0, r); x.closePath();
  }
  /* a CSS linear-gradient at an angle over a box w by h, its middle moved sx of its width along. An animated set's
     colours flow round it (flow, 0 to 1): every stop moves along and wraps, and each end is given the colour that is
     passing it, so a colour slides in at one end as it leaves the other rather than appearing whole (the author: they
     "spawn" in) */
  function kwGrad(x, stops, ang, w, h, flow, sx){
    var a = ang * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
    var cx = w / 2 + (sx || 0) * w, g = x.createLinearGradient(cx - dx * half, h / 2 - dy * half, cx + dx * half, h / 2 + dy * half);
    if(!flow){
      stops.forEach(function(st){ g.addColorStop(Math.max(0, Math.min(1, st[1])), st[0]); });
      return g;
    }
    var moved = stops.map(function(st, i){ return { c: st[0], t: ((st[1] + flow) % 1 + 1) % 1, i: i }; });
    moved.sort(function(p, q){ return p.t - q.t || p.i - q.i; });
    var edge = kwColorAt(stops, ((1 - flow) % 1 + 1) % 1);
    g.addColorStop(0, edge);
    moved.forEach(function(m){ g.addColorStop(m.t, m.c); });
    g.addColorStop(1, edge);
    return g;
  }
  /* the gradient's colour at t (0 to 1), between the stops either side of it */
  function kwColorAt(stops, t){
    var lo = stops[0], hi = stops[stops.length - 1];
    for(var i = 0; i < stops.length; i++){
      if(stops[i][1] <= t) lo = stops[i];
      if(stops[i][1] >= t){ hi = stops[i]; break; }
    }
    var span = hi[1] - lo[1], k = span > 0 ? (t - lo[1]) / span : 0, A = kwRgba(lo[0]), B = kwRgba(hi[0]);
    return 'rgba(' + [0, 1, 2].map(function(j){ return Math.round(A[j] + (B[j] - A[j]) * k); }).join(',') + ',' + (A[3] + (B[3] - A[3]) * k).toFixed(3) + ')';
  }
  function kwRgba(c){
    c = String(c || '').trim();
    var m = /^#([0-9a-f]{3,8})$/i.exec(c);
    if(m){
      var h = m[1];
      if(h.length <= 4) h = h.split('').map(function(d){ return d + d; }).join('');
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    }
    m = /^rgba?\(([^)]*)\)$/i.exec(c);
    if(m){
      var v = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      return [v[0] || 0, v[1] || 0, v[2] || 0, v.length > 3 ? v[3] : 1];
    }
    return [0, 0, 0, 1];
  }
  function kwTextAt(x, c, s){
    var tm = x.measureText(c.text), asc = tm.actualBoundingBoxAscent || s * .7, dsc = tm.actualBoundingBoxDescent || 0;
    return { x: c.padL * s, y: c.H * s / 2 + (asc - dsc) / 2 };
  }
  /* its top: the pill's fill and outline, and its letters' shadow (they float over it: kwLetters) */
  function kwTop(c, t){
    var s = KW.em, x = c.ctx, w = c.W * s, h = c.H * s, flow = c.anim ? (t * KW.flow) % 1 : 0;
    x.clearRect(0, 0, c.cv.width, c.cv.height);
    kwPath(x, c.o, c.W, c.H, s);
    x.save(); x.clip();
    x.fillStyle = kwGrad(x, c.fill, KW.ang, w, h, flow, KW.shift); x.fillRect(0, 0, w, h);
    x.lineWidth = c.wEm * s * 2;
    x.strokeStyle = kwGrad(x, c.out, KW.ang, w, h, flow, KW.shift);
    kwPath(x, c.o, c.W, c.H, s); x.stroke();
    x.restore();
    x.save(); x.font = c.weight + ' ' + s + 'px ' + c.family; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    var p = kwTextAt(x, c, s);
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = s * .12; x.shadowOffsetX = s * .05; x.shadowOffsetY = s * .08;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillText(c.text, p.x, p.y); x.restore();
  }
  /* its letters, on a layer of their own over the top: the pill's text colour, the ring round them its outline colour */
  function kwLetters(c){
    var s = KW.em, cv = document.createElement('canvas'), x = cv.getContext('2d');
    cv.width = c.cv.width; cv.height = c.cv.height;
    x.font = c.weight + ' ' + s + 'px ' + c.family; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    var p = kwTextAt(x, c, s);
    x.lineJoin = 'round'; x.lineWidth = s / 13 * 2.2; x.strokeStyle = c.st.o || '#000'; x.strokeText(c.text, p.x, p.y);
    x.fillStyle = c.st.t || '#fff'; x.fillText(c.text, p.x, p.y);
    return cv;
  }
  /* the shape in the table's plane, centred, y up, drawn a bevel's width in */
  function kwSlab(T, c){
    var sh = new T.Shape(), W = c.W, H = c.H, b = KW.bevel * H, o = c.o;
    if(o.pts){
      o.pts.forEach(function(q, i){
        var x = q[0] - W / 2, y = q[1] - H / 2, n = Math.hypot(x, y) || 1, ix = x - x / n * b, iy = -(y - y / n * b);
        if(i) sh.lineTo(ix, iy); else sh.moveTo(ix, iy);
      });
    } else {
      var r = Math.max(.01, o.round - b), x0 = -W / 2 + b, x1 = W / 2 - b, y0 = -H / 2 + b, y1 = H / 2 - b;
      sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
      sh.lineTo(x1, y1 - r); sh.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
      sh.lineTo(x0 + r, y1); sh.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
      sh.lineTo(x0, y0 + r); sh.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
    }
    var g = new T.ExtrudeGeometry(sh, { depth: Math.max(.001, KW.depth * H - 2 * b), bevelEnabled: true, bevelThickness: b,
                                        bevelSize: b, bevelSegments: 3, curveSegments: 24 });
    g.translate(0, 0, b);
    return g;
  }
  /* spec { text (its letters, as its pill shows them), style (the editor's edKwStyle: o, oh, f, fh, t, w, shape), out and
     fill (its outline and fill gradients, edKwGrad's CSS), family, weight and px (its pill's font), anim (an animated
     set) }. Its height (setSize) is one unit, aspect times as long; its bottom at the group's z 0, its top up and
     upright to +y. Returns { obj, aspect, flat (its top's height over its height), anim, setSize, setLift, step,
     dispose }, or null without the table's shapes. */
  function makeKw(T, spec){
    spec = spec || {};
    if(!T.ExtrudeGeometry || !T.Shape || typeof document === 'undefined') return null;
    var st = spec.style || {}, c = { st: st, text: String(spec.text || ''), family: spec.family || '"Book Antiqua", Georgia, serif',
                                     weight: spec.weight || '700', anim: !!spec.anim };
    if(!c.text) return null;
    c.wEm = (+st.w || 1.5) / (+spec.px || 15);
    c.out = kwStops(spec.out); c.fill = kwStops(spec.fill);
    var pad = kwPad(st.shape), m = document.createElement('canvas').getContext('2d');
    m.font = c.weight + ' ' + KW.em + 'px ' + c.family;
    c.padL = pad[0]; c.H = KW.h; c.W = m.measureText(c.text).width / KW.em + pad[0] + pad[1];
    c.o = kwOutline(st.shape, c.W, c.H);
    c.cv = document.createElement('canvas'); c.cv.width = Math.ceil(c.W * KW.em); c.cv.height = Math.ceil(c.H * KW.em);
    c.ctx = c.cv.getContext('2d');
    var tex = new T.CanvasTexture(c.cv); tex.colorSpace = 'srgb';
    /* the top's picture over the shape (ExtrudeGeometry maps a cap by its own x and y) */
    tex.repeat.set(1 / c.W, 1 / c.H); tex.offset.set(.5, .5);
    kwTop(c, 0); tex.needsUpdate = true;
    var side = kwLum(st.o) <= kwLum(st.oh) ? st.o : st.oh;
    var lit = KW.lit, mat = function(o){
      var m = new T.MeshPhysicalMaterial(Object.assign({ roughness: lit.roughness, metalness: 0, clearcoat: lit.clearcoat,
                                                         clearcoatRoughness: lit.coatRough, specularIntensity: lit.spec }, o));
      m.color.setScalar(lit.tint);
      return m;
    };
    var cap = mat({ map: tex });
    var sideM = new T.MeshPhysicalMaterial({ color: new T.Color(side || '#20242e'), roughness: .35, metalness: .55, clearcoat: .6 });
    var geo = kwSlab(T, c), body = new T.Mesh(geo, [cap, sideM]);
    var ltex = new T.CanvasTexture(kwLetters(c)); ltex.colorSpace = 'srgb';
    var lmat = mat({ map: ltex, transparent: true, depthWrite: false });
    var lgeo = new T.PlaneGeometry(c.W, c.H), letters = new T.Mesh(lgeo, lmat);
    letters.position.z = (KW.depth + KW.float) * c.H;
    letters.renderOrder = 3;
    var group = new T.Group(), die = new T.Group();
    die.add(body, letters);
    die.scale.setScalar(1 / c.H);                         /* one unit tall on the table's plane */
    group.add(die);
    var aspect = c.W / c.H;
    var smat = new T.MeshBasicMaterial({ map: shadowTex(T), transparent: true, depthWrite: false, toneMapped: false });
    var splane = new T.Mesh(new T.PlaneGeometry(1.25, 1.6), smat);
    splane.position.z = .003;
    splane.scale.set(aspect, 1, 1);
    group.add(splane);
    var size = 1;
    return {
      obj: group, body: body, die: die, aspect: aspect, flat: KW.depth, anim: c.anim,
      setSize: function(w){ if(w !== size){ size = w; group.scale.setScalar(w); } },
      setLift: function(h, tip){
        die.position.z = h;
        die.rotation.x = tip || 0;
        splane.scale.set(aspect * (1 + h * 1.2), 1 + h * 1.2, 1); smat.opacity = Math.max(.25, 1 - h * 1.4);
      },
      /* an animated set's colours, flowing: t in seconds */
      step: function(t){ if(c.anim){ kwTop(c, t); tex.needsUpdate = true; } },
      dispose: function(){
        group.removeFromParent();
        cap.dispose(); sideM.dispose(); tex.dispose(); geo.dispose(); lmat.dispose(); ltex.dispose(); lgeo.dispose();
        smat.dispose(); splane.geometry.dispose();
      }
    };
  }

  return { GLASS: GLASS, ENGINE: ENGINE, KINDS: KINDS, FACE: FACE, COLOR_MIX: COLOR_MIX, glassLook: glassLook, lookOf: lookOf, apply: apply, envMap: envMap, make: make,
           makeKw: makeKw, KW: KW, ENV_TURN: ENV_TURN };
})();
if(typeof window !== 'undefined') window.CJCtrDice = CJCtrDice;
