/* ---------- THE FRAMES' METAL (session 101) ----------
   The metal parts of a frame lit as real metal, as the sleeves light theirs (the author: only the metal, adapted to the
   frames). The lighting is adapted from ConJure's sleeve shader (CEScL_b9.js): its studio (envL), its key light (L) and
   raMet, over a base of the metal's own colour at .35 as the sleeves build their gold rims. The shape is each part's own:
   a bevel rounded over from its edges, and a fine hammered grain.
   A frame's metal is what its design paints in its gold or steel (FR_METAL: the gradient ids frDecorateCard's layers
   use). Each such layer gets the lit metal as an image over it at its own height (a deco, so the zoom's depth applies),
   masked to the metal that shows: whatever that layer draws over the metal stays as it is, and nothing outside the
   metal changes. One still per look, kept (frMetalCache); the card zoomed on the board is lit live with its tilt.
   The stat icons' metal is lit the same way: the Default set's iron rim, the Struck coin, the Leatherbound set's gold
   and the Leaded glass's came (FR_ORB_METAL), as an image added last in the icon's layer.
   The look's fmetal and ometal ('classic') keep the frames' and the icons' old flat metal (the author). */
var FR_METAL={inlaid:['gold'],arcane:['steel'],sevenfold:['gold','sgold']};   /* sgold: Leatherbound's seme, tiled through a pattern */
var FR_METAL_S=2;            /* a frame's metal is drawn at twice the card's 340 x 476 */
var FR_ORB_METAL={refs:['iron','cgold','gold'],cols:['#2a2c31','#868a92','#e4e7ec']};
var FR_ORB_PAD=6, FR_ORB_S=8;   /* an icon's metal: its 38 x 38 box and 6 around it (the rim reaches past it), at 8 times */
var FR_METAL_CACHE=new Map();  /* key -> {mask, colour, still (a data URL)} */
var FR_METAL_PRE=new Map();    /* a layer's quick fingerprint -> its look's key, so a look met before skips the masks */
var FR_METAL_Q=[], FR_METAL_QON=false;

/* the light, adapted from CEScL_b9.js (envL, L and raMet as written there) */
var FR_METAL_FS=['#version 300 es','precision highp float;','in vec2 uv; out vec4 o;',
  'uniform sampler2D uMask,uBlur,uCol; uniform vec2 uRes,uTilt; uniform float uBevel,uGrain,uLum,uBase;',
  'const vec3 L=normalize(vec3(-.45,.6,.75));',
  'float envL(vec3 R){float e=smoothstep(.5,.95,R.y)*.7;e+=smoothstep(.16,.02,abs(R.x+.42))*smoothstep(-.3,.5,R.y);e+=smoothstep(.08,.0,abs(R.x-.6))*smoothstep(-.6,.2,R.y)*.4;return e;}',
  'vec3 raMet(vec3 c,vec3 n,vec3 v){vec3 r=reflect(-v,n);return c*(envL(r)*.75+.08)+mix(c,vec3(1.),.35)*pow(max(dot(r,L),0.),48.)*1.5;}',
  'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
  'float H(vec2 q){vec4 b=texture(uBlur,q);return b.r*b.a;}',
  'void main(){',
  '  vec4 mk=texture(uMask,uv); float m=mk.r*mk.a; if(m<.004){o=vec4(0.);return;}',
  '  vec2 px=1./uRes; float hx=H(uv+vec2(px.x,0.))-H(uv-vec2(px.x,0.)),hy=H(uv+vec2(0.,px.y))-H(uv-vec2(0.,px.y));',
  '  vec2 gp=floor(uv*uRes),g=vec2(h21(gp)-.5,h21(gp+7.)-.5)*uGrain;',
  '  vec3 n=normalize(vec3(-hx*uBevel+g.x,-hy*uBevel+g.y,1.)),v=normalize(vec3(-uTilt.x,-uTilt.y,1.));',
  '  vec4 f=texture(uCol,uv); vec3 c0=f.a>.01?f.rgb:vec3(.8); float l=dot(c0,vec3(.3,.59,.11));',
  '  vec3 c=clamp(c0*(uLum/max(l,.04)),0.,1.);',
  '  o=vec4((c*uBase+raMet(c,n,v))*m,m);',
  '}'].join('\n');
