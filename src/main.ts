
import * as THREE from 'three';
import { WebGPURenderer } from 'three/webgpu';
import { buildWorld } from './world';
import { SoftBodyCar } from './SoftBodyCar';
import './style.css';

const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<div id="hud"><div class="top"><div><div class="brand">COASTAL <span>CRASH LAB</span></div><div class="sub">OPEN WORLD // SOFT-BODY DRIVING EXPERIMENT</div></div><div class="pill" id="mode">WEBGPU / WEBGL2 FALLBACK</div></div><div class="bottom"><div><div><span class="speed" id="speed">000</span><span class="unit">KM/H</span></div><div class="telemetry"><div class="metric"><label>ENGINE</label><strong id="rpm">0850</strong></div><div class="metric"><label>GEAR</label><strong id="gear">1</strong></div><div class="metric"><label>G-FORCE</label><strong id="gforce">0.0</strong></div><div class="metric"><label>SURFACE</label><strong id="surface">ASPHALT</strong></div></div></div><div class="right"><div class="panel"><label>CHASSIS INTEGRITY</label><strong id="health">100%</strong><div class="bar"><i id="damage"></i></div></div><div class="help">W / ↑ ACCELERATE &nbsp; S / ↓ BRAKE<br>A D / ← → STEER &nbsp; SPACE HANDBRAKE<br>C CAMERA &nbsp; V DAMAGE WIREFRAME<br>R RESET &nbsp; M MANUAL / AUTO</div></div></div></div><div class="controls" id="intro"><h1>THE COAST IS YOURS.</h1><p>A 4 km coastal mountain pass. Procedural terrain, a live drivetrain model and a deformable node-and-beam chassis. Find the guardrail. See what happens.</p><p><b>WASD</b> or arrow keys to drive · <b>C</b> camera · <b>V</b> damage view</p><button id="start">START ENGINE</button></div><div class="crosshair"></div>`;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8ca9bc);
const camera=new THREE.PerspectiveCamera(68,innerWidth/innerHeight,.1,6000);
let renderer:THREE.WebGLRenderer|WebGPURenderer;
let usingGPU=false;
async function initRenderer(){
 try{const gpu=new WebGPURenderer({antialias:true,powerPreference:'high-performance'});await gpu.init();renderer=gpu;usingGPU=true;}
 catch(e){console.warn('WebGPU unavailable; falling back to WebGL2',e);renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;app.prepend(renderer.domElement);document.querySelector('#mode')!.textContent=usingGPU?'WEBGPU':'WEBGL2 FALLBACK';
}
const world=buildWorld(scene);
const car=new SoftBodyCar(scene);car.object.position.set(0,18,140);
const keys=new Set<string>();let started=false,camMode=0,wire=false,manual=false,prevSpeed=0,gForce=0,wetness=.08,night=0;
addEventListener('keydown',e=>{keys.add(e.code);if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyC')camMode=(camMode+1)%3;if(e.code==='KeyV'){wire=!wire;car.setWireframe(wire);}if(e.code==='KeyR')reset();if(e.code==='KeyM')manual=!manual;if(e.code==='Space')car.brake=1;});
addEventListener('keyup',e=>keys.delete(e.code));
document.querySelector('#start')!.addEventListener('click',()=>{void audioCtx.resume();started=true;document.querySelector('#intro')!.classList.add('hidden');});
function reset(){car.object.position.set(0,18,140);car.object.rotation.set(0,0,0);car.speed=0;car.damage=0;car.nodes.forEach(n=>{n.p.copy(n.rest);n.v.set(0,0,0)});}
const audioCtx=new AudioContext();let engineOsc:OscillatorNode|null=null,engineGain:GainNode|null=null;
function startAudio(){if(engineOsc)return;engineOsc=audioCtx.createOscillator();engineGain=audioCtx.createGain();engineOsc.type='sawtooth';engineGain.gain.value=0;engineOsc.connect(engineGain).connect(audioCtx.destination);engineOsc.start();}
function updateAudio(){if(!engineOsc||!engineGain)return;engineOsc.frequency.setTargetAtTime(35+car.rpm*.095,audioCtx.currentTime,.04);engineGain.gain.setTargetAtTime(started?.018:0,audioCtx.currentTime,.08);}
function surfaceAt(){return Math.abs(car.position.z-140)>12?.58:(wetness>.35?.82:1);}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 if(started){const s=surfaceAt();car.update(dt,keys,s);const impactX=Math.abs(car.position.z-140)>12?1:0;if(impactX&&Math.abs(car.speed)>7){const side=Math.sign(car.position.z-140);car.impact(Math.abs(car.speed)*1.7,side);car.speed*=.72;car.position.z=140+side*11.7;}
 const dv=(car.speed-prevSpeed)/Math.max(dt,.001);gForce=THREE.MathUtils.damp(gForce,dv/9.81,.2,dt);prevSpeed=car.speed;
 // Golden-hour to night cycle, with a subtle wetness pulse and corresponding lighting.
 night=(night+dt*.0009)%1;const dusk=Math.max(0,Math.sin(night*Math.PI*2)*.5+.5);world.sun.intensity=THREE.MathUtils.lerp(3.2,.25,dusk);world.sun.color.setHSL(.1,.55,THREE.MathUtils.lerp(.72,.48,dusk));
 wetness=.08+Math.max(0,Math.sin(night*6.28+1))*.28;
 const fwd=new THREE.Vector3(Math.cos(car.heading),0,Math.sin(car.heading));
 const target=car.position.clone().add(new THREE.Vector3(0,1.5,0));
 if(camMode===0){camera.position.copy(target).addScaledVector(fwd,-8).add(new THREE.Vector3(0,3.4,0));}
 else if(camMode===1){camera.position.copy(target).addScaledVector(fwd,1.4).add(new THREE.Vector3(0,.45,0));}
 else{camera.position.copy(target).add(new THREE.Vector3(0,1.15,0)).addScaledVector(fwd,-.15);}
 camera.lookAt(target.clone().addScaledVector(fwd,8));startAudio();updateAudio();
 (document.querySelector('#speed')!).textContent=String(Math.round(Math.abs(car.speed)*3.6)).padStart(3,'0');
 (document.querySelector('#rpm')!).textContent=String(Math.round(car.rpm)).padStart(4,'0');
 (document.querySelector('#gear')!).textContent=String(car.gear);
 (document.querySelector('#gforce')!).textContent=Math.abs(gForce).toFixed(1);
 (document.querySelector('#surface')!).textContent=s>.9?'ASPHALT':s>.7?'WET':'GRAVEL';
 (document.querySelector('#health')!).textContent=`${Math.round((1-car.damage)*100)}%`;
 (document.querySelector('#damage') as HTMLElement).style.width=`${car.damage*100}%`;
 }else{camera.position.set(0,9,18);camera.lookAt(0,1,0);}
 renderer.render(scene,camera);
}
const clock=new THREE.Clock();
initRenderer().then(()=>animate()).catch(console.error);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
