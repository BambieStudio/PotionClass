/* ============ ASSETS : paste your GitHub image URLs here (empty = placeholder) ============ */
const ASSETS = {
  bgTitle:{url:'',w:1080,h:1920}, bgClass:{url:'',w:1080,h:1920}, bgTable:{url:'',w:1080,h:1920},
  professor:{url:'',w:600,h:900}, professorHappy:{url:'',w:600,h:900},
  candle:{url:'',w:100,h:160}, scroll:{url:'',w:200,h:200},
  moonFlower:{url:'',w:200,h:200}, moonCrystal:{url:'',w:200,h:200}, chamomileSeeds:{url:'',w:200,h:200}, dewVial:{url:'',w:200,h:200},
  moonFlowerReady:{url:'',w:200,h:200}, moonCrystalReady:{url:'',w:200,h:200}, chamomileSeedsReady:{url:'',w:200,h:200}, dewVialReady:{url:'',w:200,h:200},
  cauldron:{url:'',w:200,h:200}, mortar:{url:'',w:200,h:200}, knife:{url:'',w:200,h:200}, board:{url:'',w:200,h:200},
  tap:{url:'',w:200,h:200}, bin:{url:'',w:200,h:200}, wand:{url:'',w:200,h:200},
  bowl:{url:'',w:200,h:200}, stems:{url:'',w:200,h:200}, potionGood:{url:'',w:200,h:200}, potionBad:{url:'',w:200,h:200},
  music:{url:''}
};

/* ============ TEXTS : everything translatable lives here ============ */
const TEXTS = {
  en:{title:'Potions Class', subtitle:"Today, let's learn to brew a Sleeping Draught", enter:'Enter',
    intro:'Welcome, students. Prepare each ingredient, then brew in the right order. Trust the scroll!',
    start:'Begin', prepTitle:'Preparation', assemblyTitle:'Brewing', again:'Play again',
    riddle:'Dew opens the dance,<br>petals follow, washed and cut,<br>seeds fall like silent rain,<br>and the moon crystal closes the night.',
    wrong:'Not quite… 🌙', trace:'Trace a star above the cauldron!',
    verdict:['A sorry brew… but you will learn!','A sorry brew… but you will learn!','Decent work, student.','Very well done!','Excellent!','Perfect! A true alchemist!']},
  fr:{title:'Cours de Potions', subtitle:"Aujourd'hui, apprenons à faire un filtre de sommeil", enter:'Entrer',
    intro:"Bienvenue, élèves. Préparez chaque ingrédient, puis brassez dans le bon ordre. Fiez-vous au parchemin !",
    start:'Commencer', prepTitle:'Préparation', assemblyTitle:'Assemblage', again:'Rejouer',
    riddle:'La rosée ouvre la danse,<br>les pétales suivent, lavés et coupés,<br>les graines tombent comme une pluie muette,<br>et le cristal de lune clôt la nuit.',
    wrong:'Pas tout à fait… 🌙', trace:'Trace une étoile au-dessus du chaudron !',
    verdict:['Une potion bien triste… mais vous apprendrez !','Une potion bien triste… mais vous apprendrez !','Un travail correct, élève.','Très bien !','Excellent !','Parfait ! Un vrai alchimiste !']}
};
let lang = 'en';
const t = k => TEXTS[lang][k];

/* ============ ASSET HELPER : image if URL set, else labelled placeholder ============ */
function makeAsset(key, extraClass=''){
  const a = ASSETS[key], el = document.createElement('div');
  el.className = 'asset ph ' + extraClass; el.textContent = key; el.dataset.key = key;
  if(a.w) el.style.aspectRatio = a.w+'/'+a.h;
  if(a.url){ const img = new Image();
    img.onload = () => { el.className = 'asset ' + extraClass; el.textContent=''; el.appendChild(img); };
    img.src = a.url; img.alt = key; }
  return el;
}
document.querySelectorAll('[data-asset]').forEach(n => n.appendChild(makeAsset(n.dataset.asset)));