var FR_METAL_GL=null;
function frMetalGL(){
  if(FR_METAL_GL) return FR_METAL_GL.ok?FR_METAL_GL:null;
  FR_METAL_GL={ok:false};
  try{
    var cv=document.createElement('canvas'), gl=cv.getContext('webgl2',{premultipliedAlpha:true,preserveDrawingBuffer:true});
    if(!gl) return null;
    var sh=function(t,s){ var x=gl.createShader(t); gl.shaderSource(x,s); gl.compileShader(x); if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    var pr=gl.createProgram();
    gl.attachShader(pr,sh(gl.VERTEX_SHADER,'#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }'));
    gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FR_METAL_FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    var lp=gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
    var tx=[0,1,2].map(function(i){ var t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t);
      [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(function(k){ gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR); });
      [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(function(k){ gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE); }); return t; });
    ['uMask','uBlur','uCol'].forEach(function(u,i){ gl.uniform1i(gl.getUniformLocation(pr,u),i); });
    var U={}; ['uRes','uTilt','uBevel','uGrain','uLum','uBase'].forEach(function(u){ U[u]=gl.getUniformLocation(pr,u); });
    cv.addEventListener('webglcontextlost',function(e){ e.preventDefault(); FR_METAL_GL.ok=false; },false);
    FR_METAL_GL={ok:true,cv:cv,gl:gl,tx:tx,U:U};
  }catch(e){ FR_METAL_GL={ok:false}; }
  return FR_METAL_GL.ok?FR_METAL_GL:null;
}
/* the lit metal of a look into the canvas out, from the side (tx, ty: the view, -1..1 scaled as the tilt reads it) */
function frMetalDraw(L,out,tx,ty,sc){
  var G=frMetalGL(); if(!G) return false;
  sc=sc||1;   /* the size drawn at: a still is drawn whole, the live metal of a zoomed card at half (it moves) */
  var gl=G.gl, W=Math.round(L.mask.width*sc), H=Math.round(L.mask.height*sc);
  if(G.cv.width!==W||G.cv.height!==H){ G.cv.width=W; G.cv.height=H; }
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  /* a look's pictures go up to the GPU once, and stay (a zoomed card's layers are drawn frame after frame) */
  if(!L.tex||L.texGl!==gl){
    L.texGl=gl;
    L.tex=[L.mask,L.blur,L.colour].map(function(src,i){ var t=gl.createTexture(); gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t);
      [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(function(k){ gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR); });
      [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(function(k){ gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE); });
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src); return t; });
  }
  L.tex.forEach(function(t,i){ gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,t); });
  gl.uniform2f(G.U.uRes,L.mask.width,L.mask.height); gl.uniform2f(G.U.uTilt,tx||0,ty||0);
  gl.uniform1f(G.U.uBevel,L.bevel); gl.uniform1f(G.U.uGrain,.03); gl.uniform1f(G.U.uLum,.85); gl.uniform1f(G.U.uBase,.35);
  gl.viewport(0,0,W,H); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(out.width!==W||out.height!==H){ out.width=W; out.height=H; }
  var x=out.getContext('2d'); x.clearRect(0,0,W,H); x.drawImage(G.cv,0,0);
  return true;
}
/* a shape's paint as drawn: its own, else inherited from the groups it sits in (a shape with none anywhere is filled black) */
function frMetalEff(el,svg,attr){
  for(var e=el;e&&e!==svg&&e.nodeType===1;e=e.parentNode){ var v=e.getAttribute(attr); if(v) return v; }
  return attr==='fill'?'#000':'none';
}
/* what the frame hides (a full-art face's .fr, the Outline off's .ln) is hidden by class: those are read once a layer */
function frMetalHidden(svg){
  return [].filter.call(svg.querySelectorAll('[class]'),function(e){ return getComputedStyle(e).display==='none'; });
}
function frMetalShown(el,hid){ for(var i=0;i<hid.length;i++) if(hid[i]===el||hid[i].contains(el)) return false; return true; }
var FR_METAL_SHAPES='path,circle,rect,ellipse,polygon,polyline,line,use';
/* one layer's metal as two pictures to draw: the mask (white where the metal shows, the layer's later shapes cutting it)
   and its colours (the metal alone, as painted). refs: the metal's gradient ids; defs: every definition the card's
   layers hold (a gradient may sit in another layer, frDedupe). Null when the layer has no metal showing. */
