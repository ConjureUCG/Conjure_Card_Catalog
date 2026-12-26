/* A dungeon stood up on ConJure's 3D table: the floor that is up, laid on the Field's squares, the tokens on it as pieces, and the change of floor (HANDOFF §103). */

/* The floors kept (cat_rbdunmap.js), each with its shapes besides, {stand, kit, doors}, and the picture kept of the one shown (pic). */
var DUNT = {flat:false, slot:'table', fl:{}, want:0, cur:null, old:null, gn:null, busy:false, bad:{}, soon:0, t0:0, dir:0, raf:0, toks:{}, geo:null, pic:null, seat:null,
  ready:function(){ return !!(T3D.scene && dunThree()); },
  got:function(F, s, kit){ dunTableGot(F, s, kit); },
  gone:function(F){ F.stand.drop(); },
  draw:function(){ if(T3D.scene){ T3D.scene.dirty = true; t3dSoon(); } }};
var DUNT_BACK = .8;                                            /* how far its depth is pushed behind the table's own (DUN_VERT) */
var DUNT_SHADE = .3;

/* Every frame the table moves (cat_table3d_rb.js t3dRbMapFrame): `r` the map's place on your seat. */
function dunTableFrame(view, r){
  var on = !!dunOn() && dun3d();
  if(!on){ if(DUNT.gn != null) dunTableDrop(); view.classList.remove('td-dun3'); return; }
  var s = dunShown();
  if(s && DUNT.gn !== s.gn){ dunTableClear(); DUNT.gn = s.gn; }
  if(s) dunTableWant(s);
  view.classList.toggle('td-dun3', !!DUNT.cur);
  if(!DUNT.cur) return;
  dunTablePlace(view, r);
}
function dunTableWant(s){
  var F = DUNT.fl[s.fi];
  DUNT.want = s.fi;
  if(!F || F.key !== dunFloorKey(DUNT, s)) return dunFloorAsk(DUNT, s);
  if(F !== DUNT.cur) dunTableShow(F, s);
  if(F.doors !== s.key){ dunTableDoors(F, s); T3D.scene.dirty = true; }
}
function dunTableDoors(C, s){
  var open = {}, E = dunEngine();
  C.doors = s.key;
  s.doc.model.floors[s.fi].doors.forEach(function(q){ if(q.open) open[E.doorKey(q)] = 1; });
  C.stand.doors(E.leaves(s.doc, s.fi, s.box, function(k){ return !!open[k]; }));
}
function dunTableGot(F, s, kit){
  if(F.stand){ F.stand.kit(kit); F.stand.art(F.can); }
  else { F.stand = dunStand(kit, F.can); F.stand.U.uBack.value = DUNT_BACK; }
  F.kit = kit;
  F.up = ['uArt', 'uSide', 'uWater', 'uWood', 'uField'].concat(F.stand.U.uPic.value ? 'uPic' : []);
  dunTableDoors(F, s);
}
function dunTableShow(F, s){
  var C = DUNT.cur;
  if(DUNT.old && DUNT.old !== F) dunTableOff(DUNT.old);
  DUNT.old = C; DUNT.cur = F;
  if(C){
    DUNT.t0 = performance.now(); DUNT.dir = dunRise(s.doc, C.fi, s.fi);
    C.stand.over(null);
    dunTableStep();
  } else tdGfApplySoon();                                      /* the map's own canvas says it is on its way until it is drawn again */
  dunFloorsSoon(DUNT);
}
function dunTableOff(F){ var g = F.stand.group; if(g.parent) g.parent.remove(g); }
/* The change of floor. Up, the new floor comes in from above as the old one is pushed down and goes; down, from below. */
function dunTableStep(){
  if(DUNT.raf) return;
  DUNT.raf = requestAnimationFrame(function(){
    DUNT.raf = 0;
    if(!DUNT.old) return;
    if(performance.now() - DUNT.t0 >= DUN_STAIR_MS){ dunTableOff(DUNT.old); DUNT.old = null; }
    if(T3D.scene) T3D.scene.dirty = true;
    if(DUNT.old) dunTableStep();
  });
}
function dunTableClear(){
  dunFloorsDrop(DUNT);
  dunToksDrop();
}
function dunTableDrop(){
  var P = DUNT.pic;
  dunTableClear();
  DUNT.pic = DUNT.seat = null;
  if(!P) return;
  if(P.mesh.parent) P.mesh.parent.remove(P.mesh);
  P.mesh.geometry.dispose(); P.mesh.material.dispose();
  if(P.rt) P.rt.dispose();
}
window.dunTableDrop = dunTableDrop;

