import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import {ArrowLeft,RotateCcw,Move3D,Gamepad2} from 'lucide-react';
import './robot-studio.css';

function RobotStudio(){
 const mount=useRef(null),drive=useRef({x:0,y:0}),robot=useRef(null),walk=useRef(0),keys=useRef({}),speedRef=useRef(1);
 const [speed,setSpeed]=useState(1),[joystick,setJoystick]=useState({x:0,y:0}),[moving,setMoving]=useState(false);
 useEffect(()=>{
  const host=mount.current;if(!host)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#080e14');scene.fog=new THREE.Fog('#080e14',13,34);
  const camera=new THREE.PerspectiveCamera(35,host.clientWidth/host.clientHeight,.1,100);camera.position.set(5,4.2,8);camera.lookAt(0,1.2,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;host.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc8e4ff,0x1a241b,2.1));
  const key=new THREE.DirectionalLight(0xfff0d6,3.5);key.position.set(4,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
  const rim=new THREE.DirectionalLight(0x72cfff,2.4);rim.position.set(-5,4,-4);scene.add(rim);
  const green=new THREE.PointLight(0xb5ff6d,2,8);green.position.set(0,2.5,2);scene.add(green);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:'#111b22',metalness:.25,roughness:.8}));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
  const grid=new THREE.GridHelper(50,50,'#354b46','#1b2b30');grid.position.y=.005;scene.add(grid);
  const metal=new THREE.MeshStandardMaterial({color:'#e5d2b4',metalness:.58,roughness:.36}),dark=new THREE.MeshStandardMaterial({color:'#302b3c',metalness:.72,roughness:.3}),black=new THREE.MeshStandardMaterial({color:'#111319',metalness:.48,roughness:.35}),lime=new THREE.MeshStandardMaterial({color:'#2dbb45',emissive:'#176b25',emissiveIntensity:.55,metalness:.32,roughness:.28}),glass=new THREE.MeshStandardMaterial({color:'#111319',metalness:.3,roughness:.18});
  const group=new THREE.Group();scene.add(group);robot.current=group;
  const mat=(m)=>m;const box=(parent,w,h,d,m,x,y,z,bevel=.05)=>{const geo=new THREE.BoxGeometry(w,h,d);const mesh=new THREE.Mesh(geo,m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh};
  const sphere=(parent,r,m,x,y,z,scale)=>{const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),m);mesh.position.set(x,y,z);if(scale)mesh.scale.set(...scale);mesh.castShadow=true;parent.add(mesh);return mesh};
  const cyl=(parent,r1,r2,h,m,x,y,z,seg=20)=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m);mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh};
  // Lower body and torso
  const pelvis=box(group,.7,.36,.42,dark,0,1.05,0);box(group,.48,.13,.44,metal,0,1.25,0);
  const torso=new THREE.Group();torso.position.y=1.28;group.add(torso);
  box(torso,.92,.95,.5,dark,0,.52,0);box(torso,.78,.75,.53,dark,0,.53,.025);
  box(torso,.56,.4,.08,black,0,.62,.31);box(torso,.13,.13,.08,new THREE.MeshStandardMaterial({color:'#ff7b28'}),-.12,.78,.37);box(torso,.17,.13,.08,lime,.02,.64,.37);box(torso,.21,.12,.08,lime,.11,.52,.37);box(torso,.56,.06,.08,new THREE.MeshStandardMaterial({color:'#279de0'}),0,.39,.37);
  box(torso,.6,.045,.06,lime,0,.35,.34);box(torso,.34,.08,.08,metal,0,.98,.02);
  for(let s of [-1,1]){cyl(torso,.055,.055,.18,metal,s*.36,.18,.1);sphere(torso,.07,lime,s*.36,.18,.2);}
  // Head and neck
  const neck=cyl(group,.12,.15,.22,dark,0,1.9,0);const head=new THREE.Group();head.position.set(0,2.1,0);group.add(head);
  box(head,.82,.68,.48,lime,0,0,0);box(head,.62,.08,.54,new THREE.MeshStandardMaterial({color:'#e45b3c',metalness:.45,roughness:.3}),0,.22,.04);
  for(let side of [-1,1]){box(head,.34,.34,.07,new THREE.MeshStandardMaterial({color:'#e45b3c',metalness:.45,roughness:.3}),side*.21,-.04,.29);box(head,.23,.24,.075,metal,side*.21,-.04,.33);box(head,.1,.22,.08,black,side*.21+.055,-.04,.37);for(let bx of [-1,1])sphere(head,.025,metal,side*.21+bx*.13,.09,.37);}
  box(head,.5,.055,.07,black,0,-.27,.28);box(head,.16,.14,.16,dark,0,.39,-.04);
  for(let side of [-1,1]){cyl(head,.22,.22,.18,metal,side*.47,-.02,0,24);cyl(head,.17,.17,.2,dark,side*.52,-.02,0,24);}
  // Arms with shoulder/elbow pivots and articulated forearms
  const arms=[];
  for(let s of [-1,1]){
   const pivot=new THREE.Group();pivot.position.set(s*.62,1.92,0);group.add(pivot);
   sphere(pivot,.22,metal,0,0,0);cyl(pivot,.13,.14,.42,dark,0,-.27,0);
   box(pivot,.24,.32,.27,metal,0,-.28,.02);box(pivot,.18,.05,.29,lime,0,-.18,.16);
   const elbow=new THREE.Group();elbow.position.y=-.48;pivot.add(elbow);sphere(elbow,.15,dark,0,0,0);cyl(elbow,.105,.12,.36,metal,0,-.22,0);
   box(elbow,.2,.25,.22,dark,0,-.23,.02);box(elbow,.17,.05,.24,lime,0,-.2,.14);
   const hand=box(elbow,.19,.16,.22,metal,0,-.46,.04);for(let i=-1;i<=1;i++)box(elbow,.045,.13,.05,dark,i*.065,-.57,.13);
   arms.push({pivot,elbow,side:s});
  }
  // Legs with hips, knee joints and broad feet
  const legs=[];
  for(let s of [-1,1]){
   const hip=new THREE.Group();hip.position.set(s*.25,.91,0);group.add(hip);sphere(hip,.15,dark,0,0,0);
   box(hip,.28,.48,.32,metal,0,-.27,0);box(hip,.2,.08,.34,lime,0,-.19,.18);
   const knee=new THREE.Group();knee.position.y=-.52;hip.add(knee);sphere(knee,.14,metal,0,0,0);box(knee,.23,.42,.27,dark,0,-.22,0);
   box(knee,.13,.24,.3,metal,0,-.23,.05);const foot=box(knee,.48,.2,.58,black,0,-.48,.11);box(knee,.34,.06,.4,lime,0,-.42,.28);for(let wheel=-1;wheel<=1;wheel++){cyl(knee,.13,.13,.12,dark,wheel*.14,-.49,.16,20);cyl(knee,.075,.075,.13,metal,wheel*.14,-.49,.16,20)}
   legs.push({hip,knee,side:s});
  }
  // Small back pack and antenna
  box(group,.52,.55,.22,dark,0,1.65,-.32);box(group,.32,.34,.06,metal,0,1.68,-.45);sphere(group,.07,lime,0,1.88,-.47);
  // Scale and initial placement
  group.scale.setScalar(1.05);group.position.set(0,0,0);
  const resize=()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)};
  const observer=new ResizeObserver(resize);observer.observe(host);
  const clock=new THREE.Clock();let frame=0;
  const animate=()=>{frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);const d=drive.current;const active=Math.hypot(d.x,d.y)>.06||keys.current.w||keys.current.a||keys.current.s||keys.current.d;const x=d.x+(keys.current.d?1:0)-(keys.current.a?1:0)+(keys.current.right?1:0)-(keys.current.left?1:0);const z=d.y+(keys.current.s?1:0)-(keys.current.w?1:0)+(keys.current.down?1:0)-(keys.current.up?1:0);const len=Math.hypot(x,z);const nx=len?x/Math.max(1,len):0,nz=len?z/Math.max(1,len):0;
   if(active){group.position.x+=nx*dt*2.1*speedRef.current;group.position.z+=nz*dt*2.1*speedRef.current;group.rotation.y=Math.atan2(nx,nz);walk.current+=dt*8*speedRef.current;}
   const t=walk.current;legs.forEach(({hip,knee,side})=>{hip.rotation.x=active?Math.sin(t+ (side<0?Math.PI:0))*.55:THREE.MathUtils.damp(hip.rotation.x,0,8,dt);knee.rotation.x=active?Math.max(0,Math.sin(t+(side<0?Math.PI:0)))*.75:THREE.MathUtils.damp(knee.rotation.x,0,8,dt)});
   arms.forEach(({pivot,elbow,side})=>{pivot.rotation.x=active?Math.sin(t+(side>0?Math.PI:0))*.38:THREE.MathUtils.damp(pivot.rotation.x,0,8,dt);elbow.rotation.x=active?-.25:THREE.MathUtils.damp(elbow.rotation.x,0,8,dt)});
   torso.rotation.z=active?Math.sin(t*2)*.035:THREE.MathUtils.damp(torso.rotation.z,0,8,dt);group.position.y=active?Math.abs(Math.sin(t*2))*.035:THREE.MathUtils.damp(group.position.y,0,8,dt);
   camera.position.x=THREE.MathUtils.damp(camera.position.x,group.position.x+5,2,dt);camera.position.z=THREE.MathUtils.damp(camera.position.z,group.position.z+7,2,dt);camera.lookAt(group.position.x,1.15,group.position.z);renderer.render(scene,camera);
  };animate();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.dispose();host.removeChild(renderer.domElement);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})};
 },[]);
 useEffect(()=>{const down=e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.current[k.replace('arrow','')]=true;keys.current[k]=true;e.preventDefault()}};const up=e=>{const k=e.key.toLowerCase();keys.current[k]=false;keys.current[k.replace('arrow','')]=false};window.addEventListener('keydown',down);window.addEventListener('keyup',up);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}},[]);
 const reset=()=>{drive.current={x:0,y:0};setJoystick({x:0,y:0});setMoving(false);if(robot.current){robot.current.position.set(0,0,0);robot.current.rotation.set(0,0,0)}};
 const startJoy=e=>{e.currentTarget.setPointerCapture(e.pointerId);moveJoy(e)};
 const moveJoy=e=>{const rect=e.currentTarget.getBoundingClientRect();const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2),max=rect.width*.34,len=Math.hypot(dx,dy),k=Math.min(1,max/(len||1));const x=dx*k/max,y=dy*k/max;drive.current={x,y};setJoystick({x:x*34,y:y*34});setMoving(Math.hypot(x,y)>.06)};
 const stopJoy=()=>{drive.current={x:0,y:0};setJoystick({x:0,y:0});setMoving(false)};
 return <div className="robot-app">
 <header className="robot-topbar"><a className="robot-back" href="/"><ArrowLeft size={16}/> REMARKABLE</a><span className="robot-top-label"><Move3D size={15}/> ROBOT STUDIO <i>3D CONTROL</i></span><button className="robot-reset" onClick={reset}><RotateCcw size={15}/> Reset</button></header>
 <main className="robot-drive-page"><section className="robot-drive-heading"><div><div className="robot-eyebrow"><span/> REAL-TIME ROBOT SIMULATOR</div><h1>Take <em>control.</em></h1><p>A fully 3D mechanical robot. Drive it around the space using the on-screen joystick, or use WASD / arrow keys.</p></div><label className="robot-speed">SPEED <b>{speed.toFixed(1)}x</b><input type="range" min=".4" max="2.5" step=".1" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label></section>
 <section className="robot-game-area"><div className="robot-three-view" ref={mount}><div className="robot-three-loading">INITIALIZING 3D ROBOT…</div><div className="robot-three-status"><span className={moving?'active':''}/> {moving?'ROBOT MOVING':'READY · JOYSTICK CONNECTED'}</div></div>
 <div className="robot-drive-overlay"><div className="robot-joystick-label"><Gamepad2 size={15}/> VIRTUAL JOYSTICK <small>HOLD + DRAG</small></div><div className="robot-joystick" onPointerDown={startJoy} onPointerMove={e=>{if(e.buttons)moveJoy(e)}} onPointerUp={stopJoy} onPointerCancel={stopJoy} onLostPointerCapture={stopJoy}><div className="robot-joy-ring"/><div className="robot-joy-knob" style={{transform:'translate('+joystick.x+'px,'+joystick.y+'px)'}}/><span className="joy-up">▲</span><span className="joy-down">▼</span><span className="joy-left">◀</span><span className="joy-right">▶</span></div><div className="robot-drive-hint">DRAG TO WALK</div></div>
 <div className="robot-drive-help"><span><b>W A S D</b> / ARROWS <i>Move</i></span><span><b>JOYSTICK</b> <i>Mobile control</i></span><span><b>3D VIEW</b> <i>Follow camera</i></span></div></section></main>
 <footer className="robot-footer"><span>REMARKABLE / ROBOT STUDIO</span><span>THREE.JS · INTERACTIVE SIMULATION</span></footer></div>
}
createRoot(document.getElementById('robot-root')).render(<RobotStudio/>);