function frMetalSvgs(svg,refs,defs,maskDefs,dim){
  dim=dim||{w:FR_W*FR_METAL_S,h:FR_H*FR_METAL_S};
  var src=[].slice.call(svg.querySelectorAll(FR_METAL_SHAPES));
  var cols=dim.cols||[], pats=dim.pats||[];
  var isPat=function(v){ return pats.some(function(r){ return String(v).indexOf('url(#'+r+')')>=0; }); };
  var isM=function(v){ return refs.some(function(r){ return v.indexOf('url(#'+r+')')>=0; })||cols.indexOf(String(v).toLowerCase())>=0; };
  var hid=frMetalHidden(svg);
  var eff=src.map(function(e){ return {s:frMetalEff(e,svg,'stroke'),f:frMetalEff(e,svg,'fill'),on:frMetalShown(e,hid)}; });
  var paint=eff.map(function(p){ var ms=isM(p.s),mf=isM(p.f); return p.on&&(ms||mf)?{s:ms,f:mf}:null; });
  var first=paint.findIndex(Boolean); if(first<0) return null;
  var mk=function(colour){
    var c=svg.cloneNode(true), els=[].slice.call(c.querySelectorAll(FR_METAL_SHAPES));
    c.querySelectorAll('g').forEach(function(g){ ['filter','opacity','class','stroke','fill','stroke-opacity','fill-opacity'].forEach(function(k){ g.removeAttribute(k); }); });
    els.forEach(function(e,i){
      var p=paint[i], q=eff[i];
      ['filter','opacity','class'].forEach(function(k){ e.removeAttribute(k); });
      if(p){
        /* a shape painted with a pattern of metal tiles (Leatherbound's seme on its leather) keeps the pattern: in the
           mask its tiles are white and the rest of it nothing, so only the tiles are metal, not the shape */
        var wf=function(v){ return isPat(v)?v:'#fff'; };
        if(colour){ e.setAttribute('stroke',p.s?q.s:'none'); e.setAttribute('fill',p.f?q.f:'none'); }
        else { e.setAttribute('stroke',p.s?wf(q.s):'none'); e.setAttribute('fill',p.f?wf(q.f):'none'); e.removeAttribute('stroke-opacity'); e.removeAttribute('fill-opacity'); }
      }
      else if(colour||i<first||!q.on){ e.setAttribute('display','none'); }
      else {   /* drawn over the metal: it cuts the mask where it covers */
        e.setAttribute('stroke',q.s!=='none'?'#000':'none'); e.setAttribute('fill',q.f!=='none'?'#000':'none');
      }
    });
    if(defs||maskDefs){ var d=document.createElementNS('http://www.w3.org/2000/svg','defs'); d.innerHTML=colour?defs:maskDefs; c.insertBefore(d,c.firstChild); }
    if(dim.vb) c.setAttribute('viewBox',dim.vb);
    c.querySelectorAll('text,image').forEach(function(t){ t.parentNode.removeChild(t); });
    c.setAttribute('xmlns','http://www.w3.org/2000/svg'); c.removeAttribute('style'); c.removeAttribute('class');
    c.setAttribute('width',dim.w); c.setAttribute('height',dim.h);
    return new XMLSerializer().serializeToString(c);
  };
  return {mask:mk(false),colour:mk(true),w:dim.w,h:dim.h};
}
function frMetalHash(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(36)+'.'+s.length.toString(36); }
function frMetalPic(svgText){
  return new Promise(function(ok,no){ var im=new Image(); im.onload=function(){ ok(im); }; im.onerror=no;
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgText); });
}
function frMetalCanvas(im,w,h,blur){
  var c=document.createElement('canvas'); c.width=w; c.height=h;
  var x=c.getContext('2d'); if(blur) x.filter='blur('+blur+'px)'; x.drawImage(im,0,0,c.width,c.height); return c;
}
/* A look keeps its still and the two svgs it was drawn from, nothing more. Its three pictures (mask, blur, colours) and
   their textures are a look's weight (about 18 MB at twice the card), and Browse alone meets some eighty looks a frame:
   kept, they took the tab past 3 GB. They are drawn for the still and let go; the zoomed card draws them again (frMetalPics)
   and keeps the last few (FR_METAL_LIVE). The stills are kept for the last FR_METAL_MAX looks met. */