/* ============ SOUNDS (Web Audio, no files) ============ */
let ac;
function tone(f=660, d=.15, type='sine', v=.15){
  try{ ac = ac || new (window.AudioContext||window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type=type; o.frequency.value=f; g.gain.setValueAtTime(v, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, ac.currentTime+d);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime+d); }catch(e){}
}
const SFX = { click:()=>tone(520,.08), bell:()=>{tone(880,.5);tone(1320,.6,'sine',.08)}, wrong:()=>tone(180,.25,'triangle'), pop:()=>tone(700,.1,'square',.06) };

/* ============ GAME STATE ============ */
const state = { mistakes:0, extraPenalty:0, candleLeft:1 };
const RECIPE = { prep:['moonFlower','moonCrystal','chamomileSeeds','dewVial'], assembly:['dewVial','moonFlower','chamomileSeeds','moonCrystal'] };

function addMistake(){ state.mistakes++; SFX.wrong(); }      // each mistake = -0.5 star
function computeStars(){
  const s = 5 - state.mistakes*0.5 - state.extraPenalty;      // extraPenalty: time + symbol quality (V3)
  return Math.max(1, Math.round(s*2)/2);
}
function shakeAndSay(el){                                      // gentle "wrong" feedback
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  const b = document.createElement('div'); b.className='bubble'; b.textContent=t('wrong');
  const r = el.getBoundingClientRect(), g = document.getElementById('game').getBoundingClientRect();
  b.style.left=(r.left-g.left)+'px'; b.style.top=(r.top-g.top-30)+'px';
  document.getElementById('game').appendChild(b); setTimeout(()=>b.remove(),1700);
}

/* ============ SCREENS ============ */
function go(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id===id));
  document.body.classList.toggle('playing', ['prep','assembly'].includes(id));
  if(id==='prep'){ buildPrep(); startTimer(); }
  if(id==='assembly') buildAssembly();
  if(id==='result'){ stopTimer(); buildResult(); }
  if(id==='class') startMusic();
  if(id==='title'){ state.mistakes=0; state.extraPenalty=0; stopTimer(); }
}
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click',()=>{SFX.click(); go(b.dataset.go);}));

/* ---------- V1 : PREPARATION (drag & drop) ---------- */
// ordered steps per ingredient. Stations: tap, board, mortar, bin, bowl
const STEPS = { moonFlower:['tap','board','bowl'], moonCrystal:['mortar','bowl'], chamomileSeeds:['board','bowl'], dewVial:['bowl'] };

