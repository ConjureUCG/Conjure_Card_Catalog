/* ---------- SLEEVES AS CARD BACKS (session 101) ----------
   Lair Gem, Northern Lights, Molten Metal and Phantom Foil, then Quicksilver, Font and Gothic Panes, each with any
   highlight gradient (the author: a sleeve and a Gradient list, not dozens of sleeves; no picture under them). A
   sleeve's back key is 'sl-<sleeve>-<gradient>', 'none' for Classic, so it travels wherever a back key does: the look's
   back, the store tdBackKind reads, the Templates page. Every face-down card is one still picture per key, made once
   (cjSleeveCss, under the class a back already uses, .cbk-tok-<key>); only Alt zoom over a face-down card draws a
   sleeve live (the author: only the card being looked at moves). The sleeves' own code is in src/conjure3d.html, run
   the first time one is drawn. */
var CJ_SLEEVES = [
  { key: 'lair', name: 'Lair Gem' },
  { key: 'northern', name: 'Northern Lights' },
  { key: 'molten', name: 'Molten Metal' },
  { key: 'phantom', name: 'Phantom Foil' },
  { key: 'quicksilver', name: 'Quicksilver' },
  { key: 'font', name: 'Font' },
  { key: 'gothic', name: 'Gothic Panes' }
];
var CJ_SLEEVE_KEY = /^sl-(lair|northern|molten|phantom|quicksilver|font|gothic)-([a-z]+)$/;
/* A back on the Card Back list that is drawn as a sleeve (the author: the new Epitaph), by its sleeve's key in the
   library. It keeps its own place, name and key on the list, so every saved choice of it still holds. It has one set of
   colours and no Gradient list. Its stills are in card_backs.css, so nothing is drawn to show it face down, and they
   stand in for it where there is no WebGL 2. */
var CJ_BACK_SLEEVES = { epitaph: 'epitaph' };
/* (session 109) A back the page draws that wears a sleeve's logo (the author: Cosmos, Epitaph's), by that logo's key in the
   library. Where the back is shown whole the logo is live, in the back's own .cbk-logo layer; the layer's still picture
   (card_backs.css) stands in for it where there is no WebGL 2, and in every picture of the back. */
var CJ_LOGO_BACKS = { cosmos: 'epitaphlogo' };

/* The highlight sets, from the editor (edHlSets, ed2_frames.js); null until the editor has loaded. */
function cjHl(){
  return typeof window.edHlSets === 'function' ? window.edHlSets() : null;
}
/* A gradient as it is now: one that was taken off the list reads as the one that stands in for it (KW_HLGONE,
   ed2_core.js), so a sleeve or a die saved in it still has a colour. */
function cjGradNow(g){
  var hl = cjHl();
  return hl && hl.now ? hl.now(g) : g;
}
/* {fam, grad} for a sleeve's key, or null; back is true for a back that is drawn as a sleeve. A gradient is checked
   against the sets once the editor is there. */
function cjSleeveOf(k){
  k = String(k || '');
  if(Object.prototype.hasOwnProperty.call(CJ_BACK_SLEEVES, k)) return { fam: CJ_BACK_SLEEVES[k], grad: 'none', back: true };
  var m = CJ_SLEEVE_KEY.exec(k);
  if(!m) return null;
  var hl = cjHl(), g = cjGradNow(m[2]);
  if(g !== 'none' && hl && !Object.prototype.hasOwnProperty.call(hl.sets, g)) return null;
  return { fam: m[1], grad: g };
}
/* A back's key with its gradient as it is now. */
function cjBackNow(k){
  var s = cjSleeveOf(k);
  return s && !s.back ? 'sl-' + s.fam + '-' + s.grad : k;
}
function cjSleeveName(fam){
  for(var i = 0; i < CJ_SLEEVES.length; i++) if(CJ_SLEEVES[i].key === fam) return CJ_SLEEVES[i].name;
  return fam;
}
function cjGradName(g){
  if(!g || g === 'none') return 'Classic';
  var hl = cjHl();
  return hl && hl.label ? hl.label(g) : g;
}
/* The library, with the site's gradients handed to it (src/conjure3d.html). Null where there is no WebGL 2. */
var _cjSlSynced = false;
function cjSleevesLib(){
  var L = typeof window.cjSleevesRun === 'function' ? window.cjSleevesRun() : null;
  if(!L) return null;
  if(!_cjSlSynced){
    var hl = cjHl();
    if(hl){ L.useGradients(hl.sets, hl.order, hl.label); _cjSlSynced = true; }
  }
  return L;
}
/* One still per key, as a rule for the class every back already wears. Returns false where it could not be drawn;
   the tile then shows the gradient's own colours, flat. */
var _cjSlDone = {}, _cjSlStyle = null;
function cjSleeveCss(k){
  if(Object.prototype.hasOwnProperty.call(_cjSlDone, k)) return _cjSlDone[k];
  var s = cjSleeveOf(k);
  if(!s) return false;
  if(s.back) return true;
  var L = cjSleevesLib(), url = '';
  if(L){
    try{
      var cv = L.still(s.fam, s.grad, 300, 420);
      url = cv.toDataURL('image/webp', 0.86);
      if(url.indexOf('data:image/webp') !== 0) url = cv.toDataURL('image/png');
    }catch(_){ url = ''; }
  }
  if(!_cjSlStyle){
    _cjSlStyle = document.createElement('style');
    _cjSlStyle.id = 'cjSleeveCss';
    document.head.appendChild(_cjSlStyle);
  }
  var bg;
  if(url) bg = 'url("' + url + '")';
  else {
    var hl = cjHl(), st = s.grad !== 'none' && hl ? hl.sets[s.grad] : null;
    bg = 'linear-gradient(160deg,' + (st ? st.join(',') : '#1c1c26,#3a3a4a,#1c1c26') + ')';
  }
  _cjSlStyle.appendChild(document.createTextNode('.cbk-tok-' + k + '{background-image:' + bg + '}'));
  _cjSlDone[k] = !!url;
  return _cjSlDone[k];
}
/* The one live sleeve on the board: Alt zoom over a face-down card. It is drawn face on inside the zoom, which the board
   tilts as it tilts any zoomed card (tdAltTilt); the sleeve's light follows that tilt (cjSleeveTilt), and nothing turns
   on its own (the author). */
