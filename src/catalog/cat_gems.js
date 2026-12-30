/* ---------- THE GLOWING GEMS (session 111) ----------
   The Build page's graphs, drawn as the small mana gems of the Epitaph sleeve (the author: "use the web shaders ... reuse
   the new mana icon styling from the "Epitaph" sleeve"): dark glass with its mana's threads of light drifting inside it,
   the mana's symbol glowing in it, a rim and a window's reflection on it, and its light round it. The shading is that
   sleeve's own (tools/sleeves/more/seers-orb.glsl soBall, soTint; common.glsl nwH, nwN, nwIcon, nwMana, nwSoft), cut
   down and laid over any shape: a bar's slanted parts, a curve's upright ones, a pie's slices.
   A chart is {w, h, gems, over, under}: gems the shapes, under(ctx) what lies behind them, over(ctx, live) the words on
   them. A gem is {kind: 'bar', a, b, y0, y1, dx, k, ...} (its foot from a to b at y1, its top dx further right at y0) or
   {kind: 'pie', x, y, r, cuts, ...}: one ball, each cut the whole ball in its mana with that symbol as large as the ball,
   seen in its own part of the turn and blended into the next (the author, session 112). k is the mana, Violet 0 to Red 6 as
   the sleeve counts them, 7 for colourless. In a light theme the glass is white, its threads the colours, its symbols and
   words black (uLight).
   One WebGL canvas draws every chart, and each is copied to its own page canvas, so the words, the clicks and the sizes
   are the page's as before. Only charts on the screen move, at about 30 pictures a second, and none where the reader asks
   for less motion or the machine is too slow for it; where there is no WebGL they are plain jewels (cjGemPlain). */
var CJ_GEM_K = { Violet: 0, Indigo: 1, Blue: 2, Green: 3, Yellow: 4, Orange: 5, Red: 6 };
/* The sleeve's own mana colours, 0 to 255, and the colourless one. */
var CJ_GEM_RGB = [[209, 79, 184], [107, 79, 214], [64, 156, 224], [64, 173, 107], [242, 209, 59], [237, 138, 41], [227, 69, 46], [176, 184, 204]];
/* The seven symbols as distances to their outlines, 64 dots each, from the sleeves' map (tools/graph_demo/gem_icons.py). */
var CJ_GEM_ICONS = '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';
var CJ_GEM_MARGIN = 12;

