import * as THREE from 'three';
import { createContainer } from './container.js';

// Procedural European-style articulated container lorry. All coordinates in metres;
// +X forward, +Y up, +Z left. Wheel axle pivots rotate around local Z.
// All materials / dimensions are editable. No textures, fonts, meshes or artwork imported.
export function createTruck(options = {}) {
  const { color = 0x232830, containerColor = 0xe84b26, withContainer = true, containerLength = 12.19 } = options;
  const root = new THREE.Group(); root.name = 'Container truck';
  const wheels = [];
  const M = (c, roughness = .55, metalness = .1) => new THREE.MeshStandardMaterial({ color:c, roughness, metalness });
  const paint = M(color,.31,.36), trim=M(0x21252a,.58,.05), black=M(0x101317,.7,.05),
    rubber=M(0x151719,.89,0), tread=M(0x232528,.95,0), steel=M(0x737b85,.34,.7),
    darkSteel=M(0x40464b,.58,.5), silver=M(0xc1c8cb,.27,.75), glass=M(0x354653,.14,.36),
    glassLight=M(0x586e82,.23,.15), reflector=M(0xcf1c22,.42,.1),
    light=M(0xe8f4ff,.22,.08), orange=M(0xf89b26,.42,.13), mud=M(0x292a2c,.85,0);
  reflector.emissive.setHex(0x200000); orange.emissive.setHex(0x261000);
  const shared = new Map();
  function m(parent,name,geo,mat,x=0,y=0,z=0) {
    const a = new THREE.Mesh(geo,mat); a.name=name; a.position.set(x,y,z);
    a.castShadow=true; a.receiveShadow=true; parent.add(a); return a;
  }
  function box(parent,name,x,y,z,sx,sy,sz,mat) {
    const key='b:'+ [sx,sy,sz].join(',');
    if (!shared.has(key)) shared.set(key,new THREE.BoxGeometry(sx,sy,sz));
    return m(parent,name,shared.get(key),mat,x,y,z);
  }
  function part(parent,name,x=0,y=0,z=0) {
    const n=new THREE.Group(); n.name=name; n.position.set(x,y,z); parent.add(n); return n;
  }
  function profile(parent,name,pts,depth,z,mat,bevel=0) {
    const shape = new THREE.Shape();
    pts.forEach(([x,y],i)=> i?shape.lineTo(x,y):shape.moveTo(x,y)); shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape,{depth:Math.max(depth-2*bevel,.001),bevelEnabled:bevel>0,bevelSegments:2,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:4});
    g.translate(0,0,z-depth/2+bevel);
    return m(parent,name,g,mat);
  }
  function cyl(parent,name,x,y,z,r,h,mat,axis='Z',segments=24) {
    const key='c:'+ [r,h,segments].join(',');
    if(!shared.has(key)) shared.set(key,new THREE.CylinderGeometry(r,r,h,segments));
    const n=m(parent,name,shared.get(key),mat,x,y,z);
    if(axis==='Z') n.rotation.x=Math.PI/2;
    if(axis==='X') n.rotation.z=Math.PI/2;
    return n;
  }
  function beam(parent,name,a,b,diameter,mat) {
    const v=new THREE.Vector3(...a), w=new THREE.Vector3(...b), d=w.clone().sub(v), q=v.clone().add(w).multiplyScalar(.5);
    const c=m(parent,name,new THREE.CylinderGeometry(diameter/2,diameter/2,d.length(),10),mat,q.x,q.y,q.z);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); return c;
  }
  function panel(parent,name,pts,mat) {
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));
    g.setIndex([0,1,2,0,2,3]); g.computeVertexNormals();
    const pane=mat.clone(); pane.side=THREE.DoubleSide; return m(parent,name,g,pane);
  }
  function wheel(axle,x,r,halfTrack,dual,role) {
    const p=part(axle,role+' axle pivot',x,r,0); wheels.push(p);
    const halfWidth=dual ? .186 : .16;
    const key='tire:'+r+','+halfWidth;
    if(!shared.has(key)) {
      // Rounded shoulder, real sidewall and tread crown; lathe axis initially Y.
      const t = halfWidth, R = r, u = R*.62;
      const section = [[u,-t*.83],[R*.82,-t],[R*.94,-t*.92],[R*.99,-t*.65],[R,-t*.42],[R,t*.42],[R*.99,t*.65],[R*.94,t*.92],[R*.82,t],[u,t*.83],[u,-t*.83]];
      const g=new THREE.LatheGeometry(section.map(([a,b])=>new THREE.Vector2(a,b)),40); g.rotateX(Math.PI/2); shared.set(key,g);
    }
    const ribs=new THREE.InstancedMesh(new THREE.TorusGeometry(r*.985,.007,4,40),tread,6);
    ribs.name=role+' tread ribs'; ribs.castShadow=true; ribs.receiveShadow=true; p.add(ribs);
    const nutGeo=new THREE.CylinderGeometry(r*.035,r*.035,.025,6); nutGeo.rotateX(Math.PI/2);
    const nuts=new THREE.InstancedMesh(nutGeo,black,16); nuts.name=role+' locking nuts'; nuts.castShadow=true; nuts.receiveShadow=true; p.add(nuts);
    let ribIndex=0,nutIndex=0;
    for(const side of [-1,1]) {
      const z=side*halfTrack;
      m(p,role+' tire '+side,shared.get(key),rubber,0,0,z);
      if(dual) m(p,role+' inner tire '+side,shared.get(key),rubber,0,0,z-side*.37);
      // Tread relief via 3 narrow continuous ribs with actual depth.
      for(let n=-1;n<=1;n++){
        ribs.setMatrixAt(ribIndex++,new THREE.Matrix4().makeTranslation(0,0,z+n*.068));
      }
      const outer=z+side*(halfWidth*.9);
      cyl(p,role+' metal rim '+side,0,0,outer,r*.62,.045,silver);
      m(p,role+' rim ring '+side,new THREE.TorusGeometry(r*.53,.022,7,32),darkSteel,0,0,outer+side*.02);
      cyl(p,role+' centre hub '+side,0,0,outer+side*.04,r*.24,.06,darkSteel);
      cyl(p,role+' hub cap '+side,0,0,outer+side*.077,r*.14,.025,steel);
      for(let j=0;j<8;j++){
        const theta=j*Math.PI/4;
        nuts.setMatrixAt(nutIndex++,new THREE.Matrix4().makeTranslation(Math.cos(theta)*r*.40,Math.sin(theta)*r*.40,outer+side*.027));
      }
    }
    ribs.instanceMatrix.needsUpdate=true; nuts.instanceMatrix.needsUpdate=true; ribs.computeBoundingBox(); nuts.computeBoundingBox();
    return p;
  }
  const cx=containerLength-12.19;
  // Trailer length follows requested container length; preserve hitch/front geometry.
  const trailer=part(root,'Skeletal trailer (hitch pivot)',3.47,0,0);
  const toX=x=>x-3.47;
  const tbox=(name,x,y,z,sx,sy,sz,mat)=>box(trailer,name,toX(x),y,z,sx,sy,sz,mat);
  // Long twin steel rails, crossmembers, flange and underside.
  for(const z of [-.48,.48]) {
    tbox('Trailer main longitudinal girder',-1.68-cx/2,1.03,z,12.2+cx,.28,.14,darkSteel);
    tbox('Trailer rail bottom flange',-1.68-cx/2,.87,z,12.2+cx,.06,.27,steel);
    tbox('Trailer rail upper flange',-1.68-cx/2,1.18,z,12.2+cx,.055,.27,steel);
  }
  for(let k=0;k<6;k++)tbox('Trailer chassis crossmember '+k,-7.43-cx+k*(11.64+cx)/5,1.15,0,.12,.18,2.37,darkSteel);
  tbox('Trailer rear underrun beam',-7.72-cx,.51,0,.15,.18,2.42,silver);
  tbox('Trailer rear crossbar',-7.65-cx,.86,0,.12,.22,2.45,trim);
  for(const s of [-1,1]){
    tbox('Trailer side guard upper rail',-.08,.69,s*1.02,4.15,.09,.09,steel);
    tbox('Trailer side guard lower rail',-.08,.49,s*1.02,4.15,.09,.09,steel);
    for(const x of [-2.01,1.90]) tbox('Trailer side guard stanchion',x,.65,s*1.02,.09,.44,.12,steel);
    tbox('Trailer rear tail light',-7.81-cx,.84,s*.97,.07,.12,.34,reflector);
    tbox('Trailer rear reverse light',-7.81-cx,.84,s*.66,.07,.12,.14,light);
    for(let n=0;n<5;n++) tbox('Trailer side marker',-7.08-cx+n*(10.5+cx)/4,.96,s*1.20,.16,.08,.035,orange);
    for(const x of [-5.1-cx,-3.85-cx,-2.6-cx]) {
      tbox('Trailer suspension bracket',x,.75,s*.50,.50,.31,.22,darkSteel);
      tbox('Trailer leaf spring pack',x,.61,s*.50,.90,.09,.12,black);
    }
    // Pair of landing gears with clipped feet retracted off the ground.
    tbox('Landing gear outer post',1.65,.83,s*.73,.16,.66,.16,darkSteel);
    tbox('Landing gear inner post',1.65,.52,s*.73,.10,.43,.10,steel);
    tbox('Landing gear foot',1.65,.32,s*.73,.30,.05,.25,darkSteel);
    tbox('Trailer rear splash flap',-5.79-cx,.35,s*1.04,.055,.61,.30,mud);
  }
  for(const [i,x] of [-5.1-cx,-3.85-cx,-2.6-cx].entries()){
    wheel(trailer,toX(x),.48,1.055,true,'Trailer '+(i+1));
    cyl(trailer,'Trailer axle housing '+i,toX(x),.48,0,.105,1.68,darkSteel);
  }
  for (const x of [-7.65-cx,4.2]) for(const z of [-1.20,1.20]) {
    tbox('ISO twistlock support',x,1.235,z,.21,.11,.12,steel);
    tbox('ISO twistlock head',x,1.30,z,.11,.04,.11,darkSteel);
  }
  if (withContainer) {
    const cargo=createContainer({color:containerColor,length:containerLength});
    cargo.name='Removable ISO container'; cargo.position.set(toX(-1.7-cx/2),1.305,0);
    trailer.add(cargo); root.userData.container=cargo;
  }
  root.userData.trailer=trailer; // local Y rotation articulates around kingpin
  const truck=part(root,'Tractor unit');
  for (const z of [-.47,.47]){
    box(truck,'Tractor frame rail',4.85,.86,z,5.22,.27,.14,darkSteel);
    box(truck,'Frame flange',4.85,1.01,z,5.20,.06,.22,steel);
  }
  for (const x of [2.50,3.8,5.4,6.8])box(truck,'Tractor transverse frame',x,.89,0,.17,.21,1.1,darkSteel);
  box(truck,'Fifth wheel support',3.47,1.13,0,.93,.22,1.06,darkSteel);
  cyl(truck,'Fifth wheel plate',3.47,1.27,0,.54,.065,black,'Y',32);
  // Sculpted cab silhouette with actual notched front wheel aperture.
  profile(truck,'Cab exterior shell',[[4.50,1.21],[4.53,3.41],[4.74,3.67],[6.88,3.67],[7.13,3.57],[7.45,3.14],[7.61,2.55],[7.63,1.12],[7.25,1.04],[7.21,1.23],[7.08,1.44],[6.87,1.55],[6.63,1.58],[6.43,1.49],[6.25,1.32],[6.22,1.19]],2.39,0,paint,.055);
  profile(truck,'Roof aerodynamic cap',[[4.7,3.61],[4.84,3.78],[6.72,3.78],[7.06,3.62],[7.12,3.51],[4.70,3.51]],2.30,0,paint,.035);
  // Dark front fascia and bumper, layered horizontal grille and headlight recesses.
  box(truck,'Front plastic bumper',7.60,1.15,0,.22,.45,2.43,trim);
  box(truck,'Metal bumper step',7.75,.97,0,.075,.12,1.28,silver);
  box(truck,'Front radiator grille black insert',7.667,1.93,0,.055,.85,1.88,black);
  for(let k=0;k<8;k++)box(truck,'Radiator grille louver '+k,7.706,1.56+k*.095,0,.043,.035,1.81,darkSteel);
  box(truck,'Front upper grille trim',7.71,2.40,0,.075,.10,1.88,trim);
  box(truck,'Front badge plate',7.76,2.365,0,.047,.16,.40,steel);
  for(const s of [-1,1]){
    box(truck,'Headlamp inset',7.728,1.42,s*1.03,.055,.37,.31,black);
    box(truck,'Main glass headlamp',7.762,1.48,s*1.03,.043,.19,.26,light);
    box(truck,'LED headlamp strip',7.77,1.31,s*1.03,.045,.05,.26,silver);
    box(truck,'Amber cab indicator',7.65,1.43,s*1.205,.14,.085,.04,orange);
    box(truck,'Cab fog lamp',7.74,1.08,s*.50,.038,.08,.17,light);
  }
  // Windshield follows the front sloping profile and has rubber border.
  panel(truck,'Windshield rubber surround',[[7.672,2.52,-1.06],[7.672,2.52,1.06],[7.355,3.34,1.01],[7.355,3.34,-1.01]],black);
  panel(truck,'Windshield reflective glazing',[[7.669,2.59,-1.00],[7.669,2.59,1.00],[7.397,3.28,.95],[7.397,3.28,-.95]],glass);
  panel(truck,'Windshield upper reflected light',[[7.48,3.08,-.94],[7.48,3.08,.94],[7.409,3.26,.94],[7.409,3.26,-.94]],glassLight);
  for(const z of [-.47,.47]) {
    beam(truck,'Windshield wiper arm',[7.694,2.605,z-.30],[7.613,2.81,z+.15],.025,black);
    beam(truck,'Wiper blade',[7.613,2.81,z-.22],[7.58,2.9,z+.38],.025,black);
  }
  for(const s of [-1,1]){
    const z=s*1.205;
    // Insets placed on outer surface, with glass gasket and window division.
    profile(truck,'Door window gasket',[[5.55,2.51],[5.56,3.27],[6.61,3.28],[7.13,3.03],[7.22,2.59]],.04,z,black,.012);
    profile(truck,'Side window glazing',[[5.63,2.59],[5.65,3.17],[6.58,3.19],[7.05,2.98],[7.13,2.65]],.025,z+s*.018,glass,.005);
    profile(truck,'Side window reflection',[[5.68,3.03],[5.68,3.15],[6.54,3.17],[6.95,2.99],[6.48,2.98]],.006,z+s*.035,glassLight,0);
    box(truck,'Window divider pillar',6.61,2.91,z+s*.02,.05,.55,.035,trim);
    // Door shut lines (small embedded dark relief), handle, sleeper ventilation.
    for(const [a,b] of [
      [[5.44,1.71,z],[5.44,3.38,z]],
      [[5.44,3.38,z],[6.82,3.38,z]],
      [[5.44,1.71,z],[6.13,1.71,z]],
      [[7.31,2.50,z],[7.31,1.72,z]],
    ])beam(truck,'Door panel seam',a,b,.013,trim);
    box(truck,'Door recessed handle',5.72,2.30,z+s*.016,.24,.08,.035,black);
    box(truck,'Door handle highlight',5.73,2.31,z+s*.038,.15,.023,.024,steel);
    for(let k=0;k<4;k++) box(truck,'Sleeper vent '+k,4.89,2.3+k*.11,z,.33,.035,.04,trim);
    box(truck,'Cab step upper',5.73,1.17,s*1.15,.73,.14,.31,trim);
    box(truck,'Cab step lower',5.73,.95,s*1.12,.72,.13,.30,steel);
    for(let k=0;k<6;k++)box(truck,'Step grip rib',5.45+k*.105,1.023,s*1.12,.025,.015,.27,black);
    const mirror=part(truck,'Side mirror assembly '+s,7.10,2.88,s*1.205);
    beam(mirror,'Mirror stalk',[0,0,0],[.10,.05,s*.40],.06,black);
    box(mirror,'Mirror housing',.10,.02,s*.40,.22,.44,.13,trim);
    box(mirror,'Mirror reflective face',.10,.04,s*.475,.16,.34,.025,silver);
    box(mirror,'Wide angle lower mirror',.10,-.29,s*.40,.17,.17,.12,trim);
    box(mirror,'Wide angle reflector',.10,-.29,s*.469,.13,.13,.015,steel);
    // Tanks and battery packs beneath cab; true circular section at both ends.
    cyl(truck,'Fuel tank '+s,4.96,.75,s*.82,.36,1.15,steel,'X',28);
    for(const x of [4.53,5.37])cyl(truck,'Fuel tank retaining strap',x,.75,s*.82,.375,.065,darkSteel,'X');
    box(truck,'Battery box '+s,4.15,.68,s*.83,.66,.40,.50,trim);
    box(truck,'Air tank bracket',3.27,.76,s*.68,.38,.27,.38,black);
    // Rear drive-wheel arches built as shaped fender plates rather than floaty rings.
    profile(truck,'Drive axle arch',[[3.08,.86],[3.13,1.10],[3.40,1.26],[3.82,1.26],[4.05,1.12],[4.17,.86],[4.17,.81],[4.02,1.02],[3.78,1.14],[3.43,1.14],[3.23,1.00],[3.19,.81]],.29,s*1.04,trim,.015);
    box(truck,'Drive mud flap',3.05,.45,s*1.04,.055,.58,.38,mud);
    box(truck,'Rear mudguard light',2.99,.77,s*1.02,.07,.10,.22,reflector);
    // Front wheel arch edge trim echoing the recess in the cab shell.
    profile(truck,'Front wheel dark arch trim',[[6.17,1.15],[6.23,1.36],[6.41,1.51],[6.63,1.60],[6.89,1.57],[7.13,1.43],[7.26,1.23],[7.27,1.15],[7.18,1.27],[7.07,1.41],[6.85,1.50],[6.64,1.53],[6.45,1.45],[6.30,1.30]],.07,z,trim,.007);
    box(truck,'Cab marker lamp',4.64,3.57,z,.12,.08,.055,orange);
  }
  // Roof deflector and twin underbody exhaust hoses.
  for(const z of [-.66,.66]){
    cyl(truck,'Exhaust vertical pipe',4.40,2.32,z,.075,1.8,darkSteel,'Y');
    cyl(truck,'Exhaust heat shield',4.4,2.15,z,.10,1.24,steel,'Y');
    cyl(truck,'Exhaust tip',4.4,3.28,z,.091,.14,black,'Y');
  }
  // Both axle pivots are separate so the user can turn them in an animation.
  cyl(truck,'Tractor rear axle casing',3.66,.52,0,.12,1.74,darkSteel);
  cyl(truck,'Tractor front axle casing',6.77,.52,0,.11,1.8,darkSteel);
  wheel(truck,3.66,.52,1.04,true,'Tractor rear');
  wheel(truck,6.77,.52,1.04,false,'Tractor front');
  // Antenna and warning details.
  beam(truck,'Roof radio aerial',[6.76,3.78,.67],[6.68,4.05,.67],.017,darkSteel);
  root.userData.wheels=wheels;
  root.userData.wheelAxis='Z';
  root.userData.wheelRadii=wheels.map(p=>p.position.y);
  root.userData.schema='Editable procedural logistics asset; y-up x-forward; meters';
  root.userData.setWheelTravel=travel=>wheels.forEach((w,i)=>{w.rotation.z=-travel/root.userData.wheelRadii[i]});
  return root;
}
