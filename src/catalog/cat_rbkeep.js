/* What Rebirth keeps in this browser beside the maps and their pictures (cat_rbgrid.js tdGfDb's third store, 'kept'):
   the Dungeon Builder's stamps (HANDOFF §103). A record is {k, ...}, its key a word for what it is, a colon and its
   own id, so one kind is read as a range of keys. */
var RBKEEP_STORE = 'kept';
function rbKeepId(kind){ return kind + ':' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function rbKeepTx(mode, run, none){
  return tdGfDb().then(function(db){
    if(!db || !db.objectStoreNames.contains(RBKEEP_STORE)) return none;
    return new Promise(function(res){
      try{
        var tx = db.transaction(RBKEEP_STORE, mode), out = none, rq = run(tx.objectStore(RBKEEP_STORE));
        if(rq) rq.onsuccess = function(){ out = rq.result; };
        tx.oncomplete = function(){ res(mode === 'readonly' ? out : true); };
        tx.onerror = tx.onabort = function(){ res(none); };
      }catch(_){ res(none); }
    });
  }, function(){ return none; });
}
/* Every record of a kind; [] where the browser keeps none. */
function rbKeepAll(kind){
  return rbKeepTx('readonly', function(st){ return st.getAll(IDBKeyRange.bound(kind + ':', kind + ':\uffff')); }, null).then(function(l){ return Array.isArray(l) ? l : []; });
}
function rbKeepGet(k){ return rbKeepTx('readonly', function(st){ return st.get(k); }, null).then(function(r){ return r || null; }); }
/* True once it is written, false where this browser would not. */
function rbKeepPut(rec){ return rbKeepTx('readwrite', function(st){ st.put(rec); }, false); }
function rbKeepDrop(keys){ return rbKeepTx('readwrite', function(st){ [].concat(keys).forEach(function(k){ st.delete(k); }); }, false); }
function rbKeepFull(){ if(typeof toast === 'function') toast('This browser would not save that (its storage is full or blocked)'); return false; }

/* ── Earlier versions of a dungeon ───────────────────────────────────────── */
/* When a saved map's dungeon is replaced by a changed one (tdMapPut, cat_rbdm.js), the one it was is kept: {k, m (the
   map's name in lower case), doc, t (when it was replaced)}. The newest few of each map. */
var RBVER_MOST = 8;
function rbVersOf(name){
  var m = tdMapName(name).toLowerCase();
  return rbKeepAll('ver').then(function(l){
    return l.filter(function(r){ return r.m === m && typeof r.doc === 'string'; }).sort(function(a, b){ return b.t - a.t; });
  });
}
function rbVerPut(had, now){
  var a = had && had.dun, b = now && now.dun;
  if(!a || !a.doc || (b && b.id === a.id)) return Promise.resolve(false);
  return rbVersOf(had.name).then(function(l){
    if(l[0] && l[0].doc === a.doc) return false;
    return rbKeepPut({k:rbKeepId('ver'), m:had.name.toLowerCase(), doc:a.doc, t:Date.now()}).then(function(ok){
      var old = l.slice(RBVER_MOST - 1).map(function(r){ return r.k; });
      if(ok && old.length) rbKeepDrop(old);
      return ok;
    });
  });
}
function rbVerRename(was, now){
  rbVersOf(was).then(function(l){ l.forEach(function(r){ r.m = tdMapName(now).toLowerCase(); rbKeepPut(r); }); });
}
function rbVerDrop(name){
  rbVersOf(name).then(function(l){ if(l.length) rbKeepDrop(l.map(function(r){ return r.k; })); });
}
