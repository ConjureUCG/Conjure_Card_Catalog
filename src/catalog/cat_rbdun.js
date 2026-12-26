/* Dungeons for a Rebirth Field: the engine that makes them (src/dungeon_engine.html), its worker, and a floor as solid shapes. */

/* ── The engine ──────────────────────────────────────────────────────────── */
/* tools/dungeon builds it. It ships as text and is run on first use, twice: here for what must answer at once
   (reading, editing, the rules of play), and in a worker for what takes a while (making, drawing, shapes). */
var DUN = {lib:undefined, wk:null, n:0, wait:{}, gone:false};

function dunEngine(){
  if(DUN.lib !== undefined) return DUN.lib;
  DUN.lib = null;
  try{
    var el = document.getElementById('dungeonsrc'), s = document.createElement('script');
    s.textContent = el.textContent;
    document.head.appendChild(s);
    DUN.lib = window.DungeonEngine || null;
  }catch(_){ DUN.lib = null; }
  return DUN.lib;
}
function dunWorker(){
  if(DUN.wk || DUN.gone) return DUN.wk;
  try{
    if(typeof OffscreenCanvas === 'undefined') throw 0;
    var src = document.getElementById('dungeonsrc').textContent;
    var url = URL.createObjectURL(new Blob([src, '\nDungeonEngine.serve();'], {type:'text/javascript'}));
    DUN.wk = new Worker(url);
    DUN.wk.onmessage = function(e){ dunAnswer(e.data); };
    DUN.wk.onerror = function(e){ if(e && e.preventDefault) e.preventDefault(); dunWorkerLost(); };
  }catch(_){ dunWorkerLost(); }
  return DUN.wk;
}
/* No worker here: whatever it was asked, and everything after, is done on the page. */
function dunWorkerLost(){
  try{ if(DUN.wk) DUN.wk.terminate(); }catch(_){}
  DUN.wk = null; DUN.gone = true;
  var w = DUN.wait; DUN.wait = {};
  dunObjLost();
  Object.keys(w).forEach(function(n){ if(w[n].f !== 'objects') dunAsk(w[n].f, w[n].a, w[n].done); });
}
function dunAnswer(m){
  var w = DUN.wait[m.n];
  if(!w) return;
  delete DUN.wait[m.n];
  w.done(m.e === undefined ? m.r : null, m.e);
}
function dunHere(f, a, done){
  setTimeout(function(){
    var r = null, e, L = dunEngine();
    try{ if(!L) throw new Error('no engine'); r = L.JOBS[f].apply(null, a); }catch(x){ e = String((x && x.message) || x); }
    done(r, e);
  }, 0);
}
/* One job of the engine's (worker.ts JOBS): done(answer) or done(null, why). */
function dunAsk(f, a, done){
  if(!dunObjWait(f, a, done)) dunSend(f, a, done);
}
function dunSend(f, a, done){
  var w = dunWorker();
  if(!w) return dunHere(f, a, done);
  var n = ++DUN.n;
  DUN.wait[n] = {f:f, a:a, done:done};
  w.postMessage({n:n, f:f, a:a});
}

/* ── A floor on the table ────────────────────────────────────────────────── */
/* Its shapes are laid in squares, x right and y down from the box's corner; the group that holds them scales a square
   to the table's units. A corner of a shape is its place, its normal and four numbers (kit.ts KIND): what it is
   painted with, how much of a wall's height it stands on, and two more its paint reads. */
var DUN_LIT = 'vec3 dunLit(vec3 c, vec3 n, float sun){'
  + ' vec3 sky = mix(vec3(.584, .552, .509), vec3(1.), .5 + .5 * n.z);'
  + ' return c * (1.6 * sky + 1.65 * vec3(1., .922, .791) * max(dot(n, vec3(-.4341, .4341, .7893)), 0.) * sun) / 3.14159; }';
