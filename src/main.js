import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import './style.css';

const root = document.querySelector('#game');
root.innerHTML = `
  <div id="hud">
    <div class="brand">✦ ТАЙНА ЗАПРЕТНОГО КРЫЛА</div>
    <div class="quest"><span class="eyebrow">ВАШЕ ЗАДАНИЕ</span><strong id="quest">Найдите три древних символа</strong><div class="progress"><i id="progress"></i></div><small id="count">Символы: 0 / 3</small></div>
    <div class="health"><span>СОСРЕДОТОЧЕННОСТЬ</span><div class="meter"><i id="focus"></i></div></div>
    <button id="soundToggle" class="sound-toggle" type="button" aria-pressed="true">♫ ЗВУК: ВКЛ</button>
  </div>
  <div id="hint" class="hint">WASD — движение · Shift — бег · ЛКМ — камера · ПКМ — заклинание · E — взаимодействие</div>
  <div id="toast" class="toast"></div>
  <div id="dialogue" class="dialogue hidden" role="dialog" aria-live="polite"><div class="dialogue-mark">✦</div><div class="dialogue-speaker" id="dialogueSpeaker"></div><p id="dialogueText"></p><button id="dialogueNext" type="button">Продолжить</button></div>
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
  <div id="ending" class="screen hidden"><div class="panel"><div class="sigil">✦</div><p class="eyebrow">ГЛАВА ПЕРВАЯ ЗАВЕРШЕНА</p><h1>Печать <em>разрушена</em></h1><p>Три символа вспыхнули одновременно. Воспоминания восстановили историю последнего хранителя, а тени рассеялись. Каменная дверь медленно отворилась. На холодном камне проступили слова: «Хранитель не исчез. Он всё ещё ждёт того, кто услышит его имя». За дверью мерцал свет неизвестного зала.</p><p>Продолжение следует.</p><button id="again">Сыграть ещё раз</button></div></div>
  <div id="crosshair">✧</div>
`;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080d1b);
scene.fog = new THREE.FogExp2(0x080d1b, 0.023);
const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.1, 180);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
root.prepend(renderer.domElement);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.48, 0.52, 0.78);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
const clock = new THREE.Clock();

scene.add(new THREE.HemisphereLight(0x829bc8, 0x100e18, 1.05));
const moon = new THREE.DirectionalLight(0xb7c9ff, 2.2);
moon.position.set(-12, 24, 8); moon.castShadow = true; moon.shadow.mapSize.set(1536,1536); moon.shadow.camera.left=-35; moon.shadow.camera.right=35; moon.shadow.camera.top=35; moon.shadow.camera.bottom=-35; scene.add(moon);
// A subtle night sky: tiny stars and a softly glowing moon above the keep.
const starPositions=new Float32Array(420*3);
for(let i=0;i<420;i++){const angle=Math.random()*Math.PI*2,height=14+Math.random()*38,radius=62;starPositions[i*3]=Math.cos(angle)*radius;starPositions[i*3+1]=height;starPositions[i*3+2]=Math.sin(angle)*radius-12;}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(starPositions,3));
const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xd9e6ff,size:.11,transparent:true,opacity:.75,sizeAttenuation:true}));scene.add(stars);
const moonDisc=new THREE.Mesh(new THREE.CircleGeometry(3.2,40),new THREE.MeshBasicMaterial({color:0xc9d9f4,transparent:true,opacity:.72}));
moonDisc.position.set(-25,27,-54);moonDisc.lookAt(0,8,0);scene.add(moonDisc);
// Faint moonbeams add depth without an expensive volumetric renderer.
const moonbeams=[];
for(let i=0;i<3;i++){const beam=new THREE.Mesh(new THREE.ConeGeometry(2.2+i*.45,22,20,1,true),new THREE.MeshBasicMaterial({color:0x9bbbe9,transparent:true,opacity:.045,depthWrite:false,side:THREE.DoubleSide}));beam.position.set(-17+i*13,15,-9-i*3);beam.rotation.z=Math.PI*.08;scene.add(beam);moonbeams.push(beam);}

