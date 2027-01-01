import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game');
root.innerHTML = `
  <div id="hud">
    <div class="brand">✦ ТАЙНА ЗАПРЕТНОГО КРЫЛА</div>
    <div class="quest"><span class="eyebrow">ВАШЕ ЗАДАНИЕ</span><strong id="quest">Найдите три древних символа</strong><div class="progress"><i id="progress"></i></div><small id="count">Символы: 0 / 3</small></div>
    <div class="health"><span>СОСРЕДОТОЧЕННОСТЬ</span><div class="meter"><i id="focus"></i></div></div>
  </div>
  <div id="hint" class="hint">WASD — движение · Shift — бег · Мышь — камера · Клик — заклинание · E — взаимодействие</div>
  <div id="toast" class="toast"></div>
  <div id="intro" class="screen">
    <div class="panel">
      <div class="sigil">✧</div><p class="eyebrow">НЕОФИЦИАЛЬНОЕ МАГИЧЕСКОЕ ПРИКЛЮЧЕНИЕ</p>
      <h1>Тайна<br><em>Запретного крыла</em></h1>
      <p>После полуночи старый двор школы наполнился странным свечением. Три древних символа удерживают печать на двери крыла, куда не ступала нога ученика уже много лет.</p>
      <p>Соберите символы, прогоните блуждающие тени и выясните, что скрывает запечатанный проход.</p>
      <button id="start">Начать приключение</button>
      <small>WASD — движение · Shift — бег · Пробел — прыжок · Клик — магический импульс · E — действие</small>
    </div>
  </div>
  <div id="ending" class="screen hidden"><div class="panel"><div class="sigil">✦</div><p class="eyebrow">ГЛАВА ПЕРВАЯ ЗАВЕРШЕНА</p><h1>Печать <em>разрушена</em></h1><p>Три символа вспыхнули одновременно. Каменная дверь медленно отворилась, и из темноты донёсся шёпот: «Ты пришёл не первым…»</p><p>Продолжение следует.</p><button id="again">Сыграть ещё раз</button></div></div>
  <div id="crosshair">✧</div>
`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d1b);
scene.fog = new THREE.FogExp2(0x080d1b, 0.023);
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 150);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.prepend(renderer.domElement);
const clock = new THREE.Clock();

scene.add(new THREE.HemisphereLight(0x9eb7e8, 0x17111d, 1.7));
const moon = new THREE.DirectionalLight(0xb7c9ff, 2.2);
moon.position.set(-12, 24, 8); moon.castShadow = true; moon.shadow.mapSize.set(2048,2048); scene.add(moon);

const mat = (color, roughness=0.9, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
const stone = mat(0x34394b), darkStone = mat(0x1d2434), floorMat = mat(0x252b3b), gold = mat(0xd8ad58,0.35,0.65);
const blue = mat(0x67c9ff,0.3,0.3), cloakMat = mat(0x202c48), skin = mat(0xc99c79), wood = mat(0x503b2e);
function box(w,h,d,material,x,y,z,cast=true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  m.position.set(x,y,z); m.castShadow=cast; m.receiveShadow=true; scene.add(m); return m;
}
function cylinder(rt,rb,h,material,x,y,z,segments=12) {
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material);
  m.position.set(x,y,z); m.castShadow=true; scene.add(m); return m;
}

// Courtyard and the surrounding gothic school walls.
box(70,1,70,floorMat,0,-0.55,0,false);
for(let x=-25;x<=25;x+=10){
  box(1,13,1.2,stone,x,6.1,-22); box(1,13,1.2,stone,x,6.1,22);
}
box(56,12,1.4,darkStone,0,5.5,-22); box(56,12,1.4,darkStone,0,5.5,22);
box(1.4,12,44,darkStone,-28,5.5,0); box(1.4,12,44,darkStone,28,5.5,0);
for(let x=-24;x<=24;x+=8){
  box(5,1.2,1.7,stone,x,12,-22); box(5,1.2,1.7,stone,x,12,22);
  cylinder(0.9,0.8,3,stone,x,13.2,-22,8); cylinder(0.9,0.8,3,stone,x,13.2,22,8);
}
for(let z=-16;z<=16;z+=8){
  box(1.7,1.2,5,stone,-28,12,z); box(1.7,1.2,5,stone,28,12,z);
  cylinder(0.9,0.8,3,stone,-28,13.2,z,8); cylinder(0.9,0.8,3,stone,28,13.2,z,8);
}
// Raised entrance and sealed arch.
box(13,1,5,darkStone,0,0.1,-17);
box(13,11,1.5,stone,0,5.5,-20.4);
box(4.5,7,1.8,darkStone,0,3.7,-19.35);
for(let x=-5;x<=5;x+=2.5) box(0.18,7.5,0.22,gold,x,3.8,-18.35);
const gateGlow = new THREE.PointLight(0x54bfff,2,15); gateGlow.position.set(0,4,-17.5); scene.add(gateGlow);
for(let i=0;i<8;i++){
 const a=i*Math.PI/4, x=Math.cos(a)*2.8, y=4+Math.sin(a)*2.8;
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.16,12,12),blue); orb.position.set(x,y,-18.1); scene.add(orb);
}
// Courtyard paving, benches, planters and braziers.
for(let x=-24;x<=24;x+=4) for(let z=-18;z<=18;z+=4) {
 const tile=box(3.88,.08,3.88,mat((x+z)%8===0?0x34394b:0x2a3040),x,-.02,z,false);
}
for(const x of [-18,18]){
 for(const z of [-12,0,12]){
  box(4,.6,1.1,wood,x,.4,z);
  box(4,.12,1.1,gold,x,.75,z);
 }
}
const flames=[];
for(const [x,z] of [[-12,-10],[12,-10],[-12,12],[12,12]]){
 cylinder(.8,.95,1.4,stone,x,.3,z);
 cylinder(.28,.35,1.5,gold,x,1.6,z,8);
 const flame=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshBasicMaterial({color:0xffa64d}));
 flame.position.set(x,2.55,z); scene.add(flame); flames.push(flame);
 const light=new THREE.PointLight(0xff9b49,2.5,13); light.position.set(x,2.7,z); scene.add(light);
}
// Decorative distant towers.
for(const [x,z,h] of [[-23,-23,18],[23,-23,22],[-23,23,17],[23,23,19]]){
 cylinder(3.2,4,h,stone,x,h/2-0.1,z,8);
 const roof=new THREE.Mesh(new THREE.ConeGeometry(3.6,5,8),darkStone); roof.position.set(x,h+2,z); roof.castShadow=true; scene.add(roof);
}