var FR_METAL_MAX=400, FR_METAL_LIVE=[], FR_METAL_LIVE_MAX=8;
function frMetalPics(L){
  if(L.pics) return L.pics;
  var s=L.src;
  L.pics=Promise.all([frMetalPic(s.mask),frMetalPic(s.colour)]).then(function(p){
    var bs=s.blurScale||FR_METAL_S;
    L.mask=frMetalCanvas(p[0],s.w,s.h); L.blur=frMetalCanvas(p[0],s.w,s.h,1.4*bs/3); L.colour=frMetalCanvas(p[1],s.w,s.h);
    return L;
  });
  L.pics.catch(function(){ L.pics=null; });
  return L.pics;
}
function frMetalFree(L){
  var G=FR_METAL_GL;
  if(L.tex&&G&&G.ok&&L.texGl===G.gl) L.tex.forEach(function(t){ G.gl.deleteTexture(t); });
  L.tex=null; L.texGl=null; L.pics=null;
  ['mask','blur','colour'].forEach(function(n){ if(L[n]){ L[n].width=L[n].height=0; L[n]=null; } });
  var i=FR_METAL_LIVE.indexOf(L); if(i>=0) FR_METAL_LIVE.splice(i,1);
}
/* a look: drawn once, lit at rest once, its still kept */
function frMetalLook(k,s){
  var L=FR_METAL_CACHE.get(k); if(L) return L.ready;
  L={src:s,bevel:10}; FR_METAL_CACHE.set(k,L);
  /* the oldest looks over the limit go (a face showing one keeps its picture; it is drawn again if met again) */
  if(FR_METAL_CACHE.size>FR_METAL_MAX){
    var drop=FR_METAL_CACHE.size-FR_METAL_MAX;
    FR_METAL_CACHE.forEach(function(o,ok){ if(drop>0&&o.still){ frMetalFree(o); FR_METAL_CACHE.delete(ok); drop--; } });
  }
  L.ready=frMetalPics(L).then(function(){
    var out=document.createElement('canvas');
    if(!frMetalDraw(L,out,0,0)) throw new Error('no WebGL');
    L.still=out.toDataURL('image/webp',.92);
    out.width=out.height=0;
    if(FR_METAL_LIVE.indexOf(L)<0) frMetalFree(L);
    return L;
  });
  L.ready.catch(function(){ FR_METAL_CACHE.delete(k); frMetalFree(L); });
  return L.ready;
}
/* frDecorateCard's last step: each of the card's layers with metal showing gets its lit metal, an image drawn last in that
   layer (no layer of its own: a tilting card's layers are drawn again every frame, and five more full-card layers made
   them slow). The images go in at once; their pictures follow, the work done in short turns after the face is shown */
