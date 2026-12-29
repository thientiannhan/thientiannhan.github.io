import * as THREE from 'three';
import {createTruck,createContainer,createReachStacker,createShip,createAirplane} from './index.js';
import assert from 'node:assert/strict';
const result=[];
for(const [name,fn] of Object.entries({truck:createTruck,container:createContainer,reachstacker:createReachStacker,ship:createShip,airplane:createAirplane})){
 const m=fn({withContainer:true});assert(m.isGroup,name+' must return THREE.Group');m.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(m),sz=b.getSize(new THREE.Vector3());assert(sz.toArray().every(x=>Number.isFinite(x)&&x>0),name+' invalid dimensions');let mesh=0,tris=0; m.traverse(o=>{if(o.isMesh){mesh++;const g=o.geometry;const p=g?.attributes?.position;assert(p?.count>0,name+' mesh without position');for(let i=0;i<p.array.length;i++)assert(Number.isFinite(p.array[i]),name+' non-finite vertex');tris+=Math.floor((g.index?.count??p.count)/3)*(o.isInstancedMesh?o.count:1);assert(o.material,name+' mesh has no material')}});
 assert(mesh>5,name+' too few meshes');if(name==='truck'||name==='reachstacker')assert(Array.isArray(m.userData.wheels)&&m.userData.wheels.length>=4,name+' missing wheels');
 if(name==='reachstacker'&&m.userData.setLift){m.userData.setLift(.5,2);m.updateMatrixWorld(true);assert(new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).toArray().every(Number.isFinite));}
 result.push({name,dimensions_m:sz.toArray().map(v=>+v.toFixed(2)),meshes:mesh,triangles:tris});
}
console.table(result);
