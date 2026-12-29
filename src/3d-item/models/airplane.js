import * as THREE from 'three';

/** Editable generic 4-engine wide-body cargo jet, dimensions in metres.
 *  +X is flight-forward, +Y up, Z along wings; root pivot near fuselage mid-point.
 *  Pure geometry; no external textures or assets.
 */
export function createAirplane(options = {}) {
  const root = new THREE.Group();
  root.name = 'Cargo aircraft • widebody four engine';
  const white = options.color ?? 0xf3f4f5;
  const bodyMat = new THREE.MeshStandardMaterial({color:white, roughness:.36, metalness:.25});
  const wingMat = new THREE.MeshStandardMaterial({color:0xe2e5e7, roughness:.43, metalness:.33});
  const dark = new THREE.MeshStandardMaterial({color:0x172634, roughness:.2, metalness:.5});
  const metal = new THREE.MeshStandardMaterial({color:0xadb9c2, roughness:.28, metalness:.75});
  const black = new THREE.MeshStandardMaterial({color:0x263039, roughness:.66, metalness:.18});
  const fanMat = new THREE.MeshStandardMaterial({color:0x64808b, roughness:.48, metalness:.68, side:THREE.DoubleSide});
  const seamMat = new THREE.LineBasicMaterial({color:0x87929b,transparent:true,opacity:.7});
  const trimMat = new THREE.MeshStandardMaterial({color:0x253744,roughness:.38,metalness:.35});
  const fans = [];
  function mesh(name,geom,mat,parent=root) {
    const m = new THREE.Mesh(geom,mat); m.name=name; m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
  }
  function buffer(v,ix) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
    g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  function line(name, points, parent=root, mat=seamMat, closed=false) {
    const g = new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
    const l=closed?new THREE.LineLoop(g,mat):new THREE.Line(g,mat); l.name=name; parent.add(l); return l;
  }
  // Smoothly interpolated elliptical x stations: x, vertical radius, horizontal radius, y offset.
  const stations = [
    [-35,.025,.025,.12],[-34.3,.18,.26,.22],[-33,.5,.66,.3],[-31,.95,1.13,.3],
    [-28.3,1.55,1.72,.23],[-25,2.35,2.46,.1],[-21.3,2.97,3.12,0],
    [-16,3.22,3.25,0],[-9,3.24,3.25,0],[4,3.24,3.25,0],[16,3.25,3.25,0],
    [22,3.22,3.22,.01],[25,3.13,3.05,.05],[27.2,2.92,2.75,.08],
    [29.3,2.65,2.36,.08],[31.2,2.3,1.83,.04],[32.6,1.83,1.34,-.08],
    [33.75,1.24,.9,-.17],[34.5,.7,.56,-.32],[35,.02,.02,-.4]
  ];
  function section(x) {
    let i=stations.length-2;
    for(let j=0;j<stations.length-1;j++) if(x<=stations[j+1][0]){i=j;break;}
    const a=stations[i],b=stations[i+1], p=stations[Math.max(0,i-1)], q=stations[Math.min(stations.length-1,i+2)];
    const t=THREE.MathUtils.clamp((x-a[0])/(b[0]-a[0]),0,1), h=b[0]-a[0];
    // Cubic Hermite across stations, with chord-aware tangent limiting.
    return [1,2,3].map(k=>{
      const slope=(b[k]-a[k])/h;
      let m0=(b[k]-p[k])/(b[0]-p[0]),m1=(q[k]-a[k])/(q[0]-a[0]);
      if (Math.abs(slope)<1e-7){m0=0;m1=0;}
      else {m0=Math.sign(m0)===Math.sign(slope)?Math.sign(slope)*Math.min(Math.abs(m0),3*Math.abs(slope)):0;m1=Math.sign(m1)===Math.sign(slope)?Math.sign(slope)*Math.min(Math.abs(m1),3*Math.abs(slope)):0;}
      return (2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*h*m0+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*h*m1;
    });
  }
  function skin(x,theta,offset=0) {
    const [ry,rz,y]=section(x);
    return [x,y+(ry+offset)*Math.cos(theta),(rz+offset)*Math.sin(theta)];
  }
  {
    const v=[], ix=[], n=160,r=64;
    for(let i=0;i<=n;i++){const x=-35+70*i/n; for(let j=0;j<r;j++) v.push(...skin(x,2*Math.PI*j/r));}
    for(let i=0;i<n;i++) for(let j=0;j<r;j++){const a=i*r+j,b=i*r+(j+1)%r,c=a+r,d=b+r;ix.push(a,b,c,b,d,c);}
    // caps, largely hidden by final tiny tapered rings
    const tail=v.length/3;v.push(-35,.12,0);const nose=v.length/3;v.push(35,-.4,0);
    for(let j=0;j<r;j++){ix.push(tail,(j+1)%r,j);ix.push(nose,n*r+j,n*r+(j+1)%r);}
    mesh('Fuselage • smooth tapered elliptical loft',buffer(v,ix),bodyMat);
  }
  function surfacePatch(name,x0,x1,t0,t1,mat, corners=0,parent=root) {
    const v=[],ix=[],nx=20,nt=10;
    for(let i=0;i<=nx;i++){const u=i/nx,x=x0+(x1-x0)*u;for(let j=0;j<=nt;j++){const t=j/nt; const skew=corners*(u-.5);v.push(...skin(x,t0+(t1-t0)*t+skew,.035));}}
    for(let i=0;i<nx;i++)for(let j=0;j<nt;j++){const a=i*(nt+1)+j,b=a+1,c=a+nt+1,d=c+1;ix.push(a,b,c,b,d,c);}
    return mesh(name,buffer(v,ix),mat,parent);
  }
  // Tinted windshields integrated over curved upper-nose skin, separated by metal framing.
  for(const s of [-1,1]){
    const a=s===1?.07:-.63,b=s===1?.63:-.07;
    surfacePatch('Forward windscreen '+s,28.9,30.9,a,b,dark,s*.12);
    const a2=s===1?.68:-1.05,b2=s===1?1.05:-.68;
    surfacePatch('Cockpit side glazing '+s,28.1,30.1,a2,b2,dark,s*.06);
  }
  // Fine radome and hull panel seams seated on loft.
  for(const x of [31.9,-29.4]) line('Fuselage circumferential seam '+x,Array.from({length:64},(_,i)=>skin(x,2*Math.PI*i/64,.025)),root,seamMat,true);
  for(const s of [-1,1]){
    const side=s*Math.PI/2;
    const x0=17.5,x1=22.7,theta0=side-.35,theta1=side+.5;
    const pts=[];for(let i=0;i<=16;i++)pts.push(skin(x0+(x1-x0)*i/16,theta0,.03));
    for(let i=1;i<=8;i++)pts.push(skin(x1,theta0+(theta1-theta0)*i/8,.03));
    for(let i=1;i<=16;i++)pts.push(skin(x1-(x1-x0)*i/16,theta1,.03));
    for(let i=1;i<=8;i++)pts.push(skin(x0,theta1-(theta1-theta0)*i/8,.03));
    line('Cargo deck access panel '+s,pts,root,seamMat,true);
  }
  // Closed airfoil geometry loft; span station: z, leading x, trailing x, center y, thickness, camber.
  const wingStations = [[2.5,9,-13,-.5,.135,.025],[7,6,-12.6,-.8,.125,.025],[15,1.8,-13.5,-.45,.105,.023],[24,-4.2,-14.6,.3,.086,.018],[31.8,-10.5,-16.2,1.15,.07,.013],[32.5,-12.3,-16.8,1.45,.06,.012]];
  const tailStations = [[0,-23.5,-32.4,0,.13,.012],[5,-26.2,-33.5,.2,.105,.012],[10.5,-30.3,-34.7,.7,.08,.009]];
  const finStations = [[0,-17.8,-32.8,0,.12,0],[5,-23.5,-32.5,0,.10,0],[10.4,-28.6,-34,0,.08,0],[13.3,-31,-35.1,0,.06,0]];
  function profileAt(st,t,sgn=1) {
    const [z,lead,trail,y,thick,camber]=st,c=lead-trail;
    const f=Math.max(0,Math.min(1,t));
    const yt=5*thick*c*(.2969*Math.sqrt(f)-.126*f-.3516*f*f+.2843*f**3-.1036*f**4);
    return [lead-c*f,y+camber*c*4*f*(1-f)+sgn*yt,z];
  }
  function between(st,z) {
    for(let i=0;i<st.length-1;i++)if(z<=st[i+1][0]){const a=st[i],b=st[i+1],t=(z-a[0])/(b[0]-a[0]);return a.map((v,k)=>v+(b[k]-v)*t);}
    return st.at(-1);
  }
  function foil(name,st,side,parent=root,mat=wingMat){
    const v=[],ix=[],n=28, r=2*n;
    for(const row of st){
      for(let i=0;i<n;i++){const t=(1-Math.cos(Math.PI*i/n))/2;const p=profileAt(row,t,1);v.push(p[0],p[1],p[2]*side);}
      for(let i=n;i>0;i--){const t=(1-Math.cos(Math.PI*i/n))/2;const p=profileAt(row,t,-1);v.push(p[0],p[1],p[2]*side);}
    }
    for(let i=0;i<st.length-1;i++)for(let j=0;j<r;j++){const a=i*r+j,b=i*r+(j+1)%r,c=a+r,d=b+r;if(side>0)ix.push(a,b,c,b,d,c);else ix.push(a,c,b,b,c,d);}
    const p0=profileAt(st[0],.45,0),p1=profileAt(st.at(-1),.45,0),rootCap=v.length/3;v.push(p0[0],p0[1],p0[2]*side);const tipCap=v.length/3;v.push(p1[0],p1[1],p1[2]*side);
    for(let j=0;j<r;j++){const a=j,b=(j+1)%r,c=(st.length-1)*r+j,d=(st.length-1)*r+(j+1)%r;if(side>0)ix.push(rootCap,b,a,tipCap,c,d);else ix.push(rootCap,a,b,tipCap,d,c);}
    return mesh(name,buffer(v,ix),mat,parent);
  }
  function foilLine(name,st,side,span0,span1,t0,t1,parent=root){
    const pts=[];
    for(let i=0;i<=24;i++){const a=i/24,p=profileAt(between(st,span0+(span1-span0)*a),t0+(t1-t0)*a,1);pts.push([p[0],p[1]+.025,p[2]*side]);}
    return line(name,pts,parent);
  }
  for(const s of [-1,1]){
    foil('Main swept wing '+s,wingStations,s);
    foilLine('Leading slat seam '+s,wingStations,s,4.2,31.4,.15,.22);
    foilLine('Flap hinge seam '+s,wingStations,s,4.3,22.5,.74,.71);
    foilLine('Aileron hinge seam '+s,wingStations,s,22.6,31.4,.71,.73);
    for(const z of [9.3,16.7,22.5,28.7]) foilLine('Control surface panel parting line '+s+' '+z,wingStations,s,z,z,.71,.985);
    const tip=profileAt(wingStations.at(-1),.31,1);
    const lamp=mesh('Wingtip navigation light '+s,new THREE.SphereGeometry(.17,12,8),new THREE.MeshStandardMaterial({color:s===1?0x22a76b:0xdb2834,emissive:s===1?0x075b26:0x860712,emissiveIntensity:.65}),root);
    lamp.position.set(tip[0],tip[1]+.08,tip[2]*s);
    const t=new THREE.Group(); t.name='Tailplane assembly '+s; t.position.y=1.1;root.add(t);
    foil('Horizontal stabilizer '+s,tailStations,s,t);
    foilLine('Elevator seam '+s,tailStations,s,1.8,10,.72,.72,t);
  }
  const fin=new THREE.Group();fin.name='Vertical stabilizer assembly';fin.rotation.x=-Math.PI/2;fin.position.y=1.6;root.add(fin);
  foil('Vertical stabilizer',finStations,1,fin,bodyMat);
  foilLine('Rudder hinge seam',finStations,1,1.9,12.9,.76,.75,fin);

  // Four open nacelles with separately mounted pylons and individually rotatable fan hubs.
  function axial(name,profile,mat,parent){
    const geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(p[1],p[0])),48);geo.rotateZ(-Math.PI/2);
    return mesh(name,geo,mat,parent);
  }
  function engine(x,y,z,index){
    const g=new THREE.Group();g.name='Engine '+index;g.position.set(x,y,z);root.add(g);
    // Closed returned wall: outer profile from aft to fore then inner profile fore to aft.
    axial('Painted nacelle shell',[[-3.5,1.25],[-3,1.55],[-1.8,1.82],[.2,2.02],[2.1,2.02],[3.1,1.91],[3.5,1.74],[3.52,1.61],[3.32,1.53],[2.5,1.5],[-1.9,1.28],[-3.5,1.12],[-3.5,1.25]],bodyMat,g);
    axial('Metal intake rolled lip',[[2.88,2.005],[3.17,1.91],[3.48,1.76],[3.55,1.62],[3.37,1.53],[3.05,1.50],[2.88,1.53]],metal,g);
    axial('Intake throat and inner wall',[[2.95,1.53],[1.3,1.52],[.8,1.47]],black,g);
    axial('Rear jet exhaust shroud',[[-4.5,.78],[-3.65,1.09],[-2.9,1.19],[-2.9,.96],[-3.65,.88],[-4.5,.70],[-4.5,.78]],metal,g);
    axial('Rear exhaust centre cone',[[-4.9,.06],[-4.1,.53],[-3.4,.66],[-2.5,.65]],black,g);
    // Fan disk with individual blade-shaped segments; all move around +X axis.
    const fan=new THREE.Group();fan.name='Fan spinning pivot '+index;fan.position.x=1.65;g.add(fan);fans.push(fan);
    axial('Spinner nose cone',[[-.25,.45],[.1,.42],[.5,.30],[.85,0]],dark,fan);
    const bladeV=[],bladeI=[],count=22;
    for(let j=0;j<count;j++){
      const ang=2*Math.PI*j/count, k=bladeV.length/3;
      const polar=(xx,r,a)=>[xx,r*Math.cos(a),r*Math.sin(a)];
      bladeV.push(...polar(-.03,.39,ang),...polar(-.12,1.42,ang+.13),...polar(.07,1.42,ang+.30),...polar(.18,.44,ang+.23));
      bladeI.push(k,k+1,k+2,k,k+2,k+3);
    }
    mesh('Turbofan blade array',buffer(bladeV,bladeI),fanMat,fan);
    const back=mesh('Shadowed fan bulkhead',new THREE.CylinderGeometry(1.46,1.46,.2,48),black,g);back.rotation.z=-Math.PI/2;back.position.x=.68;
    // Lofted pylon covers the geometric connection from wing lower skin down to nacelle top.
    const st=[[0,x+2.45,x-2.05,0,.17,0],[1.8,x+1.9,x-3.2,0,.14,0],[3.2,x+.7,x-3.45,0,.10,0]];
    const pylon=new THREE.Group();pylon.name='Contoured engine pylon '+index;pylon.position.set(0,y+1.2,z);pylon.rotation.x=-Math.PI/2;root.add(pylon);
    foil('Pylon skin',st,1,pylon,bodyMat);
    // angular access seam at nacelle
    for(const xx of [-1.3]) line('Nacelle access seam',Array.from({length:48},(_,i)=>[xx,1.9*Math.cos(i*2*Math.PI/48),1.9*Math.sin(i*2*Math.PI/48)]),g,seamMat,true);
  }
  engine(4.1,-3.8,10.2,1);engine(-3.7,-3.15,22,2);engine(4.1,-3.8,-10.2,3);engine(-3.7,-3.15,-22,4);
  // Three navigation/anti-collision beacons (small lens shells).
  for(const [x,y,z] of [[4,3.28,0],[-4,-3.26,0]]){
    const light=mesh('Anti-collision beacon',new THREE.SphereGeometry(.115,12,8),new THREE.MeshStandardMaterial({color:0xcb2f31,emissive:0xa00000,emissiveIntensity:.25}),root);light.position.set(x,y,z);light.scale.set(1.1,.55,1);
  }
  root.userData.fans=fans;
  root.userData.setFanRotation=(radians)=>fans.forEach(f=>f.rotation.x=radians);
  root.userData.reference='IMG_8519.jpg • visible overhead frontal aircraft; aft, lower surfaces and dimensions inferred';
  root.userData.dimensions={length:70,wingspan:65,units:'m'};
  root.userData.approximate=true;
  return root;
}
