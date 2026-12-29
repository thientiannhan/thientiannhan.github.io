import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// All dimensions are stylized nominal metres; the reference does not calibrate scale.
// +X = door end; -X = closed end; +Y = up. The stacking plane is at y=0.
// Built from editable sheet-metal profiles, not an imported asset or photo texture.
const templates = new Map();
const materialCache = new Map();
const makeMaterial = (key, color, metalness, roughness, doubleSided = false) => {
  if (!materialCache.has(key)) materialCache.set(key, new THREE.MeshStandardMaterial({
    color, metalness, roughness, side: doubleSided ? THREE.DoubleSide : THREE.FrontSide
  }));
  return materialCache.get(key);
};
function getMaterials(hex) {
  const paint = new THREE.Color(hex);
  return {
    paint: makeMaterial('container-paint-'+hex, paint, .28, .63, true),
    frame: makeMaterial('container-frame-'+hex, paint.clone().multiplyScalar(.83), .33, .58),
    steel: makeMaterial('container-steel', 0x899099, .70, .4),
    dark: makeMaterial('container-recess', 0x25272a, .1, .78),
    seal: makeMaterial('container-seal', 0x343236, .05, .9),
    floor: makeMaterial('container-floor', 0x82705d, .02, .9),
    marking: makeMaterial('container-marking', 0xf2efe7, .05, .73)
  };
}
// Batch meshes of the same material into a single draw call per assembly.
function batch(group, materials, label) {
  const items = new Map();
  const add = (key, geo) => { if (!items.has(key)) items.set(key, []); items.get(key).push(geo); };
  const box = (key, sx,sy,sz,x,y,z) => { if (Math.min(sx,sy,sz)>0) add(key,new THREE.BoxGeometry(sx,sy,sz).translate(x,y,z)); };
  const cyl = (key, radius,height,x,y,z, axis='y',segments=10) => {
    const g = new THREE.CylinderGeometry(radius,radius,height,segments);
    if (axis === 'x') g.rotateZ(Math.PI/2);
    if (axis === 'z') g.rotateX(Math.PI/2);
    add(key,g.translate(x,y,z));
  };
  const finish = () => {
    for (const [key, geos] of items) {
      const normalized = geos.map(g => g.index ? g.toNonIndexed() : g);
      // Only attributes actually required by standard material; no texture dependency.
      for (const g of normalized) for (const n of Object.keys(g.attributes)) if (!['position','normal'].includes(n)) g.deleteAttribute(n);
      const geometry = mergeGeometries(normalized, false);
      for (const g of new Set([...geos,...normalized])) g.dispose();
      if (!geometry) throw new Error('Could not merge container '+key);
      geometry.computeBoundingBox(); geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry,materials[key]);
      mesh.name = label+'_'+key;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  };
  return {add,box,cyl,finish};
}
function quadGeometry(quads) {
  const positions=[];
  for(const q of quads) for(const i of [0,1,2,0,2,3]) positions.push(...q[i]);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  return g;
}
// A continuous folded sheet profile: broad outer crown, bevel transition, inward valley.
function folds(a,b,depth,count) {
  const p = (b-a)/count;
  const vals = [[a,0]];
  for(let i=0;i<count;i++){
    const x=a+i*p;
    vals.push([x+p*.13,0],[x+p*.29,-depth],[x+p*.71,-depth],[x+p*.87,0],[x+p,0]);
  }
  return vals;
}
function foldedSide(length,bottom,top,halfWidth,depth,n,sign) {
  const prof=folds(-length/2,length/2,depth,n), quads=[];
  for(let i=0;i<prof.length-1;i++){
    const [x,a]=prof[i], [xx,b]=prof[i+1];
    const q=[[x,bottom,sign*(halfWidth+a)],[xx,bottom,sign*(halfWidth+b)],[xx,top,sign*(halfWidth+b)],[x,top,sign*(halfWidth+a)]];
    quads.push(sign<0?q.reverse():q);
  }
  return quadGeometry(quads);
}
function foldedRoof(length,width,top,depth,n) {
  const prof=folds(-length/2,length/2,depth,n), quads=[];
  for(let i=0;i<prof.length-1;i++){
    const [x,a]=prof[i], [xx,b]=prof[i+1];
    quads.push([[x,top+a,-width/2],[x,top+a,width/2],[xx,top+b,width/2],[xx,top+b,-width/2]]);
  }
  return quadGeometry(quads);
}
function foldedEnd(width,bottom,top,x,depth,n) {
  const prof=folds(-width/2,width/2,depth,n),quads=[];
  for(let i=0;i<prof.length-1;i++){
    const [z,a]=prof[i],[zz,b]=prof[i+1];
    quads.push([[x-a,bottom,z],[x-b,bottom,zz],[x-b,top,zz],[x-a,top,z]]);
  }
  return quadGeometry(quads);
}
function createTemplate({length:L,width:W,height:H,detail,hex}) {
  const g=new THREE.Group(); g.name='ISO_shipping_container';
  const m=getMaterials(hex), s=batch(g,m,'shell');
  const post=.13, rail=.115, inset=.022, wallDepth=.032;
  const innerL=L-2*post, innerW=W-2*post, yLo=.15, yHi=H-.14;
  const foldsN=Math.max(8,Math.round(innerL/(detail==='low'?.5:.29)));
  const sideZ=W/2-inset;
  s.add('paint',foldedSide(innerL,yLo,yHi,sideZ,wallDepth,foldsN,1));
  s.add('paint',foldedSide(innerL,yLo,yHi,sideZ,wallDepth,foldsN,-1));
  s.add('paint',foldedRoof(innerL,innerW,H-.025,.025,Math.max(6,Math.round(innerL/(detail==='low'?.6:.34)))));
  s.add('paint',foldedEnd(innerW,yLo,yHi,-L/2+inset,.027,Math.max(4,Math.round(innerW/.23))));
  // Base / floor formed as a steel deck and wood-colored internal deck, inside frame.
  s.box('frame',innerL,.095,W-.11,0,.0775,0);
  if(detail!=='low') s.box('floor',innerL,.025,innerW,0,.1375,0);
  for(const z of [-1,1]){
    // Full-length top/bottom side rails: posts and corner castings support both decks.
    s.box('frame',L-2*post,rail,.09,0,rail/2,z*(W/2-.045));
    s.box('frame',L-2*post,rail,.09,0,H-rail/2,z*(W/2-.045));
    for(const x of [-1,1]){
      s.box('frame',post,H-2*.14,post,x*(L/2-post/2),H/2,z*(W/2-post/2));
      for(const y of [0,H-.14]) {
        s.box('frame',.17,.14,.17,x*(L/2-.085),y+.07,z*(W/2-.085));
        // Recess read at any orbit angle, represented as an inset dark plate.
        s.box('dark',.085,.057,.003,x*(L/2-.085),y+.07,z*(W/2-.001));
        s.box('dark',.003,.057,.085,x*(L/2-.001),y+.07,z*(W/2-.085));
        if(detail!=='low') s.box('dark',.079,.003,.079,x*(L/2-.085),y+(y===0?.001:.139),z*(W/2-.085));
      }
    }
  }
  // Frame end beams form a rectangular open door aperture at +X.
  for(const x of [-1,1]){
    s.box('frame',.115,.13,W-2*post,x*(L/2-.0575),.065,0);
    s.box('frame',.115,.13,W-2*post,x*(L/2-.0575),H-.065,0);
  }
  // Bottom crossmembers for the underside and fork sockets.
  if(detail!=='low'){
    for(let i=1;i<Math.floor(innerL/.62);i++) {
      const n=Math.floor(innerL/.62);
      s.box('frame',.082,.070,W-.18,-innerL/2+i*innerL/n,.035,0);
    }
    if(L<7) for(const x of [-L*.19,L*.19]) for(const z of [-1,1]){
      s.box('dark',.31,.059,.005,x,.067,z*(W/2-.0025));
      s.box('steel',.345,.009,.02,x,.101,z*(W/2-.01));
    }
  }
  s.finish();
  // Two doors, hinged at the outer posts. Their local frames preserve independent motion.
  const doorWidth=innerW/2-.014, doorHeight=yHi-yLo-.018;
  for(const sign of [-1,1]){
    const hinge=new THREE.Group();
    hinge.name=sign<0?'door_hinge_left':'door_hinge_right';
    hinge.position.set(L/2-.083,yLo+.009,sign*(innerW/2-.006));
    const d=batch(hinge,m,hinge.name);
    const centerZ=-sign*doorWidth/2;
    // Door leaf plate and raised ribs with flanged outer border.
    d.box('paint',.038,doorHeight,doorWidth,.018,doorHeight/2,centerZ);
    for(const y of [.035,doorHeight-.035]) d.box('frame',.045,.07,doorWidth,.027,y,centerZ);
    for(const z of [centerZ-doorWidth/2+.026,centerZ+doorWidth/2-.026]) d.box('frame',.045,doorHeight,.052,.027,doorHeight/2,z);
    if(detail!=='low'){
      // Shallow rectangular pressed channels give door leaf its distinct panelled structure.
      for(let i=1;i<=4;i++) {
        const y=doorHeight*i/5;
        d.box('frame',.014,.025,doorWidth-.16,.047,y,centerZ);
      }
      for(const z of [centerZ-doorWidth*.23,centerZ+doorWidth*.23]) {
        // Typical pair of locking rods per leaf, each with end cams/brackets.
        d.cyl('steel',.020,doorHeight-.13,.059,doorHeight/2,z,'y',10);
        for(const y of [.085,doorHeight*.32,doorHeight*.68,doorHeight-.085]) d.box('frame',.034,.085,.075,.043,y,z);
        for(const y of [.035,doorHeight-.035]) d.box('steel',.032,.045,.095,.055,y,z);
        // Latch handle and latch guide.
        d.box('steel',.026,.029,.145,.067,doorHeight*.37,z-sign*.059);
        d.box('dark',.028,.064,.045,.065,doorHeight*.37,z-sign*.116);
      }
      for(const y of [doorHeight*.18,doorHeight*.42,doorHeight*.67,doorHeight*.86]) {
        d.cyl('steel',.027,.12,.043,y,-sign*.036,'y',8);
        d.box('frame',.038,.075,.12,.024,y,-sign*.058);
      }
      // Neutral specification plate: no fabricated brand or copied number.
      d.box('marking',.003,.085,.20,.040,doorHeight*.80,centerZ);
      d.box('marking',.003,.035,.145,.040,doorHeight*.74,centerZ);
    } else {
      // Retain the door-line and locking bars in distant top/door view at low cost.
      for(const z of [centerZ-doorWidth*.22,centerZ+doorWidth*.22]) d.box('steel',.024,doorHeight-.12,.033,.055,doorHeight/2,z);
    }
    d.box('seal',.009,doorHeight,.012,.041,doorHeight/2,-sign*(doorWidth-.004));
    d.finish(); g.add(hinge);
  }
  return g;
}
function createStaticTemplate(source,hex){
  source.updateMatrixWorld(true);
  const group=new THREE.Group();group.name='ISO_shipping_container_static';
  const materials=getMaterials(hex), byMaterial=new Map(Object.entries(materials).map(([name,m])=>[m,name]));
  const b=batch(group,materials,'container_static');
  source.traverse(o=>{if(o.isMesh) b.add(byMaterial.get(o.material),o.geometry.clone().applyMatrix4(o.matrixWorld));});
  b.finish();
  return group;
}
export function createContainer(options={}) {
  const length = Number(options.length ?? 12.19);
  const width = Number(options.width ?? 2.44);
  const height = Number(options.height ?? 2.59);
  if(![length,width,height].every(Number.isFinite) || length<2 || width<1 || height<1) throw new RangeError('Invalid shipping container dimensions');
  const detail=options.detail==='low' || options.lowDetail ? 'low':'full';
  const hex=new THREE.Color(options.color??0xec532a).getHex();
  const key=[length,width,height,detail,hex].join(':');
  if(!templates.has(key)) templates.set(key,createTemplate({length,width,height,detail,hex}));
  const isStatic=options.static===true && !(Number(options.doorAngle)>0);
  if(isStatic){
    const staticKey=key+':static';
    if(!templates.has(staticKey)) templates.set(staticKey,createStaticTemplate(templates.get(key),hex));
    const model=templates.get(staticKey).clone(true);
    model.userData.dimensions={length,width,height};
    return model;
  }
  const model=templates.get(key).clone(true);
  const left=model.getObjectByName('door_hinge_left'), right=model.getObjectByName('door_hinge_right');
  model.userData.dimensions={length,width,height};
  Object.defineProperty(model.userData,'doorHinges',{value:[left,right],enumerable:false});
  // Non-enumerable runtime references avoid recursively serializing scene objects.
  Object.defineProperty(model.userData,'setDoorAngle',{value:(angle)=>{
    const a=THREE.MathUtils.clamp(Number(angle)||0,0,Math.PI*.52);
    left.rotation.y=a;right.rotation.y=-a;
  },enumerable:false});
  model.userData.setDoorAngle(options.doorAngle??0);
  return model;
}
