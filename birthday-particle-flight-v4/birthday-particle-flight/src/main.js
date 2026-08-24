import './style.css';

const app=document.querySelector('#app');
app.innerHTML=`
<canvas id="scene"></canvas>
<div class="ui" id="setup">
  <div class="card" id="step1">
    <h1>Ты Виолетта? ✨</h1><p>Это путешествие из частиц твоей фотографии.</p>
    <button id="yes">Да 💖</button><button class="secondary" id="no">Нет</button>
  </div>
  <div class="card hidden" id="step2">
    <h1>Для тебя 💫</h1><p>Введи дату рождения и выбери фотографию.</p>
    <input id="date" type="date"><label class="fileLabel" for="photo">Выбрать фото 📸</label>
    <input id="photo" type="file" accept="image/*"><div><img id="preview" class="preview hidden"></div>
    <button id="start" disabled>Запустить ✨</button><div class="hint">Фото остаётся только в этой странице.</div>
  </div>
  <div class="card hidden" id="nope"><h1>Тогда путь закрыт 😌</h1><p>Попробуй ещё раз.</p><button id="back">Назад</button></div>
</div>
<div class="caption hidden" id="caption"></div><div class="progress hidden" id="progress"><i></i></div>`;

const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d',{alpha:false});
let W,H,DPR,particles=[],sourceImage=null,dateText='25.08.2000',running=false,startTime=0;
const TAU=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
function resize(){DPR=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;canvas.width=Math.floor(W*DPR);canvas.height=Math.floor(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);if(sourceImage&&particles.length)buildPhotoParticles()}
addEventListener('resize',resize,{passive:true});resize();

const setup=document.querySelector('#setup'),s1=document.querySelector('#step1'),s2=document.querySelector('#step2'),nope=document.querySelector('#nope');
document.querySelector('#yes').onclick=()=>{s1.classList.add('hidden');s2.classList.remove('hidden')};
document.querySelector('#no').onclick=()=>{s1.classList.add('hidden');nope.classList.remove('hidden')};
document.querySelector('#back').onclick=()=>{nope.classList.add('hidden');s1.classList.remove('hidden')};
const dateInput=document.querySelector('#date'),photoInput=document.querySelector('#photo'),preview=document.querySelector('#preview'),start=document.querySelector('#start');
photoInput.onchange=()=>{const f=photoInput.files?.[0];if(!f)return;sourceImage=new Image();sourceImage.onload=()=>{preview.src=sourceImage.src;preview.classList.remove('hidden');start.disabled=false;buildPhotoParticles()};sourceImage.src=URL.createObjectURL(f)};
dateInput.onchange=()=>{if(dateInput.value)dateText=dateInput.value.split('-').reverse().join('.')};
start.onclick=()=>{setup.classList.add('hidden');document.querySelector('#progress').classList.remove('hidden');document.querySelector('#caption').classList.remove('hidden');buildPhotoParticles();running=true;startTime=performance.now();requestAnimationFrame(loop)};

