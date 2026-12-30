(function(){

  document.querySelectorAll('.trailer[data-yt]').forEach(function(t){
    t.addEventListener('click', function(){
      var id = t.getAttribute('data-yt');
      if(!id) return;
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      f.title = t.getAttribute('data-title') || 'Trailer';
      t.appendChild(f);
    });
  });

  var data = document.getElementById('picks');
  if(data && document.querySelector('[data-hero]')){
    try{
      var picks = JSON.parse(data.textContent);
      var d = new Date();
      var day = Math.floor((d - new Date(d.getFullYear(),0,0)) / 86400000);
      var p = picks[day % picks.length];
      var h = document.querySelector('[data-hero]');
      var set = function(sel, val){ var el = h.querySelector(sel); if(el) el.innerHTML = val; };
      set('[data-h-ar]', p.ar);
      set('[data-h-en]', p.en);
      set('[data-h-syn]', p.syn);
      set('[data-h-meta]', p.meta);
      set('[data-h-score]', p.rating);
      var link = h.querySelector('[data-h-link]'); if(link) link.href = p.url;
      var ring = h.querySelector('.ring'); if(ring) ring.style.setProperty('--p', p.rating*10);
      var hero = document.querySelector('.hero'); if(hero) hero.style.setProperty('--c', p.color);
      var art = h.querySelector('[data-h-art]'); if(art) art.innerHTML = p.art;
    }catch(e){}
  }
})();

/* ---------- catalog search & filters ---------- */
(function(){
  var el=document.getElementById('cat-data'); if(!el) return;
  var D=JSON.parse(el.textContent);
  var grid=document.getElementById('cat-grid');
  var q=document.getElementById('f-q'), g=document.getElementById('f-g'), t=document.getElementById('f-t'),
      y=document.getElementById('f-y'), r=document.getElementById('f-r'), s=document.getElementById('f-s');
  var cnt=document.getElementById('f-count'), more=document.getElementById('f-more'), reset=document.getElementById('f-reset');
  var shown=0, PAGE=48, list=[];
  function esc(x){return String(x).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function card(w){
    var ty = w.t==='series' ? 'مسلسل' : 'فيلم';
    return '<a class="card reveal" href="../work/'+w.s+'.html" aria-label="'+esc(w.a)+' ('+esc(w.e)+') — '+w.y+'"><div style="position:relative">'+
      '<div class="poster" style="--c:'+w.c+'">'+
      '<img class="p-img" src="https://i.ytimg.com/vi/'+w.v+'/maxresdefault.jpg" alt="'+esc(w.a)+' ('+esc(w.e)+')" loading="lazy" decoding="async" onerror="this.onerror=null;this.remove()">'+
      '<span class="p-scrim"></span><span class="p-rule"></span>'+
      '<div class="p-top"><span class="p-type">'+ty+'</span></div>'+
      '<div class="p-bot"><div class="p-title">'+esc(w.a)+'</div><div class="p-en">'+esc(w.e)+'</div>'+
      '<div class="p-year"><span>'+w.y+'</span><b>'+w.r+'</b></div></div></div>'+
      '<span class="c-open">صفحة العمل ←</span></div></a>';
  }
  function match(w){
    var term=(q.value||'').trim().toLowerCase();
    if(term && (w.a+' '+w.e+' '+w.y).toLowerCase().indexOf(term)<0) return false;
    if(g.value && w.g.indexOf(g.value)<0) return false;
    if(t.value && w.t!==t.value) return false;
    if(y.value && String(w.y)!==y.value) return false;
    if(r.value && w.r < parseFloat(r.value)) return false;
    if(s.value && w.w.indexOf(s.value)<0) return false;
    return true;
  }
  function paint(reset){
    if(reset){ shown=0; grid.innerHTML=''; }
    var slice=list.slice(shown, shown+PAGE);
    grid.insertAdjacentHTML('beforeend', slice.map(card).join(''));
    shown += slice.length;
    more.style.display = shown < list.length ? 'inline-flex' : 'none';
  }
  function run(){
    list = D.filter(match);
    cnt.textContent = list.length ? (list.length+' عمل') : '';
    grid.innerHTML='';
    if(!list.length){ grid.innerHTML='<div class="no-res">مفيش نتايج بالفلاتر دي. جرّب تشيل فلتر أو تدوّر باسم تاني.</div>'; more.style.display='none'; shown=0; return; }
    paint(true);
    var p=new URLSearchParams();
    if(q.value)p.set('q',q.value); if(g.value)p.set('g',g.value); if(t.value)p.set('t',t.value);
    if(y.value)p.set('y',y.value); if(r.value)p.set('r',r.value); if(s.value)p.set('s',s.value);
    history.replaceState(null,'', p.toString()? '?'+p.toString() : location.pathname);
  }
  var ps=new URLSearchParams(location.search);
  ['q','g','t','y','r','s'].forEach(function(k){ var v=ps.get(k); if(v){ var el2={q:q,g:g,t:t,y:y,r:r,s:s}[k]; if(el2) el2.value=v; } });
  [q,g,t,y,r,s].forEach(function(x){ x.addEventListener(x===q?'input':'change', run); });
  if(ps.get('focus') && q){ try{ q.focus(); q.scrollIntoView({block:'center'}); }catch(e){} }
  more.addEventListener('click', function(){ paint(false); });
  reset.addEventListener('click', function(){ q.value='';g.value='';t.value='';y.value='';r.value='';s.value=''; run(); });
  run();
})();

/* Telegram channel button in the header (added 30 Dec) */
(function(){try{
  var h=document.querySelector('.head-in'); if(!h||h.querySelector('.tg-head')) return;
  var a=document.createElement('a');
  a.className='head-cta tg-head'; a.href='https://t.me/Mashhad870'; a.target='_blank'; a.rel='noopener';
  a.setAttribute('aria-label','قناة مشهد على تليجرام');
  a.style.cssText='margin-inline-start:0;display:inline-flex;align-items:center;gap:7px';
  a.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.7 19c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.4-4.9 8.4-7.6c.4-.3-.1-.5-.6-.2L6.9 13.2 2.3 11.8c-1-.3-1-1 .2-1.5L20.4 3c.8-.3 1.6.2 1.5 1.3z"/></svg>تليجرام';
  h.appendChild(a);
}catch(e){}})();