function frMetalDecorate(card,key,uid){
  [].forEach.call(card.querySelectorAll(':scope > svg.deco > image.fr-metal'),function(k){ k.parentNode.removeChild(k); });
  frMetalOrbs(card);
  var refs=FR_METAL[key]; if(!refs||FR_LOOK.fmetal==='classic'||!frMetalGL()) return;
  var decos=frChildren(card,'deco').filter(function(k){ return k.tagName.toLowerCase()==='svg'; });
  var ids=refs.map(function(r){ return uid+r; }), state=(card.classList.contains('fr-fa')?'fa':'')+(frOutlineOff()?'eo':'');
  var hits=decos.filter(function(svg){ return ids.some(function(id){ return svg.innerHTML.indexOf('url(#'+id+')')>=0; }); });
  if(!hits.length) return;
  var job={card:card,decos:decos,ids:ids,layers:hits.map(function(svg){
    var img=document.createElementNS('http://www.w3.org/2000/svg','image');
    img.setAttribute('class','fr-metal'); img.setAttribute('preserveAspectRatio','none'); img.setAttribute('pointer-events','none');
    img.setAttribute('x',0); img.setAttribute('y',0); img.setAttribute('width',FR_W); img.setAttribute('height',FR_H);
    svg.appendChild(img);
    return {svg:svg,img:img,pre:key+'|'+state+'|'+frMetalHash(svg.innerHTML.replace(/f[do][0-9a-z]+/g,'#'))};
  })};
  /* a look met before: its picture at once */
  job.layers=job.layers.filter(function(l){
    var k=FR_METAL_PRE.get(l.pre), L=k&&FR_METAL_CACHE.get(k);
    if(!L||!L.still) return true;
    l.img.setAttribute('data-fr-metal',k); l.img.setAttribute('href',L.still); return false;
  });
  if(job.layers.length){ FR_METAL_Q.push(job); frMetalRun(); }
}
function frMetalRun(){
  if(FR_METAL_QON) return; FR_METAL_QON=true;
  var step=function(){
    var t0=performance.now();
    while(FR_METAL_Q.length&&performance.now()-t0<12){
      var job=FR_METAL_Q[0];
      if(!job.card.isConnected||!job.layers.length){ FR_METAL_Q.shift(); continue; }
      if(job.defs==null) job.defs=frMetalDefs(job.decos,job.ids);
      var l=job.layers.shift();
      if(!l.img.isConnected) continue;
      var sv=frMetalSvgs(l.svg,job.ids,job.defs.defs,job.defs.mask,{w:FR_W*FR_METAL_S,h:FR_H*FR_METAL_S,pats:job.defs.pats}); if(!sv){ l.img.parentNode.removeChild(l.img); continue; }
      var k=frMetalHash((sv.mask+'|'+sv.colour).replace(/f[do][0-9a-z]+/g,'#'));
      FR_METAL_PRE.set(l.pre,k); l.img.setAttribute('data-fr-metal',k);
      (function(img){ frMetalLook(k,sv).then(function(L){ if(img.isConnected) img.setAttribute('href',L.still); }).catch(function(){ if(img.parentNode) img.parentNode.removeChild(img); }); })(l.img);
    }
    if(FR_METAL_Q.length) setTimeout(step,16); else FR_METAL_QON=false;
  };
  setTimeout(step,0);
}
/* every definition the card's layers hold, and the same for the mask: a pattern whose tiles are drawn in the metal is metal
   too (Leatherbound's seme), its tiles white in the mask, their outlines left out. ids grows by those patterns. */
function frMetalDefs(decos,ids){
  var pats=[];
  var defs=decos.map(function(k){ return [].map.call(k.querySelectorAll('defs'),function(d){ return d.innerHTML; }).join(''); }).join('');
  var box=document.createElementNS('http://www.w3.org/2000/svg','svg'); box.innerHTML=defs;
  [].forEach.call(box.querySelectorAll('pattern'),function(pt){
    if(!ids.some(function(id){ return pt.innerHTML.indexOf('url(#'+id+')')>=0; })) return;
    ids.push(pt.id); pats.push(pt.id);
    [].forEach.call(pt.querySelectorAll('*'),function(e){
      ['fill','stroke'].forEach(function(a){ var v=e.getAttribute(a); if(!v) return;
        e.setAttribute(a,ids.some(function(id){ return v.indexOf('url(#'+id+')')>=0; })?'#fff':'none'); });
    });
  });
  return {defs:defs,mask:box.innerHTML,pats:pats};
}
/* the stat icons' metal in root (a face, or the Templates page's icon rows): each icon layer with metal showing gets its
   lit metal as an image drawn last in that layer, in the layer's own box (so it takes the zoom's depth as the layer does) */