var DUN_VERT = 'attribute vec4 aInf;uniform float uWH;uniform vec4 uRect;uniform float uBack;'
  + 'varying vec3 vP;varying vec3 vN;varying vec4 vI;'
  + 'void main(){ vec3 p = vec3(position.xy, position.z + aInf.y * uWH); vI = aInf; vN = vec3(normal.x, -normal.y, normal.z);'
  /* a cut's quad: along one edge of the window (aInf.z), standing on it */
  + ' if(aInf.x > 9.5){ vec2 q = aInf.z < .5 ? vec2(position.x, 0.) : aInf.z < 1.5 ? vec2(1., position.x) : aInf.z < 2.5 ? vec2(position.x, 1.) : vec2(0., position.x);'
  + '  p = vec3(uRect.xy + q * uRect.zw, position.y * uWH); }'
  /* uBack squeezes its depth to the far end, so on the table a card, a die or a panel lies over its walls */
  + ' vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, -p.y, p.z, 1.); gl_Position.z = mix(gl_Position.z, gl_Position.w, uBack); }';
/* What every shape of a floor shares: its light and its shadows (uSun, DUN_SUN), ... */
var DUN_ALL = 'uniform sampler2D uOver;uniform sampler2D uSun;uniform vec2 uBox;uniform vec4 uRect;uniform float uClip;uniform float uDim;uniform float uSoft;uniform float uHasOver;uniform vec3 uEye;uniform vec2 uShade;'
  + 'varying vec3 vP;' + DUN_LIT
  + 'float dunSun(vec3 p, vec3 n){ if(uSoft < .5) return 1.; vec3 q = p + vec3(n.x, -n.y, n.z) * .05;'
  + ' return 1. - smoothstep(.0, .09, texture2D(uSun, q.xy / uBox).r * 4. - 2. - q.z); }';
/* ... the window it is cut at (what is sunk is seen only through the table's own opening), ... */
var DUN_CLIP = ' if(uClip > .5){ if(at.x < -.0001 || at.y < -.0001 || at.x > 1.0001 || at.y > 1.0001) discard;'
  + '  if(vP.z < -.001){ vec2 e = (mix(vP, uEye, -vP.z / (uEye.z - vP.z)).xy - uRect.xy) / uRect.zw; if(e.x < 0. || e.y < 0. || e.x > 1. || e.y > 1.) discard; } }';
/* ... and what lies over it, with the dark it goes into. */
var DUN_LAST = ' if(uHasOver > .5){ vec4 o = texture2D(uOver, vec2(at.x, 1. - at.y)); c.rgb = mix(c.rgb, o.rgb, o.a); }'
  + ' c.rgb = mix(c.rgb, vec3(.0024, .0024, .0037), uShade.x * mix(.74, .36, clamp(uShade.y + (1. - at.y) * (1. - uShade.y), 0., 1.)));'
  + ' gl_FragColor = vec4(c.rgb, c.a * uDim); \n#include <colorspace_fragment>\n }';
