// Filtros por tema
(function(){
document.querySelectorAll('.chip').forEach(function(c){c.addEventListener('click',function(){
  document.querySelectorAll('.chip').forEach(function(x){x.setAttribute('aria-pressed',x===c)});
  var f=c.dataset.f;document.querySelectorAll('.post').forEach(function(p){p.hidden=!(f==='Todos'||p.dataset.cat===f)});
  document.querySelectorAll('.post').forEach(function(p){p.classList.remove('feat')});
  if(f==='Todos'){var first=document.querySelector('.post');if(first)first.classList.add('feat')}
})});
})();

// Publicações vindas da API (sem API ficam os artigos estáticos do HTML)
(function(){
var API=window.WULU_API||'',T={artigo:'Artigo',noticia:'Notícia',actualizacao:'Actualização'};
fetch(API+'/api/posts').then(function(r){return r.json()}).then(function(rows){
  if(!rows.length)return;
  var box=document.getElementById('posts');box.textContent='';
  rows.forEach(function(p,i){
    var a=document.createElement('article');a.className='post'+(i===0?' feat':'');a.dataset.cat=p.category||'';
    if(p.image){var im=document.createElement('img');im.className='cover';im.referrerPolicy='no-referrer';im.src=p.image;im.alt='';im.loading=i===0?'eager':'lazy';a.appendChild(im)}
    var m=document.createElement('span');m.className='meta';
    m.textContent=(T[p.type]||p.type)+' · '+new Date(p.created_at.replace(' ','T')+'Z').toLocaleDateString('pt-PT',{day:'numeric',month:'long',year:'numeric'})+' · Wulu Software';
    var h=document.createElement('h2');h.textContent=p.title;
    a.appendChild(m);a.appendChild(h);
    if(p.summary){var sm=document.createElement('p');sm.className='sum';sm.textContent=p.summary;a.appendChild(sm)}
    var l=document.createElement('a');l.className='more';l.href='artigo.html?slug='+encodeURIComponent(p.slug);l.textContent='Ler artigo';a.appendChild(l);
    box.appendChild(a);
  });
}).catch(function(){/* sem API: ficam os artigos estáticos */});
})();
