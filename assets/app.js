(function(){
  // 체험신청 → 업체 카카오(알림톡)로 전송하는 백엔드 주소.
  // Vercel 배포 후 발급된 주소로 채워주세요. 예: 'https://robottagram.vercel.app/api/trial'
  // 비워두면(미설정) 기존처럼 접수 화면만 표시됩니다.
  var TRIAL_ENDPOINT=window.TRIAL_ENDPOINT||'https://robottagram-renewal.vercel.app/api/trial';
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(function(){document.body.classList.add('loaded');});
  var hdr=document.getElementById('hdr');
  if(hdr)addEventListener('scroll',function(){hdr.classList.toggle('scrolled',scrollY>20);},{passive:true});
  var b=document.getElementById('burger'),dr=document.getElementById('drawer');
  if(b)b.addEventListener('click',function(){var o=document.body.classList.toggle('menu');b.setAttribute('aria-expanded',o);});
  if(dr)dr.addEventListener('click',function(e){if(e.target.closest('a'))document.body.classList.remove('menu');});

  var rev=document.querySelectorAll('.reveal');
  if(!reduce&&'IntersectionObserver'in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.2});
    rev.forEach(function(el){io.observe(el);});
  }else{rev.forEach(function(el){el.classList.add('in');});}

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

  document.querySelectorAll('.rows .row').forEach(function(r){r.addEventListener('click',function(){location.href='curriculum.html';});});

  // ===== trial modal =====
  var times='';['13:00','14:00','15:00','16:00','17:00','18:00'].forEach(function(t){times+='<option>'+t+'</option>';});
  var courses='';['잘 모르겠어요 / 상담 후 결정','주니어 로봇','시니어 로봇','파이썬','포트폴리오'].forEach(function(c){courses+='<option>'+c+'</option>';});
  var modal=document.createElement('div');
  modal.className='modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','체험수업 신청');
  modal.innerHTML=''
   +'<div class="ov" data-close></div>'
   +'<div class="panel">'
   +'<button class="x" data-close aria-label="닫기">&times;</button>'
   +'<div class="mbody">'
   +'<div class="mlab">Trial Class</div><h3>체험수업 신청</h3>'
   +'<p class="sub">신청 정보를 남겨주시면 담당자가 확인 후 희망 시간에 맞춰 연락드립니다.</p>'
   +'<form id="trialForm" novalidate>'
   +'<label>캠퍼스 *<select name="campus" required><option value="">선택하세요</option><option>인천 캠퍼스</option><option>김포 캠퍼스</option></select></label>'
   +'<div class="frow"><label>학생 이름 *<input name="name" required></label>'
   +'<label>학년 / 나이 *<input name="age" required placeholder="예: 초등 4학년"></label></div>'
   +'<label>보호자 연락처 *<input name="phone" required inputmode="tel" placeholder="010-0000-0000"></label>'
   +'<div class="frow"><label>희망 날짜 *<input name="date" required type="date"></label>'
   +'<label>희망 시간 *<select name="time" required><option value="">선택하세요</option>'+times+'</select></label></div>'
   +'<label>관심 과정<select name="course">'+courses+'</select></label>'
   +'<label>남기실 내용<textarea name="memo" rows="3" placeholder="로봇·코딩 경험, 가능한 다른 시간, 궁금한 점 등을 적어주세요."></textarea></label>'
   +'<label class="consent"><input type="checkbox" name="agree" required><span>체험수업 상담 및 일정 안내를 위한 개인정보 수집·이용에 동의합니다.</span></label>'
   +'<button class="sub-btn" type="submit">체험수업 신청하기</button>'
   +'</form>'
   +'<div class="alt"><a class="call" href="tel:0325551225">인천 032-555-1225</a><a class="call" href="tel:0318049343">김포 031-8049-3443</a></div>'
   +'<p class="mnote">수업 중에는 전화 연결이 어려울 수 있어요. 신청을 남겨주시면 확인 후 연락드립니다.</p>'
   +'</div>'
   +'<div class="done"><div class="ic"><svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="#fff" stroke-width="2.4"><path d="M5 13l5 5 11-11"/></svg></div>'
   +'<h3>신청이 접수되었습니다</h3><p>담당자가 확인 후 남겨주신 연락처로 안내드리겠습니다.</p></div>'
   +'</div>';
  document.body.appendChild(modal);
  var lastFocus=null;
  function open(e){if(e)e.preventDefault();lastFocus=document.activeElement;modal.classList.add('show');document.body.classList.add('modal-open');var i=modal.querySelector('select,input');if(i&&!reduce)setTimeout(function(){i.focus();},260);}
  function close(){modal.classList.remove('show');document.body.classList.remove('modal-open');setTimeout(function(){modal.classList.remove('sent');var f=modal.querySelector('form');if(f)f.reset();},300);if(lastFocus)lastFocus.focus();}
  document.querySelectorAll('a[href$="#trial"]').forEach(function(a){
    if(a.textContent.trim()==='카카오')return; // 카카오 버튼은 폼이 아니라 채널 선택창으로
    a.addEventListener('click',open);
  });
  modal.addEventListener('click',function(e){if(e.target.hasAttribute('data-close'))close();});

  // ===== 카카오톡 상담: 캠퍼스(채널) 선택창 =====
  var KCH_INCHEON='http://pf.kakao.com/_XjKTn/chat',KCH_GIMPO='http://pf.kakao.com/_PenDn/chat';
  var kmodal=document.createElement('div');
  kmodal.className='modal';kmodal.setAttribute('role','dialog');kmodal.setAttribute('aria-modal','true');kmodal.setAttribute('aria-label','카카오톡 상담');
  var kbtn='display:block;text-align:center;padding:15px 18px;border-radius:12px;background:#FEE500;color:#191600;font-family:var(--head);font-weight:700;font-size:1rem';
  kmodal.innerHTML='<div class="ov" data-kclose></div>'
   +'<div class="panel">'
   +'<button class="x" data-kclose aria-label="닫기">&times;</button>'
   +'<div class="mlab">KakaoTalk</div><h3>카카오톡 상담</h3>'
   +'<p class="sub">상담하실 캠퍼스를 선택하면 카카오톡 채널로 연결됩니다.</p>'
   +'<div style="display:grid;gap:12px;margin-top:22px">'
   +'<a class="kch-btn" style="'+kbtn+'" href="'+KCH_INCHEON+'" target="_blank" rel="noopener">인천 캠퍼스 채널</a>'
   +'<a class="kch-btn" style="'+kbtn+'" href="'+KCH_GIMPO+'" target="_blank" rel="noopener">김포 캠퍼스 채널</a>'
   +'</div>'
   +'</div>';
  document.body.appendChild(kmodal);
  function kopen(e){if(e)e.preventDefault();kmodal.classList.add('show');document.body.classList.add('modal-open');}
  function kclose(){kmodal.classList.remove('show');document.body.classList.remove('modal-open');}
  kmodal.addEventListener('click',function(e){if(e.target.hasAttribute('data-kclose')){kclose();return;}if(e.target.closest('.kch-btn'))setTimeout(kclose,60);});
  [].forEach.call(document.querySelectorAll('a'),function(a){if(!a.closest('.modal')&&a.textContent.trim()==='카카오')a.addEventListener('click',kopen);});
  addEventListener('keydown',function(e){if(e.key==='Escape'){if(modal.classList.contains('show'))close();if(kmodal.classList.contains('show'))kclose();}});
  var form=modal.querySelector('#trialForm');
  function succeed(){modal.classList.add('sent');modal.querySelector('.panel').scrollTop=0;}
  form.addEventListener('submit',function(e){e.preventDefault();
    var req=['campus','name','age','phone','date','time'];
    for(var i=0;i<req.length;i++){var el=form[req[i]];if(!el.value.trim()){el.focus();el.reportValidity&&el.reportValidity();return;}}
    if(!form.agree.checked){form.agree.focus();return;}
    // 백엔드 미설정 시: 기존처럼 접수 화면만 표시(사이트는 계속 동작)
    if(!TRIAL_ENDPOINT){succeed();return;}
    var btn=form.querySelector('.sub-btn');var label=btn.textContent;
    btn.disabled=true;btn.textContent='전송 중…';
    var data={campus:form.campus.value,name:form.name.value.trim(),age:form.age.value.trim(),
      phone:form.phone.value.trim(),date:form.date.value,time:form.time.value,
      course:form.course.value,memo:form.memo.value.trim()};
    fetch(TRIAL_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(function(r){return r.ok?r.json():Promise.reject(r);})
      .then(function(res){if(res&&res.ok)succeed();else return Promise.reject(res);})
      .catch(function(){alert('죄송합니다. 신청 전송에 실패했어요.\n전화로 문의해 주세요 — 인천 032-555-1225 / 김포 031-8049-3443');})
      .then(function(){btn.disabled=false;btn.textContent=label;});
  });
})();
