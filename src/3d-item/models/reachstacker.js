import * as THREE from 'three';
import { createContainer } from './container.js';

const TAU = Math.PI * 2;
const v3 = (...p) => new THREE.Vector3(...p);

/**
 * Procedural port reach stacker. Y-up, front +X, origin at centre of ground contact.
 * options: color, angle in radians, extension in metres, withContainer, containerColor.
 * UserData exposes wheels (rotate Z), boom pivot, telescopicSlider, spreader,
 * containerSocket (top centre, long axis local Z), setLift(angle, extension),
 * setSpreaderRotation(relative yaw in radians). Never simulates a load or a control system.
 */
export function createReachStacker(options = {}) {
  const root = new THREE.Group();
  root.name = 'Reach stacker • port handling vehicle';
  const materials = new Map();
  const palette = (name, color, roughness = .5, metalness = .1, extras = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extras });
    m.name = name; materials.set(name, m); return m;
  };
  const paint = palette('Deep blue teal enamel', options.color ?? 0x1682a3,.43,.38);
  const pale = palette('Raised blue trim', options.color ?? 0x2f9db7,.47,.27);
  const dark = palette('Graphite structural steel',0x25313d,.49,.5);
  const black = palette('Charcoal anti-slip and trim',0x1c2025,.78,.05);
  const tread = palette('Tire tread rubber',0x14171b,.84,0);
  const tire = palette('Tire sidewall',0x272a2d,.89,0);
  const rim = palette('Wheel hubs',0x676e76,.42,.68);
  const steel = palette('Bracket / raw steel',0x87949c,.39,.78);
  const chrome = palette('Hydraulic polished piston',0xc6d1d8,.18,.85);
  const glass = palette('Tinted cab glazing',0x759dab,.19,.25,
    {transparent:true,opacity:.64,depthWrite:false,side:THREE.DoubleSide});
  const upholstery = palette('Cab seat fabric',0x3c4649,.95,.02);
  const hazardY = palette('Safety amber',0xf5bc2a,.48,.22);
  const red = palette('Red rear marker',0xca3b29,.32,.12,{emissive:0x300701});
  const signal = palette('Amber marker',0xffa62e,.3,.12,{emissive:0x552b03});
  const lamp = palette('Clear work light',0xe8f4f7,.24,.12,{emissive:0x56666d});
  const mark = palette('Identification markings',0xe1edf4,.68,.03);
  
  function group(name, parent=root, x=0,y=0,z=0) {
    const g = new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  }
  const geomCache = new Map();
  function mesh(name,geometry,material,parent=root,x=0,y=0,z=0) {
    const m = new THREE.Mesh(geometry, material);m.name=name;
    m.position.set(x,y,z);m.castShadow=material!==glass;m.receiveShadow=true;
    parent.add(m);return m;
  }
  function box(name,w,h,d,mat,parent=root,x=0,y=0,z=0) {
    const key = `box:${w}:${h}:${d}`;let geo=geomCache.get(key);
    if (!geo) {geo=new THREE.BoxGeometry(w,h,d);geomCache.set(key,geo);}
    return mesh(name,geo,mat,parent,x,y,z);
  }
  // Y-up XY profile extruded across Z with an edge-seated bevel.
  function profile(name,pts,depth,mat,parent=root,x=0,y=0,z=0,bevel=.04) {
    const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,depth-2*bevel), bevelEnabled:bevel>0,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1,curveSegments:4});
    g.translate(0,0,-depth/2+bevel); return mesh(name,g,mat,parent,x,y,z);
  }
  function beveled(name,w,h,d,mat,parent=root,x=0,y=0,z=0,r=.06) {
    r=Math.min(r,w*.2,h*.2,d*.2);
    return profile(name,[[-w/2+r,-h/2+r],[w/2-r,-h/2+r],[w/2-r,h/2-r],[-w/2+r,h/2-r]],d,mat,parent,x,y,z,r);
  }
  function cyl(name,r1,r2,h,mat,parent=root,x=0,y=0,z=0,seg=20) {
    const k=`c:${r1}:${r2}:${h}:${seg}`;let geo=geomCache.get(k);
    if (!geo) {geo=new THREE.CylinderGeometry(r1,r2,h,seg);geomCache.set(k,geo);}
    return mesh(name,geo,mat,parent,x,y,z);
  }
  function zcyl(name,r1,r2,h,mat,parent=root,x=0,y=0,z=0,seg=24) {
    const m=cyl(name,r1,r2,h,mat,parent,x,y,z,seg);m.rotation.x=Math.PI/2;return m;
  }
  function rod(name,a,b,r,mat,parent=root) {
    a=new THREE.Vector3(...a);b=new THREE.Vector3(...b);
    const d=b.clone().sub(a),m=cyl(name,r,r,d.length(),mat,parent);
    m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(v3(0,1,0),d.normalize());return m;
  }
  function fixedInstances(name,geometry,mat,transforms,parent=root) {
    const m=new THREE.InstancedMesh(geometry,mat,transforms.length), obj=new THREE.Object3D();
    transforms.forEach((p,i)=>{obj.position.set(...p.pos);obj.rotation.set(...(p.rot??[0,0,0]));
      obj.scale.set(...(p.scale??[1,1,1]));obj.updateMatrix();m.setMatrixAt(i,obj.matrix);});
    m.instanceMatrix.needsUpdate=true;m.castShadow=true;m.receiveShadow=true;m.name=name; parent.add(m); return m;
  }

  // Blockout: stable twin frame rails; separate sculpted counterweight, deck, and bonnet.
  const chassis=group('Main chassis');
  for (const side of [-1,1]) {
    beveled('Longitudinal frame rail',9.75,.64,.42,dark,chassis,-.08,1.02,side*1.18,.08);
    beveled('Blue sill / load bearing side skirt',9.65,.66,.24,paint,chassis,-.08,1.63,side*1.73,.05);
  }
  beveled('Engine deck',9.3,.35,3.3,paint,chassis,-.12,1.92,0,.1);
  beveled('Underbody transmission housing',3.1,.61,2.1,dark,chassis,-.2,1.14,0);
  for (const x of [-3.3,3.25]) {
    zcyl('Axle casing',.26,.26,3.7,dark,chassis,x,1.02,0);
    const diff=mesh('Differential case',new THREE.SphereGeometry(.49,16,12),dark,chassis,x,1.02,0);diff.scale.set(1.1,.9,1.2);
  }
  profile('Rounded rear counterweight',[
    [-5.28,1.10],[-5.34,1.69],[-5.16,2.33],[-4.73,2.70],[-3.91,2.85],
    [-2.70,2.75],[-2.26,2.44],[-2.17,1.92],[-2.38,1.16]],3.5,paint,chassis,0,0,0,.11);
  profile('Front low bonnet',[
    [1.72,1.95],[2.08,2.13],[4.49,2.13],[4.93,1.92],[5.15,1.35],
    [4.94,1.19],[2.15,1.19]],3.47,paint,chassis,0,0,0,.12);
  beveled('Front black bumper',.35,.42,3.39,dark,chassis,5.05,1.21,0,.07);
  beveled('Rear black bumper',.32,.3,3.49,dark,chassis,-5.29,1.15,0,.06);
  // wheel guard arches are actual shaped metal, not painted circles.
  for (const x of [-3.3,3.25]) for (const side of [-1,1]) {
    const outline=[];
    for(let i=0;i<=14;i++){const t=Math.PI*.04+i*Math.PI*.92/14;outline.push([1.22*Math.cos(t),1.22*Math.sin(t)]);}
    for(let i=14;i>=0;i--){const t=Math.PI*.04+i*Math.PI*.92/14;outline.push([1.09*Math.cos(t),1.09*Math.sin(t)]);}
    profile('Wheel arch fender',outline,.66,paint,chassis,x,1.03,side*1.61,.018);
    box('Mudflap',.075,.63,.58,black,chassis,x-1.14,.64,side*1.61);
  }
  // Wheels: closed radial sections, inset hubs, lug nuts and shallow industrial tread.
  const wheels=[];
  const tireGeo = new THREE.LatheGeometry([
    [.48,-.33],[.65,-.38],[.85,-.38],[.99,-.31],[1.04,-.20],
    [1.04,.20],[.99,.31],[.85,.38],[.65,.38],[.48,.33],[.48,-.33]
  ].map(a=>new THREE.Vector2(...a)),40);
  tireGeo.rotateX(Math.PI/2);
  for (const x of [-3.3,3.25]) for (const side of [-1,1]) {
    const wg=group(`Wheel ${x>0?'front':'rear'} ${side>0?'left':'right'}`,root,x,1.068,side*1.79);
    wheels.push(wg);
    mesh('Rounded industrial tire',tireGeo,tire,wg);
    const tr=[];
    for(let i=0;i<26;i++) for(let stripe=0;stripe<2;stripe++){
      const a=TAU*(i+(stripe?0.5:0))/26, z=stripe?.16:-.16;
      tr.push({pos:[1.036*Math.sin(a),1.036*Math.cos(a),z],rot:[0,0,-a],scale:[1,1,1]});
    }
    fixedInstances('Deep segmented tread',new THREE.BoxGeometry(.19,.055,.29),tread,tr,wg);
    for(const s of [-1,1]){
      zcyl('Wheel rim recess',.51,.51,.09,black,wg,0,0,s*.34,32);
      zcyl('Dish rim',.475,.475,.075,rim,wg,0,0,s*.375,32);
      zcyl('Inset wheel hub',.31,.31,.09,dark,wg,0,0,s*.43,28);
      zcyl('Central hub cap',.145,.145,.12,rim,wg,0,0,s*.47,24);
      const bolts=[];
      for(let i=0;i<10;i++){const a=TAU*i/10;bolts.push({pos:[.385*Math.cos(a),.385*Math.sin(a),s*.428],rot:[Math.PI/2,0,0]});}
      fixedInstances('Hex steel lug bolts',new THREE.CylinderGeometry(.051,.051,.065,6),steel,bolts,wg);
    }
  }
  // Body side service panels / seam geometry, vent louvers, radiator grille.
  for(const side of [-1,1]){
    beveled('Counterweight service panel',1.2,.6,.055,pale,chassis,-4.35,2.17,side*1.76,.045);
    box('Panel latch',.17,.045,.07,steel,chassis,-3.92,2.18,side*1.80);
    beveled('Long engine bay service door',2.44,.5,.053,paint,chassis,2.7,1.67,side*1.78,.03);
    beveled('Side engine vent inset',1.03,.38,.038,dark,chassis,3.22,1.68,side*1.823,.017);
    const vents=[];for(let i=0;i<9;i++)vents.push({pos:[2.79+i*.106,1.68,side*1.85]});
    fixedInstances('Radiator slot dividers',new THREE.BoxGeometry(.044,.30,.025),steel,vents,chassis);
    box('Side access handle',.18,.04,.064,steel,chassis,1.84,1.75,side*1.82);
    beveled('Small amber sidelamp',.22,.12,.045,signal,chassis,4.68,1.61,side*1.78,.02);
    beveled('Reflected yellow safety decal',.26,.045,.018,hazardY,chassis,-4.85,1.74,side*1.79,.008);
    const stepGroup=group('Cab access stairs',chassis,.1,0,side*1.74);
    for(let i=0;i<3;i++){
      const z=side*(.33-.1*i),y=.69+i*.37;
      box('Steel access rung',.95,.1,.32,steel,stepGroup,0,y,z);
      box('Non-slip tread plate',.91,.027,.3,black,stepGroup,0,y+.061,z);
    }
    // grab rail with real mounting points.
    rod('Yellow handle post',[-.56,1.72,side*1.97],[-.56,2.85,side*1.97],.042,hazardY,chassis);
    rod('Yellow upper handle',[.52,1.72,side*1.97],[.52,2.57,side*1.97],.042,hazardY,chassis);
    rod('Yellow handle rail',[-.56,2.85,side*1.97],[.52,2.57,side*1.97],.042,hazardY,chassis);
    for(const y of [2.25,1.93])beveled('Rear red lamp',.06,.18,.25,red,chassis,-5.30,y,side*1.26,.02);
    beveled('Headlamp block',.13,.28,.32,black,chassis,4.97,1.89,side*1.32,.035);
    beveled('Headlamp lens',.035,.19,.24,lamp,chassis,5.05,1.9,side*1.32,.014);
  }
  beveled('Rear radiator recess',.05,.65,1.10,dark,chassis,-5.24,2.05,0,.018);
  for(let i=0;i<8;i++)box('Radiator louver',.05,.035,1.02,steel,chassis,-5.276,1.78+i*.078,0);

  // Bridge cab: offset to left, real glazing walls and distinct interior.
  const cab=group('Operator cab',root,.1,2.08,1.06);
  beveled('Cab plinth',2.22,.23,1.42,dark,cab,0,.08,0,.07);
  beveled('Floor mat',1.98,.05,1.22,black,cab,0,.224,0,.01);
  beveled('Lower cab skirt',2.06,.43,1.35,paint,cab,0,.42,0,.04);
  beveled('Roof canopy',2.2,.16,1.5,black,cab,0,2.03,0,.06);
  // Window panels sit inside the protective frame, not behind an opaque box.
  for(const s of [-1,1]){
    box('Side glazing',1.91,1.19,.032,glass,cab,0,1.26,s*.662);
    box('Door vertical mullion',.065,1.3,.062,dark,cab,-.25,1.26,s*.69);
    box('Cab door lower rail',1.94,.062,.065,dark,cab,0,.69,s*.69);
    box('Door handle',.17,.047,.075,steel,cab,.54,.66,s*.72);
  }
  box('Front glass panel',.034,1.19,1.22,glass,cab,1.015,1.26,0);
  box('Rear glass panel',.034,1.19,1.22,glass,cab,-1.015,1.26,0);
  for(const x of [-1.015,1.015])for(const z of [-.665,.665])
    box('Cab structural corner post',.09,1.44,.09,dark,cab,x,1.26,z);
  for(const y of [.63,1.91]){
    box('Cab front header',.09,.09,1.4,dark,cab,1.015,y,0);
    box('Cab rear header',.09,.09,1.4,dark,cab,-1.015,y,0);
    for(const z of [-.69,.69]) box('Cab side sill',2.05,.09,.09,dark,cab,0,y,z);
  }
  // Seat, instrument console, steering wheel and grab-handles.
  beveled('Seat pedestal',.34,.3,.34,steel,cab,-.28,.41,0,.02);
  beveled('Seat cushion',.62,.17,.55,upholstery,cab,-.20,.62,0,.065);
  const back=beveled('Reclined seat back',.17,.70,.58,upholstery,cab,-.48,1.02,0,.065);back.rotation.z=-.12;
  beveled('Headrest',.16,.22,.39,upholstery,cab,-.57,1.49,0,.03);
  beveled('Dashboard',.39,.22,1.04,black,cab,.76,.85,0,.045);
  rod('Steering column',[.60,.73,0],[.42,1.08,0],.045,dark,cab);
  const sw=mesh('Steering wheel',new THREE.TorusGeometry(.19,.024,8,24),black,cab,.40,1.10,0);sw.rotation.y=Math.PI/2.4;
  box('Instrument display',.17,.10,.18,steel,cab,.71,1.0,-.26);
  rod('Shift lever',[.08,.68,.39],[.03,.94,.39],.025,black,cab);
  for(const z of [-.56,.56]){
    beveled('Roof-mounted LED work light',.11,.14,.22,black,cab,1.04,1.93,z,.015);
    box('Work light face',.017,.105,.177,lamp,cab,1.105,1.93,z);
  }
  rod('Driver mirror support',[.66,1.66,.70],[.82,1.66,.99],.03,dark,cab);
  beveled('Outer driver mirror',.20,.34,.1,black,cab,.82,1.64,1.02,.04);
  beveled('Mirror glass',.17,.27,.016,chrome,cab,.82,1.64,1.08,.015);
  rod('Front windshield wiper',[1.04,.82,-.13],[1.04,1.5,.34],.023,black,cab);
  rod('Wiper blade',[1.04,1.18,.14],[1.04,1.55,.38],.019,dark,cab);
  cyl('Amber roof beacon',.09,.09,.09,black,cab,-.75,2.14,.54);
  cyl('Amber beacon lens',.08,.10,.14,signal,cab,-.75,2.25,.54);

  // Raised pivot cheeks; thick, physically seated, swept arm separate from boom.
  const baseX=-3.45,baseY=3.64;
  for(const s of [-1,1]){
    profile('Rear boom pivot support cheek',[
      [-4.55,2.05],[-4.3,3.25],[-3.93,3.95],[-3.03,4.02],[-2.68,3.38],[-2.55,2.02]
    ],.36,paint,root,0,0,s*.63,.065);
    zcyl('Main boom pivot bearing',.33,.33,.24,dark,root,baseX,baseY,s*.88);
    zcyl('Pivot pin cap',.19,.19,.12,steel,root,baseX,baseY,s*1.01,24);
    box('Pivot maintenance access blank',.48,.23,.043,pale,root,-3.70,2.63,s*.85);
  }
  zcyl('Boom through pin',.17,.17,1.87,steel,root,baseX,baseY,0,24);
  // Boom pivots about Z. Inner rectangular tube slides axially into the outer tube.
  const boom=group('Elevation boom hinge',root,baseX,baseY,0);
  const OUTER=6.5,INNER=6.0,EXT_MAX=4.85;
  profile('Outer tapered boom shell',[
    [-.36,-.35],[.02,-.48],[5.5,-.36],[6.45,-.25],[6.45,.28],[5.5,.36],[.15,.45],[-.36,.31]
  ],.92,dark,boom,0,0,0,.055);
  beveled('Outer boom guide sleeve',.47,.69,1.02,black,boom,6.27,0,0,.05);
  beveled('External hydraulic junction box',.75,.2,.30,dark,boom,2.5,.47,.25,.025);
  for(const s of [-1,1]){
    box('Longitudinal boom weld bead',5.4,.045,.035,steel,boom,2.70,-.27,s*.449);
    box('Graphite boom wear plate',.38,.21,.036,black,boom,5.80,.0,s*.461);
    // Neutral generic stripes on boom; no copied company identity.
    box('White maintenance marker',.62,.045,.014,mark,boom,.95,.12,s*.47);
    box('White maintenance marker small',.32,.045,.014,mark,boom,1.49,.12,s*.47);
  }
  const slide=group('Telescopic inner boom',boom,OUTER,0,0);
  profile('Telescopic rectangular inner tube',[
    [-INNER,-.23],[-.12,-.23],[.32,-.13],[.37,.20],[.10,.25],[-INNER,.25]
  ],.66,dark,slide,0,0,0,.045);
  // Folded hydraulic lines seated along boom; local rotation inherits elevation.
  for(const z of [-.57,.57]){
    rod('Supply hose along outer boom',[.35,.30,z],[5.8,.29,z],.038,black,boom);
    beveled('Boom hose clamp',.11,.16,.095,steel,boom,1.7,.30,z,.018);
    beveled('Boom hose clamp',.11,.16,.095,steel,boom,4.3,.30,z,.018);
    rod('Supply line along inner boom',[-5.1,.27,z*.60],[.16,.27,z*.60],.027,black,slide);
  }

  const spreaderHead=group('Self-levelling spreader head',slide,.21,-.02,0);
  for(const s of [-1,1]){
    zcyl('Spreader head hinge bearing',.31,.31,.12,dark,spreaderHead,0,0,s*.39);
    zcyl('Head hinge pin cap',.15,.15,.075,steel,spreaderHead,0,0,s*.47);
  }
  beveled('Swivel head support',.84,.27,.92,dark,spreaderHead,0,-.28,0,.058);
  const spreader=group('Spreader yaw pivot',spreaderHead,0,-.48,0);
  cyl('Slew bearing ring',.47,.47,.12,steel,spreader,0,.05,0,32);
  beveled('Spreader centre saddle',.76,.33,.76,dark,spreader,0,-.12,0,.06);
  const span=6.12, cross=2.44;
  for(const x of [-.91,.91]){
    beveled('Load spreader longitudinal rail',.22,.33,span,dark,spreader,x,-.38,0,.025);
  }
  for(const z of [-span/2+.17,span/2-.17,0]){
    beveled('Spreader cross member',cross,.34,.30,dark,spreader,0,-.38,z,.025);
  }
  for(const x of [-cross/2+.18,cross/2-.18]) for(const z of [-span/2+.18,span/2-.18]){
    beveled('Twist-lock corner block',.38,.45,.39,hazardY,spreader,x,-.43,z,.027);
    cyl('Twist-lock seating pin',.08,.08,.24,steel,spreader,x,-.67,z,12);
  }
  // End plates have relief hazard chevrons, realized as diagonal raised strips.
  for(const side of [-1,1]){
    box('Spreader outer warning plate',.08,.29,span,dark,spreader,side*1.21,-.34,0);
    const stripeRow=[];for(let i=0;i<23;i++)stripeRow.push({pos:[side*1.26,-.34,-2.86+i*.257],rot:[side*.49,0,0]});
    fixedInstances('Diagonal safety stripes — long side',new THREE.BoxGeometry(.014,.29,.09),hazardY,stripeRow,spreader);
    for(const z of [-2.8,2.8])box('Spreader amber corner marker',.018,.12,.13,signal,spreader,side*1.27,-.33,z);
  }
  for(const side of [-1,1]){
    box('End warning plate',cross,.29,.06,dark,spreader,0,-.34,side*(span/2+.006));
    const stripeRow=[];for(let i=0;i<10;i++)stripeRow.push({pos:[-1.07+i*.238,-.34,side*(span/2+.045)],rot:[0,0,side*.50]});
    fixedInstances('Diagonal safety stripes — end face',new THREE.BoxGeometry(.09,.29,.017),hazardY,stripeRow,spreader);
  }
  const socket=group('Container top-centre attachment socket',spreader,0,-.79,0);
  // optional ISO box seated below top socket, long direction aligned with the spreader.
  if(options.withContainer){
    const loaded=createContainer({color:options.containerColor??0xe35624,length:6.06,width:2.44,height:2.59,detail:options.detail});
    loaded.name='Suspended 20-ft shipping container';
    loaded.rotation.y=Math.PI/2;loaded.position.y=-2.59;socket.add(loaded);
  }
  
  // Two double-acting visual piston assemblies. Body length fixed; rod follows boom eye.
  const hydraulic=[];
  for(const side of [-1,1]){
    const g=group('Lift hydraulic actuator',root,0,0,0);
    const body=cyl('Actuator barrel',.25,.25,3.0,dark,g,0,1.5,0,24);
    cyl('Actuator lower collar',.29,.29,.18,steel,g,0,.19,0,24);
    cyl('Actuator upper gland',.275,.275,.19,steel,g,0,2.93,0,24);
    const shaft=cyl('Telescoping chromed rod',.14,.14,1,chrome,g,0,0,0,24);
    zcyl('Lower clevis pin',.23,.23,.45,steel,g,0,0,0,24);
    const tip=group('Upper clevis pivot',g);
    zcyl('Upper clevis pin',.20,.20,.42,steel,tip,0,0,0,24);
    hydraulic.push({g,shaft,tip,base:v3(2.73,1.82,side*.67),side});
    beveled('Cylinder base mount',.64,.37,.51,steel,root,2.73,1.82,side*.67,.06);
  }
  const end=v3(),direction=v3();
  function setLift(angle=.73,extension=4.35){
    angle=THREE.MathUtils.clamp(Number.isFinite(angle)?angle:.73,.20,1.03);
    extension=THREE.MathUtils.clamp(Number.isFinite(extension)?extension:4.35,0,EXT_MAX);
    boom.rotation.z=angle;
    slide.position.x=OUTER+extension;
    spreaderHead.rotation.z=-angle;
    // Transform the fixed boom-local attachment eye to chassis-local coordinates.
    for(const h of hydraulic){
      const localX=4.25,localY=-.29;
      end.set(baseX+Math.cos(angle)*localX-Math.sin(angle)*localY,
        baseY+Math.sin(angle)*localX+Math.cos(angle)*localY,h.side*.67);
      direction.copy(end).sub(h.base);
      const L=direction.length();
      h.g.position.copy(h.base);h.g.quaternion.setFromUnitVectors(v3(0,1,0),direction.normalize());
      const protrusion=Math.max(.08,L-2.80);
      h.shaft.scale.y=protrusion;h.shaft.position.y=L-protrusion/2;
      h.tip.position.y=L;
    }
    root.userData.angle=angle;root.userData.extension=extension;root.updateMatrixWorld(true);
    return root;
  }
  const setSpreaderRotation=yaw=>{spreader.rotation.y=yaw;root.updateMatrixWorld(true);return root};
  Object.assign(root.userData,{wheels,boom,telescopicSlider:slide,spreader,containerSocket:socket,
    setLift,setSpreaderRotation,
    animationNotes:'Rotate wheels .rotation.z; use setLift(angleRadians,extensionMetres) for visual linkage. Attach container at containerSocket with long local axis Z and its top at socket y=0. Values are illustrative only.'});
  setLift(options.angle ?? .73,options.extension ?? 4.35);
  setSpreaderRotation(options.spreaderYaw??0);
  return root;
}