function dunTablePlace(view, r){
  var S = T3D.scene, g = S.seats.get(TD.side || 'a'), pan = tdGfPanOf(view), W = pan ? pan.offsetWidth : 0, H = pan ? pan.offsetHeight : 0, d = dunOn();
  if(!g || !g.group || !W || !H || !d) return;
  if(DUNT.seat !== g.group){                                   /* a seat made again: the page's WebGL was lost, and all that was drawn aside with it */
    DUNT.seat = g.group;
    if(DUNT.pic) DUNT.pic.key = DUNT.pic.last = '';
    Object.keys(DUNT.fl).forEach(function(k){ DUNT.fl[k].stand.again(); });
  }
  var f = tdGfXf(W, H), bx = tdGfBox(tdGfGrid(), W, H), vw = tdGfVw(pan), k = (r.x1 - r.x0) / vw, u = f.z * bx.s * k;
  var x0 = r.x0 + (f.tx + f.z * bx.x) * k, y0 = r.y0 - (f.ty + f.z * bx.y) * k, one = f.z * bx.s;
  var wx = -(f.tx + f.z * bx.x) / one, wy = -(f.ty + f.z * bx.y) / one, ww = vw / one, wh = tdGfVh(pan) / one, sh = T3D.mapShade;
  var t = DUNT.old ? Math.min(1, (performance.now() - DUNT.t0) / DUN_STAIR_MS) : 1, ez = dunEase(t), far = 3.2 * u * DUNT.dir;
  var one1 = function(C, z, dim, order){
    var Q = C.stand, q = Q.group, dx = C.box.x - d.x, dy = C.box.y - d.y, V = Q.U;
    if(q.parent !== g.group) g.group.add(q);
    q.position.set(x0 + dx * u, y0 - dy * u, .0015 + z);
    q.scale.set(u, u, u);
    Q.window(wx - dx, wy - dy, ww, wh);
    Q.tall((DUNM.wh != null ? DUNM.wh : d.wh == null ? 100 : d.wh) / 100);
    Q.dim(dim); Q.order(order);
    V.uShade.value.x = DUNT_SHADE; V.uShade.value.y = sh ? sh.uShadeY.value.x : 0;
    q.updateWorldMatrix(true, false);
    var e = q.worldToLocal(S.camera.position.clone()), v = V.uEye.value;
    v.x = e.x; v.y = -e.y; v.z = e.z;
  };
  /* the one above is drawn after the one under it */
  if(DUNT.old) one1(DUNT.old, -ez * far, 1 - ez, DUNT.dir > 0 ? 0 : .05);
  one1(DUNT.cur, DUNT.old ? (1 - ez) * far : 0, DUNT.old ? ez : 1, DUNT.old && DUNT.dir > 0 ? .05 : 0);
  /* what the map draws over it (its fog, paint and lines) lies on it, walls and all */
  DUNT.cur.stand.over(T3D.mapTex);
  dunToksPlace(view, g.group, {x:x0 + (DUNT.cur.box.x - d.x) * u, y:y0 - (DUNT.cur.box.y - d.y) * u, u:u, dx:d.x - DUNT.cur.box.x, dy:d.y - DUNT.cur.box.y,
    z:DUNT.old ? (1 - ez) * far / u : 0, dim:DUNT.old ? ez : 1, s:bx.s, wx:wx, wy:wy, ww:ww, wh:wh});
}

/* ── Drawn once, shown again ─────────────────────────────────────────────── */
/* The table is drawn again at every refresh, for its own shimmer, and the dungeon on it seldom changes. So once two
   frames running would draw it the same it is drawn aside, and that picture is shown in its place until what it is
   drawn from changes; while that changes with every frame (the map dragged, a floor coming in) it is drawn as it is.
   Told by ConJure as a frame is about to be drawn (beforeBoard, tools/conjure3d): k, the part of its full size the frame
   is drawn at, which the picture is made at too, so it is the same to the point. Its tokens are drawn over it each time. */