const mat = (color, roughness=0.9, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
const stone = mat(0x34394b), darkStone = mat(0x1d2434), floorMat = mat(0x252b3b), gold = mat(0xd8ad58,0.35,0.65);
// Procedural stone surface gives the masonry subtle color and relief variation.
const stoneCanvas=document.createElement('canvas');stoneCanvas.width=stoneCanvas.height=256;
const stoneCtx=stoneCanvas.getContext('2d');stoneCtx.fillStyle='#777b86';stoneCtx.fillRect(0,0,256,256);
let stoneSeed=41;const stoneRand=()=>{stoneSeed=(stoneSeed*1664525+1013904223)>>>0;return stoneSeed/4294967296;};
for(let y=0;y<256;y+=32){for(let x=0;x<256;x+=64){const shift=82+Math.floor(stoneRand()*48);stoneCtx.fillStyle='rgb('+shift+','+(shift+3)+','+(shift+10)+')';stoneCtx.fillRect(x+(y%64? -32:0)+1,y+1,62,30);for(let n=0;n<45;n++){const alpha=stoneRand()*.14;stoneCtx.fillStyle='rgba(8,12,22,'+alpha+')';stoneCtx.fillRect(x+stoneRand()*64,y+stoneRand()*32,1+stoneRand()*4,1+stoneRand()*3);}}}
stoneCtx.strokeStyle='rgba(9,12,20,.8)';stoneCtx.lineWidth=2;for(let y=0;y<=256;y+=32){stoneCtx.beginPath();stoneCtx.moveTo(0,y);stoneCtx.lineTo(256,y);stoneCtx.stroke();}
const stoneTexture=new THREE.CanvasTexture(stoneCanvas);stoneTexture.colorSpace=THREE.SRGBColorSpace;stoneTexture.wrapS=stoneTexture.wrapT=THREE.RepeatWrapping;stoneTexture.repeat.set(2,2);stoneTexture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
stone.map=stoneTexture;stone.bumpMap=stoneTexture;stone.bumpScale=.055;
darkStone.map=stoneTexture;darkStone.bumpMap=stoneTexture;darkStone.bumpScale=.04;
floorMat.map=stoneTexture;floorMat.bumpMap=stoneTexture;floorMat.bumpScale=.025;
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
// Repeated gothic wall bays: recessed arches, imposts and stone ribs.
for(const side of [-1,1]){
 for(let z=-15;z<=15;z+=10){
  const x=side*27.05;
  const arch=new THREE.Mesh(new THREE.TorusGeometry(1.15,.13,8,28,Math.PI),gold);
  arch.position.set(x,8.9,z);arch.rotation.z=Math.PI;arch.scale.set(1,1.45,1);scene.add(arch);
  box(.24,4.2,.35,stone,x,6.8,z-1.08,false);box(.24,4.2,.35,stone,x,6.8,z+1.08,false);
  box(1.9,.25,.5,stone,x,9,z,false);
 }
}
// Raised entrance and sealed arch.
box(13,1,5,darkStone,0,0.1,-17);
box(13,11,1.5,stone,0,5.5,-20.4);
const gateDoor=new THREE.Group();gateDoor.position.set(0,0,-19.35);scene.add(gateDoor);
const leftGateLeaf=new THREE.Group();leftGateLeaf.position.x=-2.25;gateDoor.add(leftGateLeaf);
const leftGatePanel=new THREE.Mesh(new THREE.BoxGeometry(2.25,7,1.8,darkStone));leftGatePanel.position.set(1.125,3.7,0);leftGatePanel.castShadow=true;leftGatePanel.receiveShadow=true;leftGateLeaf.add(leftGatePanel);
const rightGateLeaf=new THREE.Group();rightGateLeaf.position.x=2.25;gateDoor.add(rightGateLeaf);
const rightGatePanel=new THREE.Mesh(new THREE.BoxGeometry(2.25,7,1.8,darkStone));rightGatePanel.position.set(-1.125,3.7,0);rightGatePanel.castShadow=true;rightGatePanel.receiveShadow=true;rightGateLeaf.add(rightGatePanel);
let gateOpening=false,gateOpenTime=0;
for(let x=-5;x<=5;x+=2.5) box(0.18,7.5,0.22,gold,x,3.8,-18.35);
const gateGlow = new THREE.PointLight(0x54bfff,2,15); gateGlow.position.set(0,4,-17.5); scene.add(gateGlow);
for(let i=0;i<8;i++){
 const a=i*Math.PI/4, x=Math.cos(a)*2.8, y=4+Math.sin(a)*2.8;
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.16,12,12),blue); orb.position.set(x,y,-18.1); scene.add(orb);
}
// Small chipped stones and uneven paving accents break up the clean floor plane.
const rubbleMat=mat(0x4a4b55,.98);
for(let i=0;i<42;i++){const x=(Math.sin(i*12.73)*.5+.5)*48-24,z=(Math.cos(i*7.31)*.5+.5)*34-17;if(Math.hypot(x,z)<4.2)continue;const chip=new THREE.Mesh(new THREE.DodecahedronGeometry(.12+(i%4)*.045,0),rubbleMat);chip.position.set(x,.06,z);chip.rotation.set(i*.3,i*.71,i*.17);chip.scale.y=.35;chip.castShadow=true;scene.add(chip);}
// Courtyard paving, benches, planters and braziers.
for(let x=-24;x<=24;x+=4) for(let z=-18;z<=18;z+=4) {
 const tile=box(3.88,.08,3.88,mat((x+z)%8===0?0x34394b:0x2a3040),x,-.02,z,false);
}
// An ancient courtyard fountain: a calm visual landmark and a pool of enchanted light.
const fountainBasin=new THREE.Mesh(new THREE.CylinderGeometry(2.35,2.55,.48,40),stone);
fountainBasin.position.set(0,.22,0);fountainBasin.castShadow=true;fountainBasin.receiveShadow=true;scene.add(fountainBasin);
const fountainLip=new THREE.Mesh(new THREE.TorusGeometry(2.28,.16,10,48),gold);fountainLip.rotation.x=Math.PI/2;fountainLip.position.set(0,.49,0);scene.add(fountainLip);
const fountainWater=new THREE.Mesh(new THREE.CircleGeometry(2.12,48),new THREE.MeshPhysicalMaterial({color:0x276a91,emissive:0x092b50,emissiveIntensity:.8,roughness:.2,metalness:.28,transparent:true,opacity:.82}));
fountainWater.rotation.x=-Math.PI/2;fountainWater.position.y=.48;scene.add(fountainWater);
cylinder(.42,.58,1.55,stone,0,1.02,0,12);
cylinder(.72,.9,.22,gold,0,1.83,0,12);
const fountainCrystal=new THREE.Mesh(new THREE.OctahedronGeometry(.48,1),new THREE.MeshStandardMaterial({color:0x8cddff,emissive:0x248acb,emissiveIntensity:2.1,metalness:.35,roughness:.18}));
fountainCrystal.position.set(0,2.38,0);scene.add(fountainCrystal);
const fountainLight=new THREE.PointLight(0x54bfff,1.7,9);fountainLight.position.set(0,2.2,0);scene.add(fountainLight);
const fountainRipples=[];
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.45+i*.48,.018,6,40),new THREE.MeshBasicMaterial({color:0x8bdcff,transparent:true,opacity:.35}));ring.rotation.x=Math.PI/2;ring.position.y=.51+i*.002;scene.add(ring);fountainRipples.push(ring);}
for(const x of [-18,18]){
 for(const z of [-12,0,12]){
  box(4,.6,1.1,wood,x,.4,z);
  box(4,.12,1.1,gold,x,.75,z);
 }
}
const flames=[], flameLights=[];
for(const [x,z] of [[-12,-10],[12,-10],[-12,12],[12,12]]){
 cylinder(.8,.95,1.4,stone,x,.3,z);
 cylinder(.28,.35,1.5,gold,x,1.6,z,8);
 const flame=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshBasicMaterial({color:0xffa64d}));
 flame.position.set(x,2.55,z); scene.add(flame); flames.push(flame);
 const light=new THREE.PointLight(0xff9b49,3.0,15); light.position.set(x,2.7,z); scene.add(light); flameLights.push(light);
}
// Cinematic castle silhouette: a monumental keep, turrets, buttresses and glowing lancet windows.
const farStone=mat(0x424456),roofMat=mat(0x171d2d,.82),windowMat=new THREE.MeshBasicMaterial({color:0xffd99a});
function archWindow(x,y,z,w=1.1,h=3){
 const frame=new THREE.Group();frame.position.set(x,y,z);scene.add(frame);
 const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),windowMat);pane.position.z=.04;frame.add(pane);
 const arch=new THREE.Mesh(new THREE.TorusGeometry(w*.5,.12,8,24,Math.PI),gold);
 arch.position.y=h*.5;arch.rotation.z=Math.PI;arch.scale.y=.8;frame.add(arch);
 box(.16,h,.18,gold,x-w*.5,y,z,false);box(.16,h,.18,gold,x+w*.5,y,z,false);
 box(w+.22,.14,.18,gold,x,y-h*.5,z,false);
}
box(64,22,3,farStone,0,11,-39,false);
box(25,27,5,stone,0,13,-41,false);
for(let x of [-25,-17,17,25]){
 const tower=cylinder(3.1,3.8,31,farStone,x,15,-40,12);
 const cap=new THREE.Mesh(new THREE.ConeGeometry(4.1,7,12),roofMat);cap.position.set(x,34,-40);cap.castShadow=true;scene.add(cap);
 const ring=cylinder(3.45,3.5,1.1,gold,x,28,-40,12);ring.castShadow=false;
 for(let y of [8,14,20]) archWindow(x,y,-37.42,.85,2.4);
}
for(let x of [-10,-5,0,5,10]){
 archWindow(x,16,-38.42,1.2,4.2);
 box(.45,20,.6,stone,x-1.05,10,-38.8,false);
}
for(let x=-28;x<=28;x+=7){
 const buttress=box(.85,17,2.1,stone,x,8.5,-36.8,false);
 buttress.rotation.x=-.12;
 const pinnacle=new THREE.Mesh(new THREE.ConeGeometry(.9,3,8),roofMat);pinnacle.position.set(x,18.3,-36.8);scene.add(pinnacle);
}
for(let x of [-20,-12,-4,4,12,20]){
 const balcony=box(3,.35,1.5,darkStone,x,11,-36,false);
 box(.16,2,.16,gold,x-1.4,12,-36,false);box(.16,2,.16,gold,x+1.4,12,-36,false);
}
const moonMist=new THREE.Mesh(new THREE.PlaneGeometry(90,36),new THREE.MeshBasicMaterial({color:0x17233c,transparent:true,opacity:.18,depthWrite:false}));
moonMist.position.set(0,8,-31);scene.add(moonMist);