var DUN_FRAG = 'uniform sampler2D uArt;uniform sampler2D uSide;uniform sampler2D uWater;uniform sampler2D uWood;uniform sampler2D uField;'
  + 'uniform float uWH;uniform vec3 uBed;uniform vec3 uRock;uniform vec4 uBank;uniform vec2 uFade;'
  + 'varying vec3 vN;varying vec4 vI;' + DUN_ALL
  + 'float dunHigh(vec4 f){ return f.g * 4. - 2. + f.r * uWH; }'
  + 'float dunFade(vec2 p){ float d = texture2D(uField, p / uBox).b * 2.5; vec2 e = min(p, uBox - p); return (1. - smoothstep(uFade.x, uFade.y, d)) * smoothstep(0., .8, min(e.x, e.y)); }'
  + 'void main(){ int k = int(vI.x + .5); vec2 uv = vec2(vP.x / uBox.x, 1. - vP.y / uBox.y); vec2 at = (vP.xy - uRect.xy) / uRect.zw;' + DUN_CLIP
  + ' vec3 n = normalize(vN + vec3(0., 0., 1e-5)); vec4 c = vec4(1.); bool lit = true;'
  + ' if(k == 0){ c.rgb = texture2D(uArt, uv).rgb * vI.z; lit = vI.w < .5; }'
  + ' else if(k == 1) c.rgb = texture2D(uSide, vec2(vI.z * .25, vI.w)).rgb;'
  + ' else if(k == 2) c.rgb = (uBank.a > .5 ? uBank.rgb : texture2D(uSide, vec2(vI.z * .25, vI.w)).rgb) * mix(.62, .3, clamp(-vP.z / 1.4, 0., 1.));'
  + ' else if(k == 3) c.rgb = texture2D(uWater, vP.xy * .25).rgb;'
  + ' else if(k == 4){ c.rgb = texture2D(uArt, uv).rgb; c.a = .74 * smoothstep(.3, .7, texture2D(uField, vP.xy / uBox).a); }'
  + ' else if(k == 5) c.rgb = uBed;'
  + ' else if(k == 6) c = vec4(.397, .644, .761, .4);'
  + ' else if(k == 7){ c.rgb = texture2D(uArt, uv).rgb; c.a = dunFade(vP.xy); }'
  + ' else if(k == 8){ c.rgb = texture2D(uSide, vec2(vI.z * .25, vI.w)).rgb; c.a = min(length(vN), dunFade(vP.xy) + .02); }'
  + ' else if(k == 9) c.rgb = texture2D(uWood, vI.zw).rgb;'
  + ' else { vec2 in2 = vP.xy + (vI.z < .5 ? vec2(0., .06) : vI.z < 1.5 ? vec2(-.06, 0.) : vI.z < 2.5 ? vec2(0., -.06) : vec2(.06, 0.));'
  + '  if(in2.x < 0. || in2.y < 0. || in2.x > uBox.x || in2.y > uBox.y || vP.z > dunHigh(texture2D(uField, in2 / uBox)) - .02) discard; c.rgb = uRock * .5; lit = false; c.a = uFade.x > 90. ? 1. : dunFade(vP.xy); }'
  + ' if(uFade.x < 90. && (k == 2 || k == 3 || k == 4 || k == 5)) c.a *= dunFade(vP.xy);'
  + ' if(c.a < .004) discard;'
  + ' if(lit) c.rgb = dunLit(c.rgb, n, uWH - vP.z - n.z * .05 < .02 && vP.z + n.z * .05 > -.02 ? 1. : dunSun(vP, n));' + DUN_LAST;
/* What is never seen, only found (the lid): cut at the window as the rest is, its colour not worked out. */
var DUN_LID = 'uniform vec4 uRect;uniform float uClip;uniform vec3 uEye;varying vec3 vP;'
  + 'void main(){ if(uClip > .5){ vec2 at = (vP.xy - uRect.xy) / uRect.zw; if(at.x < -.0001 || at.y < -.0001 || at.x > 1.0001 || at.y > 1.0001) discard;'
  + '  if(vP.z < -.001){ vec2 e = (mix(vP, uEye, -vP.z / (uEye.z - vP.z)).xy - uRect.xy) / uRect.zw; if(e.x < 0. || e.y < 0. || e.x > 1. || e.y > 1.) discard; } }'
  + ' gl_FragColor = vec4(0.); }';
/* A floor's shadows, worked out once for as long as its shapes and its walls' height stay: at each point of it, how high
   the shadow there reaches, found along the sun's way from it through what stands around. */
var DUN_SUN = 'uniform sampler2D uField;uniform sampler2D uTops;uniform vec2 uBox;uniform float uWH;varying vec2 vU;'
  + 'void main(){ vec2 p = vU * uBox; float h = -2.;'
  + ' for(int i = 0; i < 64; i++){ float t = .045 + 3.155 * float(i) / 63.; vec2 q = (p - vec2(.55) * t) / uBox; vec4 f = texture2D(uField, q); h = max(h, max(f.g * 4. - 2. + f.r * uWH, texture2D(uTops, q).r * 4. - 2.) - t); }'
  + ' gl_FragColor = vec4((h + 2.) / 4.); }';