var _cjSlLive = null;
function cjSleeveLiveIn(host, k){
  cjSleeveLiveStop();
  var s = cjSleeveOf(k), L = s ? cjSleevesLib() : null;
  if(!L || !host) return false;
  var r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  var cv = document.createElement('canvas');
  cv.className = 'cbk-sl-live';
  cv.width = Math.max(60, Math.round((r.width || 300) * dpr));
  cv.height = Math.max(84, Math.round((r.height || 420) * dpr));
  host.appendChild(cv);
  _cjSlLive = L.live(cv, s.fam, s.grad, { follow: true });
  return true;
}
/* The live logo of a back that has one (CJ_LOGO_BACKS), in root's copy of that back; null for any other back. */
function cjLogoLive(root, k){
  var fam = Object.prototype.hasOwnProperty.call(CJ_LOGO_BACKS, k) ? CJ_LOGO_BACKS[k] : '';
  var host = fam && root ? root.querySelector('.cbk-logo') : null, L = host ? cjSleevesLib() : null;
  if(!L) return null;
  var r = host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  var cv = document.createElement('canvas');
  cv.className = 'cbk-sl-live';
  cv.width = Math.max(120, Math.round((r.width || 340) * dpr));
  cv.height = Math.max(168, Math.round((r.height || 476) * dpr));
  host.appendChild(cv);
  host.classList.add('on');
  return L.live(cv, fam, 'none', { follow: true });
}
/* ...in the Alt zoom, in the live sleeve's place: one or the other is drawn, never both */
function cjBackLogoIn(z, k){
  cjSleeveLiveStop();
  _cjSlLive = cjLogoLive(z, k);
}
/* The zoom's tilt, -1..1 each way, as tdAltTilt reads it from the pointer on the board token. */
function cjSleeveTilt(nx, ny){
  if(_cjSlLive) _cjSlLive.view(nx, ny);
}
/* A big preview of a back (the Templates page): a sleeve live, any other back whole; the pointer over it tilts it as the
   board's zoom does (18 degrees each way) and its light follows. Returns a stop function. */
var CJ_TILT_MAX = 18;
function cjBackPreview(box, k){
  if(!box) return function(){};
  box.innerHTML = "<div class='cbk-pv-in'></div>";
  var inner = box.firstChild, s = cjSleeveOf(k), L = s ? cjSleevesLib() : null, live = null;
  if(L){
    var r = box.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var cv = document.createElement('canvas');
    cv.className = 'cbk-sl-live';
    cv.width = Math.max(120, Math.round((r.width || 240) * dpr));
    cv.height = Math.max(168, Math.round((r.height || 336) * dpr));
    inner.appendChild(cv);
    live = L.live(cv, s.fam, s.grad, { follow: true });
  } else if(typeof CB_MARKUP !== 'undefined' && CB_MARKUP[k]){
    inner.innerHTML = "<div class='cbk cbk-" + k + "'>" + CB_MARKUP[k] + "</div>";
    live = cjLogoLive(inner, k);
  } else if(s){
    cjSleeveCss(k);
    inner.innerHTML = "<div class='cbk-tok cbk-tok-" + k + "'></div>";
  }
  var stop = cjTiltIn(box, function(nx, ny){
    if(live) live.view(nx, ny);
    if(typeof tdBackHolo === 'function' && inner.querySelector('.cbk'))
      (nx || ny) ? tdBackHolo(inner, nx / 2 + 0.5, ny / 2 + 0.5) : tdBackHolo(inner);
  });
  return function(){
    stop();
    if(live){ live.stop(); live = null; }
  };
}
/* What is in a box (its .cbk-pv-in) leans under the pointer over it, and each lean is handed on, -1..1 each way (the Templates page's
   card preview, its front and its back). Returns a stop function. */
function cjTiltIn(box, on){
  var inner = box.querySelector('.cbk-pv-in');
  function tilt(nx, ny){
    if(inner) inner.style.transform = (nx || ny) ? 'rotateY(' + (nx * CJ_TILT_MAX).toFixed(2) + 'deg) rotateX(' + (-ny * CJ_TILT_MAX).toFixed(2) + 'deg)' : '';
    if(on) on(nx, ny);
  }
  function move(ev){
    var r = box.getBoundingClientRect();
    if(!r.width || !r.height) return;
    tilt(Math.max(-1, Math.min(1, ((ev.clientX - r.left) / r.width - 0.5) * 2)),
         Math.max(-1, Math.min(1, ((ev.clientY - r.top) / r.height - 0.5) * 2)));
  }
  function leave(){ tilt(0, 0); }
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerleave', leave);
  tilt(0, 0);
  return function(){
    box.removeEventListener('pointermove', move);
    box.removeEventListener('pointerleave', leave);
  };
}
function cjSleeveLiveStop(){
  if(_cjSlLive){ try{ _cjSlLive.stop(); }catch(_){} _cjSlLive = null; }
}
