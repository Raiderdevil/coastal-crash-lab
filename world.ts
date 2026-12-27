
import * as THREE from 'three';
export function buildWorld(scene:THREE.Scene){
 scene.background=new THREE.Color(0x9ab4c5);scene.fog=new THREE.FogExp2(0x9ab4c5,.00042);
 const hemi=new THREE.HemisphereLight(0xb9d8f1,0x48513c,1.25);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xffd09a,3.2);sun.position.set(-800,1200,-400);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-180;sun.shadow.camera.right=180;sun.shadow.camera.top=180;sun.shadow.camera.bottom=-180;scene.add(sun);
 const groundGeo=new THREE.PlaneGeometry(4200,1500,180,70);groundGeo.rotateX(-Math.PI/2);
 const pos=groundGeo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);const h=Math.sin(x*.003+z*.001)*30+Math.cos(z*.006)*18+Math.sin(x*.012)*4;pos.setY(i,h);}groundGeo.computeVertexNormals();
 const ground=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({color:0x4e6550,roughness:1}));ground.receiveShadow=true;scene.add(ground);
 const roadMat=new THREE.MeshPhysicalMaterial({color:0x252b31,roughness:.3,metalness:.12,clearcoat:.35});
 const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-1900,16,0),new THREE.Vector3(-1250,23,-115),new THREE.Vector3(-500,12,100),new THREE.Vector3(250,28,155),new THREE.Vector3(1000,12,-95),new THREE.Vector3(1900,20,0)]);
 const pts=curve.getPoints(420),verts:number[]=[],uv:number[]=[],idx:number[]=[];
 pts.forEach((p,i)=>{const tangent=curve.getTangentAt(i/(pts.length-1));const side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();for(const s of [-1,1]){const v=p.clone().addScaledVector(side,s*9);verts.push(v.x,v.y+.5,v.z);uv.push(i/pts.length,(s+1)/2);}});
 for(let i=0;i<pts.length-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));rg.setIndex(idx);rg.computeVertexNormals();const road=new THREE.Mesh(rg,roadMat);road.receiveShadow=true;scene.add(road);
 const railMat=new THREE.MeshStandardMaterial({color:0x89969a,metalness:.8,roughness:.3});
 const railGeo=new THREE.BoxGeometry(.18,.35,4.5);
 for(let i=0;i<pts.length;i+=2){const p=pts[i],t=curve.getTangentAt(i/(pts.length-1)),side=new THREE.Vector3(-t.z,0,t.x).normalize();for(const s of [-1,1]){const post=new THREE.Mesh(railGeo,railMat);post.position.copy(p).addScaledVector(side,s*10);post.position.y+=.8;post.rotation.y=Math.atan2(t.x,-t.z);scene.add(post);}}
 const treeGeo=new THREE.ConeGeometry(2.5,12,7),trunkGeo=new THREE.CylinderGeometry(.35,.5,3,6);
 const treeMat=new THREE.MeshStandardMaterial({color:0x254a35,roughness:1}),trunkMat=new THREE.MeshStandardMaterial({color:0x57402b});
 const trees=new THREE.InstancedMesh(treeGeo,treeMat,1100),trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,1100);const dummy=new THREE.Object3D();
 for(let i=0;i<1100;i++){const x=(Math.random()-.5)*3900,z=(Math.random()-.5)*1300;if(Math.abs(z)<22)continue;const y=Math.sin(x*.003+z*.001)*30+Math.cos(z*.006)*18+Math.sin(x*.012)*4;dummy.position.set(x,y+6,z);dummy.rotation.y=Math.random()*6.28;const s=.65+Math.random()*.9;dummy.scale.setScalar(s);dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);dummy.position.y=y+1.5;dummy.scale.setScalar(s);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);}
 scene.add(trees,trunks);
 // procedural cloud puffs; no external environment textures.
 const cloudMat=new THREE.MeshStandardMaterial({color:0xe7edf0,roughness:1,transparent:true,opacity:.78});
 for(let i=0;i<28;i++){const g=new THREE.Group();for(let j=0;j<5;j++){const puff=new THREE.Mesh(new THREE.SphereGeometry(18+Math.random()*18,8,6),cloudMat);puff.position.set((Math.random()-.5)*65,(Math.random()-.5)*12,(Math.random()-.5)*22);g.add(puff);}g.position.set((Math.random()-.5)*4000,180+Math.random()*110,(Math.random()-.5)*900);scene.add(g);}
 return {sun,curve};
}