var DUN_PIC_LAYER = 5;                                         /* seen by no camera but the picture's own */
var DUN_PIC = 'uniform sampler2D uPic;varying vec2 vU;void main(){ gl_FragColor = texture2D(uPic, vU); }';
function dunTableBoard(R, k, cam){
  var C = DUNT.cur, O = DUNT.old, P = DUNT.pic, on = false;
  if(O){ O.stand.sun(R); O.stand.layer(0); }
  if(C && C.stand.group.parent){
    C.stand.sun(R);
    if(O){ if(P) P.last = ''; }
    else {
      if(!P) P = DUNT.pic = dunPicNew();
      var cv = R.domElement, w = k < 1 ? Math.max(1, Math.round(cv.width * k)) : cv.width, h = k < 1 ? Math.max(1, Math.round(cv.height * k)) : cv.height;
      var key = dunPicKey(C, cam) + '|' + w + '|' + h + '|' + (k < 1);
      if(key !== P.key && key === P.last){ dunPicMake(P, C, R, cam, w, h, k < 1 ? 0 : 4); P.key = key; }
      else if(key === P.key) dunTableReady(R);
      on = key === P.key;
      P.last = key;
    }
    C.stand.layer(on ? DUN_PIC_LAYER : 0);
  }
  if(!P) return;
  P.mesh.visible = on;
  if(on && P.mesh.parent !== C.stand.group.parent) C.stand.group.parent.add(P.mesh);
}
function dunPicNew(){
  var U = {uPic:{value:null}}, q = dunOver(dunThree(), DUN_PIC, 'dungeon-picture', U, {transparent:true, depthTest:true, blending:5, blendSrc:201, blendDst:205, blendEquation:100});
  q.renderOrder = -9.78;
  return {mesh:q, U:U, rt:null, aa:0, key:'', last:''};
}
/* All it is drawn from. */
function dunPicKey(C, cam){
  var U = C.stand.U, r = U.uRect.value, e = U.uEye.value, t = T3D.mapTex, fine = function(n){ return Math.round(n * 1e6); };
  return [C.fi, C.stand.n, U.uOver.value === t && t ? t.version : -1, U.uClip.value].concat(
    [U.uWH.value, U.uDim.value, U.uShade.value.x, U.uShade.value.y, r.x, r.y, r.z, r.w, e.x, e.y, e.z].map(function(n){ return Math.round(n * 1e4); }),
    C.stand.group.matrixWorld.elements.map(fine), cam.projectionMatrix.elements.map(fine), [cam.position.x, cam.position.y, cam.position.z].concat(cam.quaternion.toArray()).map(fine)).join();
}
function dunPicMake(P, C, R, cam, w, h, aa){
  var T = dunThree(), see = cam.layers.mask;
  if(!P.rt || P.rt.width !== w || P.rt.height !== h || P.aa !== aa){
    if(P.rt) P.rt.dispose();
    P.rt = new T.WebGLRenderTarget(w, h, {samples:aa, minFilter:1003, magFilter:1003, generateMipmaps:false, resolveDepthBuffer:false});
    P.aa = aa;
  }
  C.stand.layer(DUN_PIC_LAYER);
  cam.layers.set(DUN_PIC_LAYER);
  try{ dunInto(R, P.rt, function(){ R.render(T3D.scene.scene, cam); }); }
  finally { cam.layers.mask = see; }
  P.U.uPic.value = P.rt.texture;
}
/* A floor made ready is handed to the graphics card while the table is still, a piece a frame, so none of that is left for its staircase. */
function dunTableReady(R){
  Object.keys(DUNT.fl).some(function(k){
    var F = DUNT.fl[k];
    if(F === DUNT.cur || !F.up) return false;
    var u = F.up.shift();
    if(u) R.initTexture(F.stand.U[u].value); else { F.stand.U.uWH.value = DUNT.cur.stand.U.uWH.value; F.stand.sun(R); F.up = null; }
    return true;
  });
}

