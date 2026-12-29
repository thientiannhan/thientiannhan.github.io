import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createTruck } from './models/truck.js';
import { createContainer } from './models/container.js';
import { createReachStacker } from './models/reachstacker.js';
import { createShip } from './models/ship.js';
import { createAirplane } from './models/airplane.js';
import './style.css';
const entries=[
 {id:'truck', name:'Xe đầu kéo',label:'ROAD FREIGHT',desc:'Đầu kéo đường dài và sơ-mi rơ-moóc chở container ISO. Cụm bánh và container tách độc lập.',motion:'Bánh xe / phương tiện',color:'#202b37',create:o=>createTruck({...o,withContainer:true})},
 {id:'reachstacker',name:'Xe nâng container',label:'TERMINAL HANDLING',desc:'Reach stacker nâng và xếp container tại cảng, có tay cần telescopic và đầu kẹp.',motion:'Cần nâng / bánh xe / ngàm',color:'#17758c',create:o=>createReachStacker({...o,withContainer:true})},
 {id:'container',name:'Container ISO',label:'INTERMODAL UNIT',desc:'Vách thép gân nổi, cửa khóa, khung chịu lực và góc đúc. Đổi màu, xếp chồng và chuyển tải.',motion:'Cửa / dịch chuyển / xếp chồng',color:'#db4b2b',create:createContainer},
 {id:'ship',name:'Tàu chở container',label:'OCEAN FREIGHT',desc:'Tàu container cỡ 300 m, thân đỏ/xám, mũi quả lê, buồng lái trắng và nhiều tầng container.',motion:'Di chuyển / radar',color:'#c52b20',create:o=>createShip({hullColor:o.color,detail:window.innerWidth<650?'low':'full'})},
 {id:'airplane',name:'Máy bay hàng hóa',label:'AIR FREIGHT',desc:'Máy bay thân rộng bốn động cơ, cánh quét và thân thon khí động học.',motion:'Động cơ / hành trình bay',color:'#eceff2',create:createAirplane}
];
const $=id=>document.getElementById(id);
let scene=new THREE.Scene(), renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.outputColorSpace=THREE.SRGBColorSpace;
$('viewport').append(renderer.domElement);
const camera=new THREE.PerspectiveCamera(34,1,.02,300);const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=2;controls.maxDistance=55;controls.maxPolarAngle=Math.PI*.94;
let pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(new RoomEnvironment(),.05).texture;pmrem.dispose();scene.environmentIntensity=.65;
scene.add(new THREE.HemisphereLight(0xd7edff,0x58616c,1.45));
let key=new THREE.DirectionalLight(0xfff1da,2.6);key.position.set(6,10,7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);let s=13;Object.assign(key.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:.1,far:40});key.shadow.bias=-.0005;key.shadow.normalBias=.025;scene.add(key);let fill=new THREE.DirectionalLight(0xa9dfff,0.95);fill.position.set(-9,5,-6);scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.25}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const grid=new THREE.GridHelper(35,35,0x4e7e96,0x6f96a9);grid.material.transparent=true;grid.material.opacity=.15;grid.position.y=.005;scene.add(grid);
const root=new THREE.Group();scene.add(root);let current=null, entry=null, playing=false, elapsed=0, modelScale=1, target=new THREE.Vector3(), bounds=null, defaultPosition=new THREE.Vector3(), currentView='three';
const colorOverride={};const nav=$('assets');entries.forEach((e,i)=>{let b=document.createElement('button');b.dataset.key=e.id;b.innerHTML='<span>0'+(i+1)+'</span>'+e.name;nav.append(b);b.addEventListener('click',()=>select(e.id))});
function stats(g){let meshes=0,tri=0;g.traverse(o=>{if(o.isMesh){meshes++;const geo=o.geometry;tri+=Math.floor((geo.index?.count??geo.attributes.position?.count??0)/3)*(o.isInstancedMesh?o.count:1)}});return {meshes,tri}}
function disposeGroup(o){const geometries=new Set(),materials=new Set();o.traverse(x=>{if(x.isMesh){geometries.add(x.geometry);for(const m of Array.isArray(x.material)?x.material:[x.material])materials.add(m)}});geometries.forEach(g=>g?.dispose());materials.forEach(m=>m?.dispose())}
function select(id){entry=entries.find(e=>e.id===id)||entries[0];if(current){root.remove(current);disposeGroup(current)}playing=false;elapsed=0;root.rotation.set(0,0,0);root.position.set(0,0,0);root.scale.setScalar(1);current=entry.create({color:colorOverride[id]||entry.color});root.add(current);current.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(current),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());if(!Number.isFinite(size.length())||size.length()===0)throw Error('Empty model '+id);
 modelScale=10/Math.max(size.x,size.y,size.z);current.scale.setScalar(modelScale);current.position.set(-center.x*modelScale,-box.min.y*modelScale,-center.z*modelScale);if(id==='airplane'){current.position.y+=1.5;ground.visible=false;grid.visible=false}else{ground.visible=true;grid.visible=true}if(id==='ship')ground.position.y=.14;else ground.position.y=0;
 root.updateMatrixWorld(true);bounds=new THREE.Box3().setFromObject(current);target.copy(bounds.getCenter(new THREE.Vector3()));defaultPosition.copy(current.position);
 let st=stats(current);$('stats').textContent=Intl.NumberFormat('vi-VN').format(st.tri)+' TRIANGLES';$('asset-index').textContent='0'+(entries.indexOf(entry)+1)+' / 05';$('asset-label').textContent=entry.label;$('name').textContent=entry.name;$('description').textContent=entry.desc;$('motion').textContent=entry.motion;$('color').value=colorOverride[id]||entry.color;
 nav.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.key===id));$('play').textContent='▶ Chuyển động';setView(id==='airplane'?'top':'three');window.__model={id,meshes:st.meshes,triangles:st.tri,dimensions:size.toArray(),group:current};}
