import * as THREE from 'three';

// Asset design units: metres, local +X = bow, +Y = up, Z = beam.
// Original procedural geometry; cargo repeats are batched for a web hero scene.
export function createShip(options = {}) {
  const root = new THREE.Group(); root.name='Container cargo ship 300m'; const low=options.detail==='low';
  const mat = (c,r=.62,m=.15) => new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const hull=mat(options.hullColor ?? 0xc52b20,.5,.2), under=mat(0x747b80,.74,.12),
    deck=mat(options.deckColor ?? 0x7a8280,.85,.03), steel=mat(0xa1b7b7,.57,.38),
    dark=mat(0x33383b,.70,.22), white=mat(0xf3f2e7,.58,.08),
    glass=mat(0x213a4b,.21,.42), orange=mat(0xf66a23,.58,.08), cream=mat(0xdad5bd,.9,.03),
    bronze=mat(0x987242,.48,.65), tire=mat(0x1b292c,.85,.02);
  function group(name, parent=root, x=0,y=0,z=0) {const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;}
  function mesh(name,g,m,parent,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
  function box(name,x,y,z,sx,sy,sz,m,parent=root){return mesh(name,new THREE.BoxGeometry(sx,sy,sz),m,parent,x,y,z);}
  function cyl(name,x,y,z,rTop,rBot,h,m,parent=root,axis='y',n=12){const o=mesh(name,new THREE.CylinderGeometry(rTop,rBot,h,n),m,parent,x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;else if(axis==='z')o.rotation.x=Math.PI/2;return o;}
  function rod(name,a,b,r,m,parent=root){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),v=q.clone().sub(p),c=p.clone().add(q).multiplyScalar(.5);const o=cyl(name,c.x,c.y,c.z,r,r,v.length(),m,parent,'y',8);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o;}
  // Each station: longitudinal x, beam half-width at deck, waterline, chine and keel.
  const controlStations=[[-84,8.3,7.0,3.6,1.5],[-81,11.5,9.8,6.4,2.5],[-75,13.0,12.2,9.2,4.0],[-65,13.5,13.1,11.0,7.4],[-50,13.5,13.2,11.5,9.3],[-25,13.5,13.2,11.5,9.3],[0,13.5,13.2,11.5,9.3],[25,13.5,13.2,11.5,9.3],[50,13.3,12.8,10.7,8.2],[61,12.0,11.1,9.0,5.7],[70,9.0,8.1,6.0,3.2],[77,5.5,4.8,2.8,1.2],[82,2.5,1.9,.8,.3],[84,.12,.22,.05,.02]];
  // Smooth longitudinal loft using shape-preserving monotone cubic interpolation.
  // Keep the beam/deck widths from the design stations, refine the curvature at bow/stern.
  const lengthStations=[];
  for(let i=0;i<controlStations.length-1;i++){
    const a=controlStations[i],b=controlStations[i+1],prev=controlStations[Math.max(0,i-1)],next=controlStations[Math.min(controlStations.length-1,i+2)];
    const span=b[0]-a[0],count=Math.max(2,Math.ceil(span/1.5));
    for(let j=0;j<count;j++){const t=j/count, t2=t*t,t3=t2*t;const row=[a[0]+span*t];
      for(let k=1;k<5;k++){const delta=(b[k]-a[k])/span;
        let d0=(b[k]-prev[k])/(b[0]-prev[0]),d1=(next[k]-a[k])/(next[0]-a[0]);
        if(delta===0){d0=d1=0}else{d0=Math.sign(d0)===Math.sign(delta)?Math.sign(delta)*Math.min(Math.abs(d0),3*Math.abs(delta)):0;d1=Math.sign(d1)===Math.sign(delta)?Math.sign(delta)*Math.min(Math.abs(d1),3*Math.abs(delta)):0}
        row.push(Math.max(.015,(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*span*d0+(-2*t3+3*t2)*b[k]+(t3-t2)*span*d1));
      }lengthStations.push(row);
    }
  }lengthStations.push(controlStations.at(-1));
  function shell(name, bands, material){
    const ps=[], idx=[];const levels=bands.length;
    for(let side=0;side<2;side++){
      const sign=side===0?1:-1;let off=ps.length/3;
      lengthStations.forEach((s,i)=>{for(const [height,w0,w1,t] of bands){const w=(s[w0]*(1-t)+s[w1]*t)*sign;ps.push(s[0],height,w);}});
      for(let i=0;i<lengthStations.length-1;i++)for(let j=0;j<levels-1;j++){
        const a=off+i*levels+j,b=a+levels,c=b+1,d=a+1;
        if(side===0)idx.push(a,b,c,a,c,d);else idx.push(a,c,b,a,d,c);
      }
    }
    // Bow and transom closures connect both shell sides at their terminal stations.
    const off=lengthStations.length*levels;
    for(let j=0;j<levels-1;j++)for(const end of [0,lengthStations.length-1]){const a=end*levels+j,b=a+off,c=b+1,d=a+1;if(end===0)idx.push(a,c,b,a,d,c);else idx.push(a,b,c,a,c,d);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(ps,3));g.setIndex(idx);g.computeVertexNormals();return mesh(name,g,material,root);
  }
  shell('Red painted upper shell',[[0,2,2,0],[1.2,2,1,.22],[2.4,2,1,.45],[4.0,2,1,.85],[5.4,1,1,0],[6.0,1,1,0]],hull);
  shell('Grey underwater shell',[[-6.4,4,4,0],[-6.0,4,3,.27],[-5.5,4,3,.55],[-4.2,3,3,0],[-3.0,3,2,.32],[-1.3,3,2,.72],[0,2,2,0]],under);
  shell('Dark boot-top waterline band',[[-.18,3,2,.94],[.04,2,2,0],[.14,2,1,.025]],mat(0x424a4c,.8,.08));
  const bulb=mesh('Rounded bulbous bow',new THREE.SphereGeometry(1,32,18),under,root,80.4,-3.85,0);bulb.scale.set(5.2,1.75,1.7);
  const outline=[];for(const s of lengthStations)outline.push(new THREE.Vector2(s[0],s[1]));for(const s of [...lengthStations].reverse())outline.push(new THREE.Vector2(s[0],-s[1]));
  function plate(name,y,material){const p=outline.flatMap(v=>[v.x,y,v.y]);const ix=THREE.ShapeUtils.triangulateShape(outline,[]).flat(); // Ensure all normals face upwards.
    for(let i=0;i<ix.length;i+=3){const a=outline[ix[i]],b=outline[ix[i+1]],c=outline[ix[i+2]];if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)>0){const temp=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=temp;}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();mesh(name,g,material,root);}
  plate('Continuous weather deck',6.01,deck);
  // Hull bottom closes between the two keel sides (underside normals -Y).
  const keelPositions=[],keelIndices=[];lengthStations.forEach(s=>keelPositions.push(s[0],-6.4,s[4],s[0],-6.4,-s[4]));for(let i=0;i<lengthStations.length-1;i++){const a=2*i;keelIndices.push(a,a+1,a+2,a+1,a+3,a+2);}const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.Float32BufferAttribute(keelPositions,3));kg.setIndex(keelIndices);kg.computeVertexNormals();mesh('Keel closure',kg,under,root);
  // Batch all repeated pieces into low draw-call, per-instance-color meshes.
  const batches=new Map();const dummy=new THREE.Object3D();
  function batch(id,geo,material,p,s,color,rot=0){let b=batches.get(id);if(!b){b={geo,material,parts:[]};batches.set(id,b);}dummy.position.set(...p);dummy.scale.set(...s);dummy.rotation.set(0,rot,0);dummy.updateMatrix();b.parts.push({matrix:dummy.matrix.clone(),color});}
  const unitBox=new THREE.BoxGeometry(1,1,1);const cargoMaterial=mat(0xffffff,.7,.1), ribMaterial=mat(0xffffff,.73,.12);
  const railMaterial=mat(0xc2cfd0,.54,.18);
  function railPath(points,parent=root){for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1];const len=Math.hypot(b[0]-a[0],b[2]-a[2]),m=Math.max(1,Math.ceil(len/2.6));
    for(let j=0;j<m;j++){const t=j/m,u=(j+1)/m;const p=[a[0]+(b[0]-a[0])*t,a[1],a[2]+(b[2]-a[2])*t],q=[a[0]+(b[0]-a[0])*u,a[1],a[2]+(b[2]-a[2])*u];
      batch('Deck rail posts',unitBox,railMaterial,[p[0],p[1]+.52,p[2]],[.12,1.04,.12]);const angle=-Math.atan2(q[2]-p[2],q[0]-p[0]),d=Math.hypot(q[0]-p[0],q[2]-p[2]);for(let h of [.52,1.04])batch('Deck rail bars',unitBox,railMaterial,[(p[0]+q[0])/2,p[1]+h,(p[2]+q[2])/2],[d+.02,.10,.10],undefined,angle);
    }
  }}
  const port=lengthStations.map(s=>[s[0],6.04,Math.max(.03,s[1]-.27)]);const starboard=[...lengthStations].reverse().map(s=>[s[0],6.04,-Math.max(.03,s[1]-.27)]);railPath([...port,...starboard,port[0]]);
  // More cargo capacity: 300 m class, with correctly scaled 40-foot boxes.
  // Coordinates use the existing 168 design interval, multiplied to 300 m at export.
  const cargo=group('Cell guide cargo bays'), xs=[-70,-62.5,-55,-47.5,-40,-15,-7.5,0,7.5,15,22.5,30,37.5,45,52.5,60,67.5], heights=[];
  const cL=12.19*168/300,cW=2.44*168/300,cH=2.59*168/300,pitch=cW+.13;
  const palette=[0xc53324,0x1f4385,0xe4e0d7,0xe7a21f,0x2d7f77,0x52723b,0x8d3c2b,0x34466d,0xc76535,0xd8cb95];
  // Stack roof ribs and exposed side structure are batched, preserving individual container silhouette.
  function addContainer(x,bottom,z,color,isTop,side,atEnd){
    const y=bottom+cH/2,c=new THREE.Color(color),edge=c.clone().multiplyScalar(.72),rib=c.clone().multiplyScalar(1.04),metal=new THREE.Color(0x899193);
    batch('Container painted panels',unitBox,cargoMaterial,[x,y,z],[cL-.065,cH-.055,cW-.065],c);
    for(const zz of [-1,1]){
      for(const yy of [bottom+.045,bottom+cH-.045])batch('Container edge frames',unitBox,ribMaterial,[x,yy,z+zz*(cW/2-.025)],[cL,.09,.075],edge);
      for(const xx of [-1,1])batch('Stack corner posts',unitBox,ribMaterial,[x+xx*(cL/2-.04),y,z+zz*(cW/2-.04)],[.11,cH,.10],edge);
    }
    if(isTop)for(let k=0,n=low?12:25;k<n;k++)batch('Roof corrugations',unitBox,ribMaterial,[x-cL/2+.12+k*(cL-.24)/(n-1),bottom+cH+.012,z],[.075,.055,cW-.17],rib);
    if(side)for(let k=0,n=low?13:25;k<n;k++)batch('Outboard container corrugations',unitBox,ribMaterial,[x-cL/2+.12+k*(cL-.24)/(n-1),y,z+side*(cW/2+.005)],[.075,cH-.15,.05],rib);
    for(const end of atEnd){
      for(const yy of [bottom+.045,bottom+cH-.045])batch('End frame',unitBox,ribMaterial,[x+end*(cL/2-.035),yy,z],[.09,.085,cW],edge);
      for(const zz of [-.40,-.14,.14,.40])batch('Door locking rods',unitBox,ribMaterial,[x+end*(cL/2+.021),y,z+zz],[.035,cH-.19,.035],metal);
      batch('Door joint',unitBox,ribMaterial,[x+end*(cL/2+.022),y,z],[.035,cH-.15,.023],edge);
      if(!low)for(const zz of [-.54,.54])for(const yy of [bottom+.25,bottom+cH-.25])batch('Door hinges',unitBox,ribMaterial,[x+end*(cL/2+.038),yy,z+zz],[.045,.07,.12],edge);
    }
    if(side){ // Small unbranded CSC/identification plates, not copied logos.
      batch('Small container plate',unitBox,ribMaterial,[x+cL*.31,y+.25,z+side*(cW/2+.038)],[.42,.19,.018],metal);
    }
  }
  for(let k=0;k<xs.length;k++){
    const x=xs[k],s=lengthStations.reduce((a,b)=>Math.abs(b[0]-x)<Math.abs(a[0]-x)?b:a),maxRows= Math.min(15,Math.max(6,Math.floor((s[1]*2-2.9)/pitch)-1)),nrows=maxRows%2?maxRows:maxRows-1,half=(nrows-1)/2;
    box('Hatch cover '+(k+1),x,6.26,0,cL+.25,.50,nrows*pitch+.18,dark,cargo);
    for(const side of [-1,1])box('Hatch rim',x,6.62,side*(nrows*pitch/2+.03),cL+.25,.28,.16,steel,cargo);
    if(options.cargo!==false)for(let j=-half;j<=half;j++){
      const z=j*pitch; const outer=Math.abs(j)===half;let tiers=4+((k*7+(j+half)*5+Math.floor((j+half)/3))%3);
      if(x>40)tiers=Math.max(2,tiers-Math.floor((x-36)/10));
      if(x<-63)tiers=Math.max(2,tiers-1);
      if(outer)tiers=Math.max(2,tiers-((k+j)&1));
      heights.push(tiers);
      for(let h=0;h<tiers;h++){
        const isTop=h===tiers-1, color=palette[((k*11+(j+half)*3+h*7)%palette.length+palette.length)%palette.length];
        const exposed=[];if(k===0||k===5||h>=tiers-1)exposed.push(-1);if(k===4||k===xs.length-1||h>=tiers-1)exposed.push(1);
        addContainer(x,6.54+h*cH,z,color,isTop,outer?(j<0?-1:1):0,exposed);
      }
    }
  }
  // Narrow walkways alongside the cargo and midship accommodation break.
  for(const side of [-1,1]){
    box('Outboard service walkway',-1,6.12,side*12.12,123,.12,1.05,steel);
    for(let k=0;k<23;k++){const x=-62+k*5.7;batch('Lashing access stanchions',unitBox,railMaterial,[x,6.84,side*11.65],[.09,1.15,.09]);}
  }
  // Stern deckhouse, tiered residential decks, wrapped bridge-window bands, wing stations.
  const house=group('Aft-midship superstructure',root,-27.5,6.04,0);house.scale.set(.85,.82,.92);
  box('Lower machinery deck',0,1.4,0,17,2.8,21.2,white,house);
  box('Deck house main block',-1.2,5.0,0,12.3,4.4,16.5,white,house);
  for(const level of [3.15,5.4,7.3]){
    box('White cantilever deck edge',-.7,level,0,14,.26,18.6,cream,house);
    for(const s of [-1,1])for(let j=0;j<7;j++)box('Accommodation window',-6.4+j*1.74,level+.62,s*8.29,.96,.60,.055,glass,house);
  }
  box('Bridge deck and wings',1.3,8.25,0,10.9,.58,25.1,white,house);
  box('Navigating bridge cabin',1.5,9.65,0,8,2.5,16.4,white,house);
  // forward glass panes: face-facing +X.
  for(let j=0;j<9;j++)box('Bridge forward glazing',5.53,9.92,(j-4)*1.68,.08,1.27,1.50,glass,house);
  for(const side of [-1,1]){
    for(let j=0;j<5;j++)box('Bridge wing glazing',-1.72+j*1.60,9.92,side*8.24,1.39,1.27,.08,glass,house);
    box('Wing console',3.2,9.10,side*10.4,2.0,1.2,1.8,white,house);
    // Orange enclosed lifeboat sits in a davit cradle near bridge, not on a detached plane.
    const lifeboat=group('Enclosed rescue boat '+side,house,-2.5,3.9,side*10.1);
    mesh('Lifeboat moulded enclosure',new THREE.SphereGeometry(1,20,10),orange,lifeboat).scale.set(4.05,1.3,1.18);
    mesh('Lifeboat dark lower body',new THREE.SphereGeometry(1,20,10,0,Math.PI*2,Math.PI/2,Math.PI/2),dark,lifeboat).scale.set(3.75,.76,1.13);
    for(let u=0;u<3;u++)box('Rescue boat window',-1.4+u*1.4,.22,side*.99,.54,.31,.15,glass,lifeboat);
    for(const dx of [-2.8,2.8]){rod('Rescue boat davit',[dx,-.87,-side*1.0],[dx,1.7,-side*1.0],.15,steel,lifeboat);rod('Davit sling',[dx,1.7,-side*1.0],[dx,.85,0],.08,steel,lifeboat);}
  }
  box('Bridge flat roof',1.45,11.02,0,9.7,.30,18.6,deck,house);box('Roof white perimeter',1.45,11.03,0,9.98,.15,18.95,white,house);
  // roof top deck slightly higher than white boundary.
  box('Radar platform',1.45,11.16,0,9.3,.20,18.25,deck,house);
  const mast=group('Navigation mast',house,1.7,11.3,0);
  cyl('White tubular mast',0,2.7,0,.22,.39,5.4,white,mast);rod('Mast crossbar',[-.1,3.5,-3.15],[-.1,3.5,3.15],.11,white,mast);
  rod('Antenna fore stay',[0,4.65,0],[2.4,.1,-2.5],.045,steel,mast);rod('Antenna aft stay',[0,4.65,0],[-2.4,.1,2.5],.045,steel,mast);
  const radar=group('Radar rotation pivot',mast,0,5.3,0);box('Radar horizontal antenna',0,.17,0,.34,.32,4.9,white,radar);cyl('Radar hub',0,.02,0,.26,.28,.36,steel,radar);
  for(const s of [-1,1])mesh('Navigation radome',new THREE.SphereGeometry(.82,16,10),white,house,-.8,11.95,s*6.15);
  box('Uptake / funnel trunk',-5.9,11.95,0,2.8,3,4.6,dark,house);box('Funnel cap',-5.9,13.55,0,3.0,.25,4.8,steel,house);
  for(const z of [-1.1,0,1.1])cyl('Exhaust outlet',-5.9,13.84,z,.28,.30,.55,dark,house);
  // Foredeck, bollards, chain winch drums and forward mast.
  const fore=group('Foredeck mooring and mast');
  for(const x of [61,72,78])for(const s of [-1,1]){const z=s*(x===78?2.3:x===72?5.2:9.2);cyl('Mooring bollard',x,6.65,z,.34,.28,1.23,dark,fore);cyl('Bollard top',x,7.16,z,.42,.42,.22,steel,fore);}
  for(const s of [-1,1]){box('Anchor winch base',66,6.30,s*4.9,3.3,.58,2.9,steel,fore);cyl('Winch drum',66,7.02,s*4.9,.83,.83,2.8,dark,fore,'z');for(const dz of [-1.3,1.3])cyl('Winch flange',66,7.02,s*4.9+dz,1.02,1.02,.18,steel,fore,'z');rod('Anchor chain guide',[66.9,6.70,s*4.9],[78.4,6.62,s*2.1],.16,dark,fore);}
  cyl('Bow mast',72,8.6,0,.12,.24,5.1,white,fore);rod('Bow signal bar',[72,10.1,-1.8],[72,10.1,1.8],.1,white,fore);
  for(const x of [-80,-76])for(const s of [-1,1])cyl('Aft mooring bollards',x,6.7,s*6.6,.35,.29,1.28,dark);
  // Aft-facing breakwater with gussets, separating cargo from the working foredeck.
  box('Foredeck steel breakwater',71.2,7.05,0,.32,2.0,14.0,steel);
  for(const z of [-6,-4,-2,0,2,4,6]){box('Breakwater stiffener',71.41,7.0,z,.35,1.87,.16,dark);rod('Gusset support',[71.38,7.85,z],[73.15,6.15,z],.09,steel);}
  // Raised curved foredeck breakwater and bow bulwark, plus readable hull fittings.
  const bowStations=lengthStations.filter(s=>s[0]>70.2);
  const wallP=[],wallI=[];
  for(const sign of [1,-1]){const off=wallP.length/3;bowStations.forEach(s=>{const z=sign*Math.max(.05,s[1]-.22);wallP.push(s[0],6.03,z,s[0],7.05,z);});
    for(let i=0;i<bowStations.length-1;i++){const a=off+2*i;if(sign===1)wallI.push(a,a+2,a+3,a,a+3,a+1);else wallI.push(a,a+3,a+2,a,a+1,a+3);}
  }const wall=new THREE.BufferGeometry();wall.setAttribute('position',new THREE.Float32BufferAttribute(wallP,3));wall.setIndex(wallI);wall.computeVertexNormals();const bulwark=mat(options.hullColor??0xc52b20,.5,.2);bulwark.side=THREE.DoubleSide;mesh('Curved red bow bulwark',wall,bulwark,root);
  const wh=mat(0xdad9d1,.78,.02);
  for(let i=0;i<28;i++){const x=-72+i*5.25;const st=lengthStations.reduce((a,b)=>Math.abs(b[0]-x)<Math.abs(a[0]-x)?b:a);
    for(const sign of [-1,1]){const z=sign*(st[2]+(st[1]-st[2])*.66+.018);batch('White hull draft and service marks',unitBox,wh,[x,3.18,z],[.24,.5,.035]);}
  }
  for(const sign of [-1,1]){
    const st=lengthStations.reduce((a,b)=>Math.abs(b[0]-76)<Math.abs(a[0]-76)?b:a);
    const hawse=mesh('Dark anchor hawse',new THREE.SphereGeometry(1,18,10),dark,root,76,4.4,sign*(st[1]-.23));hawse.scale.set(.74,.34,.13);hawse.rotation.y=sign*.48;
    const plate=mesh('Anchor pocket steel rim',new THREE.TorusGeometry(.46,.07,6,24),steel,root,76,4.4,sign*(st[1]-.27));plate.scale.set(1.45,.7,.8);plate.rotation.y=sign*.48;
  }
  // Submerged rudder + shaft; propeller blades on a separate named pivot around X.
  box('Rudder stock',-81.0,-4.1,0,.48,4.15,.56,under);
  box('Rudder blade',-82.2,-4.58,0,2.16,3.05,.45,under);
  cyl('Propeller shaft',-77.8,-4.6,0,.33,.33,4.4,steel,root,'x');
  const propeller=group('Propeller rotation pivot',root,-79.5,-4.6,0);cyl('Bronze propeller hub',0,0,0,.65,.65,1.3,bronze,propeller,'x');
  for(let i=0;i<4;i++){const b=group('Propeller blade',propeller);b.rotation.x=i*Math.PI/2;const leaf=mesh('Sculpted bronze blade',new THREE.SphereGeometry(1,14,8),bronze,b,.04,1.39,0);leaf.scale.set(.2,1.22,.60);leaf.rotation.x=.30;}
  // Finish instance batches after all pieces have been collected.
  for(const [name,b] of batches){const inst=new THREE.InstancedMesh(b.geo,b.material,b.parts.length);inst.name=name;inst.castShadow=true;inst.receiveShadow=true;for(let i=0;i<b.parts.length;i++){inst.setMatrixAt(i,b.parts[i].matrix);if(b.parts[i].color)inst.setColorAt(i,b.parts[i].color);}inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;inst.computeBoundingBox();inst.computeBoundingSphere();root.add(inst);}
  root.userData={...root.userData,radar,propeller,containerCount:heights.reduce((a,b)=>a+b,0),waterlineY:0,nominalLength:300,editable:true};
  const scale=(Number.isFinite(options.length)&&options.length>0)?options.length/168:300/168;root.scale.setScalar(scale);return root;
}
