import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

window.__horrorGameReady = false;
const root=document.querySelector("#game");
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x050608);
scene.fog=new THREE.FogExp2(0x08090b,0.038);

const camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.1,90);
camera.position.set(0,1.65,7);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;
root.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x687080,0x17100c,.42));
const moon=new THREE.DirectionalLight(0x8794b2,.35);
moon.position.set(-5,10,5);moon.castShadow=true;scene.add(moon);

const mats={
 wall:new THREE.MeshStandardMaterial({color:0x383632,roughness:1}),
 floor:new THREE.MeshStandardMaterial({color:0x292521,roughness:.95}),
 wood:new THREE.MeshStandardMaterial({color:0x493326,roughness:.9}),
 dark:new THREE.MeshStandardMaterial({color:0x090909,roughness:1}),
 cloth:new THREE.MeshStandardMaterial({color:0x34343a,roughness:1}),
 skin:new THREE.MeshStandardMaterial({color:0xaaa096,roughness:.85}),
 red:new THREE.MeshBasicMaterial({color:0xff1717}),
 white:new THREE.MeshStandardMaterial({color:0xd6cbb8})
};
function box(x,y,z,sx,sy,sz,mat,cast=true){
 const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);
 m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=true;scene.add(m);return m;
}
function point(x,y,z,color,intensity,distance){
 const l=new THREE.PointLight(color,intensity,distance,2);
 l.position.set(x,y,z);scene.add(l);return l;
}

// Main house shell and rooms. Door gaps are deliberately left in the partitions.
box(0,-.16,0,24,.3,24,mats.floor,false);
box(0,3,-12,24,6,.35,mats.wall);
box(0,3,12,24,6,.35,mats.wall);
box(-12,3,0,.35,6,24,mats.wall);
box(12,3,0,.35,6,24,mats.wall);
// room dividers
box(-4,1.5,-7,.25,3,9,mats.wall);
box(-4,1.5,3,.25,3,7,mats.wall);
box(4,1.5,-7,.25,3,9,mats.wall);
box(4,1.5,3,.25,3,7,mats.wall);
box(0,1.5,-2,8,3,.25,mats.wall);
box(0,1.5,8,8,3,.25,mats.wall);

// furniture
box(-8,.55,-8,3,1.1,1.5,mats.wood);
box(-8,1.15,-8,3,.12,1.5,mats.cloth);
box(8,.55,-8,2.8,1.1,1.5,mats.wood);
box(8,1.15,-8,2.8,.12,1.5,mats.cloth);
box(-8,.5,7,2.2,1,1,mats.wood);
box(8,.5,7,2.2,1,1,mats.wood);
box(-9,1.5,1,.9,3,.9,mats.wood);
box(9,1.5,1,.9,3,.9,mats.wood);
for(let i=0;i<5;i++){
 box(-10+i*.55,.02,-10,.35,.04,.35,mats.dark,false);
}
// flickering ceiling lamps
const lamps=[];
for(const [x,z] of [[0,-9],[-8,0],[8,0],[0,10]]){
 const l=point(x,2.65,z,0xffc48b,1.0,7);
 lamps.push(l);
 box(x,2.95,z,.45,.12,.45,mats.dark,false);
}

// doors with interaction
const doors=[];
function makeDoor(x,z,rotation=0){
 const pivot=new THREE.Group();pivot.position.set(x,0,z);pivot.rotation.y=rotation;scene.add(pivot);
 const leaf=new THREE.Mesh(new THREE.BoxGeometry(1.7,2.7,.13),mats.wood);
 leaf.position.set(.85,1.35,0);leaf.castShadow=true;pivot.add(leaf);
 const knob=new THREE.Mesh(new THREE.SphereGeometry(.07,12,10),mats.white);
 knob.position.set(1.48,1.3,-.1);pivot.add(knob);
 doors.push({pivot,open:false,locked:false,leaf});
 return pivot;
}
makeDoor(0,8.05,0);
makeDoor(-4,0,Math.PI/2);
makeDoor(4,0,Math.PI/2);