// Ivy climbs selected courtyard walls, adding age and organic silhouette.
const ivyMat=mat(0x263e35,.96),ivyLight=mat(0x405b3b,.92);
for(const side of [-1,1]){
 for(let k=0;k<5;k++){
  const x=side*27.12,z=-17+k*8,points=[];
  for(let j=0;j<9;j++)points.push(new THREE.Vector3(x,1+j*1.25,z+Math.sin(j*.9+k)*.55));
  const vine=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,.045,5,false),ivyMat);scene.add(vine);
  for(let j=1;j<9;j++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.18,7,5),j%2?ivyLight:ivyMat);leaf.scale.set(1.5,.45,.8);leaf.position.copy(points[j]).add(new THREE.Vector3(0,.08,(j%2?1:-1)*.28));leaf.rotation.z=(j%2?-.4:.4);scene.add(leaf);}
 }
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
// Dark tousled hair, round spectacles and a subtle lightning-shaped scar.
const hairMat=mat(0x211b1a);
const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.29,14,10),hairMat);
hairCap.scale.set(1.05,.72,1.05);hairCap.position.set(0,2.08,.015);player.add(hairCap);
for(let i=0;i<7;i++){
 const lock=new THREE.Mesh(new THREE.SphereGeometry(.105,8,7),hairMat);
 lock.position.set((i-3)*.075,1.99,-.13);player.add(lock);
}
const glassesMat=new THREE.MeshStandardMaterial({color:0x171b22,metalness:.8,roughness:.25});
for(const gx of [-.115,.115]){
 const lens=new THREE.Mesh(new THREE.TorusGeometry(.105,.014,6,20),glassesMat);
 lens.position.set(gx,1.94,-.245);player.add(lens);
}
const bridge=new THREE.Mesh(new THREE.BoxGeometry(.06,.018,.018),glassesMat);
bridge.position.set(0,1.94,-.245);player.add(bridge);
const scar=new THREE.Mesh(new THREE.BoxGeometry(.035,.22,.018),mat(0x8e514b));
scar.position.set(-.13,2.12,-.235);scar.rotation.z=-.22;player.add(scar);
// Layered robe trim, leather belt and boots give the hero a more finished silhouette.
const robeTrim=new THREE.Mesh(new THREE.TorusGeometry(.56,.035,6,24),gold);robeTrim.position.y=.36;robeTrim.rotation.x=Math.PI/2;player.add(robeTrim);
const belt=new THREE.Mesh(new THREE.CylinderGeometry(.49,.49,.11,10),wood);belt.position.y=.78;player.add(belt);
for(const side of [-1,1]){const boot=new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,.38,8),mat(0x171b27));boot.position.set(side*.2,.2,.04);player.add(boot);}
const scarf=new THREE.Mesh(new THREE.BoxGeometry(.18,.72,.12),mat(0x8c263d));
scarf.position.set(.16,1.1,-.28);scarf.rotation.z=-.12;player.add(scarf);
const wand=new THREE.Mesh(new THREE.CylinderGeometry(.035,.055,.8,7),wood); wand.rotation.x=Math.PI/2; wand.position.set(.35,1.35,-.35); player.add(wand);
const wandTip=new THREE.PointLight(0x64bfff,.5,3); wandTip.position.set(.35,1.35,-.8); player.add(wandTip);