function setView(view){currentView=view;const v=view==='top'?new THREE.Vector3(0,1,.001):view==='side'?new THREE.Vector3(0,.10,1):new THREE.Vector3(...(entry?.id==='ship'?[1.3,.9,1.1]:[1,.63,1.3]));v.normalize();camera.up.set(0,1,0);
 const aspect=Math.max(camera.aspect,.4),tan=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),right=new THREE.Vector3().crossVectors(camera.up,v).normalize(),up=new THREE.Vector3().crossVectors(v,right).normalize();let distance=0;for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new THREE.Vector3(x,y,z).sub(target);distance=Math.max(distance,p.dot(v)+1.16*Math.max(Math.abs(p.dot(right))/(tan*aspect),Math.abs(p.dot(up))/tan));}distance=Math.max(distance,5);camera.position.copy(target).addScaledVector(v,distance);controls.target.copy(target);camera.lookAt(target);controls.update();}
$('play').onclick=()=>{playing=!playing;$('play').textContent=playing?'Ⅱ Dừng':'▶ Chuyển động';if(!playing){root.position.set(0,0,0);root.rotation.set(0,0,0)}};
$('side').onclick=()=>setView('side');$('top').onclick=()=>setView('top');$('reset').onclick=()=>setView('three');$('color').onchange=e=>{colorOverride[entry.id]=e.target.value;select(entry.id)};
function resize(){const w=$('viewport').clientWidth,h=$('viewport').clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(entry)setView(currentView)}}
new ResizeObserver(resize).observe($('viewport'));resize();
const clock=new THREE.Clock();function render(){requestAnimationFrame(render);if(window.__pauseRender)return;const dt=Math.min(clock.getDelta(),.05);if(playing&&current){elapsed+=dt;const d=current.userData;const w=d.wheels;if(Array.isArray(w))for(const a of w)if(a?.rotation)a.rotation.z-=dt*2.3;
 if(entry.id==='reachstacker'&&typeof d.setLift==='function'){d.setLift(.77+Math.sin(elapsed*1.1)*.14,4.35+Math.sin(elapsed*1.1+.4)*.50)}
 if(entry.id==='container'){if(typeof d.setDoorAngle==='function')d.setDoorAngle((Math.sin(elapsed*1.4-Math.PI/2)+1)*.55);else root.rotation.y=elapsed*.45}
 if(entry.id==='ship'){if(d.radar?.rotation)d.radar.rotation.y+=dt*1.8;if(d.propeller?.rotation)d.propeller.rotation.x+=dt*5;root.rotation.x=Math.sin(elapsed*1.3)*.012;root.position.y=Math.sin(elapsed*.8)*.04}
 if(entry.id==='airplane'){root.position.y=Math.sin(elapsed*1.25)*.18;root.rotation.x=Math.sin(elapsed*.7)*.05;if(Array.isArray(d.fans))for(const a of d.fans)if(a?.rotation)a.rotation.x+=dt*22}
 if(entry.id==='truck')root.position.x=Math.sin(elapsed*.85)*.42;
 }controls.update();renderer.render(scene,camera)}select('truck');render();
window.__selectModel=select;window.__setView=setView;window.__renderer=renderer;
window.__camera=camera;window.__controls=controls;window.__ground=ground;window.__grid=grid;window.__scene=scene;
