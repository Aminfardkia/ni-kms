(function(){
'use strict';
var D=window.NI_DATA;
var byId={},parent={},path={};
(function index(list,par){list.forEach(function(n){byId[n.id]=n;parent[n.id]=par;path[n.id]=(par?path[par]:[]).concat(n.id);if(n.children)index(n.children,n.id);});})(D.forest,null);

var tree=document.getElementById('tree');
var article=document.getElementById('article');
var srBox=document.getElementById('searchResults');
var search=document.getElementById('search');

function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function plain(html){var d=document.createElement('div');d.innerHTML=html;return (d.textContent||'').replace(/\s+/g,' ').trim();}

/* ---- tree ---- */
function chev(){return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 6l6 6-6 6"/></svg>';}
function renderNode(n){
  var wrap=document.createElement('div');
  wrap.className='tnode'+(n.scenario?' scen':'')+(n.children&&n.children.length?'':' leaf');
  wrap.dataset.id=n.id;
  var row=document.createElement('div');row.className='trow';
  var dot=n.scenario?'<span class="dot" style="background:'+n.color+'"></span>':'';
  var badge=n.filled?'<span class="fill-badge">تکمیل‌شده</span>':'';
  row.innerHTML='<span class="tw">'+chev()+'</span>'+dot+'<span class="tl">'+esc(n.name)+badge+'</span>';
  wrap.appendChild(row);
  var kids=null;
  if(n.children&&n.children.length){
    kids=document.createElement('div');kids.className='tkids';
    n.children.forEach(function(c){kids.appendChild(renderNode(c));});
    wrap.appendChild(kids);
  }
  row.querySelector('.tw').addEventListener('click',function(e){e.stopPropagation();wrap.classList.toggle('open');});
  row.addEventListener('click',function(){select(n.id);if(window.innerWidth<=900)document.body.classList.remove('tree-open');});
  if(n.scenario)wrap.classList.add('open');
  return wrap;
}
D.forest.forEach(function(s){tree.appendChild(renderNode(s));});

document.getElementById('expandAll').addEventListener('click',function(){
  var all=tree.querySelectorAll('.tnode');var anyClosed=[].some.call(all,function(x){return x.querySelector('.tkids')&&!x.classList.contains('open');});
  [].forEach.call(all,function(x){if(x.querySelector('.tkids'))x.classList.toggle('open',anyClosed);});
  this.textContent=anyClosed?'بستن همه':'بازکردن همه';
});

/* ---- article ---- */
function crumbHTML(id){
  var p=path[id]||[];var parts=[];
  p.forEach(function(pid,i){
    var n=byId[pid];var last=i===p.length-1;
    parts.push(last?'<span>'+esc(n.name)+'</span>':'<a href="#/a/'+pid+'">'+esc(n.name)+'</a>');
  });
  return parts.join('<span class="sep">‹</span>');
}
function select(id){
  var n=byId[id];if(!n)return;
  srBox.hidden=true;search.value='';
  // expand ancestors + mark active
  [].forEach.call(tree.querySelectorAll('.trow.active'),function(x){x.classList.remove('active');});
  (path[id]||[]).forEach(function(pid){var el=tree.querySelector('.tnode[data-id="'+pid+'"]');if(el){el.classList.add('open');}});
  var row=tree.querySelector('.tnode[data-id="'+id+'"] > .trow');if(row)row.classList.add('active');
  var tags='<span class="tag">'+(n.scenario?'سناریو':'گره '+id)+'</span>';
  if(n.filled)tags+='<span class="tag done">تکمیل‌شده</span>';
  article.innerHTML='<div class="crumbs">'+crumbHTML(id)+'</div>'+
    '<h1 class="art-title">'+esc(n.name)+'</h1>'+
    '<div class="art-sub">'+tags+'</div>'+
    '<div class="art-body">'+(n.html||'<p class="sr-empty">محتوایی ثبت نشده است.</p>')+'</div>';
  // wrap tables for responsiveness
  [].forEach.call(article.querySelectorAll('table.tbl'),function(t){
    if(t.parentElement.classList.contains('tblwrap'))return;
    var w=document.createElement('div');w.className='tblwrap';t.parentNode.insertBefore(w,t);w.appendChild(t);
  });
  if(location.hash!=='#/a/'+id)history.replaceState(null,'','#/a/'+id);
  article.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',function(){
  var m=location.hash.match(/^#\/a\/(.+)$/);if(m&&byId[m[1]])select(m[1]);
});

/* ---- search ---- */
var entries=Object.keys(byId).map(function(id){return{id:id,name:byId[id].name,text:plain(byId[id].html)};});
function norm(s){return s.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/\u200c/g,' ').toLowerCase();}
search.addEventListener('input',function(){
  var q=norm(this.value.trim());
  if(!q){srBox.hidden=true;return;}
  var hits=entries.filter(function(e){return norm(e.name).indexOf(q)>=0||norm(e.text).indexOf(q)>=0;}).slice(0,40);
  var h='<h3>نتیجهٔ جستجو برای «'+esc(this.value.trim())+'» ('+hits.length+')</h3>';
  if(!hits.length)h+='<div class="sr-empty">موردی یافت نشد.</div>';
  hits.forEach(function(e){
    var snippet='';var idx=norm(e.text).indexOf(q);
    if(idx>=0){snippet=esc(e.text.slice(Math.max(0,idx-30),idx+60));}
    h+='<a class="sr-item" href="#/a/'+e.id+'"><b>'+esc(e.name)+'</b>'+(snippet?'<small>…'+snippet+'…</small>':'')+'</a>';
  });
  srBox.innerHTML=h;srBox.hidden=false;
});
document.addEventListener('keydown',function(e){
  if(e.key==='/'&&document.activeElement!==search){e.preventDefault();search.focus();}
  if(e.key==='Escape'){search.value='';srBox.hidden=true;search.blur();}
});

/* ---- theme ---- */
var themeBtn=document.getElementById('theme');
function setTheme(t){document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('ni-theme',t);}catch(e){}}
var saved='light';try{saved=localStorage.getItem('ni-theme')||'light';}catch(e){}
setTheme(saved);
themeBtn.addEventListener('click',function(){setTheme(document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark');});

/* ---- mobile tree ---- */
document.getElementById('treeToggle').addEventListener('click',function(){document.body.classList.toggle('tree-open');});
document.addEventListener('click',function(e){
  if(document.body.classList.contains('tree-open')&&!e.target.closest('.tree-panel')&&!e.target.closest('#treeToggle'))document.body.classList.remove('tree-open');
});

/* ---- subtle network animation in topbar ---- */
var cv=document.getElementById('net'),cx=cv.getContext('2d'),pts=[],W=0,H=0,run=true;
function size(){var r=cv.parentElement.getBoundingClientRect();W=cv.width=r.width;H=cv.height=r.height;
  var n=Math.min(26,Math.floor(W/60));pts=[];for(var i=0;i<n;i++)pts.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3});}
function tick(){
  if(!run){requestAnimationFrame(tick);return;}
  cx.clearRect(0,0,W,H);
  var dark=document.documentElement.getAttribute('data-theme')==='dark';
  var col=dark?'rgba(124,196,255,':'rgba(31,78,121,';
  for(var i=0;i<pts.length;i++){var p=pts[i];p.x+=p.vx;p.y+=p.vy;
    if(p.x<0||p.x>W)p.vx*=-1;if(p.y<0||p.y>H)p.vy*=-1;
    for(var j=i+1;j<pts.length;j++){var q=pts[j],dx=p.x-q.x,dy=p.y-q.y,d=dx*dx+dy*dy;
      if(d<11000){cx.strokeStyle=col+(0.12*(1-d/11000))+')';cx.lineWidth=1;cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y);cx.stroke();}}
    cx.fillStyle=col+'0.35)';cx.beginPath();cx.arc(p.x,p.y,1.6,0,7);cx.fill();}
  requestAnimationFrame(tick);
}
size();tick();window.addEventListener('resize',size);
document.addEventListener('visibilitychange',function(){run=!document.hidden;});

/* ---- init ---- */
var m=location.hash.match(/^#\/a\/(.+)$/);
select(m&&byId[m[1]]?m[1]:D.forest[0].id);
})();