function sparkle(el, emoji, n=6){
  const g=document.getElementById('game'), r=el.getBoundingClientRect(), gr=g.getBoundingClientRect();
  for(let i=0;i<n;i++){ const f=document.createElement('span'); f.className='fx'; f.textContent=emoji;
    f.style.left=(r.left-gr.left+r.width/2+(Math.random()-.5)*r.width)+'px'; f.style.top=(r.top-gr.top+r.height/2)+'px';
    g.appendChild(f); setTimeout(()=>f.remove(),900); }
}
function shake(el){ el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

// makes an element draggable (mouse + touch); onDrop(stationName, stationEl) is called on release
function drag(el, onDrop){
  el.addEventListener('pointerdown', e=>{
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const sx=e.clientX, sy=e.clientY; el.classList.add('drag');
    const mv = ev => { el.style.transform=`translate(${ev.clientX-sx}px,${ev.clientY-sy}px) scale(1.1)`; };
    const up = ev => {
      el.removeEventListener('pointermove',mv); el.removeEventListener('pointerup',up);
      el.classList.remove('drag'); el.style.transform='';
      el.style.pointerEvents='none';
      const hit = document.elementsFromPoint(ev.clientX,ev.clientY).map(n=>n.closest('[data-st]')).find(Boolean);
      el.style.pointerEvents='';
      if(hit) onDrop(hit.dataset.st, hit);
    };
    el.addEventListener('pointermove',mv); el.addEventListener('pointerup',up);
  });
}

function buildPrep(){
  const st=document.getElementById('prepStage'); st.innerHTML='';
  const row=c=>{ const d=document.createElement('div'); d.className='row '+c; st.appendChild(d); return d; };
  const items=row('items'), tools=row('tools'), bowls=row('bowls');
  ['tap','board','mortar','bin'].forEach(k=>{ const e=makeAsset(k,'item'); e.dataset.st=k; tools.appendChild(e); });
  const bowl=makeAsset('bowl','item big'); bowl.dataset.st='bowl'; bowls.appendChild(bowl);
  let readyCount=0, wasteDone=false;
  const check=()=>{ if(readyCount===4 && wasteDone){ SFX.bell(); setTimeout(()=>go('assembly'),1300); } };

  const addStems=()=>{ const w=makeAsset('stems','item sm usable'); items.appendChild(w);
    drag(w,(s,z)=>{ if(s==='bin'){ w.remove(); sparkle(z,'🍃'); SFX.pop(); wasteDone=true; check(); } else shake(w); }); };

  const act=(k,s,e,z)=>{
    if(s==='tap'){ sparkle(z,'💧'); e.classList.add('washed'); }
    if(s==='board'){ sparkle(z,'✨'); e.classList.add('cut'); if(k==='moonFlower') addStems(); }
    if(s==='mortar'){ let taps=0; e.style.pointerEvents='none'; e.style.opacity='.35'; e.classList.remove('usable'); z.classList.add('usable');
      const h=()=>{ taps++; shake(z); tone(120+taps*40,.12,'triangle'); sparkle(z,'✨',4);
        if(taps>=3){ z.removeEventListener('click',h); e.style.opacity=''; e.style.pointerEvents=''; e.classList.add('crushed','usable'); z.classList.remove('usable'); SFX.pop(); } };
      z.addEventListener('click',h); }
  };

  RECIPE.prep.forEach(k=>{
    const e=makeAsset(k,'item usable'); items.appendChild(e); let i=0;
    drag(e,(s,z)=>{
      if(s===STEPS[k][i]){
        i++; SFX.pop();
        if(s==='bowl'){ e.remove(); const r=makeAsset(k+'Ready','item sm'); bowls.appendChild(r); sparkle(z,'⭐',5); readyCount++; check(); }
        else act(k,s,e,z);
      } else { addMistake(); shakeAndSay(e); }   // wrong order: gentle shake, -0.5 star
    });
  });
}
/* ---------- V2 : ASSEMBLY ---------- */
function buildAssembly(){
  const st=document.getElementById('assemblyStage'); st.innerHTML='';
  const row=c=>{ const d=document.createElement('div'); d.className='row '+c; st.appendChild(d); return d; };
  const items=row('items'), tools=row('tools');
  const cauldron=makeAsset('cauldron','item big'); cauldron.dataset.st='cauldron'; tools.appendChild(cauldron);
  const wand=makeAsset('wand','item'); tools.appendChild(wand);
  let i=0;
  RECIPE.assembly.slice().sort(()=>Math.random()-.5).forEach(k=>{
    const e=makeAsset(k+'Ready','item usable'); items.appendChild(e);
    drag(e,(s,z)=>{
      if(s!=='cauldron') return;
      if(k===RECIPE.assembly[i]){
        i++; e.remove(); sparkle(z,'🫧',6); SFX.pop(); z.style.filter=`hue-rotate(${i*35}deg)`;
        if(i===RECIPE.assembly.length){ SFX.bell(); wand.classList.add('glow'); setTimeout(startTrace,900); }
      } else { addMistake(); shakeAndSay(e); }
    });
  });
}

/* ---------- V3 : STAR TRACING ---------- */
function startTrace(){
  const g=document.getElementById('game'), W=g.clientWidth, H=g.clientHeight, cx=W/2, cy=H*.42, R=W*.3;
  const P=[0,2,4,1,3,0].map(k=>[cx+R*Math.sin(k*2*Math.PI/5), cy-R*Math.cos(k*2*Math.PI/5)]);
  const ov=document.createElement('div'); ov.className='trace';
  ov.innerHTML=`<p>${t('trace')}</p><svg viewBox="0 0 ${W} ${H}"><polyline class="guide" points="${P.map(p=>p.join(',')).join(' ')}"/></svg><canvas width="${W}" height="${H}"></canvas>`;
  g.appendChild(ov);
  const c=ov.querySelector('canvas'), x=c.getContext('2d'); let pts=[], down=false;
  x.lineWidth=W*.012; x.lineCap='round'; x.strokeStyle='#c9a24b'; x.shadowColor='#fff3b0'; x.shadowBlur=12;
  const pos=e=>{ const r=c.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]; };
  c.onpointerdown=e=>{ down=true; pts=[pos(e)]; x.beginPath(); x.moveTo(pts[0][0],pts[0][1]); c.setPointerCapture(e.pointerId); };
  c.onpointermove=e=>{ if(!down) return; const p=pos(e); pts.push(p); x.lineTo(p[0],p[1]); x.stroke(); };
  c.onpointerup=()=>{
    down=false; if(pts.length<20){ x.clearRect(0,0,W,H); return; }       // too short: try again
    let hit=0,n=0;                                                       // how much of the star was covered
    for(let i=0;i<5;i++) for(let j=0;j<20;j++){ const a=P[i],b=P[i+1],f=j/20,gx=a[0]+(b[0]-a[0])*f,gy=a[1]+(b[1]-a[1])*f; n++;
      if(pts.some(p=>Math.hypot(p[0]-gx,p[1]-gy)<W*.09)) hit++; }
    const cov=hit/n; state.extraPenalty += cov>=.8?0 : cov>=.6?.5 : cov>=.4?1 : 1.5;
    c.onpointerdown=null; sparkle(c,'⭐',12); SFX.bell();
    setTimeout(()=>{ ov.remove(); go('result'); },1300);
  };
}

