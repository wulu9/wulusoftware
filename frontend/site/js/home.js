(function(){
"use strict";
var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- NAV ---------- */
var nav = document.getElementById('nav');
function onScrollNav(){ nav.classList.toggle('scrolled', window.scrollY > 40); }
window.addEventListener('scroll', onScrollNav, {passive:true}); onScrollNav();

/* ---------- MOBILE MENU ---------- */
var burger = document.getElementById('burger'), mMenu = document.getElementById('mobileMenu');
function toggleMenu(force){
  var open = force !== undefined ? force : !mMenu.classList.contains('open');
  mMenu.classList.toggle('open', open);
  burger.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', function(){ toggleMenu(); });
mMenu.querySelectorAll('a').forEach(function(a, i){
  a.style.transitionDelay = (0.06 * i) + 's';
  a.addEventListener('click', function(){ toggleMenu(false); });
});

/* ---------- SMOOTH ANCHOR SCROLL ---------- */
document.querySelectorAll('a[href^="#"]').forEach(function(a){
  a.addEventListener('click', function(e){
    var id = a.getAttribute('href');
    if(id.length < 2) return;
    var t = document.querySelector(id);
    if(!t) return;
    e.preventDefault();
    var y = t.getBoundingClientRect().top + window.scrollY - 66;
    window.scrollTo({top:y, behavior: reduceMotion ? 'auto' : 'smooth'});
    history.replaceState(null, '', id);
  });
});

/* ---------- SCROLL REVEAL ---------- */
var io = new IntersectionObserver(function(entries){
  entries.forEach(function(en){
    if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); }
  });
},{threshold:.12, rootMargin:'0px 0px -6% 0px'});
document.querySelectorAll('.reveal').forEach(function(el){ io.observe(el); });

/* ---------- ACTIVE SECTION SPY ---------- */
var navLinks = document.querySelectorAll('.nav-links a');
var spy = new IntersectionObserver(function(entries){
  entries.forEach(function(en){
    if(en.isIntersecting){
      navLinks.forEach(function(l){ l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id); });
    }
  });
},{rootMargin:'-40% 0px -55% 0px'});
['inicio','solucoes','projectos','sobre','orcamento'].forEach(function(id){
  var el = document.getElementById(id); if(el) spy.observe(el);
});

/* ---------- HERO WORD ANIMATION ---------- */
var h1 = document.getElementById('heroTitle');
(function(){
  var nodes = Array.prototype.slice.call(h1.childNodes);
  h1.innerHTML = '';
  nodes.forEach(function(n){
    if(n.nodeType === 3){
      n.textContent.split(/\s+/).filter(Boolean).forEach(function(w){
        var s = document.createElement('span'); s.className='w'; s.textContent=w;
        if(/^[.,;:!?]+$/.test(w) && h1.lastChild && h1.lastChild.nodeType===3) h1.removeChild(h1.lastChild);
        h1.appendChild(s); h1.appendChild(document.createTextNode(' '));
      });
    } else {
      var cls = n.className || '';
      n.textContent.split(/\s+/).filter(Boolean).forEach(function(w){
        var s = document.createElement('span'); s.className='w ' + cls; s.textContent=w;
        h1.appendChild(s); h1.appendChild(document.createTextNode(' '));
      });
    }
  });
  var words = h1.querySelectorAll('.w');
  words.forEach(function(w,i){ w.style.transitionDelay = (0.08 * i) + 's'; });
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ h1.classList.add('play'); }); });
})();

/* ---------- SOLUTIONS STICKY SCROLLER ---------- */
var wrap = document.querySelector('.sol-wrap'),
    steps = document.querySelectorAll('.sol-step'),
    frames = document.querySelectorAll('.sol-frame'),
    rail = document.querySelectorAll('#solRail a'),
    dots = document.querySelectorAll('.sol-dots button'),
    prog = document.getElementById('solProgress'),
    framesHome = document.querySelector('.sol-visual'),
    current = 0, ticking = false, arrangedMobile = null;

function arrange(mode){
  if(mode === arrangedMobile) return;
  arrangedMobile = mode;
  frames.forEach(function(f){
    var host = mode === 'mobile'
      ? document.querySelector('.sol-step[data-step="'+f.dataset.frame+'"]')
      : framesHome;
    if(host && f.parentElement !== host) host.insertBefore(f, host.firstChild);
  });
}
function syncLayout(){ arrange(isMobile() ? 'mobile' : 'desktop'); }
syncLayout();

function isMobile(){ return window.matchMedia('(max-width:1080px)').matches; }
function setStep(n){
  n = Math.max(0, Math.min(4, n));
  if(n === current) return;
  current = n;
  steps.forEach(function(s){ s.classList.toggle('active', +s.dataset.step === n); });
  frames.forEach(function(f){ f.classList.toggle('active', +f.dataset.frame === n); });
  rail.forEach(function(r){ r.classList.toggle('on', +r.dataset.step === n); });
  dots.forEach(function(d){ d.classList.toggle('on', +d.dataset.goto === n); });
  prog.innerHTML = 'STEP <b>0' + n + '</b> / 04';
}
function onSolScroll(){
  ticking = false;
  if(isMobile()) return;
  var r = wrap.getBoundingClientRect();
  var total = wrap.offsetHeight - window.innerHeight;
  var p = Math.min(1, Math.max(0, -r.top / total));
  setStep(Math.floor(p * 5));
}
window.addEventListener('scroll', function(){
  if(!ticking){ ticking = true; requestAnimationFrame(onSolScroll); }
},{passive:true});
window.addEventListener('resize', function(){ syncLayout(); onSolScroll(); onProcScroll(); });
onSolScroll();