// Architectural details: lancet windows, pilasters and house banners.
const windowGlow = new THREE.MeshBasicMaterial({color:0x9bcfff});
const windowPulseLights=[];
for (const side of [-1,1]) {
  for (let z=-15; z<=15; z+=10) {
    const x=side*27.18;
    box(.08,3.2,1.35,gold,x,7.2,z,false);
    box(.1,2.7,.12,windowGlow,x+side*.06,7.25,z,false);const glowLight=new THREE.PointLight(0x8dbdff,.38,5);glowLight.position.set(x+side*.35,7.3,z);scene.add(glowLight);windowPulseLights.push({light:glowLight,phase:(z+20)*.4+side});
    box(.12,.12,1.7,gold,x,7.2,z,false);
    box(.12,3.1,.12,gold,x,7.2,z,false);
  }
}
const bannerMats=[mat(0x5b1830),mat(0x173b58),mat(0x24432e),mat(0x4a2d68)];
const bannerCloth=[];
for(let i=0;i<4;i++){
 const x=-18+i*12;
 const cloth=box(2.2,4,.16,bannerMats[i],x,8.5,-21.15,false);bannerCloth.push({cloth,phase:i*1.4});
 box(2.2,.18,.2,gold,x,10.55,-21.1,false);
 const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(.48),gold);
 emblem.position.set(x,8.7,-21.02); scene.add(emblem);
}
for(let x=-20;x<=20;x+=10){
 const pilaster=box(.42,9,.55,stone,x,5.3,-21.15);
 pilaster.castShadow=false;
}