// Player: robe, head, hood and wand.
const player=new THREE.Group(); scene.add(player); player.position.set(0,0,13);
const robe=new THREE.Mesh(new THREE.CylinderGeometry(.42,.7,1.45,8),cloakMat); robe.position.y=.95; robe.castShadow=true; player.add(robe);
const head=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),skin); head.position.y=1.9; head.castShadow=true; player.add(head);
const hat=new THREE.Mesh(new THREE.ConeGeometry(.38,.75,8),darkStone); hat.position.y=2.45; hat.castShadow=true; player.add(hat);
const brim=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.09,12),darkStone); brim.position.y=2.12; player.add(brim);
const wand=new THREE.Mesh(new THREE.CylinderGeometry(.035,.055,.8,7),wood); wand.rotation.x=Math.PI/2; wand.position.set(.35,1.35,-.35); player.add(wand);
const wandTip=new THREE.PointLight(0x64bfff,.5,3); wandTip.position.set(.35,1.35,-.8); player.add(wandTip);

// Collectible floating runes.
const artifacts=[];
for(const [x,z] of [[-17,-5],[16,5],[0,-13]]){
 const group=new THREE.Group(); group.position.set(x,1.6,z); scene.add(group);
 const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.65,0),new THREE.MeshStandardMaterial({color:0x65d9ff,emissive:0x1678aa,emissiveIntensity:2,metalness:.4,roughness:.2}));
 crystal.castShadow=true; group.add(crystal);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.035,8,32),gold); ring.rotation.x=Math.PI/2; group.add(ring);
 const light=new THREE.PointLight(0x43caff,1.5,7); group.add(light);
 artifacts.push({group,crystal,active:true});
}
// Shadow wisps that can be banished with a spell.
const enemies=[];
for(const [x,z] of [[-9,1],[10,-5],[4,10]]){
 const g=new THREE.Group(); g.position.set(x,1,z); scene.add(g);
 const body=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,1),new THREE.MeshStandardMaterial({color:0x27223d,emissive:0x30105a,emissiveIntensity:1.1,transparent:true,opacity:.9}));
 g.add(body);
 const eyeMat=new THREE.MeshBasicMaterial({color:0xb58aff});
 for(const ex of [-.22,.22]){const e=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),eyeMat);e.position.set(ex,.12,-.57);g.add(e);}
 const light=new THREE.PointLight(0x7846c9,1.2,5);g.add(light);
 enemies.push({group:g,alive:true,phase:Math.random()*5});
}