function rand(a,b){return a+Math.random()*(b-a)}
function buildPhotoParticles(){
 const off=document.createElement('canvas'),c=off.getContext('2d');
 const mobile=W<600, maxW=Math.min(980,W*.92),maxH=Math.min(650,H*.66),scale=Math.min(maxW/sourceImage.width,maxH/sourceImage.height,1);
 off.width=Math.max(1,Math.floor(sourceImage.width*scale));off.height=Math.max(1,Math.floor(sourceImage.height*scale));c.drawImage(sourceImage,0,0,off.width,off.height);
 const d=c.getImageData(0,0,off.width,off.height).data,step=mobile?Math.max(2,Math.floor(Math.sqrt(off.width*off.height/6000))):Math.max(2,Math.floor(Math.sqrt(off.width*off.height/11000)));
 const next=[];
 for(let y=0;y<off.height;y+=step)for(let x=0;x<off.width;x+=step){const i=(y*off.width+x)*4,a=d[i+3];if(a<35)continue;const sx=x+W/2-off.width/2,sy=y+H/2-off.height/2;next.push({x:rand(-W,W),y:rand(-H,H),homeX:sx,homeY:sy,tx:sx,ty:sy,c:`rgba(${d[i]},${d[i+1]},${d[i+2]},${a/255})`,size:rand(.7,mobile?1.65:2.05),seed:Math.random()*100,phase:Math.random()*TAU})}
 particles=next;
}
function maskTargets(drawFn,step=5){
 const o=document.createElement('canvas'),q=o.getContext('2d');o.width=Math.max(800,W);o.height=Math.max(500,H);q.clearRect(0,0,o.width,o.height);drawFn(q,o.width,o.height);
 const d=q.getImageData(0,0,o.width,o.height).data,out=[];
 for(let y=0;y<o.height;y+=step)for(let x=0;x<o.width;x+=step)if(d[(y*o.width+x)*4+3]>80)out.push({x:x-o.width/2+W/2,y:y-o.height/2+H/2});
 return out;
}
function textTargets(text,size){return maskTargets((q,w,h)=>{q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font=`900 ${size}px Arial Black,Arial,sans-serif`;q.fillText(text,w/2,h/2)},5)}
function dateTargets(){return textTargets(dateText,Math.min(150,Math.max(62,W/7)))}
function heartTargets(){
 const out=[],cx=W/2,cy=H/2-10,sx=Math.min(W,H)/35;
 for(let i=0;i<7000;i++){const t=Math.random()*TAU,r=Math.sqrt(Math.random()),x=16*Math.sin(t)**3*r,y=(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*r;out.push({x:cx+x*sx,y:cy-y*sx})}return out;
}
function planeTargets(){
 const scale=Math.min(W,H)/900;
 return maskTargets((q,w,h)=>{
   const cx=w/2,cy=h/2,sc=scale*1.15;q.save();q.translate(cx,cy);q.rotate(-.05);q.fillStyle='#fff';q.strokeStyle='#fff';q.lineCap='round';q.lineJoin='round';
   // Detailed plane silhouette — particles, not a separate drawn plane.
   q.beginPath();q.ellipse(0,0,150*sc,27*sc,0,0,TAU);q.fill();
   q.beginPath();q.moveTo(-10*sc,-8*sc);q.lineTo(-110*sc,-105*sc);q.lineTo(18*sc,-20*sc);q.closePath();q.fill();
   q.beginPath();q.moveTo(8*sc,8*sc);q.lineTo(-100*sc,100*sc);q.lineTo(35*sc,18*sc);q.closePath();q.fill();
   q.beginPath();q.moveTo(85*sc,-4*sc);q.quadraticCurveTo(110*sc,-42*sc,145*sc,-35*sc);q.lineTo(150*sc,18*sc);q.quadraticCurveTo(112*sc,15*sc,85*sc,8*sc);q.fill();
   q.fillStyle='rgba(120,160,210,1)';q.beginPath();q.ellipse(40*sc,-8*sc,35*sc,14*sc,-.1,0,TAU);q.fill();
   q.strokeStyle='#fff';q.lineWidth=7*sc;q.beginPath();q.moveTo(-140*sc,-20*sc);q.lineTo(-175*sc,-20*sc);q.stroke();q.restore();
 },4);
}
let cache={date:null,plane:null,heart:null,text:null};
function setTargets(ts,mode='smooth'){if(!ts?.length)return;for(let i=0;i<particles.length;i++){const t=ts[i%ts.length];particles[i].tx=t.x;particles[i].ty=t.y;particles[i].mode=mode}}
function scatter(amount=1){for(const p of particles){const a=Math.random()*TAU,v=rand(80,600)*amount;p.x+=Math.cos(a)*v;p.y+=Math.sin(a)*v;p.tx=rand(-W,W);p.ty=rand(-H,H)}}
function drawStars(t){ctx.save();for(let i=0;i<160;i++){const x=(i*97)%W,y=(i*53)%H,s=(i%3)+.5;ctx.globalAlpha=.16+.18*Math.sin(t*.001+i);ctx.fillStyle='#fff';ctx.fillRect(x,y,s,s)}ctx.restore()}
function drawParticles(t,glow=2,force=0){ctx.save();ctx.globalCompositeOperation='lighter';for(const p of particles){const k=force||.075;p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;const wig=Math.sin(t*.002+p.seed)*.35;ctx.fillStyle=p.c;ctx.shadowBlur=glow*4;ctx.shadowColor=p.c;ctx.beginPath();ctx.arc(p.x+wig,p.y+wig,p.size,0,TAU);ctx.fill()}ctx.restore()}
function drawTrail(t){ctx.save();ctx.globalCompositeOperation='lighter';for(let i=0;i<9;i++){ctx.strokeStyle=`rgba(255,255,255,${.12-i*.01})`;ctx.lineWidth=1+i*.4;ctx.beginPath();ctx.moveTo(W*.05,H*.56+i*2);ctx.quadraticCurveTo(W*.35,H*.48-i*8,W*.68,H*.5+i*2);ctx.stroke()}ctx.restore()}
function heartGlow(t){const p=1+.06*Math.sin(t*.012);ctx.save();ctx.translate(W/2,H/2);ctx.scale(p,p);const g=ctx.createRadialGradient(0,0,5,0,0,Math.min(W,H)*.42);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,Math.min(W,H)*.42,0,TAU);ctx.fill();ctx.restore()}