const mistCanvas=document.createElement('canvas');mistCanvas.width=128;mistCanvas.height=128;
const mistCtx=mistCanvas.getContext('2d');const mistGrad=mistCtx.createRadialGradient(64,64,5,64,64,62);
mistGrad.addColorStop(0,'rgba(177,197,225,.25)');mistGrad.addColorStop(.45,'rgba(137,160,197,.12)');mistGrad.addColorStop(1,'rgba(100,125,165,0)');
mistCtx.fillStyle=mistGrad;mistCtx.fillRect(0,0,128,128);
const mistTexture=new THREE.CanvasTexture(mistCanvas),mistPatches=[];
for(let i=0;i<14;i++){const patch=new THREE.Mesh(new THREE.PlaneGeometry(10+Math.random()*7,3+Math.random()*3),new THREE.MeshBasicMaterial({map:mistTexture,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide}));patch.rotation.x=-Math.PI/2;patch.position.set((Math.random()-.5)*42,.04,(Math.random()-.5)*34);scene.add(patch);mistPatches.push(patch);}
// A few drifting motes add atmosphere without expensive post-processing.
const moteGeo=new THREE.BufferGeometry();
const motePositions=new Float32Array(180*3);
for(let i=0;i<180;i++){
 motePositions[i*3]=(Math.random()-.5)*48;
 motePositions[i*3+1]=Math.random()*9+.4;
 motePositions[i*3+2]=(Math.random()-.5)*42;
}
moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));
const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({color:0xb8d9ff,size:.045,transparent:true,opacity:.58,sizeAttenuation:true}));
scene.add(motes);

// Companions: familiar school friends and an original student.
function makeStudent(name, x, z, robeColor, hairColor, scarfColor, female=false) {
 const g=new THREE.Group(); g.position.set(x,0,z); scene.add(g);
 const robeM=mat(robeColor,.82), hairM=mat(hairColor,.9), scarfM=mat(scarfColor,.65);
 const torso=new THREE.Mesh(new THREE.CylinderGeometry(.34,.52,1.35,10),robeM); torso.position.y=.9; torso.castShadow=true; g.add(torso);
 const collar=new THREE.Mesh(new THREE.CylinderGeometry(.2,.34,.22,10),scarfM); collar.position.y=1.48; g.add(collar);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.235,16,12),skin); face.position.y=1.78; face.castShadow=true; g.add(face);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.255,12,10),hairM); hair.scale.set(1.08,.72,1.05); hair.position.set(0,1.91,.015); g.add(hair);
 for(let i=0;i<5;i++){const lock=new THREE.Mesh(new THREE.SphereGeometry(.09,8,7),hairM);lock.position.set((i-2)*.085,1.82,.19);g.add(lock);}
 const eyes=mat(0x201b1a);
 for(const ex of [-.085,.085]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,8,6),eyes);eye.position.set(ex,1.79,.22);g.add(eye);}
 const armGeo=new THREE.CylinderGeometry(.11,.14,.78,8);
 for(const side of [-1,1]){const arm=new THREE.Mesh(armGeo,robeM);arm.position.set(side*.39,1.03,0);arm.rotation.z=side*-.22;g.add(arm);}
 const legM=mat(0x242638);
 for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.12,.14,.55,8),legM);leg.position.set(side*.19,.28,0);g.add(leg);}
 const robeHem=new THREE.Mesh(new THREE.TorusGeometry(.47,.025,5,20),scarfM);robeHem.position.y=.28;robeHem.rotation.x=Math.PI/2;g.add(robeHem);
 const scarf=new THREE.Mesh(new THREE.BoxGeometry(.13,.75,.1),scarfM);scarf.position.set(.13,1.05,.34);scarf.rotation.z=-.12;g.add(scarf);
 const labelCanvas=document.createElement('canvas');labelCanvas.width=256;labelCanvas.height=64;
 const ctx=labelCanvas.getContext('2d');ctx.fillStyle='rgba(8,12,22,.72)';ctx.fillRect(4,4,248,56);
 ctx.strokeStyle='#c9ad72';ctx.strokeRect(4,4,248,56);ctx.font='24px Georgia';ctx.textAlign='center';ctx.fillStyle='#f0e5c9';ctx.fillText(name,128,40);
 const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(labelCanvas),transparent:true,depthWrite:false}));
 label.position.y=2.55;label.scale.set(2.3,.58,1);g.add(label);
 return g;
}
const companions=[
 makeStudent('Гермиона',-5,5,0x3c273c,0x70452e,0x9a263d,true),
 makeStudent('Рон',5,4,0x28364c,0xc66a32,0xb27b32),
 makeStudent('Новый ученик',-18,8,0x253d35,0x29221e,0x3e795f)
];
const companionIdle=companions.map((group,i)=>({group,baseY:group.position.y,phase:i*2.15,baseRotation:group.rotation.y}));