/* ── The tokens as pieces ────────────────────────────────────────────────── */
/* A token's page keeps its face, its press and its menu (tdGfTokHTML); under it stands a thick round piece at the height
   of the floor it is on, and the page's face is moved to where the piece's top is seen. A point at height h over the
   Field is seen where the point (eye + (p - eye) * eye.z / (eye.z - h)) of the Field is, so the face is moved and grown
   by that much. What a wall hides of it shows through faintly (a mask on the face; the same in the piece's shader). */
var DUN_TOK_TALL = .17;
var DUN_TOK_VERT = 'attribute vec4 aInf;uniform vec4 uAt;uniform float uZ;uniform float uTall;uniform vec3 uEye;uniform float uPlane;varying vec3 vP;varying vec3 vN;varying vec4 vI;'
  + 'void main(){ vI = aInf; vec2 c = uAt.xy + uAt.zw * .5; vec3 p = vec3(c + position.xy * uAt.zw, uZ + position.z * uTall);'
  + ' if(aInf.x > .5) p = vec3(c + position.xy * uAt.zw * 1.34 + vec2(.1, .1), uZ + .01);'
  + ' vP = p; vN = vec3(normal.x, -normal.y, normal.z); mat4 M = projectionMatrix * modelViewMatrix; gl_Position = M * vec4(p.x, -p.y, p.z, 1.);'
  /* as deep as a point over the Field's cards and under the panels', wherever it stands */
  + ' vec3 q = uEye + (p - uEye) * ((uEye.z - uPlane) / max(.001, uEye.z - p.z)); vec4 h = M * vec4(q.x, -q.y, q.z, 1.); gl_Position.z = h.z / h.w * gl_Position.w; }';
var DUN_TOK_FRAG = 'uniform vec3 uCol;uniform vec3 uEye;uniform sampler2D uField;uniform sampler2D uTops;uniform vec2 uBox;uniform vec4 uRect;uniform float uWH;uniform float uDim;varying vec3 vP;varying vec3 vN;varying vec4 vI;'
  + DUN_LIT
  + 'float dunHigh(vec4 f){ return f.g * 4. - 2. + f.r * uWH; }'
  + 'float hid(vec3 p){ vec3 v = uEye - p; v /= v.z; float top = uWH - p.z, s = 0.; if(top < .01) return 0.;'
  + ' for(int i = 1; i <= 14; i++){ float t = top * float(i) / 14.; vec3 r = p + v * t; if(r.x < 0. || r.y < 0. || r.x > uBox.x || r.y > uBox.y) break; s = max(s, smoothstep(.0, .07, max(dunHigh(texture2D(uField, r.xy / uBox)), texture2D(uTops, r.xy / uBox).r * 4. - 2.) - r.z)); } return s; }'
  + 'void main(){ vec2 at = (vP.xy - uRect.xy) / uRect.zw; if(at.x < 0. || at.y < 0. || at.x > 1. || at.y > 1.) discard;'
  + ' vec3 n = normalize(vN + vec3(0., 0., 1e-5)); vec4 c;'
  + ' if(vI.x > .5){ float d = length(vI.zw - .5) * 2.; c = vec4(0., 0., 0., .5 * (1. - smoothstep(.45, 1., d))); }'
  + ' else { float b = smoothstep(.12, .2, vI.y) - smoothstep(.72, .8, vI.y); c = vec4(dunLit(mix(vec3(.36, .3, .16), uCol, b * step(n.z, .5)), n, 1.), 1.); }'
  + ' c.a *= uDim * mix(1., .45, hid(vP)); if(c.a < .004) discard; gl_FragColor = c; \n#include <colorspace_fragment>\n }';
