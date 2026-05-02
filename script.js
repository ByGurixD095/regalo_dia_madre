window.addEventListener('DOMContentLoaded', () => {
  const world    = document.getElementById('world');
  const charDiv  = document.getElementById('character');
  const startBtn = document.getElementById('startBtn');
  const startScr = document.getElementById('startScreen');
  const music    = document.getElementById('music');
  const muteBtn  = document.getElementById('muteBtn');
  const hintText = document.getElementById('hintText');
  const progBar  = document.getElementById('progressBar');
  const cvs      = document.getElementById('particleCanvas');
  const ctx      = cvs ? cvs.getContext('2d') : null;

  if (!world || !startBtn) return;

  let pos    = 0;
  let started = false;
  let locked  = false;
  const MAX_POS = window.innerWidth * 7.6;

  const STOPS = [
    { triggerAt: 105, polaroid: 'polaroid1', anim: 'crouch', particles: 'dust'        },
    { triggerAt: 215, polaroid: 'polaroid2', anim: 'jump',   particles: 'speed'       },
    { triggerAt: 325, polaroid: 'polaroid3', anim: 'lookup', particles: 'leaves'      },
    { triggerAt: 435, polaroid: 'polaroid4', anim: 'idle',   particles: 'water'       },
    { triggerAt: 545, polaroid: 'polaroid5', anim: 'idle',   particles: 'sparkle'     },
    { triggerAt: 648, polaroid: 'polaroid6', anim: 'jump',   particles: 'butterflies' },
  ];
  const FINAL_TRIGGER = 752;
  const triggered    = new Array(STOPS.length).fill(false);
  let finalTriggered = false;

  /* ═══════════════════════════════
     INTRO CINEMATOGRÁFICO
  ═══════════════════════════════ */
  const introChar    = document.getElementById('introChar');
  const introBubble  = document.getElementById('introBubble');
  const introContent = document.getElementById('introContent');
  const petalsBg     = document.getElementById('petalsBg');

  // Pétalos de fondo en la pantalla de inicio
  if (petalsBg) {
    ['🌸','🌷','🌺','🍃','✿','🌼'].forEach((p, i) => {
      const el = document.createElement('div');
      el.className = 'start-petal';
      el.textContent = p;
      el.style.left = `${8 + i * 15}%`;
      el.style.animationDuration = `${3.5 + i * 0.7}s`;
      el.style.animationDelay = `${i * 0.6}s`;
      petalsBg.appendChild(el);
    });
  }

  // Secuencia: el niño llega (2.4s) → para → bocadillo (0.4s) → título (0.6s más)
  if (introChar) {
    // Cuando termina la animación CSS de entrada
    introChar.addEventListener('animationend', () => {
      // 1. Niño hace idle
      introChar.classList.add('arrived');

      // 2. Bocadillo aparece
      setTimeout(() => {
        if (introBubble) introBubble.classList.add('visible');
      }, 200);

      // 3. Título y botón aparecen
      setTimeout(() => {
        if (introContent) introContent.classList.add('visible');
      }, 900);
    }, { once: true });
  }

  /* ═══════════════════════════════
     NUBES DEL MUNDO
  ═══════════════════════════════ */
  const cloudsLayer = document.getElementById('cloudsLayer');
  function makeCloud(x, y, scale, speed) {
    if (!cloudsLayer) return;
    cloudsLayer.insertAdjacentHTML('beforeend',
      `<svg viewBox="0 0 120 60" width="${80*scale}" style="position:absolute;left:${x}px;top:${y}px;animation:cloudDrift ${speed}s linear infinite alternate;opacity:0.85">
        <ellipse cx="60" cy="40" rx="52" ry="22" fill="white"/>
        <ellipse cx="40" cy="32" rx="32" ry="22" fill="white"/>
        <ellipse cx="78" cy="28" rx="28" ry="20" fill="white"/>
        <ellipse cx="55" cy="22" rx="22" ry="18" fill="white"/>
      </svg>`);
  }
  makeCloud(200,'5vh',1.4,12); makeCloud(800,'8vh',1.0,18);
  makeCloud(1800,'3vh',1.6,14); makeCloud(3000,'7vh',1.2,20);
  makeCloud(4500,'4vh',1.5,16); makeCloud(6000,'6vh',1.1,22);
  makeCloud(7000,'2vh',1.3,17);

  /* ═══════════════════════════════
     HIERBA (pegada al suelo)
  ═══════════════════════════════ */
  const groundLayer = document.getElementById('groundLayer');
  if (groundLayer) {
    for (let i = 0; i < 120; i++) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 20 18');
      svg.style.cssText = `position:absolute;top:0;transform:translateY(-100%);left:${i*6.7+Math.random()*3}vw;width:18px;height:16px;z-index:4;pointer-events:none;opacity:${0.6+Math.random()*0.4}`;
      svg.innerHTML = `<path d="M10 18 Q7 8 10 0 Q13 8 10 18" fill="#5a9635"/>
        <path d="M10 18 Q4 12 2 4 Q9 10 10 18" fill="#6ab042"/>
        <path d="M10 18 Q16 12 18 4 Q11 10 10 18" fill="#6ab042"/>`;
      groundLayer.appendChild(svg);
    }
  }

  /* ═══════════════════════════════
     PARTÍCULAS DE JUEGO
  ═══════════════════════════════ */
  let particles = [];
  function resizeCanvas() { if (cvs) { cvs.width = window.innerWidth; cvs.height = window.innerHeight; } }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function emitParticles(type) {
    if (!cvs) return;
    const W = cvs.width, H = cvs.height, cx = W * 0.35;
    if (type === 'dust') {
      for (let i=0;i<18;i++) particles.push({ x:cx+(Math.random()-.5)*60,y:H*.62,vx:(Math.random()-.5)*3,vy:-(Math.random()*2+.5),life:1,decay:.025,r:3+Math.random()*4,color:`rgba(${180+Math.random()*40|0},${140+Math.random()*30|0},${80+Math.random()*30|0}`,type:'circle' });
    }
    if (type === 'leaves') {
      for (let i=0;i<22;i++) particles.push({ x:cx+60+Math.random()*120,y:H*.15+Math.random()*.3*H,vx:-(1+Math.random()*1.5),vy:1+Math.random()*1.5,rot:Math.random()*360,rspeed:(Math.random()-.5)*5,life:1,decay:.008,r:5+Math.random()*5,color:['#7ac852','#a0e060','#c8e840','#e8d030'][Math.random()*4|0],type:'leaf' });
    }
    if (type === 'water') {
      for (let i=0;i<12;i++) { const a=(Math.random()*Math.PI*.8)+Math.PI*.1; particles.push({ x:cx+40,y:H*.55,vx:Math.cos(a)*(1+Math.random()*2),vy:-Math.sin(a)*(2+Math.random()*2),life:1,decay:.03,r:2+Math.random()*3,color:`rgba(90,158,212`,type:'circle' }); }
    }
    if (type === 'sparkle') {
      for (let i=0;i<20;i++) particles.push({ x:cx+(Math.random()-.5)*140,y:H*.4+Math.random()*H*.25,vx:(Math.random()-.5)*1.5,vy:-(Math.random()+.3),life:1,decay:.018,r:2+Math.random()*3,color:['rgba(255,220,60','rgba(255,180,30','rgba(255,255,120'][Math.random()*3|0],type:'star' });
    }
    if (type === 'butterflies') {
      for (let i=0;i<8;i++) particles.push({ x:cx+Math.random()*200,y:H*.3+Math.random()*H*.3,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*1.5,life:1,decay:.005,phase:Math.random()*Math.PI*2,color:['rgba(255,160,200','rgba(200,150,255','rgba(150,220,255'][Math.random()*3|0],type:'butterfly' });
    }
    if (type === 'speed') {
      for (let i=0;i<15;i++) particles.push({ x:cx+20,y:H*.4+Math.random()*H*.25,vx:-(3+Math.random()*5),vy:(Math.random()-.5),life:1,decay:.06,len:15+Math.random()*20,color:`rgba(255,255,255`,type:'line' });
    }
  }

  function drawParticles() {
    if (!ctx) return;
    ctx.clearRect(0,0,cvs.width,cvs.height);
    particles = particles.filter(p => {
      if (p.life<=0) return false;
      ctx.save();
      if (p.type==='circle') {
        ctx.globalAlpha=p.life; ctx.fillStyle=`${p.color},${p.life})`; ctx.beginPath(); ctx.arc(p.x,p.y,p.r*p.life,0,Math.PI*2); ctx.fill();
      } else if (p.type==='leaf') {
        ctx.globalAlpha=p.life; ctx.translate(p.x,p.y); ctx.rotate(p.rot*Math.PI/180); ctx.fillStyle=p.color; ctx.beginPath(); ctx.ellipse(0,0,p.r,p.r*.5,0,0,Math.PI*2); ctx.fill(); p.rot+=p.rspeed;
      } else if (p.type==='star') {
        ctx.globalAlpha=p.life; ctx.fillStyle=`${p.color},${p.life})`; ctx.translate(p.x,p.y); ctx.beginPath();
        for (let j=0;j<5;j++) { const a=(j*4*Math.PI/5)-Math.PI/2; j===0?ctx.moveTo(Math.cos(a)*p.r,Math.sin(a)*p.r):ctx.lineTo(Math.cos(a)*p.r,Math.sin(a)*p.r); }
        ctx.closePath(); ctx.fill();
      } else if (p.type==='line') {
        ctx.globalAlpha=p.life*.6; ctx.strokeStyle=`${p.color},${p.life})`; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x+p.len,p.y); ctx.stroke();
      } else if (p.type==='butterfly') {
        p.phase+=.08; p.x+=p.vx+Math.sin(p.phase)*.5; p.y+=p.vy+Math.cos(p.phase*1.3)*.5;
        ctx.globalAlpha=p.life*.8; ctx.fillStyle=`${p.color},${p.life})`;
        const wf=Math.abs(Math.sin(p.phase*3));
        ctx.beginPath(); ctx.ellipse(p.x-4,p.y,8*wf,6,-.3,0,Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(p.x+4,p.y,8*wf,6,.3,0,Math.PI*2); ctx.fill();
        ctx.restore(); p.life-=p.decay; return p.life>0;
      }
      ctx.restore(); p.x+=p.vx; p.y+=p.vy; if(p.type!=='butterfly') p.vy+=.05; p.life-=p.decay; return p.life>0;
    });
  }

  function gameLoop() { requestAnimationFrame(gameLoop); drawParticles(); }
  gameLoop();

  /* ═══════════════════════════════
     INICIO
  ═══════════════════════════════ */
  startBtn.addEventListener('click', () => {
    startScr.style.opacity = '0';
    setTimeout(() => { startScr.style.display = 'none'; }, 800);
    if (music) { music.volume = 0.5; music.play().catch(()=>{}); }
    if (muteBtn) muteBtn.style.display = 'block';
    if (hintText) hintText.style.display = 'block';
    started = true;
  });

  if (muteBtn) muteBtn.addEventListener('click', () => {
    if (music) { music.muted = !music.muted; muteBtn.textContent = music.muted ? '🔇' : '🔊'; }
  });

  /* ═══════════════════════════════
     SCROLL
  ═══════════════════════════════ */
  let startX = 0;
  window.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive:true });
  window.addEventListener('touchmove', e => {
    if (!started || locked) return;
    moveTo(pos + (startX - e.touches[0].clientX) * 1.5);
    startX = e.touches[0].clientX;
  }, { passive:true });
  window.addEventListener('wheel', e => { if (!started || locked) return; moveTo(pos + e.deltaY * 0.7); }, { passive:true });
  window.addEventListener('keydown', e => {
    if (!started || locked) return;
    if (e.key==='ArrowRight'||e.key==='d') moveTo(pos+120);
    if (e.key==='ArrowLeft' ||e.key==='a') moveTo(pos-120);
  });

  let moveTimer;
  function moveTo(newPos) {
    let tp = Math.max(0, Math.min(newPos, MAX_POS));
    const vw = window.innerWidth;

    if (tp > pos) {
      for (let i=0;i<STOPS.length;i++) {
        if (!triggered[i]) {
          const px = STOPS[i].triggerAt * vw / 100;
          if (tp >= px - 10) { tp=px; triggered[i]=true; locked=true; triggerStop(STOPS[i]); break; }
        }
      }
      if (!finalTriggered && !locked) {
        const px = FINAL_TRIGGER * vw / 100;
        if (tp >= px - 10) { tp=px; finalTriggered=true; locked=true;
          setTimeout(()=>{ if(charDiv) charDiv.className='sit'; setTimeout(showEnvelope,1200); },400); }
      }
    }

    pos = tp;
    updateWorld();

    if (!locked) {
      if (charDiv) charDiv.className = 'walk';
      clearTimeout(moveTimer);
      moveTimer = setTimeout(() => { if (charDiv) charDiv.className = 'idle'; }, 120);
    }
  }

  function updateWorld() {
    world.style.transform = `translateX(${-pos}px)`;
    const bg=document.getElementById('bgLayer'), mid=document.getElementById('midLayer'), sun=document.getElementById('sun');
    if (bg) bg.style.transform=`translateX(${pos*.1}px)`;
    if (cloudsLayer) cloudsLayer.style.transform=`translateX(${-pos*.25}px)`;
    if (mid) mid.style.transform=`translateX(${-pos*.6}px)`;
    if (sun) sun.style.transform=`translateX(${pos*.08}px)`;
    if (progBar) progBar.style.width=(pos/MAX_POS*100)+'%';
    if (hintText && pos>60) hintText.style.display='none';
  }

  function triggerStop(stop) {
    if (charDiv) charDiv.className = stop.anim;
    setTimeout(()=>emitParticles(stop.particles), 200);
    if (stop.particles==='leaves') {
      let t=0; const iv=setInterval(()=>{ emitParticles('leaves'); if(++t>5) clearInterval(iv); },600);
    }
    setTimeout(()=>{ const el=document.getElementById(stop.polaroid); if(el) el.classList.add('show'); },500);
  }

  window.closePolaroid = function(n) {
    const el=document.getElementById('polaroid'+n);
    if (el) el.classList.remove('show');
    if (charDiv) charDiv.className='jump';
    setTimeout(()=>{ if(charDiv) charDiv.className='idle'; },700);
    locked=false;
  };

  function showEnvelope() {
    const ov=document.getElementById('envelopeOverlay');
    if (ov) ov.classList.add('visible');
  }

  window.openEnvelope = function() {
    const flap=document.getElementById('envFlap'), hint=document.getElementById('envHint');
    if (flap) { flap.style.transform='rotateX(180deg)'; flap.style.opacity='0'; }
    if (hint) hint.style.display='none';
    setTimeout(()=>{
      const sc=document.getElementById('letterScroll');
      if (sc) sc.classList.add('open');
      const body=document.getElementById('letterText');
      if (body) { body.style.opacity='0'; body.style.transition='opacity 1.5s ease'; setTimeout(()=>{ body.style.opacity='1'; },100); }
    },700);
  };

  /* ═══════════════════════════════
     PANTALLA DE CIERRE + CONFETI
  ═══════════════════════════════ */
  window.mostrarCierre = function() {
    // Ocultar overlay de la carta
    const ov = document.getElementById('envelopeOverlay');
    if (ov) { ov.style.opacity='0'; setTimeout(()=>{ ov.style.display='none'; },600); }

    // Mostrar pantalla de cierre
    const closing = document.getElementById('closingScreen');
    if (!closing) return;
    setTimeout(()=>{
      closing.classList.add('visible');
      lanzarConfeti();
    }, 400);
  };

  function lanzarConfeti() {
    const cc = document.getElementById('closingCanvas');
    if (!cc) return;
    cc.width  = window.innerWidth;
    cc.height = window.innerHeight;
    const cx2 = cc.getContext('2d');

    const colores = ['#ff9ec8','#ffb8d8','#c0445a','#FFD54F','#7ac852','#87c6e8','#fff'];
    const confetis = Array.from({length:120}, ()=>({
      x: Math.random()*cc.width,
      y: -20 - Math.random()*cc.height*0.5,
      w: 8+Math.random()*8,
      h: 4+Math.random()*5,
      rot: Math.random()*360,
      rspeed: (Math.random()-0.5)*6,
      vy: 2+Math.random()*3,
      vx: (Math.random()-0.5)*2,
      color: colores[Math.random()*colores.length|0],
      opacity: 0.8+Math.random()*0.2
    }));

    let frame = 0;
    function dibujar() {
      cx2.clearRect(0,0,cc.width,cc.height);
      confetis.forEach(c => {
        c.y += c.vy; c.x += c.vx; c.rot += c.rspeed;
        if (c.y > cc.height + 20) { c.y=-20; c.x=Math.random()*cc.width; }
        cx2.save();
        cx2.globalAlpha = c.opacity;
        cx2.fillStyle = c.color;
        cx2.translate(c.x, c.y);
        cx2.rotate(c.rot*Math.PI/180);
        cx2.beginPath();
        cx2.ellipse(0,0,c.w/2,c.h/2,0,0,Math.PI*2);
        cx2.fill();
        cx2.restore();
      });
      frame++;
      // El confeti para después de 8 segundos pero sigue el fondo
      if (frame < 480) requestAnimationFrame(dibujar);
      else { cx2.clearRect(0,0,cc.width,cc.height); }
    }
    dibujar();
  }

});