// Real skinned GLB characters with in-place animation clips (CC0 asset pack).
// Models are streamed from jsDelivr; procedural characters remain as a fallback if offline.
const gltfLoader=new GLTFLoader();
const assetBase='https://cdn.jsdelivr.net/gh/Vuena/free-low-poly-characters-cc0@main/GLB/';
const characterMixers=[];
function loadRiggedCharacter(parent,file,scale=1){
 gltfLoader.load(assetBase+file,gltf=>{
  const model=gltf.scene;
  model.scale.setScalar(scale);
  model.rotation.y=Math.PI; // this asset pack faces +Z; game characters face -Z
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.roughness=Math.max(.65,o.material.roughness??.8);}}});
  // Hide the temporary placeholder and replace it with the skinned mesh.
  parent.children.forEach(c=>{c.visible=false;});
  parent.add(model);
  const mixer=new THREE.AnimationMixer(model);
  const clips=gltf.animations||[];
  const byName={};
  for(const clip of clips){
   const key=clip.name.toLowerCase();
   const action=mixer.clipAction(clip);
   if(['idle','walk','run','jump'].includes(key)){action.setLoop(THREE.LoopRepeat);byName[key]=action;}
  }
  const idle=byName.idle||mixer.clipAction(clips[0]);
  if(idle){idle.play();parent.userData.currentAction=idle;}
  parent.userData.mixer=mixer;parent.userData.actions=byName;
  characterMixers.push(mixer);
 },undefined,err=>console.warn('GLB model unavailable; keeping fallback character:',file,err));
}
function setCharacterMotion(group,moving,running=false){
 const actions=group.userData.actions;if(!actions)return;
 const next=moving?(running?(actions.run||actions.walk):(actions.walk||actions.idle)):actions.idle;
 if(!next||next===group.userData.currentAction)return;
 group.userData.currentAction?.fadeOut(.16);next.reset().fadeIn(.16).play();group.userData.currentAction=next;
}
loadRiggedCharacter(player,'blocky_01_hero.glb',1);
loadRiggedCharacter(companions[0],'blocky_19_princess.glb',.82);
loadRiggedCharacter(companions[1],'blocky_01_hero.glb',.78);
loadRiggedCharacter(companions[2],'blocky_05_wizard.glb',.62);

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
// Memory echoes preserve fragments of the castle's forgotten history.
const memoryEchoes=[];
for(const [x,z] of [[-21,-11],[21,-11],[0,15]]){
 const g=new THREE.Group();g.position.set(x,.9,z);scene.add(g);
 const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshStandardMaterial({color:0xb8a0ff,emissive:0x6844d6,emissiveIntensity:1.9,transparent:true,opacity:.88}));
 g.add(core);const halo=new THREE.Mesh(new THREE.TorusGeometry(.68,.025,8,32),gold);halo.rotation.x=Math.PI/2;g.add(halo);
 const light=new THREE.PointLight(0x9b7aff,1.1,5);g.add(light);memoryEchoes.push({group:g,active:true});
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
const story={hermione:false,ron:false,student:false,hermioneReturn:false,memories:0,defeated:0};
let toastTimer=0;
let dialogueOpen=false;
function showDialogue(speaker,message){
 dialogueOpen=true;document.querySelector('#dialogueSpeaker').textContent=speaker;
 document.querySelector('#dialogueText').textContent=message;
 document.querySelector('#dialogue').classList.remove('hidden');
}
function closeDialogue(){dialogueOpen=false;document.querySelector('#dialogue').classList.add('hidden');}
document.querySelector('#dialogueNext').addEventListener('click',closeDialogue);
const toastEl=document.querySelector('#toast');
function toast(s){toastEl.textContent=s;toastEl.classList.add('show');toastTimer=2.7;}
let soundEnabled=true,audioContext=null;
function playTone(frequency=440,duration=.12,wave='sine',volume=.035){
 if(!soundEnabled)return;
 try{
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;
  audioContext??=new AudioContextClass();if(audioContext.state==='suspended')audioContext.resume();
  const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
  oscillator.type=wave;oscillator.frequency.setValueAtTime(frequency,audioContext.currentTime);
  gain.gain.setValueAtTime(volume,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+duration);
  oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start();oscillator.stop(audioContext.currentTime+duration);
 }catch(error){console.debug('Audio is unavailable:',error);}
}
const soundToggle=document.querySelector('#soundToggle');
soundToggle.addEventListener('click',()=>{soundEnabled=!soundEnabled;soundToggle.textContent=soundEnabled?'♫ ЗВУК: ВКЛ':'♫ ЗВУК: ВЫКЛ';soundToggle.setAttribute('aria-pressed',String(soundEnabled));if(soundEnabled)playTone(560,.12,'sine',.035);});
let lastHudCollected=-1,lastHudFocus=-1;
function updateHud(){
 if(lastHudCollected!==collected){
  document.querySelector('#count').textContent=`Символы: ${collected} / 3`;
  document.querySelector('#progress').style.width=(collected/3*100)+'%';
  lastHudCollected=collected;
 }
 const focusValue=Math.round(focus);
 if(lastHudFocus!==focusValue){
  document.querySelector('#focus').style.width=focusValue+'%';
  lastHudFocus=focusValue;
 }
 const objective=!story.hermione?'Поговорите с Гермионой':collected<3?'Найдите три древних символа':!story.ron?'Поговорите с Роном':!story.student?'Поговорите с новым учеником':story.memories<3?'Соберите три воспоминания':story.defeated<3?'Рассеять оставшиеся тени':!story.hermioneReturn?'Вернитесь к Гермионе':'Откройте Запретное крыло';
 document.querySelector('#quest').textContent=objective;
 document.querySelector('#count').textContent='Символы '+collected+'/3 · Память '+story.memories+'/3 · Тени '+story.defeated+'/3';
}
const magicParticles=[];
function burstMagic(position,color,count=16){
 for(let i=0;i<count;i++){
  const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.045+Math.random()*.045,0),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95}));
  mesh.position.copy(position);scene.add(mesh);
  const velocity=new THREE.Vector3((Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4);
  magicParticles.push({mesh,velocity,life:.65+Math.random()*.25,maxLife:.9});
 }
}
function castSpell(){
 if(!started||ended||focus<12)return;
 playTone(410,.1,'triangle',.025);focus=Math.max(0,focus-12);updateHud();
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
    enemy.alive=false;story.defeated++;burstMagic(enemy.group.position.clone(),0xa987ff,22);scene.remove(enemy.group);toast('Тень рассеялась! Осталось угроз: '+(3-story.defeated));playTone(245,.13,'sine',.035);updateHud();bolt.removeFromParent();return;
   }
  }
  if(t<1) requestAnimationFrame(fly); else bolt.removeFromParent();
 }
 requestAnimationFrame(fly);
}
function interact(){
 if(!started||ended||dialogueOpen)return;
 // Speak to the companions in the order the mystery unfolds.
 const nearCompanion=companions.find(c=>player.position.distanceTo(c.position)<3.2);
 if(nearCompanion){
  const idx=companions.indexOf(nearCompanion);
  if(idx===0&&!story.hermione){story.hermione=true;showDialogue('Гермиона','Три символа удерживают печать. Но это только начало. Найди их, а затем поговори с Роном — он заметил странные следы у старых арок.');updateHud();return;}
  if(idx===1&&collected===3&&!story.ron){story.ron=true;showDialogue('Рон','Я видел три мерцающих воспоминания. Они спрятаны во дворе. Кажется, замок пытается показать нам, что случилось много лет назад.');updateHud();return;}
  if(idx===2&&story.ron&&!story.student){story.student=true;showDialogue('Новый ученик','Я слышал шёпот из-под камней. Тени охраняют воспоминания. Если рассеять их заклинанием, путь станет безопаснее.');updateHud();return;}
  if(idx===0&&story.student&&story.memories===3&&story.defeated>=3&&!story.hermioneReturn){story.hermioneReturn=true;showDialogue('Гермиона','Теперь всё сходится. Эти воспоминания принадлежат последнему хранителю крыла. Тени были оставлены им как предупреждение. Пора открыть дверь.');updateHud();return;}
  showDialogue(['Гермиона','Рон','Новый ученик'][idx],['Сначала найди три древних символа.','Поговорим, когда символы будут собраны.','Мне кажется, тени связаны с памятью замка.'][idx]);return;
 }
 for(const echo of memoryEchoes){if(echo.active&&story.ron&&player.position.distanceTo(echo.group.position)<2.7){echo.active=false;burstMagic(echo.group.position.clone(),0xb49aff,20);scene.remove(echo.group);story.memories++;playTone(590+story.memories*80,.18,'sine',.04);toast('Фрагмент памяти восстановлен: '+story.memories+' / 3');updateHud();return;}}
 let nearest=null,dist=2.5;
 for(const a of artifacts) if(a.active){const d=player.position.distanceTo(a.group.position);if(d<dist){dist=d;nearest=a;}}
 if(nearest){
  nearest.active=false;burstMagic(nearest.group.position.clone(),0x78dcff,26);scene.remove(nearest.group);collected++;focus=Math.min(100,focus+15);updateHud();playTone(740,.2,'sine',.04);
  toast(['Первый символ отозвался на прикосновение.','Второй символ наполнил вас силой.','Последний символ найден. Дверь ждёт вас.'][collected-1]);
  return;
 }
 if(collected===3&&story.hermione&&story.ron&&story.student&&story.hermioneReturn&&story.memories===3&&story.defeated>=3&&player.position.distanceTo(new THREE.Vector3(0,0,-17))<5){
  ended=true;gateOpening=true;gateOpenTime=0;toast('Древний механизм пробуждается…');playTone(185,.42,'triangle',.055);return;
 }
 toast(collected===3?'Завершите расследование и поговорите с Гермионой.':'Здесь пока нечего подобрать. Ищите голубое свечение.');
}

