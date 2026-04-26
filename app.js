// =============================================
//   BIENVENIDOS A MI GRAN REVELACION
//   Proyecto: Tarjetas Raspa y Gana
//   Archivo: app.js
// =============================================

// ── CONFIGURACION ─────────────────────────────────────────
const CARDS = [
  { id: 'errada',   n: 3 },
  { id: 'mal',      n: 3 },
  { id: 'fallaste', n: 3 },
  { id: 'mala',     n: 3 },
];
const CARD_IDS  = CARDS.map(c => c.id);
const RADIUS    = 10;
const THRESH    = 0.85;

// Estado de raspado y desbloqueo
const scratched = {};
const completed = {}; // true cuando se raspo tarjeta completa
CARDS.forEach(c => {
  scratched[c.id] = new Array(c.n).fill(false);
  completed[c.id] = false;
});

// ── DESBLOQUEO INICIAL ────────────────────────────────────
// Solo la primera opcion empieza desbloqueada
function initLocks() {
  CARDS.forEach((c, idx) => {
    const btn = document.getElementById('btn-' + c.id);
    if (idx === 0) {
      btn.classList.remove('locked');
      btn.classList.add('unlocked');
    } else {
      btn.classList.remove('unlocked', 'completed', 'active');
      btn.classList.add('locked');
    }
  });
}
initLocks();

// ── NAVEGACION DE PESTANAS ────────────────────────────────
function showTab(id) {
  const idx = CARD_IDS.indexOf(id);
  const btn = document.getElementById('btn-' + id);

  // Si esta bloqueado, no dejar pasar
  if (btn.classList.contains('locked')) {
    const prevLabel = CARDS[idx - 1] ? CARDS[idx - 1].label : '';
    showLockToast('Debes terminar ' + prevLabel + ' primero');
    return;
  }

  document.querySelectorAll('.tab-panel').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + id).classList.add('active');
  btn.classList.add('active');
  setTimeout(() => initCard(id), 50);
}

// Mostrar primera opcion al cargar
showTab('errada');

// ── INIT CARD ─────────────────────────────────────────────
const initialized = new Set();

function initCard(cardId) {
  const card = CARDS.find(c => c.id === cardId);
  for (let i = 0; i < card.n; i++) {
    const oval   = document.getElementById('ov-' + cardId + '-' + i);
    const canvas = document.getElementById('cv-' + cardId + '-' + i);
    if (!oval || !canvas) continue;
    canvas.width  = oval.offsetWidth;
    canvas.height = oval.offsetHeight;
    if (!scratched[cardId][i]) drawCover(canvas);
    else canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    const key = cardId + '-' + i;
    if (!initialized.has(key)) {
      initialized.add(key);
      bindScratch(canvas, cardId, i);
    }
  }
}

// ── CAPA PLATEADA ─────────────────────────────────────────
function drawCover(canvas) {
  const ctx = canvas.getContext('2d');
  const cx = canvas.width/2, cy = canvas.height/2;
  const rx = canvas.width/2, ry = canvas.height/2;
  ctx.globalCompositeOperation = 'source-over';
  const grd = ctx.createRadialGradient(cx*.85,cy*.8,4,cx,cy,Math.max(rx,ry)*1.05);
  grd.addColorStop(0,'#f0f0f0'); grd.addColorStop(0.25,'#d0d0d0');
  grd.addColorStop(0.5,'#a8a8a8'); grd.addColorStop(0.75,'#c8c8c8'); grd.addColorStop(1,'#888');
  ctx.fillStyle = grd;
  ctx.beginPath(); ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); ctx.fill();
  const hl = ctx.createRadialGradient(cx*.7,cy*.55,2,cx*.8,cy*.6,rx*.55);
  hl.addColorStop(0,'rgba(255,255,255,0.75)'); hl.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.beginPath(); ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let k=0;k<20;k++) { ctx.beginPath(); ctx.arc(Math.random()*canvas.width,Math.random()*canvas.height,Math.random()*2+.4,0,Math.PI*2); ctx.fill(); }
  const fs = Math.max(7,Math.floor(canvas.width*0.10));
  ctx.fillStyle = 'rgba(60,60,60,0.85)';
  ctx.font = `bold ${fs}px Segoe UI`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Raspa aqui', cx, cy);
}

