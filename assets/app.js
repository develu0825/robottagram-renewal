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
    function step(){var s=track.querySelector('.slide');return (s?s.offsetWidth:320)+22;}
    function upd(){
      var max=track.scrollWidth-track.clientWidth;
      var ratio=max>0?track.scrollLeft/max:0;
      var vis=Math.max(.18,track.clientWidth/track.scrollWidth);
      if(bar){bar.style.width=(vis*100)+'%';bar.style.left=(ratio*(100-vis*100))+'%';}
      if(prev)prev.disabled=track.scrollLeft<=2;
      if(next)next.disabled=track.scrollLeft>=max-2;
    }
    if(prev)prev.addEventListener('click',function(){track.scrollLeft-=step();});
    if(next)next.addEventListener('click',function(){track.scrollLeft+=step();});
    track.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
  }
})();