const cameraCurrent=new THREE.Vector3();
function cameraPosition(snap=false){
 const target=player.position.clone().add(new THREE.Vector3(0,1.5,0));
 const desired=target.clone().add(new THREE.Vector3(Math.sin(yaw)*8,3+pitch*4,Math.cos(yaw)*8));
 if(snap||cameraCurrent.lengthSq()===0)cameraCurrent.copy(desired);else cameraCurrent.lerp(desired,.16);
 camera.position.copy(cameraCurrent);camera.lookAt(target);
}
function startGame(){
 document.querySelector('#intro').classList.add('hidden');started=true;cameraPosition(true);showDialogue('Гермиона','Александр, хорошо, что ты пришёл. Ночью печать Запретного крыла начала разрушаться. Нам нужно выяснить, кто пробуждает старую магию. Подойди ко мне, когда будешь готов.');
}
document.querySelector('#start').addEventListener('click',startGame);
document.querySelector('#again').addEventListener('click',()=>location.reload());
window.addEventListener('keydown',e=>{
 keys[e.code]=true;
 if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
 if(e.code==='KeyE'&&!e.repeat){if(dialogueOpen)closeDialogue();else interact();}
});
window.addEventListener('keyup',e=>keys[e.code]=false);
let dragging=false,lastX=0,lastY=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===2){e.preventDefault();castSpell();return;}if(e.button===0){dragging=true;lastX=e.clientX;lastY=e.clientY;}});
window.addEventListener('pointerup',()=>dragging=false);
window.addEventListener('pointermove',e=>{
 if(!dragging||!started)return;
 const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
 yaw-=dx*.005; pitch=THREE.MathUtils.clamp(pitch+dy*.003,-.25,.8);
});
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));composer.setSize(innerWidth,innerHeight);bloomPass.setSize(innerWidth,innerHeight);});