// ── EVENTOS RASPADO ───────────────────────────────────────
function bindScratch(canvas, cardId, i) {
  const ctx = canvas.getContext('2d');
  let drawing = false;
  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width/r.width, sy = canvas.height/r.height;
    const src = e.touches ? e.touches[0] : e;
    return { x:(src.clientX-r.left)*sx, y:(src.clientY-r.top)*sy };
  }
  function doScratch(e) {
    e.preventDefault(); e.stopPropagation();
    if (!drawing || scratched[cardId][i]) return;
    const p = getPos(e);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(p.x,p.y,RADIUS,0,Math.PI*2); ctx.fill();
    checkReveal(ctx, canvas, cardId, i);
  }
  canvas.addEventListener('mousedown',  e => { drawing=true; doScratch(e); });
  canvas.addEventListener('mousemove',  doScratch);
  canvas.addEventListener('mouseup',    () => drawing=false);
  canvas.addEventListener('mouseleave', () => drawing=false);
  canvas.addEventListener('touchstart', e => { drawing=true; doScratch(e); }, {passive:false});
  canvas.addEventListener('touchmove',  doScratch, {passive:false});
  canvas.addEventListener('touchend',   () => drawing=false);
}

// ── VERIFICAR REVELADO ────────────────────────────────────
function checkReveal(ctx, canvas, cardId, i) {
  if (scratched[cardId][i]) return;
  const d = ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let t = 0;
  for (let k=3; k<d.length; k+=4) if (d[k]<128) t++;
  if (t/(canvas.width*canvas.height) > THRESH) {
    scratched[cardId][i] = true;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if (scratched[cardId].every(Boolean)) {
      completed[cardId] = true;
      unlockNext(cardId); // desbloquear siguiente
      setTimeout(() => {
        const celTitle = document.getElementById('cel-title');
        const celMsg   = document.getElementById('cel-msg');
        if (cardId === 'mala') {
          celTitle.textContent = 'Lo siento, la respuesta no esta aca';
          celMsg.textContent   = 'Sigue buscando en otra opcion';
        } else {
          celTitle.textContent = 'Sigue Intentando!';
          celMsg.textContent   = 'Prueba con otra opcion';
        }
        document.getElementById('celebration').classList.add('show');
        stopMusic(); playCelebration(); launchConfetti();
      }, 400);
    }
  }
}

// ── DESBLOQUEAR SIGUIENTE OPCION ──────────────────────────
function unlockNext(cardId) {
  const idx = CARD_IDS.indexOf(cardId);
  // Marcar actual como completada
  const btnCurrent = document.getElementById('btn-' + cardId);
  btnCurrent.classList.remove('unlocked','active');
  btnCurrent.classList.add('completed');
  // Desbloquear la siguiente si existe
  if (idx + 1 < CARDS.length) {
    const nextId  = CARD_IDS[idx + 1];
    const btnNext = document.getElementById('btn-' + nextId);
    btnNext.classList.remove('locked');
    btnNext.classList.add('unlocked');
    // Mostrar indicacion visual
    setTimeout(() => {
      showLockToast('Opcion ' + (idx+2) + ' desbloqueada!');
    }, 1800);
  }
}

