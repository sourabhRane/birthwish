/* ============================================================
   SHARED ACROSS ALL THREE PAGES
   ============================================================ */
const $ = (s,ctx=document)=>ctx.querySelector(s);
const $$ = (s,ctx=document)=>Array.from(ctx.querySelectorAll(s));

/* ---------- ambient starfield canvas ---------- */
(function ambientCanvas(){
  const canvas = document.getElementById('particle-canvas');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  function resize(){canvas.width=window.innerWidth;canvas.height=window.innerHeight;}
  resize(); window.addEventListener('resize',resize);
  const count = window.innerWidth < 600 ? 60 : 120;
  const stars = Array.from({length:count},()=>({
    x:Math.random()*canvas.width,
    y:Math.random()*canvas.height,
    r:Math.random()*1.4+0.3,
    a:Math.random(),
    da:(Math.random()*0.01+0.003)*(Math.random()>0.5?1:-1)
  }));
  function loop(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    stars.forEach(s=>{
      s.a += s.da;
      if(s.a<0||s.a>1) s.da*=-1;
      ctx.beginPath();
      ctx.arc(s.x,s.y,s.r,0,Math.PI*2);
      ctx.fillStyle = `rgba(248,250,252,${Math.max(0,s.a)})`;
      ctx.fill();
    });
    requestAnimationFrame(loop);
  }
  loop();
})();

/* ---------- cursor dot + magnetic buttons ---------- */
(function cursorFx(){
  const dot = document.getElementById('cursor-dot');
  if(!dot) return;
  const isTouch = window.matchMedia('(pointer:coarse)').matches;
  if(isTouch){ dot.style.display='none'; return; }
  window.addEventListener('pointermove', e=>{
    dot.style.left = e.clientX+'px';
    dot.style.top = e.clientY+'px';
  });
  $$('.btn-luxury, .btn-send').forEach(el=>{
    el.addEventListener('pointerenter',()=>{dot.style.width='26px';dot.style.height='26px';dot.style.background='rgba(255,209,102,.7)';});
    el.addEventListener('pointerleave',()=>{dot.style.width='8px';dot.style.height='8px';dot.style.background='var(--primary)';});
    el.addEventListener('pointermove', e=>{
      const r = el.getBoundingClientRect();
      const relX = (e.clientX-(r.left+r.width/2))*0.12;
      const relY = (e.clientY-(r.top+r.height/2))*0.12;
      el.style.transform = `translate(${relX}px, ${relY}px)`;
    });
    el.addEventListener('pointerleave', ()=>{ el.style.transform=''; });
  });
})();

/* ---------- page transition (circular wipe) ---------- */
function revealPage(){
  const overlay = document.getElementById('page-transition');
  if(!overlay) return;
  overlay.classList.add('reveal-init');
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      overlay.classList.add('reveal');
      overlay.classList.remove('reveal-init');
    });
  });
}
function goToPage(url, evt){
  const overlay = document.getElementById('page-transition');
  if(!overlay){ window.location.href = url; return; }
  let ox = '50%', oy = '50%';
  if(evt){
    ox = evt.clientX + 'px';
    oy = evt.clientY + 'px';
  }
  overlay.style.setProperty('--ox', ox);
  overlay.style.setProperty('--oy', oy);
  overlay.classList.add('cover');
  playTone(520,.18);
  setTimeout(()=>{ window.location.href = url; }, 850);
}
window.addEventListener('DOMContentLoaded', revealPage);

/* ---------- synthesized ambience (no external audio files) ---------- */
let audioCtx = null;
let ambienceOn = sessionStorage.getItem('ambienceOn') === '1';
let ambienceNodes = [];
function ensureAudio(){
  if(!audioCtx){ audioCtx = new (window.AudioContext||window.webkitAudioContext)(); }
}
function playTone(freq, duration){
  try{
    ensureAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, audioCtx.currentTime+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime+duration);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime+duration+0.05);
  }catch(err){}
}
function startAmbience(){
  ensureAudio();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type='sine'; osc.frequency.value = 220;
  gain.gain.value = 0.018;
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start();
  ambienceNodes.push({osc,gain});
}
function stopAmbience(){
  ambienceNodes.forEach(n=>{ try{n.osc.stop();}catch(e){} });
  ambienceNodes = [];
}
window.addEventListener('DOMContentLoaded', ()=>{
  const toggle = document.getElementById('music-toggle');
  if(!toggle) return;
  toggle.textContent = ambienceOn ? '🔊' : '🔇';
  toggle.addEventListener('click', ()=>{
    ensureAudio();
    ambienceOn = !ambienceOn;
    sessionStorage.setItem('ambienceOn', ambienceOn ? '1':'0');
    toggle.textContent = ambienceOn ? '🔊':'🔇';
    if(ambienceOn){ startAmbience(); } else { stopAmbience(); }
  });
});