// 45-second cinematic loop. The final text stays for 7 seconds, then everything restarts automatically.
const TOTAL=45;
function loop(now){if(!running)return;const t=((now-startTime)/1000)%TOTAL;ctx.fillStyle='#03030b';ctx.fillRect(0,0,W,H);
 const caption=document.querySelector('#caption'),bar=document.querySelector('#progress i');bar.style.width=`${t/TOTAL*100}%`;
 if(t<5){setTargets(particles.map(p=>({x:p.homeX,y:p.homeY})));drawParticles(now,3,.1);caption.textContent='Цвета фотографии оживают ✨'}
 else if(t<10){if(!cache.date)cache.date=dateTargets();setTargets(cache.date);drawParticles(now,5,.085);caption.textContent='Дата рождается из тех же частиц 🔢'}
 else if(t<15){drawParticles(now,3,.04);for(const p of particles){const dx=p.x-W/2,dy=p.y-H/2,a=Math.atan2(dy,dx)+.035;p.tx=W/2+Math.cos(a)*Math.hypot(dx,dy);p.ty=H/2+Math.sin(a)*Math.hypot(dx,dy)}caption.textContent='Частицы закручиваются в вихрь 🌌'}
 else if(t<24){if(!cache.plane)cache.plane=planeTargets();setTargets(cache.plane);drawParticles(now,6,.06);drawTrail(now);caption.textContent='Из вихря рождается самолёт — полностью из частиц ✈️'}
 else if(t<29){drawStars(now);setTargets(cache.plane);drawParticles(now,5,.035);caption.textContent='Полёт сквозь ночное небо ✨'}
 else if(t<33){drawStars(now);for(const p of particles){const a=Math.atan2(p.y-H/2,p.x-W/2)+.09;p.tx=W/2+Math.cos(a)*Math.min(W,H)*.45;p.ty=H/2+Math.sin(a)*Math.min(W,H)*.45}drawParticles(now,5,.06);caption.textContent='И частицы снова рассыпаются…'}
 else if(t<38){if(!cache.heart)cache.heart=heartTargets();setTargets(cache.heart);heartGlow(now);drawParticles(now,7,.075);caption.textContent='Чтобы собраться в сердце ❤️'}
 else {if(!cache.text)cache.text=textTargets('С ДНЁМ РОЖДЕНИЯ!',Math.min(100,Math.max(42,W/9)));setTargets(cache.text);heartGlow(now);drawParticles(now,8,.09);caption.textContent='С ДНЁМ РОЖДЕНИЯ! 💖'}
 requestAnimationFrame(loop)}