function frMetalOrbs(root){
  if(!root) return;
  [].forEach.call(root.querySelectorAll('.m-orb-slot svg image.fr-metal'),function(i){ i.parentNode.removeChild(i); });
  if(FR_LOOK.ometal==='classic'||!frMetalGL()) return;
  var P=FR_ORB_PAD, n=38+2*P, dim={w:n*FR_ORB_S,h:n*FR_ORB_S,vb:(-P)+' '+(-P)+' '+n+' '+n,cols:FR_ORB_METAL.cols};
  [].forEach.call(root.querySelectorAll('.m-orb-slot > svg'),function(svg){
    if(FR_METAL_PRE.get('orb|'+frMetalHash(svg.innerHTML.replace(/f[do][0-9a-z]+/g,'#')))==='') return;
    var ids=[].map.call(svg.querySelectorAll('[id]'),function(e){ return e.id; })
      .filter(function(id){ return FR_ORB_METAL.refs.some(function(r){ return id.slice(-r.length)===r; }); });
    var pre='orb|'+frMetalHash(svg.innerHTML.replace(/f[do][0-9a-z]+/g,'#')), k=FR_METAL_PRE.get(pre), L0=k&&FR_METAL_CACHE.get(k), s=null;
    if(!L0||!L0.still){
      s=frMetalSvgs(svg,ids,'','',dim); if(!s){ FR_METAL_PRE.set(pre,''); return; }
      s.blurScale=FR_ORB_S*.75;
      k=frMetalHash((s.mask+'|'+s.colour).replace(/f[do][0-9a-z]+/g,'#')); FR_METAL_PRE.set(pre,k);
    }
    var im=document.createElementNS('http://www.w3.org/2000/svg','image');
    im.setAttribute('class','fr-metal'); im.setAttribute('data-fr-metal',k); im.setAttribute('preserveAspectRatio','none');
    ['x','y'].forEach(function(a){ im.setAttribute(a,-P); }); im.setAttribute('width',n); im.setAttribute('height',n);
    im.setAttribute('pointer-events','none');
    svg.appendChild(im);
    if(L0&&L0.still){ im.setAttribute('href',L0.still); return; }
    frMetalLook(k,s).then(function(L){ if(im.isConnected) im.setAttribute('href',L.still); }).catch(function(){ if(im.parentNode) im.parentNode.removeChild(im); });
  });
}
window.frMetalOrbs=frMetalOrbs;
/* the zoomed card: its metal lit live with the tilt (nx, ny: -1..1, the board's 18 degree tilt), or back to rest (null).
   Drawn at most once a frame, at half size, and only when the tilt has moved; the icons keep their stills. */
var FR_METAL_TILT={face:null,nx:0,ny:0,due:false,lx:null,ly:null};
window.frMetalTilt=function(face,nx,ny){
  if(!face) return;
  var T=FR_METAL_TILT;
  if(nx==null){
    T.face=null; T.lx=T.ly=null;
    face.querySelectorAll('svg.deco > image.fr-metal').forEach(function(img){ var cv=img._frLive; if(cv&&cv.parentNode) cv.parentNode.removeChild(cv); img._frLive=null; img.removeAttribute('visibility'); });
    return;
  }
  if(T.face!==face){ T.lx=T.ly=null; }
  T.face=face; T.nx=nx; T.ny=ny;
  frMetalTiltDue();
};
function frMetalTiltDue(){
  var T=FR_METAL_TILT;
  if(T.due) return;
  T.due=true;
  requestAnimationFrame(function(){
    T.due=false;
    var f=T.face; if(!f||!f.isConnected) return;
    if(T.lx!=null&&Math.abs(T.nx-T.lx)<0.01&&Math.abs(T.ny-T.ly)<0.01) return;
    T.lx=T.nx; T.ly=T.ny;
    var a=18*Math.PI/180, tx=Math.sin(T.nx*a), ty=-Math.sin(T.ny*a);
    f.querySelectorAll('svg.deco > image.fr-metal').forEach(function(img){
      var L=FR_METAL_CACHE.get(img.getAttribute('data-fr-metal'));
      if(!L||!L.still) return;
      /* a look's pictures were let go once its still was made: drawn again for the zoom, then lit from the next frame */
      if(!L.mask){
        frMetalPics(L).then(function(){
          if(FR_METAL_LIVE.indexOf(L)<0) FR_METAL_LIVE.push(L);
          while(FR_METAL_LIVE.length>FR_METAL_LIVE_MAX) frMetalFree(FR_METAL_LIVE[0]);
          if(T.face===f){ T.lx=T.ly=null; frMetalTiltDue(); }
        }).catch(function(){});
        return;
      }
      var cv=img._frLive, svg=img.parentNode;
      if(!cv){ cv=document.createElement('canvas'); cv.className='deco fr-metal-live'; cv.setAttribute('aria-hidden','true');
        cv.style.zIndex=svg.style.zIndex; cv.style.setProperty('--fz',svg.style.getPropertyValue('--fz')||'1');
        svg.parentNode.insertBefore(cv,svg.nextSibling); img._frLive=cv; }
      if(frMetalDraw(L,cv,tx,ty,0.5)) img.setAttribute('visibility','hidden');
    });
  });
}
