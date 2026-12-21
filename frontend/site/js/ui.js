// Melhorias comuns a todas as páginas: link "saltar para o conteúdo" e botão de WhatsApp.
(function(){
var main=document.querySelector('main')||document.getElementById('inicio');
if(main){
  if(!main.id)main.id='conteudo';
  main.setAttribute('tabindex','-1');
  var s=document.createElement('a');s.className='skip';s.href='#'+main.id;s.textContent='Saltar para o conteúdo';
  document.body.insertBefore(s,document.body.firstChild);
}
var w=document.createElement('a');
w.className='wa-fab';w.target='_blank';w.rel='noopener';
w.href='https://wa.me/244949279092?text='+encodeURIComponent('Olá, gostaria de pedir um orçamento à Wulu Software.');
w.setAttribute('aria-label','Falar connosco no WhatsApp');
w.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.25-1.5A9.9 9.9 0 1 0 12.04 2zm0 1.8a8.1 8.1 0 1 1-4.3 15l-.3-.2-3.1.9.9-3-.2-.3A8.1 8.1 0 0 1 12.04 3.8zm-3 3.7c-.2 0-.5.1-.7.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.7.5 0 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3l-1.9-.9c-.3-.1-.4-.1-.6.1l-.8 1c-.2.2-.3.2-.6.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.5l-.9-2.1c-.2-.5-.4-.5-.6-.5z"/></svg><span>WhatsApp</span>';
document.body.appendChild(w);
// Esc fecha o menu móvel; ano do rodapé automático
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape')return;
  var m=document.getElementById('mobileMenu'),b=document.getElementById('burger');
  if(m&&m.classList.contains('open')){m.classList.remove('open');if(b){b.classList.remove('open');b.setAttribute('aria-expanded','false');b.focus()}document.body.style.overflow=''}
});
var y=document.getElementById('year');if(y)y.textContent=new Date().getFullYear();
})();
