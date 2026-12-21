// Menu móvel (páginas de notícias e artigo)
(function(){
var b=document.getElementById('burger'),m=document.getElementById('mobileMenu');
if(b&&m){
  b.addEventListener('click',function(){var o=!m.classList.contains('open');m.classList.toggle('open',o);b.classList.toggle('open',o);b.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':''});
  m.querySelectorAll('a').forEach(function(a,i){a.style.transitionDelay=(.06*i)+'s'});
}
})();