// Exit door and key collectible
const exitDoor=box(0,1.4,-11.75,2,2.8,.2,mats.wood);
let hasKey=false;
const keyGroup=new THREE.Group();scene.add(keyGroup);
const keyRing=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,8,18),new THREE.MeshStandardMaterial({color:0xd9b34e,metalness:.7,roughness:.3}));
keyGroup.add(keyRing);
const keyStem=box(0,0,0,.06,.42,.06,new THREE.MeshStandardMaterial({color:0xd9b34e,metalness:.7}));
keyStem.position.y=-.23;keyGroup.add(keyStem);
keyGroup.position.set(8,.85,-8);

// flashlight attached to camera
const flashlight=new THREE.SpotLight(0xffe8c5,95,24,Math.PI/7,.45,1.4);
flashlight.castShadow=true;camera.add(flashlight);camera.add(flashlight.target);
flashlight.position.set(.15,-.12,-.05);flashlight.target.position.set(0,-.05,-7);scene.add(camera);
let flashlightOn=true,battery=100;

// monster model with head, eyes, mouth, body and limbs
const monster=new THREE.Group();scene.add(monster);
const monsterSkin=new THREE.MeshStandardMaterial({color:0x77736c,roughness:.95});
const monsterBlack=new THREE.MeshStandardMaterial({color:0x080606,roughness:1});
const eyes=new THREE.MeshBasicMaterial({color:0xd60000});
function ellipsoid(parent,x,y,z,sx,sy,sz,mat){
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),mat);
 m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;
}
ellipsoid(monster,0,1.05,0,.37,.75,.28,monsterBlack);
ellipsoid(monster,0,2.05,0,.42,.5,.36,monsterSkin);
ellipsoid(monster,-.16,2.15,-.315,.075,.065,.045,eyes);
ellipsoid(monster,.16,2.15,-.315,.075,.065,.045,eyes);
ellipsoid(monster,0,1.91,-.34,.19,.095,.04,monsterBlack);
for(let i=0;i<5;i++){
 const tooth=new THREE.Mesh(new THREE.BoxGeometry(.035,.07,.035),mats.white);
 tooth.position.set(-.12+i*.06,1.94,-.38);monster.add(tooth);
}
const arms=[];
for(const side of [-1,1]){
 const arm=ellipsoid(monster,side*.48,1.2,0,.13,.58,.13,monsterSkin);
 arm.rotation.z=side*-.12;arms.push(arm);
 ellipsoid(monster,side*.18,.35,0,.16,.4,.18,monsterBlack);
}
monster.position.set(8,0,-8);
monster.visible=true;