const keys={}; let started=false, yaw=0, pitch=.2, collected=0, focus=100, ended=false;
let toastTimer=0;
const toastEl=document.querySelector('#toast');
function toast(s){toastEl.textContent=s;toastEl.classList.add('show');toastTimer=2.7;}
function updateHud(){
 document.querySelector('#count').textContent=`Символы: ${collected} / 3`;
 document.querySelector('#progress').style.width=(collected/3*100)+'%';
 document.querySelector('#focus').style.width=focus+'%';
 if(collected===3) document.querySelector('#quest').textContent='Вернитесь к запечатанной двери';
}
function castSpell(){
 if(!started||ended||focus<12)return;
 focus=Math.max(0,focus-12); updateHud();
 const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const start=player.position.clone().add(new THREE.Vector3(0,1.45,0)).addScaledVector(dir,.8);
 const bolt=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),new THREE.MeshBasicMaterial({color:0x7bdcff}));
 bolt.position.copy(start); scene.add(bolt);
 const light=new THREE.PointLight(0x59caff,2,4); bolt.add(light);
 const end=start.clone().addScaledVector(dir,22); const t0=performance.now();
 function fly(){
  if(!bolt.parent)return;
  const t=Math.min((performance.now()-t0)/420,1); bolt.position.lerpVectors(start,end,t);
  for(const enemy of enemies){
   if(enemy.alive&&bolt.position.distanceTo(enemy.group.position.clone().add(new THREE.Vector3(0,.3,0)))<1.15){
    enemy.alive=false; scene.remove(enemy.group); toast('Тень рассеялась!'); bolt.removeFromParent(); return;
   }
  }
  if(t<1) requestAnimationFrame(fly); else bolt.removeFromParent();
 }
 requestAnimationFrame(fly);
}
function interact(){
 if(!started||ended)return;
 let nearest=null,dist=2.5;
 for(const a of artifacts) if(a.active){const d=player.position.distanceTo(a.group.position);if(d<dist){dist=d;nearest=a;}}
 if(nearest){
  nearest.active=false; scene.remove(nearest.group); collected++; focus=Math.min(100,focus+15); updateHud();
  toast(['Первый символ отозвался на прикосновение.','Второй символ наполнил вас силой.','Последний символ найден. Дверь ждёт вас.'][collected-1]);
  return;
 }
 if(collected===3&&player.position.distanceTo(new THREE.Vector3(0,0,-17))<5){
  ended=true; document.querySelector('#ending').classList.remove('hidden'); return;
 }
 toast(collected===3?'Подойдите к большой двери и нажмите E.':'Здесь пока нечего подобрать. Ищите голубое свечение.');
}

function cameraPosition(){
 const target=player.position.clone().add(new THREE.Vector3(0,1.5,0));
 const offset=new THREE.Vector3(Math.sin(yaw)*7,2.8+pitch*4,Math.cos(yaw)*7);
 camera.position.copy(target).add(offset); camera.lookAt(target);
}
function startGame(){
 document.querySelector('#intro').classList.add('hidden'); started=true; cameraPosition(); toast('Найдите голубые символы во дворе.');
}
document.querySelector('#start').addEventListener('click',startGame);
document.querySelector('#again').addEventListener('click',()=>location.reload());
window.addEventListener('keydown',e=>{
 keys[e.code]=true;
 if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
 if(e.code==='KeyE'&&!e.repeat)interact();
});
window.addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0){dragging=true;lastX=e.clientX;lastY=e.clientY;}});
window.addEventListener('pointerup',()=>dragging=false);
window.addEventListener('pointermove',e=>{
 if(!dragging||!started)return;
 const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
 yaw+=dx*.005; pitch=THREE.MathUtils.clamp(pitch-dy*.003,-.25,.8);
});
renderer.domElement.addEventListener('click',e=>{if(started&&Math.abs(e.clientX-lastX)<4)castSpell();});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});

function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
 flames.forEach((f,i)=>{f.scale.y=.8+Math.sin(t*7+i)*.22;f.rotation.y=t*.7;});
 artifacts.forEach((a,i)=>{if(a.active){a.group.rotation.y+=dt*.8;a.group.position.y=1.6+Math.sin(t*2+i)*.18;}});
 enemies.forEach(e=>{if(e.alive){e.group.position.y=1+Math.sin(t*2+e.phase)*.25;e.group.rotation.y+=dt*.7;}});
 if(started&&!ended){
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
  const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  const speed=(keys.ShiftLeft||keys.ShiftRight?9:5)*dt;
  const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=dir.multiplyScalar(forward).add(right.multiplyScalar(side));
  if(move.lengthSq()>0){move.normalize().multiplyScalar(speed);player.position.add(move);player.rotation.y=Math.atan2(-move.x,-move.z);}
  player.position.x=THREE.MathUtils.clamp(player.position.x,-25,25);
  player.position.z=THREE.MathUtils.clamp(player.position.z,-19,20);
  if(keys.Space&&player.position.y<.03){player.userData.vy=6.5;}
  player.userData.vy=(player.userData.vy||0)-18*dt;player.position.y+=player.userData.vy*dt;
  if(player.position.y<0){player.position.y=0;player.userData.vy=0;}
  focus=Math.min(100,focus+dt*3.2);updateHud();
  cameraPosition();
  for(const a of artifacts)if(a.active&&player.position.distanceTo(a.group.position)<2.5){toastEl.textContent='Нажмите E, чтобы забрать древний символ';toastEl.classList.add('show');break;}
  if(collected===3&&player.position.distanceTo(new THREE.Vector3(0,0,-17))<5){toastEl.textContent='Нажмите E, чтобы открыть Запретное крыло';toastEl.classList.add('show');}
 }
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)toastEl.classList.remove('show');}
 renderer.render(scene,camera);
}
cameraPosition();animate();