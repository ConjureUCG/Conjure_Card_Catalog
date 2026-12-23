/* A dungeon stood up on ConJure's 3D table: the floor that is up, laid on the Field's squares, the tokens on it as pieces, and the change of floor (HANDOFF §103). */

/* cur: the floor shown, {stand, kit, can, key, box, fi, gn}; old: the one it is taking the place of, while it does. A
   floor is made in the worker (its shapes and its drawing), one at a time, and the last asked for wins. */
var DUNT = {cur:null, old:null, busy:false, bad:'', t0:0, dir:0, raf:0, toks:{}, geo:null};
var DUNT_BACK = .8;                                            /* how far its depth is pushed behind the table's own (DUN_VERT) */
var DUNT_SHADE = .3;

/* Every frame the table moves (cat_table3d_rb.js t3dRbMapFrame): `r` the map's place on your seat. */
function dunTableFrame(view, r){
  var on = !!dunOn() && dun3d();
  if(!on){ if(DUNT.cur || DUNT.old) dunTableDrop(); view.classList.remove('td-dun3'); return; }
  var s = dunShown();
  if(s) dunTableWant(s);
  if(DUNT.cur && s && DUNT.cur.gn !== s.gn) dunTableClear();
  view.classList.toggle('td-dun3', !!DUNT.cur);
  if(!DUNT.cur) return;
  dunTablePlace(view, r);
}
function dunTableWant(s){
  var C = DUNT.cur, key = s.bare + '|' + s.fi + '|' + JSON.stringify(s.box);
  if(C && C.key === key && C.gn === s.gn){
    if(C.doors !== s.key){ C.doors = s.key; dunTableDoors(C, s); T3D.scene.dirty = true; }
    return;
  }
  if(DUNT.busy || DUNT.bad === key) return;
  DUNT.busy = true;
  var px = dunPx(s.box), kit = null, why = '';
  dunAsk('build', [s.bare, s.fi, s.box], function(k, err){ kit = k; why = err || ''; });
  dunAsk('paint', ['table', s.bare, s.fi, s.box, px, false], function(p, err){
    DUNT.busy = false;
    if(err || !kit){ DUNT.bad = key; dunAsk('forget', ['table'], function(){}); return; }
    if(T3D.scene && dunThree()) dunTableGot(s, key, kit, p, px);
    if(T3D.scene){ T3D.scene.dirty = true; t3dSoon(); }
  });
}
function dunTableDoors(C, s){
  var open = {}, E = dunEngine();
  s.doc.model.floors[s.fi].doors.forEach(function(q){ if(q.open) open[E.doorKey(q)] = 1; });
  C.stand.doors(E.leaves(s.doc, s.fi, s.box, function(k){ return !!open[k]; }));
}
function dunTableGot(s, key, kit, p, px){
  var C = DUNT.cur, last = DUNT.sheet, other = !last || last.fi !== s.fi || last.gn !== s.gn;
  var can = dunSheet(last && last.can, p, s.box, px, other);
  DUNT.sheet = {can:can, fi:s.fi, gn:s.gn};
  if(C && C.gn === s.gn && C.fi === s.fi){
    C.stand.kit(kit); C.stand.art(can);
  } else {
    var N = {stand:dunStand(kit, can)};
    N.stand.U.uBack.value = DUNT_BACK;
    if(C && C.gn === s.gn){
      if(DUNT.old) DUNT.old.stand.drop();
      DUNT.old = C;
      DUNT.t0 = performance.now(); DUNT.dir = dunRise(s.doc, C.fi, s.fi);
      C.stand.over(null);
      dunTableStep();
    } else if(C) C.stand.drop();
    C = DUNT.cur = N;
  }
  C.kit = kit; C.key = key; C.box = s.box; C.fi = s.fi; C.gn = s.gn; C.doors = s.key;
  dunTableDoors(C, s);
}
/* The change of floor. Up, the new floor comes in from above as the old one is pushed down and goes; down, from below. */
function dunTableStep(){
  if(DUNT.raf) return;
  DUNT.raf = requestAnimationFrame(function(){
    DUNT.raf = 0;
    if(!DUNT.old) return;
    if(performance.now() - DUNT.t0 >= DUN_STAIR_MS){ DUNT.old.stand.drop(); DUNT.old = null; }
    if(T3D.scene) T3D.scene.dirty = true;
    if(DUNT.old) dunTableStep();
  });
}
function dunTableClear(){
  [DUNT.cur, DUNT.old].forEach(function(C){ if(C) C.stand.drop(); });
  DUNT.cur = DUNT.old = null;
  dunToksDrop();
}
function dunTableDrop(){
  dunTableClear();
  DUNT.sheet = null;
  if(DUN.wk || DUN.lib) dunAsk('forget', ['table'], function(){});
}
window.dunTableDrop = dunTableDrop;

function dunTablePlace(view, r){
  var S = T3D.scene, g = S.seats.get(TD.side || 'a'), pan = tdGfPanOf(view), W = pan ? pan.offsetWidth : 0, H = pan ? pan.offsetHeight : 0, d = dunOn();
  if(!g || !g.group || !W || !H || !d) return;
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
var DUN_TOK_FRAG = 'uniform vec3 uCol;uniform vec3 uEye;uniform sampler2D uField;uniform vec2 uBox;uniform vec4 uRect;uniform float uWH;uniform float uDim;varying vec3 vP;varying vec3 vN;varying vec4 vI;'
  + DUN_LIT
  + 'float dunHigh(vec4 f){ return f.g * 4. - 2. + f.r * uWH; }'
  + 'float hid(vec3 p){ vec3 v = uEye - p; v /= v.z; float top = uWH - p.z, s = 0.; if(top < .01) return 0.;'
  + ' for(int i = 1; i <= 14; i++){ float t = top * float(i) / 14.; vec3 r = p + v * t; if(r.x < 0. || r.y < 0. || r.x > uBox.x || r.y > uBox.y) break; s = max(s, smoothstep(.0, .07, dunHigh(texture2D(uField, r.xy / uBox)) - r.z)); } return s; }'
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
           uField:null, uBox:null, uRect:null, uWH:null, uDim:{value:1}};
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
    V.uEye = S.uEye; V.uField = S.uField; V.uBox = S.uBox; V.uRect = S.uRect; V.uWH = S.uWH;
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
    var N = 24, F = kit.field, n = kit.fieldW / kit.box.w, any = false, im = new ImageData(N, N), up = tall - z;
    for(var j = 0; j < N; j++) for(var i = 0; i < N; i++){
      var x = mx + ((i + .5) / N - .5) * w, y = my + ((j + .5) / N - .5) * h, hid = 0;
      if(up > 0) for(var s = 1; s <= 8; s++){
        var t = up * s / 8, X = x + (e.x - x) / (e.z - z) * t, Y = y + (e.y - y) / (e.z - z) * t;
        if(X < 0 || Y < 0 || X >= kit.box.w || Y >= kit.box.h) break;
        var o = (Math.floor(Y * n) * kit.fieldW + Math.floor(X * n)) * 4;
        if(F[o + 1] / 255 * 4 - 2 + F[o] / 255 * tall > z + t + .04){ hid = 1; break; }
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
