// Página de um artigo: lê ?slug=... e mostra a publicação
(function(){
var API=window.WULU_API||'',box=document.getElementById('art'),slug=new URLSearchParams(location.search).get('slug');
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function fail(){box.textContent='';box.appendChild(el('h1',null,'Artigo não encontrado'));box.appendChild(el('p','sum','Este artigo pode ter sido removido ou o endereço está incorrecto.'));var a=el('a','back','← Voltar às notícias');a.href='noticias.html';box.appendChild(a)}
if(!slug){fail();return}
var slowT=setTimeout(function(){var l=box.querySelector('.art-load');if(l)l.textContent='A carregar… só mais um momento.'},4000);
var T={artigo:'Artigo',noticia:'Notícia',actualizacao:'Actualização'};
fetch(API+'/api/posts/'+encodeURIComponent(slug)).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(p){
  clearTimeout(slowT);
  document.title=p.title+' — Wulu Software';
  var md=document.querySelector('meta[name=description]');if(md)md.content=(p.summary||p.title).slice(0,160);
  box.textContent='';
  var back=el('a','back','← Todas as notícias');back.href='noticias.html';box.appendChild(back);
  box.appendChild(el('span','meta',(T[p.type]||p.type)+(p.category?' · '+p.category:'')+' · '+new Date(p.created_at.replace(' ','T')+'Z').toLocaleDateString('pt-PT',{day:'numeric',month:'long',year:'numeric'})+' · '+Math.max(1,Math.round(((p.body||'').split(/\s+/).length)/200))+' min de leitura'));
  box.appendChild(el('h1',null,p.title));
  if(p.image){var im=el('img','cover');im.referrerPolicy='no-referrer';im.src=p.image;im.alt='';box.appendChild(im)}
  if(p.summary)box.appendChild(el('p','sum',p.summary));
  var tx=el('div','txt');(p.body||'').split(/\n\s*\n/).filter(Boolean).forEach(function(t){tx.appendChild(el('p',null,t))});box.appendChild(tx);
  var c=el('div','cta');c.appendChild(el('p',null,'Tem um projecto em mente? Conte-nos o que precisa e respondemos com uma proposta clara.'));
  var b=el('a','btn btn-blue','Pedir orçamento');b.href='index.html#orcamento';c.appendChild(b);box.appendChild(c);
}).catch(function(){clearTimeout(slowT);fail()});
})();
