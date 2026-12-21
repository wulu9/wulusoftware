(function(){
var sec=document.getElementById('precos'),g=document.getElementById('priceGrid');
if(!sec||!g)return;
// Enquanto o servidor responde (pode demorar no plano gratuito), mostra cartões de espera
sec.hidden=false;g.setAttribute('aria-busy','true');
for(var i=0;i<3;i++){var sk=document.createElement('article');sk.className='price-card skel';sk.setAttribute('aria-hidden','true');sk.innerHTML='<span></span><span></span><span></span>';g.appendChild(sk)}
function hide(){sec.hidden=true;g.textContent=''}
fetch((window.WULU_API||'')+'/api/services').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(rows){
  g.textContent='';g.removeAttribute('aria-busy');
  if(!rows.length){hide();return}
  rows.forEach(function(x){
    var c=document.createElement('article');c.className='price-card';
    var h=document.createElement('h3');h.textContent=x.name;
    var p=document.createElement('p');p.textContent=x.description||'';
    var v=document.createElement('div');v.className='price-val';
    if(x.price==null){v.textContent='Sob consulta'}else{v.textContent=new Intl.NumberFormat('pt-PT').format(x.price)+' Kz';if(x.price_note){var sm=document.createElement('small');sm.textContent=x.price_note;v.appendChild(sm)}}
    var a=document.createElement('a');a.className='svc-link';a.href='#orcamento';a.textContent='Pedir orçamento';
    a.addEventListener('click',function(){var d=document.getElementById('fDesc');if(d&&!d.value.trim())d.value='Tenho interesse em: '+x.name+'. '});
    c.appendChild(h);c.appendChild(p);c.appendChild(v);c.appendChild(a);g.appendChild(c);
  });
}).catch(hide);
})();
