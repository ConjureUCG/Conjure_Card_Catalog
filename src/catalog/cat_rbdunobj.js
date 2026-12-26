/* The objects of a Rebirth dungeon as models (src/dungeon_models.html, made by tools/dungeon/models from Quaternius'):
   read once, handed to the engine, and drawn with the floor they stand on (cat_rbdun.js dunStand). */

/* ── Read once ───────────────────────────────────────────────────────────── */
/* Four texts: what each model is, all their shapes (packed), the pictures on them, and each one's picture from straight
   above. The engine has the shapes and the last (tools/dungeon/engine/objects.ts): it says what stands where, joined
   into one shape a floor. The pictures on them are drawn with here. What can't be read here is left out, and the
   engine raises and draws its own objects instead. */
var DUNO = {step:0, wait:[], tiles:null, pic:null, tex:null, uses:0};      /* step: 0 not read, 1 being read, 2 handed over */
var DUNO_DRAWS = {paint:1, build:1, sketch:1, preview:1, forget:1};

function dunObjWait(f, a, done){                               /* whether a job was put off until the models are there */
  if(DUNO.step === 2 || !DUNO_DRAWS[f]) return false;
  DUNO.wait.push([f, a, done]);
  if(!DUNO.step){ DUNO.step = 1; dunObjRead(); }
  return true;
}
function dunObjLost(){ if(DUNO.step === 2) DUNO.step = 0; }    /* the engine that had them is gone */
function dunObjBytes(id){
  var s = atob(document.getElementById(id).textContent.trim()), a = new Uint8Array(s.length);
  for(var i = 0; i < a.length; i++) a[i] = s.charCodeAt(i);
  return a;
}
function dunObjPic(id){
  var b = new Blob([dunObjBytes(id)], {type:'image/webp'});
  return createImageBitmap(b, {premultiplyAlpha:'none'}).catch(function(){ return createImageBitmap(b); });
}
function dunObjRead(){
  var head = null, none = function(){ return null; }, part = function(fn){ try{ return Promise.resolve(fn()).catch(none); }catch(_){ return Promise.resolve(null); } };
  try{ head = JSON.parse(document.getElementById('dungeonmodels').textContent); }catch(_){}
  Promise.all([
    part(function(){ return head && new Response(new Blob([dunObjBytes('dungeonshapes')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }),
    part(function(){ return head && (DUNO.pic || dunObjPic('dungeonpaint')); }),
    part(function(){ return head && dunObjPic('dungeontops'); })
  ]).then(function(r){
    DUNO.pic = r[1];
    if(head){ DUNO.tiles = head.tiles; dunSend('objects', [head, r[1] ? r[0] : null, r[2]], function(){}); }
    DUNO.step = 2;
    DUNO.wait.splice(0).forEach(function(w){ dunSend(w[0], w[1], w[2]); });
  });
}

/* ── Drawn with a floor ──────────────────────────────────────────────────── */
/* A corner (objects.ts standing): its place, how high above its foot; its foot's height, and 1 where it is measured in
   walls; its normal; its place in its picture; its color, and its picture's number (+ 32 stone, + 64 a light). As the
   walls come down the objects sink with them. */
var DUNO_HIGH = 'float dunUp(){ return aFoot.x + position.z * (aFoot.y > .5 ? uWH : min(1., uWH / .6)); }';
var DUNO_IN = 'attribute vec2 aFoot;attribute vec4 aCol;uniform float uWH;uniform vec4 uTile[32];';
var DUNO_VERT = DUNO_IN + 'uniform float uMean[32];uniform float uBack;varying vec3 vP;varying vec3 vN;varying vec2 vPic;varying vec3 vCol;flat varying vec4 vTile;flat varying vec3 vKind;varying vec3 vEye;' + DUNO_HIGH
  + 'void main(){ vec3 p = vec3(position.xy, dunUp()); vP = p; vN = vec3(normal.x, -normal.y, normal.z); vPic = uv / 1024.; vCol = aCol.rgb * aCol.rgb * 4.;'
  + ' int k = int(aCol.a * 255. + .5), t = k & 31; vTile = uTile[t]; vKind = vec3((k & 32) > 0 ? 1. : 0., (k & 64) > 0 ? 1. : 0., uMean[t]);'
  + ' vec4 e = modelViewMatrix * vec4(p.x, -p.y, p.z, 1.); vEye = e.xyz; gl_Position = projectionMatrix * e; gl_Position.z = mix(gl_Position.z, gl_Position.w, uBack); }';
/* A picture out of the sheet of them, side by side as often as it is asked for, none of its neighbors in it however small it is seen. */
var DUNO_PIC = 'uniform sampler2D uPic;varying vec2 vPic;flat varying vec4 vTile;'
  + 'vec4 dunPic(){ vec2 dx = dFdx(vPic) * vTile.zw, dy = dFdy(vPic) * vTile.zw, f = fract(vPic); float l = max(1., max(length(dx), length(dy)) * 2048.);'
  + ' vec2 e = min(vec2(.5), .5 * l / (vTile.zw * 2048.)); vec4 c = textureGrad(uPic, vTile.xy + clamp(f, e, 1. - e) * vTile.zw, dx, dy); c.a *= 1. + log2(l) * .25; return c; }';
var DUNO_FRAG = DUN_ALL + DUNO_PIC + 'uniform vec3 uStone;uniform vec4 uInk;uniform vec3 uPaper;varying vec3 vN;varying vec3 vCol;flat varying vec3 vKind;varying vec3 vEye;'
  /* a face seen edge on is a hair of no sure depth, which would show through what is before it: from one point of the
     screen to the next it runs many times as far as the look at it turns */
  + 'bool edgeOn(vec3 d, vec3 a){ return length(d) > 25. * length(vEye) * length(a); }'
  + 'void main(){ vec3 way = normalize(vEye); if(edgeOn(dFdx(vEye), dFdx(way)) || edgeOn(dFdy(vEye), dFdy(way))) discard; vec2 at = (vP.xy - uRect.xy) / uRect.zw;' + DUN_CLIP
  + ' vec4 c = dunPic(); if(c.a < .42) discard; c.a = 1.; const vec3 Y = vec3(.2126, .7152, .0722);'
  + ' if(vKind.x > .5) c.rgb = uStone * (dot(c.rgb, Y) / vKind.z); c.rgb *= vCol;'
  + ' if(uInk.a > .001) c.rgb = mix(c.rgb, mix(uInk.rgb, uPaper, clamp(pow(dot(c.rgb, Y), .5) * 1.25 - .12, 0., 1.)), uInk.a * (1. - .5 * vKind.y));'
  + ' if(vKind.y < .5){ vec3 n = normalize(vN + vec3(0., 0., 1e-5)); c.rgb = dunLit(c.rgb, n, dunSun(vP, n)); }'
  /* on the dark table (uShade) dark wood would sink to black: what is dark gets some of its light back */
  + ' float l = dot(c.rgb, Y), up = uShade.x * (1. - smoothstep(0., .45, l)); c.rgb = mix(c.rgb, vec3(l), up * .6) * (1. + up * 4.5);' + DUN_LAST;
/* The same seen from straight above, as nothing but heights (uTops): what DUN_SUN works shadows out from. */
var DUNO_TOPS_VERT = DUNO_IN + 'uniform vec2 uBox;varying vec2 vPic;varying float vZ;flat varying vec4 vTile;' + DUNO_HIGH
  + 'void main(){ vZ = dunUp(); vPic = uv / 1024.; vTile = uTile[int(aCol.a * 255. + .5) & 31]; gl_Position = vec4(position.xy / uBox * 2. - 1., 0., 1.); }';
var DUNO_TOPS_FRAG = DUNO_PIC + 'varying float vZ;void main(){ if(dunPic().a < .42) discard; gl_FragColor = vec4((vZ + 2.) / 4.); }';

function dunObjTex(T){
  if(!DUNO.tex && DUNO.pic){
    var t = DUNO.tex = new T.CanvasTexture(DUNO.pic);
    t.colorSpace = 'srgb'; t.anisotropy = 8; t.flipY = false; t.premultiplyAlpha = false;
  }
  return DUNO.tex;
}
/* The part of a stand (dunStand) its objects need: their paint, their shape from a kit, and their heights drawn. */
function dunObjStand(T, U){
  var rt = null, sc = null, cam = null, top = null, floor = null, held = false;
  var tiles = new Float32Array(128), mean = new Float32Array(32).fill(1);
  (DUNO.tiles || []).forEach(function(t, i){ tiles.set(t.slice(0, 4), i * 4); mean[i] = Math.max(.02, t[4]); });
  Object.assign(U, {uTile:{value:tiles}, uMean:{value:mean}, uPic:{value:null}, uStone:{value:new T.Color(.5, .5, .5)}, uInk:{value:{x:0, y:0, z:0, w:0}}, uPaper:{value:new T.Color(1, 1, 1)}});
  function paint(o, vert, frag, key){
    var m = new T.MeshBasicMaterial(Object.assign({transparent:true, toneMapped:false, side:2}, o));
    m.onBeforeCompile = function(sh){ Object.assign(sh.uniforms, U); sh.vertexShader = vert; sh.fragmentShader = frag; };
    m.customProgramCacheKey = function(){ return key; };
    return m;
  }
  return {
    mat:function(o){ return paint(o, DUNO_VERT, DUNO_FRAG, 'dungeon-objects'); },
    geo:function(k){
      var g = new T.BufferGeometry(), q = k.things, C = k.colors;
      if(!q || !q.i.length) return g;
      if(!held){ held = true; DUNO.uses++; }
      U.uPic.value = dunObjTex(T);
      g.setAttribute('position', new T.BufferAttribute(q.at, 3));
      g.setAttribute('normal', new T.BufferAttribute(q.n, 4, true));
      g.setAttribute('uv', new T.BufferAttribute(q.uv, 2));
      g.setAttribute('aFoot', new T.BufferAttribute(q.foot, 2));
      g.setAttribute('aCol', new T.BufferAttribute(q.c, 4, true));
      g.setIndex(new T.BufferAttribute(q.i, 1));
      var s = dunHex(C.stone), i = dunHex(C.ink), p = dunHex(C.floor), u = U.uInk.value;
      U.uStone.value.setRGB(s[0], s[1], s[2]); U.uPaper.value.setRGB(p[0], p[1], p[2]);
      u.x = i[0]; u.y = i[1]; u.z = i[2]; u.w = +C.inked || 0;
      return g;
    },
    tops:function(R, mesh, b, n){                              /* n points to a square of the box b */
      if(!mesh.visible || !mesh.geometry.index) return null;
      if(!top){
        top = new T.Mesh(mesh.geometry, paint({depthTest:false, depthWrite:false, blending:5, blendEquation:104, blendSrc:201, blendDst:201}, DUNO_TOPS_VERT, DUNO_TOPS_FRAG, 'dungeon-objects-tops'));
        top.frustumCulled = false; top.renderOrder = 1;
        floor = dunOver(T, 'void main(){ gl_FragColor = vec4(0.); }', 'dungeon-nothing', {}, {blending:0, depthTest:false});
        sc = new T.Scene(); sc.add(floor); sc.add(top); cam = new T.PerspectiveCamera();
      }
      top.geometry = mesh.geometry;
      if(!rt || rt.width !== b.w * n || rt.height !== b.h * n){
        if(rt) rt.dispose();
        rt = new T.WebGLRenderTarget(b.w * n, b.h * n, {depthBuffer:false, generateMipmaps:false});
      }
      dunInto(R, rt, function(){ R.render(sc, cam); });
      return rt.texture;
    },
    drop:function(){
      if(rt) rt.dispose();
      if(top){ top.material.dispose(); floor.geometry.dispose(); floor.material.dispose(); }
      /* the last one out: the sheet leaves the graphics card with it */
      if(held && !--DUNO.uses && DUNO.tex){ DUNO.tex.dispose(); DUNO.tex = null; }
      held = false;
    }};
}