// ── TOAST BLOQUEO ─────────────────────────────────────────
function showLockToast(msg) {
  const t = document.getElementById('lockToast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// ── RESETEAR TARJETA ──────────────────────────────────────
function resetCard(cardId) {
  const card = CARDS.find(c=>c.id===cardId);
  scratched[cardId].fill(false);
  completed[cardId] = false;
  for (let i=0; i<card.n; i++) {
    const oval   = document.getElementById('ov-'+cardId+'-'+i);
    const canvas = document.getElementById('cv-'+cardId+'-'+i);
    canvas.width = oval.offsetWidth; canvas.height = oval.offsetHeight;
    drawCover(canvas);
  }
  // Re-bloquear las siguientes si se resetea
  const idx = CARD_IDS.indexOf(cardId);
  for (let j = idx+1; j < CARDS.length; j++) {
    if (!completed[CARD_IDS[j]]) {
      const btn = document.getElementById('btn-' + CARD_IDS[j]);
      btn.classList.remove('unlocked','completed','active');
      btn.classList.add('locked');
    }
  }
  // Marcar actual como desbloqueada (no completada)
  const btn = document.getElementById('btn-' + cardId);
  btn.classList.remove('completed');
  btn.classList.add('unlocked','active');

  closeCel();
  if (confAnim) { cancelAnimationFrame(confAnim); confCanvas.classList.remove('show'); }
  melIdx = 0; startMusic();
}

function closeCel() { document.getElementById('celebration').classList.remove('show'); }

window.addEventListener('resize', () => {
  CARDS.forEach(c => {
    for (let i=0; i<c.n; i++) {
      const oval   = document.getElementById('ov-'+c.id+'-'+i);
      const canvas = document.getElementById('cv-'+c.id+'-'+i);
      if (!oval||!canvas) return;
      canvas.width = oval.offsetWidth; canvas.height = oval.offsetHeight;
      if (!scratched[c.id][i]) drawCover(canvas);
    }
  });
});

// ── MUSICA CAJA DE BEBE ───────────────────────────────────
let audioCtx=null,musicOn=false,musicStarted=false,melTimeout=null,melIdx=0;
function getCtx() { if(!audioCtx) audioCtx=new(window.AudioContext||window.webkitAudioContext)(); return audioCtx; }
const lullaby=[
  {f:523,d:.4},{f:523,d:.4},{f:784,d:.4},{f:784,d:.4},
  {f:880,d:.4},{f:880,d:.4},{f:784,d:.7},
  {f:698,d:.4},{f:698,d:.4},{f:659,d:.4},{f:659,d:.4},
  {f:587,d:.4},{f:587,d:.4},{f:523,d:.7},
  {f:784,d:.4},{f:784,d:.4},{f:698,d:.4},{f:698,d:.4},
  {f:659,d:.4},{f:659,d:.4},{f:587,d:.7},
  {f:523,d:.4},{f:523,d:.4},{f:784,d:.4},{f:784,d:.4},
  {f:880,d:.4},{f:880,d:.4},{f:784,d:.7},
  {f:698,d:.4},{f:698,d:.4},{f:659,d:.4},{f:659,d:.4},
  {f:587,d:.4},{f:587,d:.4},{f:523,d:.9},
];
function playNote() {
  if (!musicOn) return;
  const ctx=getCtx(), note=lullaby[melIdx%lullaby.length]; melIdx++;
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.connect(g);g.connect(ctx.destination);o.type='sine';
  o.frequency.setValueAtTime(note.f,ctx.currentTime);
  g.gain.setValueAtTime(0,ctx.currentTime);
  g.gain.linearRampToValueAtTime(0.13,ctx.currentTime+.02);
  g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+note.d*1.1);
  o.start(ctx.currentTime);o.stop(ctx.currentTime+note.d*1.2);
  const o2=ctx.createOscillator(),g2=ctx.createGain();
  o2.connect(g2);g2.connect(ctx.destination);o2.type='triangle';
  o2.frequency.setValueAtTime(note.f*2,ctx.currentTime);
  g2.gain.setValueAtTime(0,ctx.currentTime);
  g2.gain.linearRampToValueAtTime(.045,ctx.currentTime+.01);
  g2.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+note.d*.6);
  o2.start(ctx.currentTime);o2.stop(ctx.currentTime+note.d*.7);
  melTimeout=setTimeout(playNote,note.d*1000+60);
}
function startMusic(){musicOn=true;musicStarted=true;document.getElementById('musicBtn').innerHTML='&#128266;';playNote();}
function stopMusic(){musicOn=false;if(melTimeout)clearTimeout(melTimeout);document.getElementById('musicBtn').innerHTML='&#127925;';}
function toggleMusic(){if(musicOn)stopMusic();else startMusic();}
function startOnce(){if(!musicStarted)startMusic();}
document.addEventListener('mousedown',startOnce,{once:true});
document.addEventListener('touchstart',startOnce,{once:true});