var DUN_SHEET_VERT = 'varying vec2 vU;void main(){ vU = position.xy + .5; gl_Position = vec4(position.xy * 2., .9999, 1.); }';
/* One shape over all that is drawn into, for a picture made from another (DUN_SUN) or shown again (cat_rbdun3d.js). */
function dunOver(T, frag, key, U, o){
  var m = new T.MeshBasicMaterial(Object.assign({toneMapped:false, depthWrite:false}, o));
  m.onBeforeCompile = function(sh){ Object.assign(sh.uniforms, U); sh.vertexShader = DUN_SHEET_VERT; sh.fragmentShader = frag; };
  m.customProgramCacheKey = function(){ return key; };
  var q = new T.Mesh(new T.PlaneGeometry(1, 1), m);
  q.frustumCulled = false;
  return q;
}
/* `fn` with `R` drawing into `rt`, from clear; what it drew into before, after. */
function dunInto(R, rt, fn){
  var was = R.getRenderTarget(), a = R.getClearAlpha(), auto = R.autoClear;
  try{ R.setRenderTarget(rt); R.setClearAlpha(0); R.autoClear = true; fn(); }
  finally { R.setRenderTarget(was); R.setClearAlpha(a); R.autoClear = auto; }
}

/* three.js as the 3D table has it (T3D.lib), or as ConJure's library gives it with no table open. */
function dunThree(){
  var L = (typeof T3D !== 'undefined' && T3D.lib) || (window.cjTableRun && window.cjTableRun());
  return L && L.three ? L.three : null;
}
function dunHex(h){                                            /* a colour as the shader's light has it */
  var k = parseInt(String(h).slice(1), 16);
  return [k >> 16 & 255, k >> 8 & 255, k & 255].map(function(v){ v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
}
function dunTex(T, src, mips){
  var c = src;
  /* a picture from the worker is a bitmap, which WebGL can't turn the right way up: through a canvas */
  if(typeof ImageBitmap !== 'undefined' && src instanceof ImageBitmap){
    c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0); src.close();
  }
  var t = new T.CanvasTexture(c);
  t.colorSpace = 'srgb';
  t.anisotropy = 8;
  if(!mips){ t.generateMipmaps = false; t.minFilter = 1006; }
  return t;
}
function dunGeo(T, a){
  var n = a.length / 10, p = new Float32Array(n * 3), m = new Float32Array(n * 3), f = new Float32Array(n * 4), g = new T.BufferGeometry();
  for(var i = 0; i < n; i++){
    var o = i * 10;
    p[i * 3] = a[o]; p[i * 3 + 1] = a[o + 1]; p[i * 3 + 2] = a[o + 2];
    m[i * 3] = a[o + 3]; m[i * 3 + 1] = a[o + 4]; m[i * 3 + 2] = a[o + 5];
    f[i * 4] = a[o + 6]; f[i * 4 + 1] = a[o + 7]; f[i * 4 + 2] = a[o + 8]; f[i * 4 + 3] = a[o + 9];
  }
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('normal', new T.BufferAttribute(m, 3));
  g.setAttribute('aInf', new T.BufferAttribute(f, 4));
  return g;
}
var DUN_CUT = (function(){
  var a = [];
  for(var e = 0; e < 4; e++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function(q){ a.push(q[0], q[1], 0, 0, 0, 1, 10, 0, e, 0); });
  return new Float32Array(a);
})();

var DUN_SUN_FINE = 16;                                         /* points of its shadows to a square, and four million in all */

/* A floor's shapes from the engine's `kit` and its drawing `art` (a canvas over the kit's box), as one group:
     kit(k), art(c, moved)  the shapes, or the drawing, changed
     doors(a)               the doors' leaves (kit.ts leaves)
     over(canvas)           what the map draws over it: paint, lines, fog
     window(x, y, w, h)     the squares of it that show, cut at their edge; none, all of it
     tall(k)                its walls' height, 1 as made
     order(n)               drawn later (+) than another floor's by n
     dim(k)                 0 gone to 1 there
     sun(R)                 its shadows, worked out by the renderer it is drawn with, before it is; again only when they changed
     again()                they were lost with the page's WebGL: worked out again
     layer(n)               drawn by a camera that sees layer n
   and n, one more with each change to the first three. */
function dunStand(kit, art){
  var T = dunThree(), G = new T.Group(), U = {
    uArt:{value:null}, uSide:{value:null}, uWater:{value:null}, uWood:{value:null}, uField:{value:null}, uOver:{value:null}, uHasOver:{value:0},
    uBox:{value:{x:1, y:1}}, uRect:{value:{x:0, y:0, z:1, w:1}}, uClip:{value:0}, uWH:{value:.85}, uDim:{value:1}, uSoft:{value:0}, uSun:{value:null}, uTops:{value:null},
    uBed:{value:new T.Color(0, 0, 0)}, uRock:{value:new T.Color(0, 0, 0)}, uBank:{value:{x:0, y:0, z:0, w:0}}, uEye:{value:{x:0, y:0, z:50}}, uShade:{value:{x:0, y:0}}, uFade:{value:{x:.2, y:1.45}}, uBack:{value:0}};
  var O = dunObjStand(T, U);                                  /* its objects (cat_rbdunobj.js) */
  function mat(o, frag){
    var m = new T.MeshBasicMaterial(Object.assign({transparent:true, toneMapped:false, side:2}, o));
    m.onBeforeCompile = function(sh){ Object.assign(sh.uniforms, U); sh.vertexShader = DUN_VERT; sh.fragmentShader = frag || DUN_FRAG; };
    m.customProgramCacheKey = function(){ return frag ? 'dungeon-lid' : 'dungeon'; };
    return m;
  }
  function mesh(m, at){ var q = new T.Mesh(new T.BufferGeometry(), m); q.renderOrder = at; q.frustumCulled = false; G.add(q); return q; }
  var P = {
    lid: mesh(mat({colorWrite:false}, DUN_LID), -9.79),
    /* while it fades, its nearest faces are found first, so none of its insides show through */
    pre: mesh(mat({colorWrite:false}), -9.785), solid: mesh(mat({}), -9.78), doors: mesh(mat({}), -9.77),
    cut: mesh(mat({}), -9.76), clear: mesh(mat({depthWrite:false}), -9.75),
    objPre: mesh(O.mat({colorWrite:false}), -9.784), obj: mesh(O.mat({}), -9.775)};
  P.pre.visible = P.objPre.visible = false; P.cut.visible = false;
  P.cut.geometry = dunGeo(T, DUN_CUT);
  var own = [], at0 = {};
  Object.keys(P).forEach(function(k){ at0[k] = P[k].renderOrder; });
  function tex(k, t){ if(U[k].value && U[k].value !== own.blank) U[k].value.dispose(); U[k].value = t; }
  own.blank = (function(){ var c = document.createElement('canvas'); c.width = c.height = 1; return new T.CanvasTexture(c); })();
  function geo(q, a){ q.geometry.dispose(); q.geometry = dunGeo(T, a); q.visible = a.length > 0; }
  var sun = {rt:null, sc:null, cam:null, q:null, key:''};
  var S = {group:G, U:U, box:null, kitOf:null, artOf:null, n:0,
    kit:function(k){
      S.kitOf = k; S.box = k.box; S.n++; sun.key = '';
      U.uBox.value.x = k.box.w; U.uBox.value.y = k.box.h;
      geo(P.lid, k.lid); geo(P.solid, k.solid); geo(P.clear, k.clear);
      P.pre.geometry = P.solid.geometry;
      P.obj.geometry.dispose(); P.obj.geometry = P.objPre.geometry = O.geo(k); P.obj.visible = !!k.things;
      var side = dunTex(T, k.side, true); side.wrapS = side.wrapT = 1000; tex('uSide', side);
      if(k.water){ var w = dunTex(T, k.water, true); w.wrapS = w.wrapT = 1000; tex('uWater', w); } else tex('uWater', own.blank);
      tex('uWood', dunTex(T, k.wood, true));
      var f = new T.CanvasTexture(new ImageData(new Uint8ClampedArray(k.field.buffer, k.field.byteOffset, k.field.length), k.fieldW, k.fieldH));
      f.flipY = false; f.generateMipmaps = false; f.minFilter = 1006; f.premultiplyAlpha = false;
      tex('uField', f);
      var b = dunHex(k.colors.bed), r = dunHex(k.colors.rock);
      U.uBed.value.setRGB(b[0], b[1], b[2]); U.uRock.value.setRGB(r[0], r[1], r[2]);
      var n = U.uBank.value, q = k.colors.bank ? dunHex(k.colors.bank) : null;
      n.x = q ? q[0] : 0; n.y = q ? q[1] : 0; n.z = q ? q[2] : 0; n.w = q ? 1 : 0;
      U.uFade.value.x = !k.dug ? 99 : k.forest ? .4 : .2; U.uFade.value.y = !k.dug ? 100 : k.forest ? 2 : 1.45;
      if(!U.uOver.value) U.uOver.value = own.blank;
      if(!U.uSun.value) U.uSun.value = own.blank;
      if(!U.uTops.value) U.uTops.value = own.blank;
    },
    art:function(c){
      S.n++;
      if(S.artOf !== c || !U.uArt.value){ S.artOf = c; tex('uArt', dunTex(T, c, true)); }
      else U.uArt.value.needsUpdate = true;
    },
    doors:function(a){ S.n++; geo(P.doors, a); },
    over:function(t){ U.uOver.value = t || own.blank; U.uHasOver.value = t ? 1 : 0; },
    window:function(x, y, w, h){
      var on = w > 0; U.uClip.value = on ? 1 : 0; P.cut.visible = on;
      var r = U.uRect.value; r.x = on ? x : 0; r.y = on ? y : 0; r.z = on ? w : S.box ? S.box.w : 1; r.w = on ? h : S.box ? S.box.h : 1;
    },
    tall:function(k){ U.uWH.value = .85 * Math.max(.004, k); },
    order:function(n){ Object.keys(P).forEach(function(k){ P[k].renderOrder = at0[k] + n; }); },
    dim:function(k){ U.uDim.value = k; P.pre.visible = P.objPre.visible = k < .999; G.visible = k > .002; },
    layer:function(n){ Object.keys(P).forEach(function(k){ P[k].layers.set(n); }); },
    sun:function(R){
      var k = U.uWH.value.toFixed(4), b = S.box, n = b ? Math.max(1, Math.min(DUN_SUN_FINE, Math.floor(Math.sqrt(4e6 / (b.w * b.h))))) : 0;
      if(!b || sun.key === k) return;
      sun.key = k;
      if(!sun.q){
        sun.q = dunOver(T, DUN_SUN, 'dungeon-sun', {uField:U.uField, uTops:U.uTops, uBox:U.uBox, uWH:U.uWH}, {blending:0, depthTest:false});
        sun.sc = new T.Scene(); sun.sc.add(sun.q); sun.cam = new T.PerspectiveCamera();
      }
      if(!sun.rt || sun.rt.width !== b.w * n || sun.rt.height !== b.h * n){
        if(sun.rt) sun.rt.dispose();
        sun.rt = new T.WebGLRenderTarget(b.w * n, b.h * n, {depthBuffer:false, generateMipmaps:false});
      }
      U.uTops.value = O.tops(R, P.obj, b, n) || own.blank;
      dunInto(R, sun.rt, function(){ R.render(sun.sc, sun.cam); });
      U.uSun.value = sun.rt.texture; U.uSoft.value = 1;
    },
    again:function(){ sun.key = ''; },
    drop:function(){
      O.drop();
      if(sun.rt) sun.rt.dispose();
      if(sun.q){ sun.q.geometry.dispose(); sun.q.material.dispose(); }
      ['uArt', 'uSide', 'uWater', 'uWood', 'uField'].forEach(function(k){ if(U[k].value) U[k].value.dispose(); U[k].value = null; });
      own.blank.dispose();
      Object.keys(P).forEach(function(k){ P[k].geometry.dispose(); P[k].material.dispose(); });
      if(G.parent) G.parent.remove(G);
    }};
  if(kit) S.kit(kit);
  if(art) S.art(art);
  S.window();
  return S;
}
/* How high the floor lies at a square of a kit's box, in squares; what stands there not counted. */
function dunFloorAt(k, x, y){
  if(!k || x < 0 || y < 0 || x >= k.box.w || y >= k.box.h) return 0;
  var n = k.fieldW / k.box.w, i = (Math.floor((y + .5) * n) * k.fieldW + Math.floor((x + .5) * n)) * 4;
  return Math.round((k.field[i + 1] / 255 * 4 - 2) * 100) / 100;
}