var CJ_GEM_VS = [
  'attribute vec2 aP;uniform vec4 uBox;uniform vec2 uRes;varying vec2 vP;',
  'void main(){vP=mix(uBox.xy,uBox.zw,aP);gl_Position=vec4(vP.x/uRes.x*2.-1.,1.-vP.y/uRes.y*2.,0.,1.);}'
].join('\n');
var CJ_GEM_FS = [
  '#ifdef GL_FRAGMENT_PRECISION_HIGH',
  'precision highp float;',
  '#else',
  'precision mediump float;',
  '#endif',
  'varying vec2 vP;uniform vec4 uG,uIc;uniform vec3 uTx;uniform float uDx,uK,uT,uPx,uPie,uGlow,uSeed,uReach,uLight;uniform vec4 uCut;uniform sampler2D uA;',
  '/* the hash and the value noise of the sleeves */',
  'float nwH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
  'float nwN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nwH(i),nwH(i+vec2(1.,0.)),f.x),mix(nwH(i+vec2(0.,1.)),nwH(i+vec2(1.,1.)),f.x),f.y);}',
  '/* Neuro Noise, adapted from Paper Shaders (https://github.com/paper-design/shaders), Copyright 2026 Paper, Apache License 2.0; changed as',
  '   tools/sleeves/more/common.glsl says */',
  'float nqNeuro(vec2 u,float t){vec2 a=vec2(0.),r=vec2(0.);float s=8.;mat2 m=mat2(.5403,.8415,-.8415,.5403);',
  ' for(int j=0;j<15;j++){u=m*u;a=m*a;vec2 l=u*s+float(j)+a-t;a+=sin(l);r+=(.5+.5*cos(l))/s;s*=1.2;}float n=r.x+r.y;return n*n;}',
  'float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}',
  'vec3 soft(vec3 c){float m=max(c.r,max(c.g,c.b));return m>.6?c*(.6+.4*(1.-exp((.6-m)/.55)))/m:c;}',
  'vec3 mana(float k){return k<.5?vec3(.82,.31,.72):k<1.5?vec3(.42,.31,.84):k<2.5?vec3(.25,.61,.88):k<3.5?vec3(.25,.68,.42):k<4.5?vec3(.95,.82,.23):k<5.5?vec3(.93,.54,.16):k<6.5?vec3(.89,.27,.18):vec3(.69,.72,.80);}',
  '/* the colour of a thread: its mana, from deep to pale */',
  'vec3 tint(float h,float w,float k){vec3 m=mana(k);m=max(mix(vec3(lum(m)),m,1.40),0.);return mix(m*(1.+.30*sin(12.566*h)),mix(m,vec3(1.),.55),w*.8);}',
  '/* a symbol: how far inside its drawing a spot is. l runs from -1 to 1 across it, y down */',
  'float icon(vec2 l,float k){vec2 c=clamp(l*32.+32.,.5,63.5);return (texture2D(uA,vec2((c.x+64.*k)/448.,c.y/64.)).r*255.-128.)/127.*.25;}',
  '/* how much of a cut of the pie is seen at an angle, r from its middle. uCut: from and to in turns from the top, and how far its blend',
  '   may reach over each end (0 and 0 for a whole pie). Two cuts side by side always add up to one */',
  'float share(vec2 q,float r){if(uCut.z<=0.)return 1.;float b=4./(6.28318530718*max(r,1.)),hs=min(b,uCut.z),he=min(b,uCut.w),n=uCut.y-uCut.x;',
  ' float a=fract(atan(q.x,-q.y)/6.28318530718-uCut.x+hs+2.);return smoothstep(0.,2.*hs,a)*(1.-smoothstep(n+hs-he,n+hs+he,a));}',
  '/* a white wisp of smoke in small patches, drifting (the author, session 112) */',
  'float wisp(vec2 q){float a=nwN(q*1.7+uT*.06),b=nwN(q.yx*1.7+9.-uT*.05),f=nwN(vec2(q.x*.78,q.y*1.7)+vec2(a,b)*1.9+uT*vec2(.055,.02));',
  ' return pow(1.-abs(2.*f-1.),13.)*smoothstep(.36,.70,nwN(q*.62+3.7-uT*.03));}',
  '/* the round of the glass where an edge is t away, 0 to 1 */',
  'float arch(float t){t=1.-clamp(t,.008,1.);return sqrt(1.-t*t);}',
  'void main(){vec2 p=vP;float k=uK,d,h,U,cut=1.;vec2 g,g0,c0;',
  ' if(uPie<.5){',
  '  /* the shape: its four sides, how far in each is, and the way in from it */',
  '  float H=uG.w-uG.z,ln=sqrt(H*H+uDx*uDx);vec2 sl=vec2(H,uDx)/ln;float x=p.x-(uG.w-p.y)*uDx/H,a=(x-uG.x)*H/ln,b=(uG.y-x)*H/ln,c=p.y-uG.z,e=uG.w-p.y;',
  '  d=min(min(a,b),min(c,e));if(d<0.)d=-length(vec2(min(min(a,b),0.),min(min(c,e),0.)));',
  '  float cr=min(3.,.3*min((uG.y-uG.x)*H/ln,H));{vec2 q=vec2(min(a,b),min(c,e));if(q.x<cr&&q.y<cr)d=cr-length(vec2(cr)-min(q,vec2(cr)));}',
  '  U=min(26.,.5*min((uG.y-uG.x)*H/ln,H));float A=arch(a/U),B=arch(b/U),C=arch(c/U),E=arch(e/U);h=A*B*C*E;',
  '  vec4 s=(1.-clamp(vec4(a,b,c,e)/U,.008,1.))/vec4(A,B,C,E);',
  '  g=sl*s.x*B*C*E-sl*s.y*A*C*E+vec2(0.,1.)*(s.z*A*B*E-s.w*A*B*C);',
  '  g0=g;c0=vec2(uG.x+uG.y+uDx,uG.z+uG.w)*.5;U=26.;',
  ' }else{',
  '  /* the pie: the whole ball in this cut\'s mana, as much of it as the cut shows here */',
  '  vec2 q=p-uG.xy;float r=length(q);U=uG.z;d=U-r;cut=share(q,r);if(cut<=0.)discard;float A=arch(d/U);h=A;g=-q/max(r,.001)*(1.-clamp(d/U,.008,1.))/A;g0=g;c0=uG.xy;',
  ' }',
  ' if(uGlow>.5){',
  '  /* its light on what is round it. A pie\'s parts are added up, so its light keeps out of the ball */',
  '  float o=max(-d,0.),f=smoothstep(uReach,uReach*.25,o);if(uPie>.5)f*=1.-smoothstep(-uPx*.5,uPx*.5,d);vec3 m=tint(0.,.1,k),c=soft(m*(exp(-o*.34)*.80+exp(-o*.13)*.42)*f)*cut;gl_FragColor=vec4(c,clamp(max(c.r,max(c.g,c.b)),0.,1.));return;}',
  ' float cov=smoothstep(-uPx*.5,uPx*.5,d)*cut;if(cov<=0.)discard;',
  ' /* the ball the glass is a part of at this spot: its face (Ns), the eye (V) and the light (L), y up. The rest is the sleeve\'s soBall */',
  ' vec3 Ns=normalize(vec3(-g.x,g.y,1.));float r=length(Ns.xy);if(r>.985)Ns=vec3(Ns.xy*.985/r,.1725);',
  ' vec3 V=vec3(0.,0.,1.),L=normalize(vec3(-.42,.62,.75)),rd=refract(-V,Ns,1./1.22),ro=Ns,H2=normalize(L+V),lt=vec3(1.,.98,.95);',
  ' vec2 P0=vec2(p.x-c0.x,c0.y-p.y)/U;if(uPie<.5)P0=vec2(p.x,-p.y)/U;float bb=dot(ro,rd),ic=0.,nr=0.,dk=0.;vec3 col=tint(0.,0.,k)*(uPie>.5?.30:.10),back=vec3(0.);',
  ' /* the symbol, and the room its number stands in */',
  ' vec4 I=uIc;',
  ' vec2 off=vec2(rd.x,-rd.y)/max(-rd.z,.2)*max(ro.z-.30,0.)*U*.6,iq=I.w>.5?(p+off-I.xy)/I.z:vec2(2.);float it=icon(clamp(iq,-1.,1.),k),id=I.w>.5?it-max(length(iq)-1.,0.):-3.;float ip=uPx/max(I.z,1.);',
  ' if(uTx.z>0.)nr=smoothstep(1.5,.2,length(vec2(max(abs(p.x-uTx.x)-uTx.z+15.,0.)/21.,(p.y-uTx.y)/19.)));',
  ' for(int i=0;i<6;i++){float rr=i==0||i==5?.94:i==1||i==4?.68:.40;',
  '  if(i==3){ic=smoothstep(-max(.030,ip),max(.030,ip),id);vec3 m=tint(0.,0.,k);',
  '   /* half way into the glass: the white wisp, then the symbol, a thin black line round it and a soft black shade round that */',
  '   col+=vec3(.92,.96,1.)*wisp(P0*.9-Ns.xy*.35+uSeed+k*2.3)*.50*(1.-uLight)*(1.-.6*nr);',
  '   float ln=1.4/max(I.z,1.),wd=min((uPie>.5?4.:7.)/max(I.z,1.),.24);dk=I.w*smoothstep(-ln-ip,-ln+ip,id);float sh=I.w*smoothstep(-wd,-ln,id);',
  '   if(uLight>.5){back=col;col=vec3(0.);dk=max(dk,sh*.8);}else{col*=(1.-.80*sh)*(1.-dk);col=mix(col,mix(m,vec3(1.),uPie>.5?.62:.84)*(.98+.30*smoothstep(-.6,.7,-iq.y+iq.x*.3)),ic);col*=1.-.55*nr;}}',
  '  float c=1.-rr*rr,disc=bb*bb-c;if(disc<0.)continue;float sq=sqrt(disc);vec3 s=(ro+rd*(i<3?-bb+sq:-bb-sq))/rr;',
  '  vec2 P=P0*.5+rr*s.xy/(1.+abs(s.z))-Ns.xy*.5;float a=rr*2.4+(i<3?.7:0.);P=mat2(cos(a),sin(a),-sin(a),cos(a))*P+uT*.0075*(rr<.5?vec2(1.,-.6):rr<.8?vec2(-.8,.5):vec2(.5,.7));',
  '  float w=max(min(pow(1.05*nqNeuro(P*(.34+.16*rr)*.95+vec2(1.7,2.9)+k*3.1+uSeed,uT*(.17+.10*(1.-rr))+rr*9.+k*3.1+2.),2.9)*1.1-.10,1.6),0.),fw=(i<3?.45:1.)*smoothstep(0.,.75,sq/rr)*(1.-.86*max(ic,dk*.92))*(1.-.62*nr);',
  '  vec2 S=P*2.;float nz=nwN(S*1.5+rr*9.),hu=(rr>.8?.80:rr>.5?.62:.30)*dot(s,rr>.8?vec3(.80,.52,.30):rr>.5?vec3(-.45,.84,.30):vec3(.35,-.70,.62))+.18*nz+(rr>.8?.52:rr>.5?.10:.93)+uT*.012;',
  '  float pl=clamp((rr>.8?.04:rr>.5?.84:.22)+(nwN(S.yx*1.8+rr*23.)-.5)*.90,0.,1.);vec3 cc=tint(hu,pl,k);',
  '  float mi=nwN(S*2.1+vec2(nwN(S.yx*2.3+rr*4.),nwN(S*2.3+rr*7.+uT*.05))*1.7+rr*13.);col+=cc*smoothstep(.40,.95,mi)*fw*(rr<.5?.05:.15)*.95;',
  '  col*=1.-.45*clamp(w,0.,1.)*fw;col+=(cc*w*(rr<.5?.92:rr<.8?.95:1.12)+mix(cc,lt,.6)*smoothstep(.75,1.45,w)*(rr<.5?.22:.42))*fw;}',
  ' float fr=pow(1.-max(dot(Ns,V),0.),3.);',
  ' /* white glass: what glows in the dark one is the colour in this one. The symbol is black, its line and its shade white */',
  ' if(uLight>.5){vec3 mn=mana(k),pg=mix(mn*mn,mn,.45);float sm=1.-.75*nr,lo=uPie>.5?.06:.20,fa=1.-exp(-max(max(back.r,max(back.g,back.b))-lo,0.)*1.05),fb=1.-exp(-max(max(col.r,max(col.g,col.b))-lo*.7,0.)*1.05);',
  '  vec3 w=mix(vec3(1.),pg,fa*.80*sm);w=mix(w,pg,fb*.80*sm*(1.-dk));w=mix(w,pg*.92,clamp(fr*.85+.55*smoothstep(3.2,.6,d),0.,.92));w=mix(mix(w,vec3(1.),dk),vec3(.035,.03,.04),ic);',
  '  gl_FragColor=vec4(w,1.)*cov;return;}',
  ' col*=1.-.45*fr;col+=tint(0.,.45,k)*.95*fr;',
  ' /* what the glass mirrors: a tall window, and a paler echo of it low on the far side */',
  ' vec3 Nw=normalize(vec3(-g0.x,g0.y,1.)),R=reflect(-V,Nw);vec2 r2=R.xy/(1.+max(R.z,-.5)),lk=L.xy/(1.+L.z),ax=normalize(lk),w2=r2-lk*1.30;w2=vec2(dot(w2,vec2(ax.y,-ax.x)),dot(w2,ax));',
  ' float win=smoothstep(.030,-.020,max(abs(w2.x+w2.y*w2.y*.5)-.20,abs(w2.y)-.10))*(1.-.7*smoothstep(.016,.008,abs(w2.x)));vec2 w3=r2+lk*1.55;float up=smoothstep(-.35,-.05,R.z),ec=exp(-dot(w3,w3)*16.)*up;win*=up;',
  ' col+=lt*(win*.52+ec*.10+pow(max(dot(Nw,H2),0.),320.)*.7);col*=mix(.30,1.,smoothstep(1.,.90,r));',
  ' /* the symbol and its black line last, over the threads and what the glass mirrors: solid, nothing seen through it */',
  ' gl_FragColor=vec4(mix(soft(col*.96)*(1.-dk),mix(tint(0.,0.,k),vec3(1.),uPie>.5?.62:.84),ic),1.)*cov;}'
].join('\n');

