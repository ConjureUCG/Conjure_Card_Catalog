/*! Holo Effects: the holofoils of "Pokémon Cards Holographic effect in CSS" by Simon Goellner (@simeydotme),
   https://github.com/simeydotme/pokemon-cards-css, on a card's Highlights slots. The effects are src/holo_foil.css; this file puts
   them on a face and moves them. Where the light goes for a pointer, and the spring it follows with, are that project's
   src/lib/components/Card.svelte, rewritten without Svelte: Copyright (C) 2022 Simon Goellner, changed by Conjure UCG LLC in
   December 2026, under the GNU General Public License, version 3 or later (https://www.gnu.org/licenses/gpl-3.0.html). */
/* (session 109) One card at a time (the author): a face carries only what its effects are (data-foil, foilAttr in ed2_core.js), and nothing of
   them is drawn. The layers go on the one card being looked at and come off when it stops being that card: the Alt zoom, else a card
   link's preview, else the open card window, else the card under the pointer, else the editor's preview (pick). Prints, exports and
   every other card never have any. */
var CJ_FOIL=(function(){
  var FX={lines:'Lines',reverse:'Reverse Foil',nebular:'Nebular',splash:'Splash',radiant:'Radiant',sunpillar:'Sunpillar',
          etched:'Etched',pearl:'Pearl',glitter:'Glitter'};
  var SLOTS=['image','bg','pin','border'], W=340, H=476;
  var GLYPHS=['red','orange','yellow','green','blue','indigo','violet'];
  var on=null;      /* the card wearing its effects: {card, key, layers, box} */
  var raf=0, due=0, snap=0, last=0;
  /* the original's springs: how fast the light follows the pointer, and how slowly it settles back when the pointer leaves */
  var FOLLOW=[.066,.25], SETTLE=[.01,.06], K=FOLLOW;
  var S={x:50,y:50,o:0,bx:50,by:50}, P={x:50,y:50,o:0,bx:50,by:50}, T={x:50,y:50,o:1,bx:50,by:50};
  function clamp(v,a,b){ return Math.min(Math.max(v,a),b); }
  function span(v,a,b){ return a+(b-a)*v/100; }

  /* ---- what a face says it wears: "image:lines:0.58,bg:reverse:1" */
  function read(card){
    var out=[], seen={};
    String(card.getAttribute('data-foil')||'').split(',').forEach(function(s){
      var p=s.split(':'), a=parseFloat(p[2]);
      if(SLOTS.indexOf(p[0])<0||seen[p[0]]||!Object.prototype.hasOwnProperty.call(FX,p[1])||!(a>0)) return;
      seen[p[0]]=1; out.push({slot:p[0],fx:p[1],a:Math.min(1,a)});
    });
    return out;
  }

  /* ---- the shapes, in the card's own 340 x 476 */
  function place(el,card){
    var x=0,y=0,n=el;
    while(n&&n!==card){
      x+=n.offsetLeft; y+=n.offsetTop;
      var tf=getComputedStyle(n).transform;
      if(tf&&tf!=='none'){ try{ var m=new DOMMatrix(tf); x+=m.m41; y+=m.m42; }catch(_){} }
      n=n.offsetParent;
      if(n&&n!==card){ x+=n.clientLeft; y+=n.clientTop; }
    }
    return [x,y,el.offsetWidth,el.offsetHeight];
  }
  function rr(x,y,w,h,r){
    r=Math.max(0,Math.min(r,w/2,h/2)); var f=function(v){ return +v.toFixed(2); }, a='A '+f(r)+' '+f(r)+' 0 0 1 ';
    return 'M '+f(x+r)+' '+f(y)+' H '+f(x+w-r)+' '+a+f(x+w)+' '+f(y+r)+' V '+f(y+h-r)+' '+a+f(x+w-r)+' '+f(y+h)
      +' H '+f(x+r)+' '+a+f(x)+' '+f(y+h-r)+' V '+f(y+r)+' '+a+f(x+r)+' '+f(y)+' Z';
  }
  function cut(d){ return d?'path(evenodd,"'+d+'")':'none'; }
  /* a box's 4px frame: the box less its inside */
  function ring(b){ return rr(b[0],b[1],b[2],b[3],7)+' '+rr(b[0]+4,b[1]+4,b[2]-8,b[3]-8,3); }
  function poly(cp,b){
    var m=/^polygon\((.*)\)$/.exec(String(cp||'').trim()); if(!m) return '';
    return 'M '+m[1].replace(/^\s*(nonzero|evenodd)\s*,\s*/,'').split(/\s*,\s*/).map(function(p){
      var ab=p.trim().split(/\s+/), v=function(t,size){ return t.slice(-1)==='%'?parseFloat(t)/100*size:(parseFloat(t)||0); };
      return (b[0]+v(ab[0],b[2])).toFixed(2)+' '+(b[1]+v(ab[1],b[3])).toFixed(2);
    }).join(' L ')+' Z';
  }
  function pins(card){
    var q=function(s){ return card.querySelector(s); }, d=[], out=[];
    /* the name and type boxes in one window (.hx-win), the rules in another: the picture between them has none of the effect, and as one
       layer it was drawn as well, three fifths of it for nothing (session 112) */
    var shut=function(els){
      if(!d.length) return;
      var b=els.map(function(el){ return place(el,card); }), l=function(i){ return Math.min.apply(0,b.map(function(p){ return p[i]; })); }, r=function(i){ return Math.max.apply(0,b.map(function(p){ return p[i]+p[i+2]; })); };
      var x=Math.floor(l(0))-2, y=Math.floor(l(1))-2; out.push({host:card,b:[x,y,Math.ceil(r(0))+2-x,Math.ceil(r(1))+2-y],clip:cut(d.join(' '))}); d=[];
    };
    var name=q('.m-nameline'), type=q('.m-typeline'), rules=q('.m-rules');
    if(name&&name.offsetWidth) d.push(ring(place(name,card)));
    if(type&&type.offsetWidth){
      var tb=place(type,card), a=poly(getComputedStyle(type,'::before').clipPath,tb), b=poly(getComputedStyle(type,'::after').clipPath,tb);
      if(a) d.push(a+(b?' '+b:''));
    }
    shut([name,type].filter(function(el){ return el&&el.offsetWidth; }));
    if(rules&&rules.offsetWidth){
      var r=place(rules,card), hole=[r[0]+4,r[1]+4,r[2]-8,r[3]-8];
      d.push(ring(r));
      /* sections in frames of their own cut the box's frame, as its rim is cut (frPlaceRims): out of the ring once, and out of
         the hole twice over, so with evenodd the hole stays a hole */
      if(rules.classList.contains('has-ident')) rules.querySelectorAll('.m-rsec.ident').forEach(function(s){
        var p=place(s,card), x=Math.max(p[0],hole[0]), y=Math.max(p[1],hole[1]),
            x2=Math.min(p[0]+p[2],hole[0]+hole[2]), y2=Math.min(p[1]+p[3],hole[1]+hole[3]);
        var clip=[Math.max(p[0],r[0]),Math.max(p[1],r[1])], c2=[Math.min(p[0]+p[2],r[0]+r[2]),Math.min(p[1]+p[3],r[1]+r[3])];
        d.push(rr(clip[0],clip[1],c2[0]-clip[0],c2[1]-clip[1],0)+(x2>x&&y2>y?' '+rr(x,y,x2-x,y2-y,0):''));
      });
      shut([rules]);
    }
    return out;
  }
  /* the art's outline, as the frame draws it (session 110): layers of their own, under the type line and the stats that cross it */
  function artRing(card){
    var a=card.querySelector('.m-art'), l=window.edArtLine&&edArtLine(card); if(!a||!a.offsetWidth||!l) return null;
    var b=place(a,card), o=l[0], i=l[1]-l[0];
    return {host:card,cls:'hx-on-art',clip:cut(rr(b[0]-o,b[1]-o,b[2]+2*o,b[3]+2*o,6+o)+' '+rr(b[0]+i,b[1]+i,b[2]-2*i,b[3]-2*i,6-i))};
  }
  /* the numerals of the stat icons as a hole in the effect: each with its outline, and a soft edge past it in which the icon's own
     colour comes back, so the number and what it is read against are as without an effect. A canvas the size of the box b (card pixels,
     HK dots to each), clear where the numerals are and solid elsewhere, or null with none. A canvas has the page's own fonts; a
     letter's place is read from the face, so any set's numerals fit. */
  var HOLE=[[8.8,.2],[7.4,.34],[5.8,.5],[4.2,1]], HK=4;
  function numHole(col,card,b){
    var k=HK, c=document.createElement('canvas'), x=c.getContext('2d'), any=false;
    c.width=Math.round(b[2]*k); c.height=Math.round(b[3]*k);
    x.scale(k,k); x.translate(-b[0],-b[1]); x.fillRect(b[0],b[1],b[2],b[3]);
    x.globalCompositeOperation='destination-out'; x.lineJoin='round'; x.textBaseline='alphabetic';
    col.querySelectorAll('.m-orb-slot').forEach(function(s){
      var p=place(s,card), t=[].slice.call(s.querySelectorAll('svg.o-num text')).pop(), im=s.querySelector('.m-orb-img span'), el=t||im;
      var txt=el?el.textContent:''; if(!txt.trim()) return;
      var cs=getComputedStyle(el), m, r;
      if(t){ r=t.getBBox(); var z=p[2]/38; r={x:p[0]+r.x*z,y:p[1]+r.y*z,w:r.width*z,h:r.height*z,z:z}; }
      else { r=place(im,card); r={x:r[0],y:r[1],w:r[2],h:r[3],z:1}; }
      x.save();
      x.font=cs.fontStyle+' '+cs.fontWeight+' '+(parseFloat(cs.fontSize)*r.z)+'px '+cs.fontFamily;
      m=x.measureText(txt);
      var up=m.fontBoundingBoxAscent, down=m.fontBoundingBoxDescent;
      x.translate(r.x,r.y+(r.h-up-down)/2+up); if(m.width) x.scale(r.w/m.width,1);
      HOLE.forEach(function(h){ x.globalAlpha=h[1]; x.lineWidth=h[0]; x.strokeText(txt,0,0); });
      x.globalAlpha=1; x.fillText(txt,0,0);
      x.restore(); any=true;
    });
    return any?c:null;
  }
  /* the stat icons' shapes with the numerals out of them, as one small picture (session 112): the shapes were an SVG laid over the
     whole card, drawn again with every move of the light, a quarter of all the Pinlines' effect cost. shapes: [picture address, x, y,
     w, h] in card pixels. An icon that may not be read (one from another site) is left out, as a mask leaves it out. Kept by what it
     shows. */
  var stats={}, statN=0;
  function statPic(key,shapes,hole,b,done){
    if(stats[key]!==undefined){ done(stats[key]); return; }
    Promise.all(shapes.map(function(s){
      return new Promise(function(ok){ var i=new Image(); i.onload=function(){ ok(i); }; i.onerror=function(){ ok(null); }; if(!/^(data|blob):/.test(s[0])) i.crossOrigin='anonymous'; i.src=s[0]; });
    })).then(function(im){
      var c=document.createElement('canvas'), x=c.getContext('2d');
      c.width=Math.round(b[2]*HK); c.height=Math.round(b[3]*HK); x.scale(HK,HK);
      im.forEach(function(i,n){ var s=shapes[n]; if(i) x.drawImage(i,s[1]-b[0],s[2]-b[1],s[3],s[4]); });
      if(hole){ x.globalCompositeOperation='destination-in'; x.drawImage(hole,0,0,b[2],b[3]); }
      return new Promise(function(ok,no){ c.toBlob(function(o){ o?ok(URL.createObjectURL(o)):no(); },'image/png'); });
    }).catch(function(){ return ''; }).then(function(u){   /* '' is no effect on the icons */
      if(++statN>24){ for(var k in stats) if(stats[k]) URL.revokeObjectURL(stats[k]); stats={}; statN=1; }
      stats[key]=u; done(u);
    });
  }
  /* the stat icons, whole (session 110): one pair of layers over the column, inside it, so it takes the icons' depth and lights nothing
     under them. Cut to the icons' shapes, an uploaded icon to its own picture, and out of that the numerals (numHole): the author,
     session 111, "the holo effect isn't applied to the number, still apply it to the fill color behind the number". */
  function statIcons(card){
    var col=card.querySelector('.m-orbs'), drawn='', shapes=[], ys=[], x=0;
    if(!col||!col.offsetWidth||!window.edOrbWhole) return null;
    var c=place(col,card), top=null;
    col.querySelectorAll('.m-orb-slot').forEach(function(s){
      var b=place(s,card), im=s.querySelector('.m-orb-img img');
      top=top||s.querySelector('svg.o-top'); x=b[0]; ys.push(b[1]);
      if(!im){ drawn+='<svg x="'+(b[0]-4)+'" y="'+(b[1]-4)+'" width="46" height="46" viewBox="-4 -4 46 46">'+edOrbWhole(s.getAttribute('data-stat')||'')+'</svg>'; return; }
      var k=Math.min(b[2]/(im.naturalWidth||1),b[3]/(im.naturalHeight||1)), w=(im.naturalWidth||1)*k, h=(im.naturalHeight||1)*k;
      shapes.push([im.currentSrc||im.src,b[0]+(b[2]-w)/2,b[1]+(b[3]-h)/2,w,h]);
    });
    if(!ys.length) return null;
    /* where the card turns: just over the icons' own top layer, and under their numerals */
    var up=top?(parseFloat(getComputedStyle(top.parentNode).getPropertyValue('--orbS'))||3)*(parseFloat(top.style.getPropertyValue('--orbN'))||1):0;
    var y1=Math.min.apply(0,ys)-5, y2=Math.max.apply(0,ys)+43;
    var b=[x-5,y1,48,y2-y1];
    /* four dots to a pixel in the SVG itself: some browsers draw one at its own size and stretch that */
    if(drawn) shapes.push(['data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+b[2]*HK+'" height="'+b[3]*HK+'" viewBox="'+b.join(' ')+'">'+drawn+'</svg>')].concat(b));
    var nums=[].map.call(col.querySelectorAll('.m-orb-slot'),function(s){ return s.textContent.trim()+'@'+place(s,card).join(); }).join('|');
    return {host:col,box:c,cls:'hx-on-stat',up:up+.4,b:b,shapes:shapes,clip:'none',key:nums+JSON.stringify(shapes)+(col.querySelector('.m-orb-slot svg.o-num text')?getComputedStyle(col.querySelector('.m-orb-slot svg.o-num text')).fontFamily:'')};
  }
  /* where each slot's layers go: the element they go in, its place on the card, and the shape they are cut to. A list where a slot
     has more than one: the pinlines' are on the boxes' frames, the art's outline and the stat icons. */
  function spots(card,slot){
    var kid=function(cls){ return [].filter.call(card.children,function(k){ return k.classList.contains(cls); })[0]; };
    var full=card.classList.contains('fr-fa'), upl=card.classList.contains('fr-upl'), bare=document.body.classList.contains('edge-none');
    if(slot==='image'){
      var art=full?kid('art-full'):card.querySelector('.m-art-clip');
      if(!art||card.querySelector('.m-art.empty')) return null;
      return {host:art,box:place(art,card),clip:full?cut(rr(0,0,W,H,16)):'none'};
    }
    if(slot==='pin') return pins(card).concat(artRing(card),statIcons(card)).filter(Boolean);
    if(slot==='border'){
      if(bare) return null;
      return {host:card,clip:cut(full?rr(1.5,1.5,337,473,14.5)+' '+rr(5.5,5.5,329,465,10.5):rr(0,0,W,H,16)+' '+rr(8.1,8.1,323.8,459.8,10))};
    }
    var inner=card.querySelector('.mcard-inner'), a=card.querySelector('.m-art');
    if(!inner) return null;
    /* an uploaded frame's own box paints over the card, so there the background's layers go in it, as its highlight does */
    if(upl){ var ib=place(inner,card); return {host:inner,box:ib,clip:'none'}; }
    if(full) return {host:card,clip:cut(rr(0,0,W,H,16))};
    var ab=a&&place(a,card);
    return {host:card,clip:cut((bare?rr(0,0,W,H,16):rr(8.1,8.1,323.8,459.8,10))+(ab?' '+rr(ab[0],ab[1],ab[2],ab[3],6):''))};
  }

  /* ---- Reverse Foil's picture: the card's own mana icons, only those of its colors, as the frame shows them (data-fcols).
     A card with none (grey) has no icons, and its foil is plain, as the original's is on a card it has no picture for. */
  var foils={};
  function colsOf(card){ return String(card.getAttribute('data-fcols')||'').toLowerCase().split(',').filter(Boolean); }
  function iconsOf(fcols){ return GLYPHS.filter(function(g){ return fcols.indexOf(g)>=0; }); }
  function glyph(col){
    var v=getComputedStyle(document.documentElement).getPropertyValue('--tex-glyph-'+col).trim(), m=/^url\((['"]?)(.*)\1\)$/.exec(v);
    if(!m) return Promise.resolve(null);
    return new Promise(function(done){ var i=new Image(); i.onload=function(){ done(i); }; i.onerror=function(){ done(null); }; i.src=m[2]; });
  }
  function iconFoil(cols){
    var key=cols.join(',');
    if(!key) return Promise.resolve('none');
    return foils[key]||(foils[key]=Promise.all(cols.map(glyph)).then(function(im){
      im=im.filter(Boolean); if(!im.length) return 'none';
      var c=document.createElement('canvas'), x=c.getContext('2d'), z=2, size=46, dx=68, dy=59.5;
      c.width=W*z; c.height=H*z; x.scale(z,z); x.fillStyle='#000'; x.fillRect(0,0,W,H);
      /* white icons in staggered rows, the card's colors in turn */
      var white=im.map(function(i){
        var g=document.createElement('canvas'); g.width=g.height=size*z; var y=g.getContext('2d');
        var k=size*z/Math.max(i.naturalWidth,i.naturalHeight), w=i.naturalWidth*k, h=i.naturalHeight*k;
        y.drawImage(i,(size*z-w)/2,(size*z-h)/2,w,h); y.globalCompositeOperation='source-in'; y.fillStyle='#fff'; y.fillRect(0,0,g.width,g.height); return g;
      });
      for(var r=0;r<8;r++) for(var q=-1;q<=5;q++)
        x.drawImage(white[(((q+r*2)%im.length)+im.length)%im.length],q*dx+(r%2?dx/2:0)+(dx-size)/2,r*dy+(dy-size)/2,size,size);
      return new Promise(function(done){ c.toBlob(function(b){ done(b?'url("'+URL.createObjectURL(b)+'")':'none'); },'image/png'); });
    }));
  }

  /* the original's pictures (holo_foil_tex.js), made addresses of the first time an effect is drawn */
  var ready=false;
  function pictures(){
    if(ready) return; ready=true;
    var root=document.documentElement.style;
    Object.keys(window.CJ_FOIL_TEX||{}).forEach(function(k){
      var b=atob(CJ_FOIL_TEX[k]), u=new Uint8Array(b.length); for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i);
      root.setProperty('--hx-img-'+k,'url("'+URL.createObjectURL(new Blob([u],{type:'image/webp'}))+'")');
    });
  }

  /* ---- on and off */
  function strip(card){ if(card) card.querySelectorAll('.hx').forEach(function(e){ e.remove(); }); }
  function off(){
    if(!on) return;
    strip(on.card); on=null;
    if(raf){ cancelAnimationFrame(raf); raf=0; }
    clearTimeout(snap);
  }
  function seedOf(card){ var s=(card.textContent||'').slice(0,80), n=7; for(var i=0;i<s.length;i++) n=(n*31+s.charCodeAt(i))>>>0; return n; }
  function wear(card,box){
    var want=read(card), same=on&&on.box===box;
    if(on&&on.card!==card) strip(on.card);
    strip(card);
    if(!want.length){ off(); return; }
    pictures();
    var fcols=colsOf(card);
    var icons=iconsOf(fcols), n=seedOf(card), layers=[], pairs=[], wins=[], stat=null;
    want.forEach(function(w){
      [].concat(spots(card,w.slot)||[]).forEach(function(at){ var pair=[]; pairs.push(pair); ['glare','shine'].forEach(function(part){   /* the foil over the light on it, as there */
        var d=document.createElement('div');
        d.className='hx hx-'+part+' hx-'+w.fx+' '+(at.cls||'hx-on-'+w.slot);
        d.setAttribute('data-hx-col',fcols[0]||'grey'); d.setAttribute('aria-hidden','true');
        d.style.setProperty('--hx-a',w.a); d.style.setProperty('--hx-clip',at.clip);
        var x=at.box?-at.box[0]-(at.host.clientLeft||0):0, y=at.box?-at.box[1]-(at.host.clientTop||0):0, win=at.b&&d.cloneNode();
        if(win){   /* d in a window the size of what it is on */
          d.className='hx hx-in hx-'+part+' hx-'+w.fx; win.classList.add('hx-win'); win.appendChild(d);
          if(at.shapes){ win.style.visibility='hidden'; win.style.setProperty('--hx-up',at.up+'px'); wins.push(win); stat=at; }
          win.style.setProperty('--hx-w',at.b[2]+'px'); win.style.setProperty('--hx-h',at.b[3]+'px');
          win.style.setProperty('--hx-l',x+at.b[0]+'px'); win.style.setProperty('--hx-t',y+at.b[1]+'px');
          x=-at.b[0]; y=-at.b[1]; layers.push(win); pair.push(win);
        }
        if(at.box||win){ d.style.setProperty('--hx-l',x+'px'); d.style.setProperty('--hx-t',y+'px'); }
        if(w.fx==='nebular') d.style.setProperty('--hx-cosmosbg',(n%734)+'px '+((n>>>9)%1280)+'px');
        at.host.appendChild(win||d); layers.push(d); pair.push(d);
        if(w.fx==='reverse'&&part==='shine') iconFoil(icons).then(function(u){ d.style.setProperty('--hx-foil',u); });
      }); });
    });
    if(stat) statPic(stat.key,stat.shapes,numHole(stat.host,card,stat.b),stat.b,function(u){
      var m=u&&'url("'+u+'") 0 0/100% 100% no-repeat';
      if(m) wins.forEach(function(d){ d.style.webkitMask=m; d.style.mask=m; d.style.visibility=''; });
    });
    on={card:card,box:box,layers:layers,pairs:pairs,turn:0,says:card.getAttribute('data-foil')};
    if(!same){
      /* a card newly looked at: its light comes up from the middle, or from where the pointer already is */
      clearTimeout(snap); K=FOLLOW;
      S={x:50,y:50,o:0,bx:50,by:50}; P=Object.assign({},S); T={x:50,y:50,o:1,bx:50,by:50};
    }
    paint(true); run();
  }
  /* A move of the light draws every layer it changes again, all of it. With more than two pairs of layers on a card they take turns
     (session 112), half of the pairs in a frame, a third where the frames still come late, so a frame has no more to draw than on a
     card with one or two effects, and the card turns as evenly. The light is slow (the springs above) and nobody sees the turns. all: every
     layer at once, when it is put on and when it comes to rest. */
  var late=0;
  function paint(all){
    if(!on) return;
    var n=on.pairs.length, of=n<3?1:late>40&&n>3?3:2, now=on.layers;
    if(!all&&of>1){ var t=on.turn=(on.turn+1)%of; now=[]; on.pairs.forEach(function(p,i){ if(i%of===t) now.push.apply(now,p); }); }
    var c=clamp(Math.sqrt((S.y-50)*(S.y-50)+(S.x-50)*(S.x-50))/50,0,1), r=function(v){ return +v.toFixed(3); };
    var v={'pointer-x':r(S.x)+'%','pointer-y':r(S.y)+'%','pointer-from-center':r(c),'pointer-from-top':r(S.y/100),'pointer-from-left':r(S.x/100),
           'card-opacity':r(clamp(S.o,0,1)),'background-x':r(S.bx)+'%','background-y':r(S.by)+'%'};
    now.forEach(function(d){ for(var k in v) d.style.setProperty('--hx-'+k,v[k]); });
  }
  function step(now){
    raf=0; if(!on) return;
    if(last) late=clamp(late+(now-last>24&&now-last<250?1:-.25),0,60);
    var dt=last?clamp((now-last)*.06,.25,3):1, still=true; last=now;
    for(var k in T){
      var gap=T[k]-S[k], v=(S[k]-P[k])/dt, d=(v+(K[0]*gap-K[1]*v))*dt, p=k==='o'?.001:.01;
      P[k]=S[k];
      if(Math.abs(d)<p&&Math.abs(gap)<p) S[k]=T[k]; else { S[k]+=d; still=false; }
    }
    paint(still);
    if(still) last=0; else run();
  }
  function run(){ if(!raf&&on){ raf=requestAnimationFrame(step); } }
  /* the pointer at x, y on the card being looked at, 0..1 each way */
  function point(x,y){
    if(!on) return;
    clearTimeout(snap); snap=0; K=FOLLOW;
    x=clamp(x,0,1)*100; y=clamp(y,0,1)*100;
    T={x:x,y:y,o:1,bx:span(x,37,63),by:span(y,33,67)}; run();
  }
  function rest(){
    if(!on||snap) return;
    snap=setTimeout(function(){ snap=0; K=SETTLE; T={x:50,y:50,o:1,bx:50,by:50}; run(); },500);
  }

  /* ---- which card is being looked at: {card, box}, box the place it is shown in */
  var HOSTS='#edPvHost,#mdi,#clPreview,#tdZoom,#tppPv';
  /* every place a card's face is a tile or a token; a counter on a board card is not one */
  var TILES='.ci,.td-card,.td-scard,.td-rew-mini,.td-rew-card,.td-lord';
  var over=null;    /* what the pointer is on */
  /* the face in it, if that wears anything and is on the screen (asked in that order: the second makes the browser lay the page out) */
  function face(box){ var c=box&&box.querySelector('.mcard'); return c&&c.hasAttribute('data-foil')&&c.getClientRects().length?c:null; }
  function pick(){
    var id=function(k){ return document.getElementById(k); }, z=id('tdZoom'), p=id('clPreview'), mo=id('mo'), m=id('mdi');
    /* a zoom of a card back or a counter is what is being looked at, and has no effect: nothing under it has one meanwhile */
    if(z) return {card:face(z.querySelector('.td-zoom-face')),box:z};
    if(p) return {card:face(p),box:p};
    if(mo&&mo.classList.contains('on')) return {card:face(m),box:m};
    var t=over&&over.isConnected&&over.closest?(over.closest(HOSTS)||over.closest(TILES)):null;
    if(t&&(!t.matches(HOSTS)||t.id==='tppPv')) return {card:face(t),box:t};
    /* the editor's preview, or the Templates page's */
    var e=id('edPvHost'); if(!face(e)) e=id('tppPv')||e;
    return {card:face(e),box:e};
  }
  /* The one card being looked at wears its effects, and no other. again: its face was drawn or laid out anew. */
  function look(again){
    var v=pick(), c=v.card;
    if(!c){ off(); return; }
    if(!again&&on&&on.card===c&&on.says===c.getAttribute('data-foil')&&on.layers.every(function(d){ return d.isConnected; })) return;
    wear(c,v.box);
  }
  /* the frame code has laid out the faces under root (frameDecorate, ed2_frames.js) */
  function drawn(root){
    if(!root||!root.closest) return;
    if(root.closest(HOSTS)||(on&&root.contains(on.card))||(over&&over.isConnected&&root.contains(over))) look(true);
  }
  function move(ev){
    if(!on||!ev.target||!ev.target.closest) return;
    /* the Alt zoom's light comes from the card on the board (tdAltTilt, cat_testdeck.js), the Templates page's from its preview's
       lean (tppLight, ed2_frames.js) */
    if(on.box.id==='tdZoom'||on.box.id==='tppPv') return;
    if(!on.box.contains(ev.target)||(on.box.matches(HOSTS)&&!on.card.contains(ev.target))){ rest(); return; }
    var r=on.card.getBoundingClientRect(); if(r.width&&r.height) point((ev.clientX-r.left)/r.width,(ev.clientY-r.top)/r.height);
  }
  document.addEventListener('pointerover',function(ev){ over=ev.target; look(); },{passive:true,capture:true});
  /* before the page's own handlers turn the card: read after them, its place has the browser work its styles out twice a move */
  document.addEventListener('pointermove',move,{passive:true,capture:true});
  document.addEventListener('pointerdown',move,{passive:true});
  document.addEventListener('pointerleave',function(ev){ if(ev.target===document){ over=null; look(); } },true);

  return {FX:FX,SLOTS:SLOTS,read:read,icons:function(card){ return iconsOf(colsOf(card)); },wear:wear,off:off,point:point,rest:rest,look:look,drawn:drawn,worn:function(){ return on&&on.card; }};
})();
window.CJ_FOIL=CJ_FOIL;