// controls and state
const keys={};let started=false,ended=false,hidden=false;
let yaw=0,pitch=0,elapsed=0,lastToast=0;
const clock=new THREE.Clock();
const toastEl=document.querySelector("#toast");
function toast(t){
 toastEl.textContent=t;toastEl.classList.add("show");
 clearTimeout(lastToast);lastToast=setTimeout(()=>toastEl.classList.remove("show"),2300);
}
function setStatus(t){document.querySelector("#status").textContent=t;}
function updateHUD(){
 document.querySelector("#batteryText").textContent=Math.floor(battery)+"%";
 document.querySelector("#batteryBar").style.width=battery+"%";
 document.querySelector("#objective").textContent=hasKey?"Открой выходную дверь":"Найди ключ в спальне";
}
function start(){
 if(started || ended) return;
 document.querySelector("#menu").classList.add("hidden");
 started=true;
 window.__horrorGameStarted=true;
 setStatus("Ночь началась. Найди ключ в спальне.");
 toast("20:00 — Найди ключ. Не шуми.");
 // Pointer Lock is optional: some browsers/preview frames block it.
 try {
  if (renderer.domElement.requestPointerLock) {
   const result = renderer.domElement.requestPointerLock();
   if (result && typeof result.catch === "function") {
    result.catch(() => toast("Обзор мышью недоступен. Используй WASD и клавиши со стрелками."));
   }
  }
 } catch (err) {
  console.warn("Pointer Lock недоступен:", err);
  toast("Обзор мышью недоступен. Используй WASD и клавиши со стрелками.");
 }
}
document.querySelector("#startButton").addEventListener("click", (event) => {
 event.preventDefault();
 start();
});
document.querySelector("#restartButton").addEventListener("click",()=>location.reload());
document.addEventListener("keydown",e=>{
 keys[e.key.toLowerCase()]=true;
 if(e.key.toLowerCase()==="f")toggleFlash();
 if(e.key.toLowerCase()==="e")interact();
 if(e.key==="Shift")keys.run=true;
});
document.addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=false;if(e.key==="Shift")keys.run=false;});
document.addEventListener("mousemove",e=>{
 if(document.pointerLockElement===renderer.domElement&&started){
  yaw-=e.movementX*.0022;pitch-=e.movementY*.002;
  pitch=Math.max(-1.25,Math.min(1.25,pitch));
 }
});
renderer.domElement.addEventListener("click", () => {
 if(started && !ended && document.pointerLockElement !== renderer.domElement) {
  try { renderer.domElement.requestPointerLock?.(); } catch (_) {}
 }
});
function toggleFlash(){
 if(!started||ended)return;
 if(battery<=0){toast("Батарея разряжена.");return;}
 flashlightOn=!flashlightOn;flashlight.intensity=flashlightOn?95:0;
 toast(flashlightOn?"Фонарик включён":"Фонарик выключен");
}
document.querySelector("#mobileFlash").onclick=toggleFlash;
document.querySelector("#mobileUse").onclick=interact;
document.querySelector("#mobileRun").onpointerdown=()=>keys.run=true;
document.querySelector("#mobileRun").onpointerup=()=>keys.run=false;
document.querySelector("#mobileRun").onpointercancel=()=>keys.run=false;
document.querySelectorAll("[data-key]").forEach(b=>{
 const k=b.dataset.key;
 b.addEventListener("pointerdown",e=>{e.preventDefault();keys[k]=true;});
 ["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));
});

// simple collision with house bounds and walls
function collides(x,z){
 if(x<-10.8||x>10.8||z<-10.8||z>10.8)return true;
 const segments=[
  [-4,-7,-4,-2],[-4,3,-4,10],
  [4,-7,4,-2],[4,3,4,10],
  [-3.2,-2,3.2,-2],[-3.2,8,3.2,8]
 ];
 for(const [x1,z1,x2,z2] of segments){
  if(Math.abs(x1-x2)<.01){
   if(Math.abs(x-x1)<.35&&z>Math.min(z1,z2)&&z<Math.max(z1,z2))return true;
  }else if(Math.abs(z-z1)<.01){
   if(Math.abs(z-z1)<.35&&x>Math.min(x1,x2)&&x<Math.max(x1,x2))return true;
  }
 }
 return false;
}
function interact(){
 if(!started||ended)return;
 const p=new THREE.Vector2(0,0);
 const ray=new THREE.Raycaster();
 ray.setFromCamera(p,camera);
 const hits=ray.intersectObjects([keyGroup,exitDoor,...doors.map(d=>d.pivot)],true);
 if(hits.length&&hits[0].distance<3){
  if(!hasKey&&keyGroup.visible&&hits[0].object.parent===keyGroup){
   hasKey=true;keyGroup.visible=false;toast("Ты нашёл старый ключ.");updateHUD();return;
  }
  if(hits[0].object===exitDoor||hits[0].object.parent===exitDoor){
   if(hasKey){win();return;}toast("Дверь заперта. Нужен ключ.");return;
  }
  const d=doors.find(d=>hits[0].object===d.leaf||d.pivot===hits[0].object.parent);
  if(d){d.open=!d.open;d.pivot.rotation.y+=(d.open?Math.PI/2:-Math.PI/2);toast(d.open?"Дверь открыта":"Дверь закрыта");return;}
 }
 if(!hasKey&&camera.position.distanceTo(keyGroup.position)<3.2){
  hasKey=true;keyGroup.visible=false;toast("Ты нашёл старый ключ.");updateHUD();return;
 }
 if(camera.position.distanceTo(new THREE.Vector3(0,1.4,-11.75))<3){
  if(hasKey)win();else toast("Выход заперт. Найди ключ.");
  return;
 }
 toast("Здесь ничего нет.");
}
function win(){
 ended=true;showEnd("ТЫ ВЫЖИЛ","Ты выбрался из дома в 08:00.");
}
function lose(){
 if(ended)return;ended=true;showEnd("ОН ТЕБЯ НАШЁЛ","Эта ночь закончилась неудачно.");
}
function showEnd(title,text){
 document.querySelector("#endTitle").textContent=title;
 document.querySelector("#endText").textContent=text;
 document.querySelector("#endScreen").classList.remove("hidden");
 if(document.pointerLockElement)document.exitPointerLock();
}

// game loop: 12 in-game hours pass in 12 real minutes
function update(dt){
 if(!started||ended)return;
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const dir=new THREE.Vector3();
 if(!hidden){
  if(keys.w||keys.arrowup)dir.add(forward);
  if(keys.s||keys.arrowdown)dir.sub(forward);
  if(keys.d||keys.arrowright)dir.add(right);
  if(keys.a||keys.arrowleft)dir.sub(right);
  if(dir.lengthSq()>0){
   dir.normalize().multiplyScalar((keys.run?5:2.8)*dt);
   const nx=camera.position.x+dir.x,nz=camera.position.z+dir.z;
   if(!collides(nx,camera.position.z))camera.position.x=nx;
   if(!collides(camera.position.x,nz))camera.position.z=nz;
  }
 }
 camera.rotation.order="YXZ";camera.rotation.set(pitch,yaw,0);
 if(flashlightOn){
  battery=Math.max(0,battery-dt*.48);
  if(battery===0){flashlightOn=false;flashlight.intensity=0;toast("Фонарик разрядился.");}
 }
 // monster stalks, slows when player hides; proximity is dangerous
 const target=new THREE.Vector3(camera.position.x,0,camera.position.z);
 const delta=target.clone().sub(monster.position);
 const distance=delta.length();
 if(!hidden&&distance>.85){
  delta.normalize();
  monster.position.addScaledVector(delta,dt*(distance<5?1.25:.42));
  monster.lookAt(camera.position.x,1,camera.position.z);
 }
 monster.position.y=Math.sin(performance.now()*.003)*.025;
 arms.forEach((a,i)=>a.rotation.x=Math.sin(performance.now()*.004+i)*.12);
 if(distance<1.25&&!hidden)lose();

 elapsed+=dt;
 const gameSeconds=Math.floor(elapsed*60); // one real second = one game minute
 const total=20*60+gameSeconds;
 const h=Math.floor(total/60)%24,m=total%60;
 document.querySelector("#clock").textContent=String(h).padStart(2,"0")+":"+String(m).padStart(2,"0");
 updateHUD();
 if(elapsed>=720)win();

 // occasional distant ambience text cues
 if(Math.floor(elapsed)%42===0&&Math.floor(elapsed)>0&&Math.floor(elapsed)!==window.lastCue){
  window.lastCue=Math.floor(elapsed);
  if(Math.random()<.5)toast("Где-то в доме скрипнула половица...");
 }
 // subtle lamp flicker
 lamps.forEach((l,i)=>{l.intensity=.65+Math.random()*.25;});
}
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.05);
 update(dt);renderer.render(scene,camera);
}
animate();
window.__horrorGameReady = true;
document.documentElement.classList.add("game-ready");
addEventListener("resize",()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
});
updateHUD();
