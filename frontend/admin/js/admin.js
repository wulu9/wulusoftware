(function(){
var $=function(i){return document.getElementById(i)};
var TYPE={artigo:'Artigo',noticia:'Notícia',actualizacao:'Actualização'};
var QST={novo:'Novo',contactado:'Contactado',concluido:'Concluído'};
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function toast(t){var d=el('div','toast',t);document.body.appendChild(d);setTimeout(function(){d.remove()},2200)}
function kz(n){return n==null?'Sob consulta':new Intl.NumberFormat('pt-PT').format(n)+' Kz'}
function dt(s){var d=new Date(String(s).replace(' ','T').replace(/Z?$/,'Z'));return isNaN(d)?'':d.toLocaleDateString('pt-PT')+' '+d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}
function show(on){$('login').classList.toggle('hidden',on);$('app').classList.toggle('hidden',!on)}

/* pedidos: aviso quando o servidor demora */
var pending=0,slowT=null;
function slowOn(){pending++;if(pending===1)slowT=setTimeout(function(){$('slow').classList.remove('hidden')},3500)}
function slowOff(){pending=Math.max(0,pending-1);if(!pending){clearTimeout(slowT);$('slow').classList.add('hidden')}}
function api(method,url,body){
  slowOn();
  return fetch('/admin-api'+url,{method:method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,credentials:'same-origin'})
   .then(function(r){return r.json().catch(function(){return {}}).then(function(d){
     if(r.status===401&&url!=='/login'){show(false)}
     if(!r.ok)throw new Error(d.error||'Erro inesperado');return d})},function(){throw new Error('Sem ligação ao servidor. Tente de novo.')})
   .then(function(d){slowOff();return d},function(e){slowOff();throw e});
}
/* botão com indicador de carregamento */
function busy(btn,label,promise){
  var old=btn.textContent;btn.disabled=true;btn.classList.add('busy');btn.setAttribute('aria-busy','true');if(label)btn.textContent=label;
  function done(){btn.disabled=false;btn.classList.remove('busy');btn.removeAttribute('aria-busy');btn.textContent=old}
  return promise.then(function(v){done();return v},function(e){done();throw e});
}
function skeleton(box,n){box.textContent='';for(var i=0;i<(n||3);i++)box.appendChild(el('div','skel'))}

/* login */
$('loginForm').addEventListener('submit',function(e){e.preventDefault();$('loginErr').textContent='';
  busy($('loginForm').querySelector('button'),'A entrar…',api('POST','/login',{username:$('lu').value,password:$('lp').value})).then(function(){$('lp').value='';start()}).catch(function(x){$('loginErr').textContent=x.message})});
$('logout').addEventListener('click',function(){busy($('logout'),'A sair…',api('POST','/logout')).then(function(){show(false)}).catch(function(){show(false)})});

/* separadores */
var TABS=['quotes','posts','services','account'];
document.querySelectorAll('[data-tab]').forEach(function(b){b.addEventListener('click',function(){
  document.querySelectorAll('[data-tab]').forEach(function(x){x.setAttribute('aria-selected',x===b)});
  TABS.forEach(function(t){$('tab-'+t).classList.toggle('hidden',t!==b.dataset.tab)});
  if(b.dataset.tab==='quotes')loadQuotes(true)})});
document.querySelectorAll('[data-close]').forEach(function(b){b.addEventListener('click',function(){b.closest('dialog').close()})});

/* orçamentos */
var quoteCache=[],curQuote=null,loadedOnce={};
function badge(){var n=quoteCache.filter(function(q){return q.status==='novo'}).length;$('qBadge').textContent=n;$('qBadge').classList.toggle('hidden',!n)}
function loadQuotes(showSkel){
  var box=$('quoteList');if(showSkel||!loadedOnce.q)skeleton(box,3);
  return api('GET','/quotes').then(function(rows){
    loadedOnce.q=true;quoteCache=rows;badge();box.textContent='';
    if(!rows.length){box.appendChild(el('div','empty','Ainda não há pedidos de orçamento. Quando alguém preencher o formulário do site, aparece aqui.'));return}
    rows.forEach(function(q){
      var r=el('div','row'+(q.status==='novo'?' unread':'')),l=el('div');
      l.appendChild(el('div','t',q.name));
      var m=el('div','m');
      m.appendChild(el('span','tag '+(q.status==='novo'?'new':q.status==='concluido'?'done':''),QST[q.status]||q.status));
      m.appendChild(document.createTextNode(q.service+' · '+dt(q.created_at)));
      l.appendChild(m);r.appendChild(l);
      var a=el('div','acts'),vb=el('button','btn ghost sm','Ver pedido');
      vb.onclick=function(){openQuote(q)};a.appendChild(vb);r.appendChild(a);box.appendChild(r)});
  }).catch(function(e){box.textContent='';box.appendChild(el('div','empty',e.message))});
}
function dl(parent,k,v,link){parent.appendChild(el('dt',null,k));var d=el('dd');if(link){var a=el('a',null,v);a.href=link;if(/^https/.test(link)){a.target='_blank';a.rel='noopener'}d.appendChild(a)}else d.textContent=v;parent.appendChild(d)}
function openQuote(q){
  curQuote=q;$('qErr').textContent='';$('qStatus').value=q.status;
  var b=$('qBody');b.textContent='';var w=el('div','qd');
  w.appendChild(el('h3',null,q.name));w.appendChild(el('div','hint',dt(q.created_at)));
  var d=el('dl');
  dl(d,'E-mail',q.email,'mailto:'+q.email);dl(d,'Telefone',q.phone,'tel:'+q.phone.replace(/[^+0-9]/g,''));
  if(q.company)dl(d,'Empresa',q.company);dl(d,'Serviço',q.service);
  d.appendChild(el('dt',null,'Descrição'));var dd=el('dd');dd.appendChild(el('div','desc',q.description));d.appendChild(dd);
  w.appendChild(d);
  var digits=q.phone.replace(/[^0-9]/g,'');if(digits.length&&q.phone.trim().charAt(0)!=='+'&&digits.length===9)digits='244'+digits;
  var lk=el('div','links'),wa=el('a','btn ghost sm','WhatsApp');wa.href='https://wa.me/'+digits;wa.target='_blank';wa.rel='noopener';lk.appendChild(wa);
  var em=el('a','btn ghost sm','Responder por e-mail');em.href='mailto:'+q.email+'?subject='+encodeURIComponent('Orçamento — Wulu Software');lk.appendChild(em);
  w.appendChild(lk);b.appendChild(w);$('quoteDlg').showModal();
}
$('qSave').addEventListener('click',function(){
  busy($('qSave'),'A guardar…',api('PUT','/quotes/'+curQuote.id,{status:$('qStatus').value})).then(function(){$('quoteDlg').close();loadQuotes();toast('Guardado')}).catch(function(x){$('qErr').textContent=x.message})});
$('qDel').addEventListener('click',function(){
  if(!confirm('Apagar o pedido de "'+curQuote.name+'"? Esta acção não pode ser desfeita.'))return;
  busy($('qDel'),'A apagar…',api('DELETE','/quotes/'+curQuote.id)).then(function(){$('quoteDlg').close();loadQuotes();toast('Apagado')}).catch(function(x){$('qErr').textContent=x.message})});
$('reloadQuotes').addEventListener('click',function(){busy($('reloadQuotes'),'A actualizar…',loadQuotes(false))});
setInterval(function(){if(!$('app').classList.contains('hidden')&&!document.hidden&&!$('tab-quotes').classList.contains('hidden'))loadQuotes(false)},90000);

/* publicações */
var postId=null,postImage='';
function setImg(u){$('pImg').value=u||'';previewImg()}
function previewImg(){var u=$('pImg').value.trim();postImage=u;$('imgErr').textContent='';$('imgBox').classList.toggle('hidden',!u);if(u)$('imgPrev').src=u}
$('pImg').addEventListener('input',previewImg);
$('imgPrev').addEventListener('error',function(){if($('pImg').value.trim())$('imgErr').textContent='Não foi possível carregar esta imagem. Confirme o link.'});
function loadPosts(){var box=$('postList');if(!loadedOnce.p)skeleton(box,3);return api('GET','/posts').then(function(rows){
  loadedOnce.p=true;box.textContent='';
  if(!rows.length){box.appendChild(el('div','empty','Ainda não há publicações. Crie a primeira.'));return}
  rows.forEach(function(p){
    var r=el('div','row'),l=el('div');
    l.appendChild(el('div','t',p.title));
    var m=el('div','m');
    m.appendChild(el('span','tag '+(p.status==='publicado'?'pub':'off'),p.status==='publicado'?'Publicado':'Rascunho'));
    m.appendChild(el('span','tag',TYPE[p.type]||p.type));
    m.appendChild(document.createTextNode((p.category?p.category+' · ':'')+dt(p.created_at).split(' ')[0]));
    l.appendChild(m);r.appendChild(l);
    var a=el('div','acts'),eb=el('button','btn ghost sm','Editar'),db=el('button','btn danger sm','Apagar');
    eb.onclick=function(){busy(eb,'A abrir…',openPost(p.id))};
    db.onclick=function(){if(confirm('Apagar "'+p.title+'"? Esta acção não pode ser desfeita.'))busy(db,'A apagar…',api('DELETE','/posts/'+p.id)).then(loadPosts).catch(function(x){toast(x.message)})};
    a.appendChild(eb);a.appendChild(db);r.appendChild(a);box.appendChild(r)})}).catch(function(e){box.textContent='';box.appendChild(el('div','empty',e.message))})}
function openPost(id){
  postId=id;$('postErr').textContent='';$('aiMsg').textContent='';$('aiTopic').value=$('aiNotes').value='';
  function fill(p){$('postTitleH').textContent=id?'Editar publicação':'Nova publicação';
    $('pType').value=p.type||'artigo';$('pStatus').value=p.status||'rascunho';$('pTitle').value=p.title||'';
    $('pCat').value=p.category||'';setImg(p.image||'');$('pSum').value=p.summary||'';$('pBody').value=p.body||'';$('postDlg').showModal()}
  return id?api('GET','/posts/'+id).then(fill).catch(function(x){toast(x.message)}):Promise.resolve(fill({}));
}
$('newPost').addEventListener('click',function(){openPost(null)});
$('postForm').addEventListener('submit',function(e){e.preventDefault();
  var b={type:$('pType').value,status:$('pStatus').value,title:$('pTitle').value,category:$('pCat').value,summary:$('pSum').value,body:$('pBody').value,image:postImage};
  busy($('postForm').querySelector('.foot .btn:not(.ghost)'),'A guardar…',postId?api('PUT','/posts/'+postId,b):api('POST','/posts',b)).then(function(){$('postDlg').close();loadPosts();toast('Guardado')}).catch(function(x){$('postErr').textContent=x.message})});

/* gerar com IA */
$('aiGo').addEventListener('click',function(){
  var topic=$('aiTopic').value.trim();
  if(topic.length<5){$('aiMsg').textContent='Descreva o tema primeiro.';return}
  if($('pBody').value.trim()&&!confirm('Isto vai substituir o título, resumo e texto actuais. Continuar?'))return;
  $('aiMsg').textContent='A escrever… pode demorar até um minuto.';$('postErr').textContent='';
  busy($('aiGo'),'A gerar…',api('POST','/ai/article',{topic:topic,notes:$('aiNotes').value,type:$('pType').value})).then(function(d){
    $('pTitle').value=d.title||$('pTitle').value;if(d.category)$('pCat').value=d.category;
    $('pSum').value=d.summary||'';$('pBody').value=d.body||'';$('pStatus').value='rascunho';
    $('aiMsg').textContent='Pronto. Reveja o texto e guarde como rascunho ou publique.';
  }).catch(function(x){$('aiMsg').textContent='';$('postErr').textContent=x.message});
});

/* serviços */
var svcId=null,svcCache=[];
function loadSvc(){var box=$('svcList');if(!loadedOnce.s)skeleton(box,3);return api('GET','/services').then(function(rows){
  loadedOnce.s=true;svcCache=rows;box.textContent='';
  if(!rows.length){box.appendChild(el('div','empty','Ainda não há serviços. Adicione o primeiro com o seu preço.'));return}
  rows.forEach(function(s){
    var r=el('div','row'),l=el('div');
    l.appendChild(el('div','t',s.name));
    var m=el('div','m');
    m.appendChild(el('span','tag '+(s.active?'pub':'off'),s.active?'Visível':'Oculto'));
    m.appendChild(el('span','price',(s.price!=null&&s.price_note?s.price_note+' ':'')+kz(s.price)));
    l.appendChild(m);r.appendChild(l);
    var a=el('div','acts'),eb=el('button','btn ghost sm','Editar'),db=el('button','btn danger sm','Apagar');
    eb.onclick=function(){openSvc(s)};
    db.onclick=function(){if(confirm('Apagar o serviço "'+s.name+'"?'))busy(db,'A apagar…',api('DELETE','/services/'+s.id)).then(loadSvc).catch(function(x){toast(x.message)})};
    a.appendChild(eb);a.appendChild(db);r.appendChild(a);box.appendChild(r)})}).catch(function(e){box.textContent='';box.appendChild(el('div','empty',e.message))})}
function openSvc(s){
  svcId=s?s.id:null;s=s||{active:1,sort_order:svcCache.length+1};$('svcErr').textContent='';
  $('svcTitleH').textContent=svcId?'Editar serviço':'Novo serviço';
  $('sName').value=s.name||'';$('sDesc').value=s.description||'';$('sPrice').value=s.price==null?'':s.price;
  $('sNote').value=s.price_note||'';$('sOrder').value=s.sort_order||0;$('sActive').checked=!!s.active;$('svcDlg').showModal();
}
$('newSvc').addEventListener('click',function(){openSvc(null)});
$('svcForm').addEventListener('submit',function(e){e.preventDefault();
  var b={name:$('sName').value,description:$('sDesc').value,price:$('sPrice').value,price_note:$('sNote').value,sort_order:$('sOrder').value,active:$('sActive').checked};
  busy($('svcForm').querySelector('.foot .btn:not(.ghost)'),'A guardar…',svcId?api('PUT','/services/'+svcId,b):api('POST','/services',b)).then(function(){$('svcDlg').close();loadSvc();toast('Guardado')}).catch(function(x){$('svcErr').textContent=x.message})});

/* conta */
$('pwForm').addEventListener('submit',function(e){e.preventDefault();$('pwErr').textContent='';
  busy($('pwForm').querySelector('button'),'A guardar…',api('POST','/password',{current:$('pc').value,next:$('pn').value})).then(function(){$('pc').value=$('pn').value='';toast('Palavra-passe alterada')}).catch(function(x){$('pwErr').textContent=x.message})});

function start(){show(true);loadQuotes(true);loadPosts();loadSvc()}
api('GET','/me').then(start).catch(function(){show(false)});
})();
