
import * as THREE from 'three';
type Node={p:THREE.Vector3;v:THREE.Vector3;rest:THREE.Vector3;mass:number};
type Beam={a:number;b:number;length:number;stiffness:number};
export class SoftBodyCar {
 nodes:Node[]=[]; beams:Beam[]=[]; damage=0; speed=0; heading=0; steering=0; throttle=0; brake=0; gear=1; rpm=900; turbo=0; abs=true; tcs=true;
 private panels:THREE.Mesh[]=[]; private wheelMeshes:THREE.Mesh[]=[]; private root=new THREE.Group(); private cage!:THREE.LineSegments; private body!:THREE.Mesh; private wheelRadius=.37;
 constructor(private scene:THREE.Scene){
  const coords=[[-.92,.38,-1.65],[.92,.38,-1.65],[-.92,.38,1.65],[.92,.38,1.65],[-.82,1.05,-1.05],[.82,1.05,-1.05],[-.82,1.05,1.05],[.82,1.05,1.05],[-.7,.3,-1.9],[.7,.3,-1.9],[-.7,.3,1.9],[.7,.3,1.9]];
  coords.forEach(c=>{const p=new THREE.Vector3(...c as [number,number,number]);this.nodes.push({p:p.clone(),v:new THREE.Vector3(),rest:p.clone(),mass:1.2})});
  const pairs:Array<[[number,number],number]>=[];
  for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){const d=this.nodes[i].p.distanceTo(this.nodes[j].p);if(d<2.9)pairs.push([[i,j],d]);}
  [[0,8],[1,9],[2,10],[3,11],[8,9],[10,11],[0,2],[1,3],[4,5],[6,7],[0,4],[1,5],[2,6],[3,7]].forEach(([a,b])=>pairs.push([[a,b] as [number,number],this.nodes[a].p.distanceTo(this.nodes[b].p)]));
  pairs.forEach(([ab,l])=>this.beams.push({a:ab[0],b:ab[1],length:l,stiffness:.82}));
  this.scene.add(this.root);
  const paint=new THREE.MeshPhysicalMaterial({color:0xd84e32,metalness:.82,roughness:.22,clearcoat:1,clearcoatRoughness:.08});
  this.body=new THREE.Mesh(new THREE.BoxGeometry(1.75,.62,3.65,5,3,8),paint);this.body.position.y=.68;this.root.add(this.body);
  const glass=new THREE.MeshPhysicalMaterial({color:0x142d3b,metalness:.35,roughness:.12,transmission:.12,transparent:true,opacity:.88});
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.38,.58,1.55),glass);cabin.position.set(0,1.18,-.05);this.root.add(cabin);
  const trim=new THREE.MeshStandardMaterial({color:0x101820,metalness:.7,roughness:.38});
  for(const [x,z] of [[-.98,-1.3],[.98,-1.3],[-.98,1.3],[.98,1.3]]){const w=new THREE.Mesh(new THREE.CylinderGeometry(this.wheelRadius,this.wheelRadius,.24,20),new THREE.MeshStandardMaterial({color:0x101114,roughness:.92}));w.rotation.z=Math.PI/2;w.position.set(x,.38,z);this.root.add(w);this.wheelMeshes.push(w);}
  for(const [x,z] of [[-.72,-1.82],[.72,-1.82],[-.72,1.82],[.72,1.82]]){const lamp=new THREE.Mesh(new THREE.BoxGeometry(.28,.16,.12),new THREE.MeshStandardMaterial({color:0xffe9c4,emissive:0xffb65c,emissiveIntensity:1.8}));lamp.position.set(x,.58,z);this.root.add(lamp);}
  const cageGeo=new THREE.BufferGeometry();const cageMat=new THREE.LineBasicMaterial({color:0xffc16b,transparent:true,opacity:.85});this.cage=new THREE.LineSegments(cageGeo,cageMat);this.root.add(this.cage);this.cage.visible=false;
 }
 get position(){return this.root.position}
 get object(){return this.root}
 setWireframe(on:boolean){this.cage.visible=on}
 impact(force:number,side:number){
  const impulse=Math.min(1,force/95);this.damage=Math.min(1,this.damage+impulse*.16);
  this.nodes.forEach((n,i)=>{const front=n.rest.z<-.7?1.25:1;const lateral=Math.sign(n.rest.x||1);n.v.x+=side*impulse*(.5+Math.abs(n.rest.x)*.4)*lateral;n.v.z-=front*impulse*(n.rest.z<0?1:.2);n.v.y+=impulse*(i%2?-.3:.1);});
 }
 update(dt:number,keys:Set<string>,surface:number){
  const steer=(keys.has('KeyA')||keys.has('ArrowLeft')?-1:0)+(keys.has('KeyD')||keys.has('ArrowRight')?1:0);
  this.steering=THREE.MathUtils.damp(this.steering,steer,.11,dt);
  this.throttle=keys.has('KeyW')||keys.has('ArrowUp')?1:0;this.brake=keys.has('KeyS')||keys.has('ArrowDown')?1:0;
  const ratios=[3.1,2.1,1.55,1.2,.95,.78];this.rpm=850+Math.abs(this.speed)*ratios[this.gear-1]*900;this.turbo=THREE.MathUtils.damp(this.turbo,this.throttle*Math.min(1,this.rpm/5000),2,dt);
  if(this.rpm>6500&&this.gear<6)this.gear++;if(this.rpm<1800&&this.gear>1)this.gear--;
  const accel=this.throttle*(9.8+this.turbo*4)/(1+this.gear*.3)*surface;const decel=this.brake?18:1.4;
  this.speed+= (accel*Math.sign(this.speed||1)-Math.sign(this.speed)*decel)*dt;
  this.speed=THREE.MathUtils.clamp(this.speed,-8,62);
  const yaw=this.steering*(.18+Math.abs(this.speed)*.012)*Math.sign(this.speed||1);this.heading+=yaw*dt;
  const forward=new THREE.Vector3(Math.sin(this.heading),0,-Math.cos(this.heading));this.root.position.addScaledVector(forward,this.speed*dt);
  this.root.rotation.y=this.heading-Math.PI/2;
  // Four-corner suspension approximation and damped node/beam soft-body solver.
  this.nodes.forEach(n=>{n.v.y+=( -9.81+(0-n.p.y)*22-n.v.y*4)*dt;n.p.addScaledVector(n.v,dt);});
  for(let k=0;k<4;k++)for(const b of this.beams){const a=this.nodes[b.a],c=this.nodes[b.b],delta=c.p.clone().sub(a.p),len=delta.length();if(len<1e-5)continue;const error=(len-b.length)/len;const corr=delta.multiplyScalar(error*b.stiffness*.5);a.p.add(corr);c.p.sub(corr);}
  this.nodes.forEach(n=>{n.v.multiplyScalar(.985);n.p.y=Math.max(.08,n.p.y);});
  const local=this.nodes.map(n=>n.p);
  const verts:number[]=[];this.beams.forEach(b=>{verts.push(...local[b.a].toArray(),...local[b.b].toArray());});this.cage.geometry.dispose();this.cage.geometry=new THREE.BufferGeometry();this.cage.geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  // Deformation amount is sampled from the soft-body front/rear nodes and drives the visible body shell.
  const front=local[8].z+1.9,rear=local[10].z-1.9,sideBend=(local[0].x+local[2].x)/2+.92;
  this.body.scale.set(1+Math.min(.08,Math.abs(sideBend)*.025),1-Math.min(.12,this.damage*.08),1-Math.min(.24,Math.abs(front)*.18));
  this.body.position.x=sideBend*.16;this.body.position.z=(front+rear)*.05;
  this.wheelMeshes.forEach((w,i)=>{w.rotation.x+=this.speed*dt/this.wheelRadius;w.rotation.y=(i%2?1:-1)*this.steering*.18;});
 }
}