/* The one WebGL canvas and its program. null until it is asked for, false where there is none; .ok once the program is
   linked, which the browser does beside the page's own work where it can. */
var _cjGem = null;
function cjGemGl(){
  if(_cjGem !== null) return _cjGem;
  _cjGem = false;
  try{
    var cv = document.createElement('canvas');
    var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if(!gl) return false;
    var sh = function(type, src){ var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    var ext = gl.getExtension('KHR_parallel_shader_compile');
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, CJ_GEM_VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, CJ_GEM_FS));
    gl.linkProgram(pr);
    var G = _cjGem = { cv: cv, gl: gl, pr: pr, ok: false, icons: null };
    var img = new Image();
    img.onload = function(){ G.icons = img; cjGemReady(G); };
    img.src = 'data:image/png;base64,' + CJ_GEM_ICONS;
    /* the browser took the context away: plain jewels until the next drawing asks for a new one */
    cv.addEventListener('webglcontextlost', function(){ if(_cjGem === G){ G.ok = false; _cjGem = null; } });
    var wait = function(){
      if(_cjGem !== G) return;
      if(ext && !gl.getProgramParameter(pr, ext.COMPLETION_STATUS_KHR)){ setTimeout(wait, 40); return; }
      if(!gl.getProgramParameter(pr, gl.LINK_STATUS)){ _cjGem = false; return; }
      G.linked = true; cjGemReady(G);
    };
    setTimeout(wait, 0);
  }catch(_){ _cjGem = false; }
  return _cjGem;
}
function cjGemReady(G){
  if(G.ok || !G.linked || !G.icons) return;
  var gl = G.gl, pr = G.pr;
  gl.useProgram(pr);
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  var at = gl.getAttribLocation(pr, 'aP'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, G.icons);
  [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function(w){ gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
  [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function(f){ gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); });
  G.u = {};
  ['uBox', 'uRes', 'uG', 'uIc', 'uTx', 'uDx', 'uK', 'uT', 'uPx', 'uPie', 'uGlow', 'uSeed', 'uReach', 'uLight', 'uCut', 'uA'].forEach(function(n){ G.u[n] = gl.getUniformLocation(pr, n); });
  gl.uniform1i(G.u.uA, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  G.ok = true;
  _cjGemCharts.forEach(cjGemPaint);
  cjGemGo();
}
/* Two dots a pixel are as fine as they are drawn, however sharp the screen is. */
function cjGemQ(ch){ return Math.min(1, 2 * ch.w / ch.cv.width); }
/* One chart's gems on the shared canvas, at its top left corner: every gem's light first, then the gems over it. */
function cjGemRender(G, ch, t){
  var gl = G.gl, u = G.u, M = CJ_GEM_MARGIN, px = ch.w / (ch.cv.width * cjGemQ(ch));
  var W = Math.round(ch.cv.width * cjGemQ(ch)), H = Math.round(ch.cv.height * cjGemQ(ch));
  if(G.cv.width < W || G.cv.height < H){ G.cv.width = Math.max(G.cv.width, W); G.cv.height = Math.max(G.cv.height, H); }
  gl.viewport(0, G.cv.height - H, W, H);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(u.uRes, ch.w, ch.h); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uT, t); gl.uniform1f(u.uLight, ch.light ? 1 : 0);
  [1, 0].forEach(function(glow){
    gl.uniform1f(u.uGlow, glow);
    ch.gems.forEach(function(g, i){
      var m = glow ? g.reach || M : 1, pie = g.kind === 'pie';
      gl.uniform1f(u.uPie, pie ? 1 : 0);
      gl.uniform1f(u.uSeed, (ch.seed + i * 1.37) % 9);
      gl.uniform1f(u.uReach, g.reach || M);
      gl.uniform3f(u.uTx, g.tx || 0, g.ty || 0, g.tw || 0);
      gl.uniform4f(u.uIc, g.ix || 0, g.iy || 0, g.ir || 1, g.ir ? 1 : 0);
      if(pie){
        gl.uniform4f(u.uG, g.x, g.y, g.r, 0);
        gl.uniform4f(u.uBox, g.x - g.r - m, g.y - g.r - m, g.x + g.r + m, g.y + g.r + m);
        /* its parts add up to one whole ball, so where two meet their colours and symbols are mixed */
        gl.blendFunc(gl.ONE, gl.ONE);
        g.cuts.forEach(function(c, j){
          var b = cjGemBlend(g.cuts, j);
          gl.uniform4f(u.uCut, c.from, c.to, b[0], b[1]); gl.uniform1f(u.uK, c.k);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        return;
      } else {
        gl.uniform4f(u.uCut, 0, 1, 0, 0); gl.uniform1f(u.uK, g.k); gl.uniform1f(u.uDx, g.dx || 0);
        gl.uniform4f(u.uG, g.a, g.b, g.y0, g.y1);
        gl.uniform4f(u.uBox, g.a - m, g.y0 - m, g.b + (g.dx || 0) + m, g.y1 + m);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  });
}
/* How far a cut's blend may reach over its two ends, in turns: under half of the smaller of the two parts that meet there;
   none for a pie of one part. */
function cjGemBlend(cuts, j){
  var n = cuts.length, len = function(i){ var c = cuts[(i + n) % n]; return c.to - c.from; };
  return n < 2 ? [0, 0] : [.45 * Math.min(len(j), len(j - 1)), .45 * Math.min(len(j), len(j + 1))];
}
function cjGemCss(k, m){
  var c = CJ_GEM_RGB[k];
  return 'rgb(' + c.map(function(v){ return Math.round(m < 1 ? v * m : v + (255 - v) * (m - 1)); }).join(',') + ')';
}
/* A plain jewel in the same colours, where the gems cannot be drawn: dark glass (white in a light theme), a lit rim, its
   light round it. */
function cjGemPlain(ctx, g, light){
  var one = function(path, k, x0, y0, x1, y1){
    ctx.save(); path(); ctx.shadowColor = cjGemCss(k, 1); ctx.shadowBlur = 9; ctx.fillStyle = cjGemCss(k, light ? 1 : .3); ctx.fill(); ctx.restore();
    var f = ctx.createLinearGradient(x0, y0, x1, y1);
    (light ? [1.6, 1.95, 1.75] : [.95, .42, .7]).forEach(function(m, i){ f.addColorStop([0, .45, 1][i], cjGemCss(k, m)); });
    ctx.save(); path(); ctx.fillStyle = f; ctx.fill(); ctx.clip(); path(); ctx.strokeStyle = cjGemCss(k, light ? .85 : 1.45); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  };
  if(g.kind === 'pie'){
    /* each part a whole ball with its symbol on it, seen in its own part of the turn and mixed into the next */
    var out = ctx, m = out.getTransform ? out.getTransform().a : 1, S = Math.ceil((g.r + CJ_GEM_MARGIN) * 2 * m);
    g.cuts.forEach(function(c, j){
      var cv = document.createElement('canvas'), b = cjGemBlend(g.cuts, j), n = c.to - c.from, o = g.r + CJ_GEM_MARGIN;
      cv.width = cv.height = S; ctx = cv.getContext('2d');
      ctx.scale(m, m); ctx.translate(o - g.x, o - g.y);
      one(function(){ ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.closePath(); }, c.k, g.x - g.r, g.y - g.r, g.x + g.r, g.y + g.r);
      if(g.icon) g.icon(ctx, c.k);
      if(b[0]){
        ctx.globalCompositeOperation = 'destination-in';
        if(ctx.createConicGradient){
          /* a small part of the turn before the cut, where it begins to show */
          var w = Math.min(.02, b[0]), v = Math.min(.02, b[1]), q = ctx.createConicGradient((c.from - w) * Math.PI * 2 - Math.PI / 2, g.x, g.y);
          [[0, 0], [2 * w, 1], [n + w - v, 1], [n + w + v, 0], [1, 0]].forEach(function(s){ q.addColorStop(Math.min(1, s[0]), 'rgba(0,0,0,' + s[1] + ')'); });
          ctx.fillStyle = q; ctx.fillRect(g.x - o, g.y - o, 2 * o, 2 * o);
        } else {
          ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.arc(g.x, g.y, o * 1.5, c.from * Math.PI * 2 - Math.PI / 2, c.to * Math.PI * 2 - Math.PI / 2); ctx.closePath(); ctx.fill();
        }
      }
      out.save(); out.globalCompositeOperation = 'lighter'; out.drawImage(cv, g.x - o, g.y - o, 2 * o, 2 * o); out.restore();
    });
    return;
  }
  var dx = g.dx || 0;
  one(function(){
    ctx.beginPath(); ctx.moveTo(g.a + dx, g.y0); ctx.lineTo(g.b + dx, g.y0); ctx.lineTo(g.b, g.y1); ctx.lineTo(g.a, g.y1); ctx.closePath();
  }, g.k, 0, g.y0, 0, g.y1);
}
/* The charts that are drawn as gems, by their page canvas; .on while a chart is on the screen. */
var _cjGemCharts = [], _cjGemRaf = 0, _cjGemLast = 0, _cjGemSlow = 0, _cjGemT = 20, _cjGemEye = null;
function cjGemChart(cv, ch){
  var old = _cjGemCharts.filter(function(x){ return x.cv === cv; })[0];
  ch.cv = cv; ch.on = !!(old && old.on);
  ch.seed = String(cv.id).split('').reduce(function(n, c){ return n + c.charCodeAt(0); }, 0) % 7;
  _cjGemCharts = _cjGemCharts.filter(function(x){ return x !== old && x.cv.isConnected; });
  _cjGemCharts.push(ch);
  if(!_cjGemEye && typeof IntersectionObserver !== 'undefined') _cjGemEye = new IntersectionObserver(function(list){
    list.forEach(function(e){ _cjGemCharts.forEach(function(x){ if(x.cv === e.target) x.on = e.isIntersecting; }); });
    cjGemGo();
  });
  if(_cjGemEye && !old) _cjGemEye.observe(cv);
  cjGemGl();
  cjGemPaint(ch);
  cjGemGo();
}
/* A chart with nothing in it: its page canvas is the page's own again. */
function cjGemDrop(cv){
  _cjGemCharts = _cjGemCharts.filter(function(x){ return x.cv !== cv; });
  if(_cjGemEye) _cjGemEye.unobserve(cv);
}
function cjGemPaint(ch){
  var G = _cjGem, ctx = ch.cv.getContext('2d'), live = !!(G && G.ok);
  ch.light = document.body.classList.contains('light');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ch.cv.width, ch.cv.height);
  ctx.save(); ctx.scale(ch.cv.width / ch.w, ch.cv.height / ch.h);
  if(ch.under) ch.under(ctx);
  if(live){
    cjGemRender(G, ch, _cjGemT);
    ctx.drawImage(G.cv, 0, 0, Math.round(ch.cv.width * cjGemQ(ch)), Math.round(ch.cv.height * cjGemQ(ch)), 0, 0, ch.w, ch.h);
  } else ch.gems.forEach(function(g){ cjGemPlain(ctx, g, ch.light); });
  if(ch.over) ch.over(ctx, live, ch.light);
  ctx.restore();
}
/* They move while they can be seen. Six pictures that took too long, one after another, and they stand still for good. */
var CJ_GEM_SLOW = 6;
function cjGemGo(){
  if(_cjGemRaf || _cjGemSlow >= CJ_GEM_SLOW || !(_cjGem && _cjGem.ok) || !_cjGemCharts.some(function(c){ return c.on; })) return;
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  _cjGemLast = 0;
  _cjGemRaf = requestAnimationFrame(cjGemTick);
}
/* The charts that move now. Deck Lists can show dozens (list), so past sixteen only the deck under the pointer moves, and where
   they were too slow together they stand still and the Build page's still move. */
var _cjGemListStill = false;
function cjGemMoving(){
  var on = _cjGemCharts.filter(function(c){ return c.on && c.cv.isConnected; }), many = on.length > 16;
  return on.filter(function(c){ return !c.list || (!_cjGemListStill && (!many || c.cv.closest('.dl-card:hover'))); });
}
function cjGemTick(now){
  _cjGemRaf = 0;
  var on = cjGemMoving();
  if(!on.length || !(_cjGem && _cjGem.ok)) return;
  if(!_cjGemLast || now - _cjGemLast >= 31){
    if(_cjGemLast) _cjGemSlow = now - _cjGemLast > 75 ? _cjGemSlow + 1 : 0;
    if(_cjGemSlow >= CJ_GEM_SLOW){
      if(_cjGemListStill || !on.some(function(c){ return c.list; })) return;
      _cjGemListStill = true; _cjGemSlow = 0; on = cjGemMoving();
    }
    /* the clock goes on with the pictures, not with the time between them, so a slow one or a pause is no jump */
    if(_cjGemLast) _cjGemT += Math.min(now - _cjGemLast, 50) / 1000;
    _cjGemLast = now;
    on.forEach(cjGemPaint);
  }
  _cjGemRaf = requestAnimationFrame(cjGemTick);
}
