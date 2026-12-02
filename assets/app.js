(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(function(){document.body.classList.add('loaded');});
  var hdr=document.getElementById('hdr');
  if(hdr)addEventListener('scroll',function(){hdr.classList.toggle('scrolled',scrollY>20);},{passive:true});
  var b=document.getElementById('burger'),dr=document.getElementById('drawer');
  if(b)b.addEventListener('click',function(){var o=document.body.classList.toggle('menu');b.setAttribute('aria-expanded',o);});
  if(dr)dr.addEventListener('click',function(e){if(e.target.closest('a'))document.body.classList.remove('menu');});

  // reveal
  var rev=document.querySelectorAll('.reveal');
  if(!reduce&&'IntersectionObserver'in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.2});
    rev.forEach(function(el){io.observe(el);});
  }else{rev.forEach(function(el){el.classList.add('in');});}

  // carousel
  var track=document.getElementById('track'),prev=document.getElementById('prev'),next=document.getElementById('next'),bar=document.getElementById('bar');
  if(track){
    function step(){var sl=track.querySelector('.slide');return (sl?sl.offsetWidth:320)+22;}
    function upd(){var max=track.scrollWidth-track.clientWidth;var ratio=max>0?track.scrollLeft/max:0;var vis=Math.max(.18,track.clientWidth/track.scrollWidth);
      if(bar){bar.style.width=(vis*100)+'%';bar.style.left=(ratio*(100-vis*100))+'%';}
      if(prev)prev.disabled=track.scrollLeft<=2;if(next)next.disabled=track.scrollLeft>=max-2;}
    if(prev)prev.addEventListener('click',function(){track.scrollLeft-=step();});
    if(next)next.addEventListener('click',function(){track.scrollLeft+=step();});
    track.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
  }

  // ===== trial modal =====
  var modal=document.createElement('div');
  modal.className='modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','체험수업 신청');
  modal.innerHTML=''
   +'<div class="ov" data-close></div>'
   +'<div class="panel">'
   +'<button class="x" data-close aria-label="닫기">&times;</button>'
   +'<div class="mbody">'
   +'<div class="mlab">Trial Class</div>'
   +'<h3>체험수업 신청</h3>'
   +'<p class="sub">연락처를 남겨주시면 담당자가 확인 후 희망 시간에 맞춰 연락드립니다.</p>'
   +'<form id="trialForm" novalidate>'
   +'<input name="name" required placeholder="학생 이름">'
   +'<div class="frow"><input name="age" placeholder="학년 / 나이"><input name="phone" required placeholder="보호자 연락처" inputmode="tel"></div>'
   +'<select name="campus"><option value="">캠퍼스 선택</option><option>인천 캠퍼스</option><option>김포 캠퍼스</option></select>'
   +'<button class="sub-btn" type="submit">신청하기</button>'
   +'</form>'
   +'<div class="alt"><a class="call" href="tel:0325551225">전화 상담</a><a class="kakao" href="tel:0318049343">카카오 상담</a></div>'
   +'</div>'
   +'<div class="done"><div class="ic"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#fff" stroke-width="2.4"><path d="M5 13l5 5 11-11"/></svg></div>'
   +'<h3>신청이 접수되었습니다</h3><p>담당자가 확인 후 남겨주신 연락처로 안내드리겠습니다.</p></div>'
   +'</div>';
  document.body.appendChild(modal);
  var lastFocus=null;
  function open(e){if(e)e.preventDefault();lastFocus=document.activeElement;modal.classList.add('show');document.body.classList.add('modal-open');var i=modal.querySelector('input');if(i&&!reduce)setTimeout(function(){i.focus();},260);}
  function close(){modal.classList.remove('show');document.body.classList.remove('modal-open');setTimeout(function(){modal.classList.remove('sent');var f=modal.querySelector('form');if(f)f.reset();},300);if(lastFocus)lastFocus.focus();}
  // wire all #trial links (header CTA, quick, mbar, buttons)
  document.querySelectorAll('a[href$="#trial"]').forEach(function(a){a.addEventListener('click',open);});
  modal.addEventListener('click',function(e){if(e.target.hasAttribute('data-close'))close();});
  addEventListener('keydown',function(e){if(e.key==='Escape'&&modal.classList.contains('show'))close();});
  var form=modal.querySelector('#trialForm');
  form.addEventListener('submit',function(e){e.preventDefault();
    var n=form.name.value.trim(),p=form.phone.value.trim();
    if(!n||!p){(n?form.phone:form.name).focus();return;}
    modal.classList.add('sent');
  });
})();