function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;
 characterMixers.forEach(m=>m.update(dt));
for(let i=magicParticles.length-1;i>=0;i--){const p=magicParticles[i];p.life-=dt;p.mesh.position.addScaledVector(p.velocity,dt);p.velocity.y-=2.2*dt;p.mesh.material.opacity=Math.max(0,p.life/p.maxLife);p.mesh.scale.setScalar(Math.max(.01,p.life/p.maxLife));if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();magicParticles.splice(i,1);}}
companionIdle.forEach(({group,baseY,phase,baseRotation})=>{
  group.position.y=baseY+Math.sin(t*1.35+phase)*.035;
  if(started&&!ended){const dx=player.position.x-group.position.x,dz=player.position.z-group.position.z;if(dx*dx+dz*dz<64)group.rotation.y=THREE.MathUtils.lerp(group.rotation.y,Math.atan2(dx,dz),dt*1.8);else group.rotation.y=THREE.MathUtils.lerp(group.rotation.y,baseRotation,dt*.35);}
 });
 bannerCloth.forEach(({cloth,phase})=>{cloth.rotation.z=Math.sin(t*.8+phase)*.025;});
 windowPulseLights.forEach(({light,phase})=>{light.intensity=.28+Math.sin(t*.7+phase)*.09;});
 moonbeams.forEach((beam,i)=>{beam.material.opacity=.035+Math.sin(t*.22+i)*.012;});
 fountainCrystal.rotation.y=t*.38;fountainCrystal.position.y=2.38+Math.sin(t*1.7)*.09;fountainLight.intensity=1.5+Math.sin(t*2.2)*.22;fountainRipples.forEach((ring,i)=>{const pulse=(t*.22+i/3)%1;ring.scale.setScalar(.7+pulse*.75);ring.material.opacity=.32*(1-pulse);});
 flames.forEach((f,i)=>{f.scale.y=.8+Math.sin(t*7+i)*.22;f.rotation.y=t*.7;flameLights[i].intensity=2.7+Math.sin(t*8+i*2.1)*.45+Math.sin(t*13+i)*.2;});
 mistPatches.forEach((m,i)=>{m.position.x+=dt*(.12+(i%3)*.035);if(m.position.x>25)m.position.x=-25;m.material.opacity=.27+Math.sin(t*.35+i)*.07;});
 const pa=moteGeo.attributes.position; for(let i=0;i<pa.count;i++){let y=pa.getY(i)+dt*(.12+(i%5)*.025);if(y>10)y=.3;pa.setY(i,y);}pa.needsUpdate=true;
 artifacts.forEach((a,i)=>{if(a.active){a.group.rotation.y+=dt*.8;a.group.position.y=1.6+Math.sin(t*2+i)*.18;}});
 enemies.forEach(e=>{if(e.alive){e.group.position.y=1+Math.sin(t*2+e.phase)*.25;e.group.rotation.y+=dt*.7;}});
 if(gateOpening){
  gateOpenTime+=dt;const open=THREE.MathUtils.smoothstep(gateOpenTime,0,2.25);
  leftGateLeaf.rotation.y=-open*1.18;rightGateLeaf.rotation.y=open*1.18;
  gateGlow.intensity=2+open*4;
  if(gateOpenTime>=2.25){gateOpening=false;document.querySelector('#ending').classList.remove('hidden');}
 }
 if(started&&!ended){
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
  const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  const speed=(keys.ShiftLeft||keys.ShiftRight?9:5)*dt;
  const dir=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=dir.multiplyScalar(forward).add(right.multiplyScalar(side));
  if(move.lengthSq()>0){move.normalize().multiplyScalar(speed);player.position.add(move);player.rotation.y=Math.atan2(-move.x,-move.z);}
  setCharacterMotion(player,move.lengthSq()>0,!!(keys.ShiftLeft||keys.ShiftRight));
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
 composer.render();
}
cameraPosition();animate();