/* ---------- V4 : CANDLE TIMER + MUSIC ---------- */
const TOTAL_SECONDS=180; let tick=null, music=null;
function startTimer(){
  if(tick) return; const t0=Date.now(); state.timeUp=false;
  tick=setInterval(()=>{
    const left=Math.max(0,1-(Date.now()-t0)/1000/TOTAL_SECONDS);
    document.getElementById('candle').style.transform=`scaleY(${.2+.8*left})`;
    if(left===0 && !state.timeUp){ state.timeUp=true; state.extraPenalty+=.5; }   // game goes on, just -0.5 star
  },500);
}
function stopTimer(){ clearInterval(tick); tick=null; document.getElementById('candle').style.transform=''; }
function startMusic(){
  if(!ASSETS.music.url || music) return;
  music=new Audio(ASSETS.music.url); music.loop=true; music.volume=.4; music.play().catch(()=>{});
}

function buildResult(){
  const n = computeStars(), full = Math.floor(n), half = n%1 ? '½' : '';
  document.getElementById('stars').textContent = '★'.repeat(full)+half+'☆'.repeat(5-full-(half?1:0));
  const p = document.getElementById('potion'); p.innerHTML=''; p.appendChild(makeAsset(n>=3?'potionGood':'potionBad'));
  document.getElementById('verdict').textContent = TEXTS[lang].verdict[Math.floor(n)];
  SFX.bell();
}

/* ============ SCROLL (riddle) ============ */
const parch = document.getElementById('parchment');
document.getElementById('scrollBtn').addEventListener('click',()=>{ parch.classList.remove('hidden'); SFX.click(); state.extraPenalty += 0.25; });
parch.addEventListener('click',()=>parch.classList.add('hidden'));

/* ============ LANGUAGE ============ */
function applyLang(){
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach(n => n.textContent = t(n.dataset.t));
  document.getElementById('riddle').innerHTML = t('riddle');
  document.getElementById('lang').textContent = lang.toUpperCase();
  document.title = t('title');
}
document.getElementById('lang').addEventListener('click',()=>{ lang = lang==='en'?'fr':'en'; applyLang(); });
applyLang();

/* ============ SETTINGS (for testing) ============ */
const GLOW = true;   // soft golden glow on the pieces still to be used
const DEV  = true;   // shows the navigation bar at the bottom. Set to false for the final game
if(GLOW) document.body.classList.add('glow-on');
if(DEV){
  const bar=document.createElement('div'); bar.className='devbar';
  const add=(label,fn)=>{ const b=document.createElement('button'); b.textContent=label; b.onclick=fn; bar.appendChild(b); };
  [['title','🏠'],['class','🎓'],['prep','🌿'],['assembly','🧪']].forEach(([id,l])=>add(l,()=>go(id)));
  [1,3,5].forEach(n=>add('★'+n,()=>{ state.mistakes=(5-n)*2; state.extraPenalty=0; go('result'); }));
  document.body.appendChild(bar);
}