// ── CELEBRACION TAMBORES ──────────────────────────────────
function playCelebration() {
  const ctx=getCtx();
  function kick(t,v){const o=ctx.createOscillator(),g=ctx.createGain();o.connect(g);g.connect(ctx.destination);o.type='sine';o.frequency.setValueAtTime(160,ctx.currentTime+t);o.frequency.exponentialRampToValueAtTime(40,ctx.currentTime+t+.15);g.gain.setValueAtTime(v,ctx.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+t+.25);o.start(ctx.currentTime+t);o.stop(ctx.currentTime+t+.3);}
  function snare(t,v){const buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.18),ctx.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const src=ctx.createBufferSource();src.buffer=buf;const fl=ctx.createBiquadFilter();fl.type='bandpass';fl.frequency.value=2200;fl.Q.value=.5;const g=ctx.createGain();src.connect(fl);fl.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(v,ctx.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+t+.15);src.start(ctx.currentTime+t);src.stop(ctx.currentTime+t+.2);}
  function crash(t,v){const buf=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.2),ctx.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const src=ctx.createBufferSource();src.buffer=buf;const fl=ctx.createBiquadFilter();fl.type='highpass';fl.frequency.value=5000;const g=ctx.createGain();src.connect(fl);fl.connect(g);g.connect(ctx.destination);g.gain.setValueAtTime(v,ctx.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+t+1.1);src.start(ctx.currentTime+t);src.stop(ctx.currentTime+t+1.2);}
  function horn(t,freq,dur,v){const o=ctx.createOscillator(),fl=ctx.createBiquadFilter(),g=ctx.createGain();fl.type='lowpass';fl.frequency.value=1800;o.connect(fl);fl.connect(g);g.connect(ctx.destination);o.type='sawtooth';o.frequency.setValueAtTime(freq,ctx.currentTime+t);g.gain.setValueAtTime(0,ctx.currentTime+t);g.gain.linearRampToValueAtTime(v,ctx.currentTime+t+.03);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+t+dur);o.start(ctx.currentTime+t);o.stop(ctx.currentTime+t+dur+.05);}
  let t=0,iv=.18;
  for(let i=0;i<16;i++){const v=.3+(i/16)*.5;if(i%2===0)kick(t,v*.9);snare(t,v);t+=iv;iv*=.88;}
  const ex=t+.05;crash(ex,.7);kick(ex,.9);kick(ex+.02,.8);
  [{f:523,t:0,d:.15},{f:523,t:.15,d:.15},{f:523,t:.3,d:.15},{f:659,t:.45,d:.45},{f:622,t:.92,d:.15},{f:659,t:1.1,d:.6}]
  .forEach(n=>horn(ex+n.t,n.f,n.d,.25));
  [.5,1,1.5,2].forEach(dt=>{kick(ex+dt,.6);snare(ex+dt+.25,.4);});
}

// ── CONFETTI ─────────────────────────────────────────────
const confCanvas=document.getElementById('cv-confetti');
const confCtx=confCanvas.getContext('2d');
let confPieces=[],confAnim=null;
function launchConfetti(){
  confCanvas.width=window.innerWidth;confCanvas.height=window.innerHeight;
  confCanvas.classList.add('show');confPieces=[];
  const cols=['#e91e8c','#1565c0','#ffd700','#ff80ab','#82b1ff','#fff','#ff4081','#40c4ff'];
  for(let i=0;i<180;i++){confPieces.push({x:Math.random()*confCanvas.width,y:-10-Math.random()*200,w:8+Math.random()*8,h:4+Math.random()*4,color:cols[Math.floor(Math.random()*cols.length)],angle:Math.random()*Math.PI*2,spin:(Math.random()-.5)*.2,vx:(Math.random()-.5)*4,vy:2+Math.random()*4,gravity:.08+Math.random()*.05,opacity:1});}
  if(confAnim)cancelAnimationFrame(confAnim);animConf();
}
function animConf(){
  confCtx.clearRect(0,0,confCanvas.width,confCanvas.height);let alive=false;
  confPieces.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=p.gravity;p.angle+=p.spin;if(p.y<confCanvas.height+20)alive=true;if(p.y>confCanvas.height*.7)p.opacity-=.012;confCtx.save();confCtx.globalAlpha=Math.max(0,p.opacity);confCtx.translate(p.x,p.y);confCtx.rotate(p.angle);confCtx.fillStyle=p.color;confCtx.fillRect(-p.w/2,-p.h/2,p.w,p.h);confCtx.restore();});
  if(alive)confAnim=requestAnimationFrame(animConf);else confCanvas.classList.remove('show');
}

// ── COMPARTIR ─────────────────────────────────────────────
function shareApp(){
  const url=window.location.href;
  if(navigator.share){navigator.share({title:'Mi Gran Revelacion',text:'Raspa y descubre!',url}).catch(()=>{});}
  else{navigator.clipboard.writeText(url).then(()=>showToast('Link copiado!')).catch(()=>{});}
}
function showToast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800);}