function dunTokGeo(T){
  var a = [], N = 40, i, put = function(x, y, z, nx, ny, nz, k, v, s, t){ a.push(x, y, z, nx, ny, nz, k, v, s, t); };
  /* its shadow, its side, its top's rim */
  [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function(q){ put(q[0] - .5, q[1] - .5, 0, 0, 0, 1, 1, 0, q[0], q[1]); });
  for(i = 0; i < N; i++){
    var p = i / N * Math.PI * 2, q = (i + 1) / N * Math.PI * 2, A = [Math.cos(p) / 2, Math.sin(p) / 2], B = [Math.cos(q) / 2, Math.sin(q) / 2];
    [[A, 0, p], [B, 0, q], [B, 1, q], [A, 0, p], [B, 1, q], [A, 1, p]].forEach(function(v){ put(v[0][0], v[0][1], v[1], Math.cos(v[2]), Math.sin(v[2]), 0, 0, v[1], 0, 0); });
    [[0, 0], A, B].forEach(function(v){ put(v[0], v[1], 1, 0, 0, 1, 0, 1, 0, 0); });
  }
  return dunGeo(T, new Float32Array(a));
}
function dunTokNew(T){
  var V = {uAt:{value:{x:0, y:0, z:1, w:1}}, uZ:{value:0}, uTall:{value:DUN_TOK_TALL}, uEye:null, uPlane:{value:0}, uCol:{value:new T.Color(.5, .5, .5)},
           uField:null, uTops:null, uBox:null, uRect:null, uWH:null, uDim:{value:1}};
  var m = new T.MeshBasicMaterial({transparent:true, toneMapped:false, depthWrite:false, side:2});
  m.onBeforeCompile = function(sh){ m._sh = sh; Object.assign(sh.uniforms, V); sh.vertexShader = DUN_TOK_VERT; sh.fragmentShader = DUN_TOK_FRAG; };
  m.customProgramCacheKey = function(){ return 'dungeon-token'; };
  var q = new T.Mesh(DUNT.geo || (DUNT.geo = dunTokGeo(T)), m);
  q.frustumCulled = false;
  return {mesh:q, U:V, z:null, el:null};
}
function dunToksDrop(){
  Object.keys(DUNT.toks).forEach(function(k){ dunTokGone(DUNT.toks[k]); });
  DUNT.toks = {};
}
function dunTokGone(t){
  if(t.mesh.parent) t.mesh.parent.remove(t.mesh);
  t.mesh.material.dispose();
  if(t.el){ t.el.style.transform = ''; t.el.style.webkitMaskImage = t.el.style.maskImage = ''; t.el._dunM = ''; }
}
function dunToksPlace(view, group, P){
  var T = dunThree(), C = DUNT.cur, S = C.stand.U, g = tdGfGrid(), seen = {}, list = [], moving = false, top = S.uWH.value;
  view.querySelectorAll('.td-gbox > .td-gtok').forEach(function(el){
    var uid = el.getAttribute('data-gtok'), t = DUNT.toks[uid] || (DUNT.toks[uid] = dunTokNew(T)), V = t.U, st = el.style;
    seen[uid] = 1;
    var tr = (st.translate || '').split(' '), held = el.classList.contains('td-gdrag');
    var w = parseFloat(st.width) / 100 * g.c, h = parseFloat(st.height) / 100 * g.r;
    var x = parseFloat(st.left) / 100 * g.c + (parseFloat(tr[0]) || 0) / P.s + P.dx, y = parseFloat(st.top) / 100 * g.r + (parseFloat(tr[1]) || 0) / P.s + P.dy;
    /* the highest floor under it; eased, so one walking up steps climbs them */
    var z = -9, x1 = Math.floor(x + w - .1), y1 = Math.floor(y + h - .1);
    for(var c = Math.floor(x + .1); c <= x1; c++) for(var q = Math.floor(y + .1); q <= y1; q++) z = Math.max(z, dunFloorAt(C.kit, c, q));
    z = (z < -1.9 ? 0 : z) + (held ? .3 : 0);
    if(t.z == null || Math.abs(t.z - z) < .004) t.z = z; else { t.z += (z - t.z) * .3; moving = true; }
    if(t.x != null && !held){
      /* a move is walked, not jumped */
      if(Math.abs(t.x - x) + Math.abs(t.y - y) > 40 || Math.abs(t.x - x) + Math.abs(t.y - y) < .01){ t.x = x; t.y = y; }
      else { t.x += (x - t.x) * .28; t.y += (y - t.y) * .28; moving = true; }
    } else { t.x = x; t.y = y; }
    var a = V.uAt.value; a.x = t.x + w * .03; a.y = t.y + h * .03; a.z = w * .94; a.w = h * .94;
    V.uZ.value = t.z + P.z; V.uDim.value = P.dim * (el.classList.contains('td-ghid') ? .45 : 1);
    V.uEye = S.uEye; V.uField = S.uField; V.uTops = S.uTops; V.uBox = S.uBox; V.uRect = S.uRect; V.uWH = S.uWH;
    if(t.mesh.material._sh) Object.assign(t.mesh.material._sh.uniforms, V);
    V.uPlane.value = .1 / P.u;
    var hex = dunHex(dunTokHex(uid, el));
    V.uCol.value.setRGB(hex[0], hex[1], hex[2]);
    t.mesh.position.set(P.x, P.y, .0015); t.mesh.scale.set(P.u, P.u, P.u);
    if(t.mesh.parent !== group) group.add(t.mesh);
    /* the face, seen on the piece's top */
    var e = S.uEye.value, high = t.z + P.z + DUN_TOK_TALL, k = e.z / Math.max(1, e.z - high), mx = t.x + w / 2, my = t.y + h / 2;
    var tx = (e.x + (mx - e.x) * k - (x + w / 2)) * P.s, ty = (e.y + (my - e.y) * k - (y + h / 2)) * P.s, css = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
    if(st.transform !== css) st.transform = css;
    if(P.dim < .999) st.opacity = String(P.dim); else if(st.opacity) st.opacity = '';
    if(t.el !== el){ t.el = el; el._dunM = ''; }
    dunTokMask(el, C.kit, mx, my, w, h, high, e, top);
    list.push({t:t, y:t.y + h});
  });
  Object.keys(DUNT.toks).forEach(function(k){ if(!seen[k]){ dunTokGone(DUNT.toks[k]); delete DUNT.toks[k]; } });
  list.sort(function(a, b){ return a.y - b.y; }).forEach(function(o, i){ o.t.mesh.renderOrder = -9.69 + Math.min(i, 80) * .001; });
  if(moving) requestAnimationFrame(function(){ if(T3D.scene) T3D.scene.dirty = true; });
}
function dunTokHex(uid, el){
  var v = tdGfFind(uid);
  return v ? tdGfHex(v.t.col, v.seat) : '#888888';
}
/* The part of a token's face a wall stands in front of, as a small picture its page is seen through. */
var DUN_MASK = {can:null, kept:{}, n:0};
function dunTokMask(el, kit, mx, my, w, h, z, e, tall){
  var q = function(v){ return Math.round(v * 5) / 5; };
  var key = [q(mx), q(my), q(w), q(h), q(z), Math.round(e.x - mx), Math.round(e.y - my), Math.round(e.z), q(tall), kit.n || (kit.n = ++DUN_MASK.n)].join();
  if(el._dunM === key) return;
  el._dunM = key;
  var url = DUN_MASK.kept[key];
  if(url === undefined){
    var N = 24, F = kit.field, O = kit.things && kit.things.tops, low = Math.min(1, tall / .6) / 100, n = kit.fieldW / kit.box.w, any = false, im = new ImageData(N, N), up = tall - z;
    for(var j = 0; j < N; j++) for(var i = 0; i < N; i++){
      var x = mx + ((i + .5) / N - .5) * w, y = my + ((j + .5) / N - .5) * h, hid = 0;
      if(up > 0) for(var s = 1; s <= 8; s++){
        var t = up * s / 8, X = x + (e.x - x) / (e.z - z) * t, Y = y + (e.y - y) / (e.z - z) * t;
        if(X < 0 || Y < 0 || X >= kit.box.w || Y >= kit.box.h) break;
        var o = (Math.floor(Y * n) * kit.fieldW + Math.floor(X * n)) * 4;
        if(Math.max(F[o + 1] / 255 * 4 - 2 + F[o] / 255 * tall, O ? O[o / 4] * low : -2) > z + t + .04){ hid = 1; break; }
      }
      if(hid) any = true;
      im.data[(j * N + i) * 4 + 3] = hid ? 125 : 255;
    }
    url = '';
    if(any){
      var c = DUN_MASK.can || (DUN_MASK.can = document.createElement('canvas'));
      c.width = c.height = N;
      c.getContext('2d').putImageData(im, 0, 0);
      url = 'url(' + c.toDataURL() + ')';
    }
    var ks = Object.keys(DUN_MASK.kept);
    if(ks.length > 300) DUN_MASK.kept = {};
    DUN_MASK.kept[key] = url;
  }
  el.style.webkitMaskImage = el.style.maskImage = url;
  if(url) el.style.webkitMaskSize = el.style.maskSize = '100% 100%';
}