/* direct navigation */
function gotoStep(n){
  if(isMobile()){
    var target = document.querySelector('.sol-frame[data-frame="'+n+'"]');
    if(target){
      var y = target.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({top:y, behavior: reduceMotion ? 'auto' : 'smooth'});
    }
    setStep(n); return;
  }
  var total = wrap.offsetHeight - window.innerHeight;
  var top = wrap.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({top: top + total * (n / 5) + 4, behavior: reduceMotion ? 'auto' : 'smooth'});
}
document.querySelectorAll('[data-goto]').forEach(function(b){
  b.addEventListener('click', function(){ gotoStep(+b.dataset.goto); });
});
rail.forEach(function(r){
  r.addEventListener('click', function(e){ e.preventDefault(); gotoStep(+r.dataset.step); });
});

/* ---------- PROCESS PROGRESS ---------- */
var pTrack = document.getElementById('pTrack'), pFill = document.getElementById('pFill'), pSteps = document.querySelectorAll('.p-step');
function onProcScroll(){
  var r = pTrack.getBoundingClientRect();
  var vh = window.innerHeight;
  var p = Math.min(1, Math.max(0, (vh * .82 - r.top) / (r.height + vh * .2)));
  var desktop = !isMobile();
  if(desktop){ pFill.style.width = (p * 100) + '%'; pFill.style.height = '1px'; }
  else { pFill.style.width = '1px'; pFill.style.height = (p * 100) + '%'; }
  pSteps.forEach(function(s,i){ s.classList.toggle('lit', p * 5 > i); });
}
window.addEventListener('scroll', function(){ requestAnimationFrame(onProcScroll); }, {passive:true});
onProcScroll();

/* ---------- QUOTE FORM ---------- */
var qForm = document.getElementById('quoteForm'), qStatus = document.getElementById('quoteStatus');
function setErr(input, bad){ input.closest('.f-group').classList.toggle('err', bad); return !bad; }
qForm.addEventListener('submit', function(e){
  e.preventDefault();
  var ok = true;
  var name = document.getElementById('fName'),
      email = document.getElementById('fEmail'),
      phone = document.getElementById('fPhone'),
      svc = document.getElementById('fService'),
      desc = document.getElementById('fDesc');
  ok = setErr(name, name.value.trim().length < 3) && ok;
  ok = setErr(email, !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) && ok;
  ok = setErr(phone, !/^[+0-9()\-\s]{7,}$/.test(phone.value.trim())) && ok;
  ok = setErr(svc, !svc.value) && ok;
  ok = setErr(desc, desc.value.trim().length < 20) && ok;
  if(!ok){ qStatus.className = 'form-status'; return; }
  var btn = qForm.querySelector('button[type=submit]'), label = btn.textContent;
  btn.disabled = true; btn.classList.add('loading'); btn.textContent = 'A enviar…';
  qStatus.className = 'form-status wait';
  qStatus.textContent = 'A enviar o seu pedido…';
  var ctrl = new AbortController(), to = setTimeout(function(){ ctrl.abort(); }, 75000);
  fetch((window.WULU_API || '') + '/api/quotes', {
    method: 'POST', headers: {'Content-Type': 'application/json'}, signal: ctrl.signal,
    body: JSON.stringify({
      name: name.value.trim(), email: email.value.trim(), phone: phone.value.trim(),
      company: document.getElementById('fCompany').value.trim(), service: svc.value,
      description: desc.value.trim(), website: document.getElementById('fWebsite').value
    })
  }).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(d){
      if(!r.ok) throw new Error(d.error || 'Não foi possível enviar o pedido.');
      return d;
    });
  }).then(function(){
    qForm.reset();
    qStatus.className = 'form-status ok'; qStatus.textContent = '';
    var st = document.createElement('strong'); st.textContent = 'Pedido enviado com sucesso.';
    qStatus.appendChild(st); qStatus.appendChild(document.createElement('br'));
    qStatus.appendChild(document.createTextNode('Obrigado! Respondemos o mais depressa possível por e-mail ou telefone.'));
  }).catch(function(err){
    var m = err.name === 'AbortError' ? 'O servidor demorou demasiado a responder.'
          : err instanceof TypeError ? 'Sem ligação ao servidor.' : err.message;
    qStatus.className = 'form-status bad';
    qStatus.textContent = m + ' Tente de novo, escreva para wulucomercial@gmail.com ou ligue +244 949 279 092.';
  }).then(function(){
    clearTimeout(to); btn.disabled = false; btn.classList.remove('loading'); btn.textContent = label;
    qStatus.scrollIntoView({behavior: reduceMotion ? 'auto' : 'smooth', block:'center'});
  });
});
qForm.querySelectorAll('input,select,textarea').forEach(function(el){
  el.addEventListener('input', function(){ el.closest('.f-group').classList.remove('err'); });
});

/* ---------- HERO PARALLAX (desktop, motion allowed) ---------- */
if(!reduceMotion && !isMobile()){
  var heroBg = document.querySelector('.hero-bg');
  window.addEventListener('scroll', function(){
    var y = window.scrollY;
    if(y < window.innerHeight){
      heroBg.style.transform = 'translateY(' + (y * .18) + 'px)';
    }
  }, {passive:true});
}
})();
