import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import {ArrowLeft,RotateCcw,Move3D,Gamepad2,Activity,ExternalLink} from 'lucide-react';
import './robot-studio.css';

function RobotStudio(){
 const mount=useRef(null),drive=useRef({x:0,y:0}),robot=useRef(null),holoRef=useRef(null),holoOpenRef=useRef(false),transformRef=useRef(false),transformProgress=useRef(0),tankFormRef=useRef(null),walk=useRef(0),keys=useRef({}),speedRef=useRef(1);
 const [speed,setSpeed]=useState(1),[joystick,setJoystick]=useState({x:0,y:0}),[moving,setMoving]=useState(false),[holoOpen,setHoloOpen]=useState(false),[transformed,setTransformed]=useState(false);
 useEffect(()=>{
  const host=mount.current;if(!host)return;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#080e14');scene.fog=new THREE.Fog('#080e14',13,34);
  const camera=new THREE.PerspectiveCamera(35,host.clientWidth/host.clientHeight,.1,100);camera.position.set(5,4.2,8);camera.lookAt(0,1.2,0);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setSize(host.clientWidth,host.clientHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;host.appendChild(renderer.domElement);host.querySelector('.robot-three-loading')?.remove();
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
  const torsoShell=new THREE.Mesh(new THREE.CapsuleGeometry(.39,.28,8,20),dark);torsoShell.position.set(0,.52,0);torsoShell.scale.set(1.18,1.05,.72);torsoShell.castShadow=true;torsoShell.receiveShadow=true;torso.add(torsoShell);
  box(torso,.56,.4,.08,black,0,.62,.31);box(torso,.13,.13,.08,new THREE.MeshStandardMaterial({color:'#ff7b28'}),-.12,.78,.37);box(torso,.17,.13,.08,lime,.02,.64,.37);box(torso,.21,.12,.08,lime,.11,.52,.37);box(torso,.56,.06,.08,new THREE.MeshStandardMaterial({color:'#279de0'}),0,.39,.37);
  box(torso,.6,.045,.06,lime,0,.35,.34);box(torso,.34,.08,.08,metal,0,.98,.02);
  for(let s of [-1,1]){cyl(torso,.055,.055,.18,metal,s*.36,.18,.1);sphere(torso,.07,lime,s*.36,.18,.2);}
  // Chest panel finishing, fasteners and lower cream service hatch
  const chestRim=new THREE.MeshStandardMaterial({color:'#6a5846',metalness:.72,roughness:.34});
  box(torso,.66,.48,.045,chestRim,0,.59,.31);
  box(torso,.62,.44,.045,dark,0,.59,.34);
  for(const sx of [-1,1])for(const sy of [-1,1])sphere(torso,.022,metal,sx*.29,.59+sy*.19,.38);
  box(torso,.5,.12,.065,metal,0,.13,.31);
  box(torso,.16,.055,.07,black,0,.13,.36);
  for(let vent=0;vent<4;vent++)box(torso,.025,.12,.025,black,-.3+vent*.07,.28,.29);

  // Neck, stepped green head shell and oversized red framed eyes, matching the reference
  cyl(group,.16,.19,.24,dark,0,1.93,0,28);
  const head=new THREE.Group();head.position.set(0,2.13,0);group.add(head);
  const greenShell=new THREE.MeshStandardMaterial({color:'#35b83f',metalness:.38,roughness:.34});
  const redFrame=new THREE.MeshStandardMaterial({color:'#e95e43',metalness:.48,roughness:.31});
  const ivory=new THREE.MeshStandardMaterial({color:'#e9d9c2',metalness:.22,roughness:.52});
  const screen=new THREE.MeshStandardMaterial({color:'#07090b',metalness:.2,roughness:.17});
  const brass=new THREE.MeshStandardMaterial({color:'#9b6b32',metalness:.82,roughness:.25});
  box(head,1.12,.78,.62,greenShell,0,0,0);
  // stepped crown silhouette and lower cheek plates
  box(head,.58,.16,.64,greenShell,-.25,.45,0);box(head,.44,.13,.64,greenShell,.34,.43,0);
  box(head,.24,.18,.64,greenShell,-.49,.34,0);box(head,.26,.18,.64,greenShell,.48,.34,0);
  box(head,.96,.13,.64,greenShell,0,-.39,0);
  box(head,.21,.19,.07,screen,-.27,.27,.34);box(head,.21,.13,.07,screen,.43,-.18,.34);
  // two thick, weathered red eye bezels with cream/black split lenses
  for(const side of [-1,1]){
    const x=side*.27;
    box(head,.43,.43,.12,redFrame,x,-.04,.36);
    box(head,.33,.33,.035,ivory,x,-.04,.432);
    box(head,.14,.29,.025,screen,x+side*.065,-.04,.46);
    // bezel screws and tiny wear marks
    for(const bx of [-1,1])for(const by of [-1,1])sphere(head,.018,brass,x+bx*.17,-.04+by*.17,.435);
    box(head,.08,.09,.04,greenShell,x,-.3,.43);
  }
  box(head,.88,.055,.08,screen,0,-.31,.35);
  // circular mechanical ear housings on both sides
  for(const side of [-1,1]){
    cyl(head,.25,.25,.2,ivory,side*.58,-.02,0,32);
    cyl(head,.19,.19,.22,brass,side*.65,-.02,0,32);
    cyl(head,.13,.13,.24,dark,side*.69,-.02,0,32);
    cyl(head,.075,.075,.245,brass,side*.71,-.02,0,24);
  }
  // brass antenna and glossy green ball
  cyl(head,.035,.045,.42,brass,-.43,.69,0,16).rotation.z=-.13;
  sphere(head,.095,new THREE.MeshStandardMaterial({color:'#279b3a',metalness:.42,roughness:.16}),-.46,.92,0);
  box(head,.5,.06,.07,dark,0,-.46,.18);
  // Chunky cream-and-green plated arms with articulated mechanical joints and five fingers
  const arms=[];
  for(let side of [-1,1]){
    const pivot=new THREE.Group();pivot.position.set(side*.67,1.84,0);group.add(pivot);
    sphere(pivot,.22,dark,0,0,0);
    const shoulder=box(pivot,.38,.38,.38,ivory,0,-.04,.02);shoulder.rotation.z=side*-.16;
    box(pivot,.23,.25,.12,lime,side*-.03,-.04,.23);
    for(let i=0;i<4;i++)sphere(pivot,.022,brass,side*.12+(i%2)*.08,-.16+Math.floor(i/2)*.22,.22);
    cyl(pivot,.13,.14,.23,dark,0,-.29,0,24);
    const elbow=new THREE.Group();elbow.position.y=-.42;pivot.add(elbow);
    sphere(elbow,.15,brass,0,0,0);cyl(elbow,.12,.12,.12,dark,0,0,.02,24);
    box(elbow,.29,.42,.3,ivory,0,-.24,.02);
    box(elbow,.19,.29,.075,lime,0,-.22,.19);
    for(let n=0;n<3;n++)box(elbow,.035,.24,.04,dark,(n-1)*.075,-.25,.235);
    cyl(elbow,.105,.105,.16,dark,0,-.48,.02,20);
    // palm, five articulated digits, rounded green fingertip caps
    box(elbow,.25,.19,.12,ivory,0,-.58,.12);
    box(elbow,.12,.09,.055,lime,0,-.58,.19);
    for(let f=0;f<4;f++){
      const fx=(f-1.5)*.065, length=f===0||f===3?.14:.19;
      box(elbow,.047,length,.055,ivory,fx,-.73,.13);
      sphere(elbow,.034,lime,fx,-.73-length*.55,.14);
    }
    box(elbow,.065,.15,.06,ivory,side*.16,-.61,.13).rotation.z=side*.65;
    sphere(elbow,.038,lime,side*.21,-.68,.15);
    arms.push({pivot,elbow,side});
  }
  // Short mechanical legs above two large tank-track feet like the supplied robot
  const legs=[];
  for(let side of [-1,1]){
    const hip=new THREE.Group();hip.position.set(side*.28,.93,0);group.add(hip);
    sphere(hip,.16,dark,0,0,0);cyl(hip,.12,.12,.18,brass,0,-.02,.02,24);
    box(hip,.28,.34,.3,ivory,0,-.22,0);
    box(hip,.2,.22,.09,lime,0,-.21,.17);
    const knee=new THREE.Group();knee.position.y=-.4;hip.add(knee);
    sphere(knee,.14,dark,0,0,0);cyl(knee,.11,.11,.18,brass,0,0,.02,24);
    box(knee,.25,.24,.25,ivory,0,-.14,0);
    // tread pod: rubber belt loop, bronze road wheels and repeated tread blocks
    const pod=new THREE.Group();pod.position.set(0,-.55,.08);knee.add(pod);
    box(pod,.54,.42,.68,black,0,0,0);
    for(const beltSide of [-1,1]){
      const bx=beltSide*.245;
      const belt=new THREE.Mesh(new THREE.TorusGeometry(.205,.055,10,40),black);
      belt.scale.set(1,1.42,1);belt.position.set(bx,0,0);belt.rotation.y=Math.PI/2;pod.add(belt);
      for(const wy of [-.12,.12]){
        cyl(pod,.135,.135,.075,dark,beltSide*.29,wy,0,24).rotation.z=Math.PI/2;
        cyl(pod,.085,.085,.08,metal,beltSide*.335,wy,0,24).rotation.z=Math.PI/2;
        cyl(pod,.032,.032,.085,dark,beltSide*.36,wy,0,16).rotation.z=Math.PI/2;
      }
      for(let i=0;i<20;i++){
        const a=i*Math.PI*2/20, py=Math.sin(a)*.205, pz=Math.cos(a)*.29;
        const cleat=box(pod,.07,.045,.07,dark,beltSide*.305,py,pz,.01);
        cleat.rotation.x=a;
      }
    }
    box(pod,.36,.05,.48,ivory,0,.23,.02);
    box(pod,.22,.13,.27,lime,0,.26,.1);
    for(let n=0;n<4;n++)sphere(pod,.018,brass,(n-1.5)*.075,.29,.22);
    legs.push({hip,knee,side});
  }
  // Small back pack and antenna
  box(group,.48,.48,.28,dark,0,1.63,-.36);box(group,.34,.34,.08,metal,0,1.65,-.53);box(group,.2,.12,.04,lime,0,1.78,-.59);sphere(group,.055,brass,0,1.89,-.5);
  // DexScreener market hologram projected from the robot's right palm
  const rightArm=arms.find(a=>a.side===1);
  const holo=new THREE.Group();holo.position.set(0,-.67,.48);holo.rotation.x=-.12;holo.scale.setScalar(.001);holo.visible=false;
  rightArm.elbow.add(holo);holoRef.current=holo;
  const holoPanelMat=new THREE.MeshBasicMaterial({color:0x071b27,transparent:true,opacity:.78,side:THREE.DoubleSide,depthWrite:false});
  const holoPanel=new THREE.Mesh(new THREE.PlaneGeometry(1.48,.92),holoPanelMat);holoPanel.position.set(0,.48,0);holo.add(holoPanel);
  const holoEdgeMat=new THREE.LineBasicMaterial({color:0x58e7ff,transparent:true,opacity:.9});
  const edgePts=[[-.74,.94,.012],[.74,.94,.012],[.74,.02,.012],[-.74,.02,.012],[-.74,.94,.012]].map(p=>new THREE.Vector3(...p));
  holo.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(edgePts),holoEdgeMat));
  const holoCanvas=document.createElement('canvas');holoCanvas.width=768;holoCanvas.height=480;const hc=holoCanvas.getContext('2d');
  hc.fillStyle='#061723';hc.fillRect(0,0,768,480);hc.strokeStyle='#1c5364';hc.lineWidth=2;hc.strokeRect(12,12,744,456);
  hc.fillStyle='#58e7ff';hc.font='bold 32px monospace';hc.fillText('DEXSCREENER',34,58);
  hc.fillStyle='#a8c6d3';hc.font='18px monospace';hc.fillText('MARKET HOLOGRAM  /  LIVE DATA',34,92);
  hc.strokeStyle='#236173';hc.beginPath();hc.moveTo(34,112);hc.lineTo(734,112);hc.stroke();
  hc.fillStyle='#d7f6ff';hc.font='bold 23px monospace';hc.fillText('MARKET RADAR',34,153);
  hc.fillStyle='#79a9bb';hc.font='17px monospace';hc.fillText('Select a token on REMARKABLE',34,186);
  hc.fillText('to inspect its live pair data.',34,214);
  hc.strokeStyle='#2e7488';hc.lineWidth=2;hc.beginPath();for(let i=0;i<18;i++){const x=38+i*39,y=340-Math.sin(i*.68)*40-(i*4);if(i===0)hc.moveTo(x,y);else hc.lineTo(x,y)}hc.stroke();
  hc.fillStyle='#58e7ff';hc.font='18px monospace';hc.fillText('LIVE MARKET FEED',34,420);
  hc.fillStyle='#7a9eae';hc.font='15px monospace';hc.fillText('dexscreener.com',34,448);
  const holoTexture=new THREE.CanvasTexture(holoCanvas);holoTexture.colorSpace=THREE.SRGBColorSpace;
  const holoScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.42,.89),new THREE.MeshBasicMaterial({map:holoTexture,transparent:true,opacity:.96,side:THREE.DoubleSide,depthWrite:false}));
  holoScreen.position.set(0,.48,.015);holo.add(holoScreen);
  const holoGridMat=new THREE.LineBasicMaterial({color:0x38bfe8,transparent:true,opacity:.24});
  for(let i=1;i<7;i++){const x=-.68+i*.195;const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,.05,.02),new THREE.Vector3(x,.9,.02)]),holoGridMat);holo.add(line)}
  const holoGlow=new THREE.PointLight(0x43dfff,1.8,2.5);holoGlow.position.set(0,.5,.2);holo.add(holoGlow);
  const holoBeamMat=new THREE.MeshBasicMaterial({color:0x58e7ff,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false});
  const holoBeam=new THREE.Mesh(new THREE.CylinderGeometry(.035,.13,.38,16,1,true),holoBeamMat);holoBeam.position.set(0,-.08,0);holoBeam.rotation.x=Math.PI/2;holo.add(holoBeam);
  // Transformable combat tank form: armored hull, rotating turret, cannon and tracks
  const robotParts=[...group.children];
  const tankForm=new THREE.Group();tankForm.visible=false;group.add(tankForm);
  const tankHull=box(tankForm,1.18,.48,1.42,dark,0,.67,0,.08);
  box(tankForm,1.02,.22,1.12,metal,0,.96,-.04,.06);
  box(tankForm,.72,.18,.72,black,0,1.13,-.12,.05);
  box(tankForm,.62,.08,.58,lime,0,1.24,-.12,.03);
  // Angular front armor and hazard strips
  const armor=new THREE.MeshStandardMaterial({color:'#7e8a91',metalness:.76,roughness:.3});
  box(tankForm,.9,.22,.22,armor,0,.58,.69,.04);
  box(tankForm,.46,.06,.08,lime,0,.7,.81,.02);
  for(const side of [-1,1]){
    const track=new THREE.Group();track.position.set(side*.62,.39,0);tankForm.add(track);
    const belt=new THREE.Mesh(new THREE.BoxGeometry(.26,.62,1.48),black);belt.position.set(0,0,0);belt.castShadow=true;track.add(belt);
    const outer=new THREE.Mesh(new THREE.BoxGeometry(.08,.48,1.3),dark);outer.position.x=side*.15;outer.castShadow=true;track.add(outer);
    for(let wheel=0;wheel<5;wheel++){
      const z=-.52+wheel*.26;
      const wheelMesh=new THREE.Mesh(new THREE.CylinderGeometry(.145,.145,.12,24),brass);wheelMesh.rotation.z=Math.PI/2;wheelMesh.position.set(side*.19,-.05,z);wheelMesh.castShadow=true;track.add(wheelMesh);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.13,20),metal);hub.rotation.z=Math.PI/2;hub.position.set(side*.2,-.05,z);track.add(hub);
    }
    for(let cleat=0;cleat<14;cleat++){const z=-.69+cleat*.106;box(track,.3,.055,.075,dark,0,.31,z,.01);}
  }
  const turret=new THREE.Group();turret.position.set(0,1.15,-.08);tankForm.add(turret);
  const turretBase=cyl(turret,.43,.48,.2,brass,0,0,0,32);
  const turretBody=box(turret,.82,.38,.72,armor,0,.25,-.03,.09);
  box(turret,.66,.18,.5,dark,0,.5,-.08,.05);
  // Long cannon points toward the robot's forward (+Z) direction
  const cannon=cyl(turret,.105,.14,.92,black,0,.33,.64,24);cannon.rotation.x=Math.PI/2;
  const muzzle=cyl(turret,.14,.12,.16,metal,0,.33,1.1,24);muzzle.rotation.x=Math.PI/2;
  box(turret,.22,.09,.18,lime,0,.54,-.28,.03);
  for(let bolt=0;bolt<4;bolt++)sphere(turret,.025,brass,(bolt%2?1:-1)*.31,.42,-.25+Math.floor(bolt/2)*.36);
  tankForm.scale.setScalar(.001);
  tankFormRef.current={group:tankForm,robotParts,turret};
  // Scale and initial placement
  group.scale.setScalar(1.05);group.position.set(0,0,0);
  const resize=()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)};
  const observer=new ResizeObserver(resize);observer.observe(host);
  const clock=new THREE.Clock();let frame=0,chargeUiTick=0;
  const animate=()=>{frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);const d=drive.current;const active=Math.hypot(d.x,d.y)>.06||keys.current.w||keys.current.a||keys.current.s||keys.current.d;const x=d.x+(keys.current.d?1:0)-(keys.current.a?1:0)+(keys.current.right?1:0)-(keys.current.left?1:0);const z=d.y+(keys.current.s?1:0)-(keys.current.w?1:0)+(keys.current.down?1:0)-(keys.current.up?1:0);const len=Math.hypot(x,z);const nx=len?x/Math.max(1,len):0,nz=len?z/Math.max(1,len):0;
   if(active){group.position.x+=nx*dt*2.1*speedRef.current;group.position.z+=nz*dt*2.1*speedRef.current;group.rotation.y=Math.atan2(nx,nz);walk.current+=dt*8*speedRef.current;}
   if(tankFormRef.current){const tf=tankFormRef.current;transformProgress.current=THREE.MathUtils.damp(transformProgress.current,transformRef.current?1:0,4.2,dt);const p=transformProgress.current;tf.robotParts.forEach(o=>o.visible=p<.5);tf.group.visible=p>.001;tf.group.scale.setScalar(Math.max(.001,p));tf.group.rotation.y=Math.sin(p*Math.PI)*.12;tf.turret.rotation.y=Math.sin(clock.elapsedTime*.18)*.035;}if(holoRef.current){const h=holoRef.current;const target=holoOpenRef.current?1:0;h.scale.setScalar(THREE.MathUtils.damp(h.scale.x,target,10,dt));h.rotation.z=Math.sin(clock.elapsedTime*1.3)*.025;if(holoOpenRef.current)h.position.y=-.67+Math.sin(clock.elapsedTime*2)*.025;else h.position.y=-.67;}const t=walk.current;legs.forEach(({hip,knee,side})=>{hip.rotation.x=active?Math.sin(t+ (side<0?Math.PI:0))*.55:THREE.MathUtils.damp(hip.rotation.x,0,8,dt);knee.rotation.x=active?Math.max(0,Math.sin(t+(side<0?Math.PI:0)))*.75:THREE.MathUtils.damp(knee.rotation.x,0,8,dt)});
   arms.forEach(({pivot,elbow,side})=>{pivot.rotation.x=active?Math.sin(t+(side>0?Math.PI:0))*.38:THREE.MathUtils.damp(pivot.rotation.x,0,8,dt);elbow.rotation.x=active?-.25:THREE.MathUtils.damp(elbow.rotation.x,0,8,dt)});
   torso.rotation.z=active?Math.sin(t*2)*.035:THREE.MathUtils.damp(torso.rotation.z,0,8,dt);group.position.y=active?Math.abs(Math.sin(t*2))*.035:THREE.MathUtils.damp(group.position.y,0,8,dt);
   camera.position.x=THREE.MathUtils.damp(camera.position.x,group.position.x+5,2,dt);camera.position.z=THREE.MathUtils.damp(camera.position.z,group.position.z+7,2,dt);camera.lookAt(group.position.x,1.15,group.position.z);renderer.render(scene,camera);
  };animate();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.dispose();host.removeChild(renderer.domElement);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})};
 },[]);
 useEffect(()=>{const down=e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.current[k.replace('arrow','')]=true;keys.current[k]=true;e.preventDefault()}};const up=e=>{const k=e.key.toLowerCase();keys.current[k]=false;keys.current[k.replace('arrow','')]=false};window.addEventListener('keydown',down);window.addEventListener('keyup',up);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}},[]);
 const reset=()=>{transformRef.current=false;transformProgress.current=0;setTransformed(false);if(tankFormRef.current){tankFormRef.current.group.visible=false;tankFormRef.current.group.scale.setScalar(.001);tankFormRef.current.robotParts.forEach(o=>o.visible=true)}drive.current={x:0,y:0};setJoystick({x:0,y:0});setMoving(false);if(robot.current){robot.current.position.set(0,0,0);robot.current.rotation.set(0,0,0)}};
 const startJoy=e=>{e.currentTarget.setPointerCapture(e.pointerId);moveJoy(e)};
 const moveJoy=e=>{const rect=e.currentTarget.getBoundingClientRect();const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2),max=rect.width*.34,len=Math.hypot(dx,dy),k=Math.min(1,max/(len||1));const x=dx*k/max,y=dy*k/max;drive.current={x,y};setJoystick({x:x*34,y:y*34});setMoving(Math.hypot(x,y)>.06)};
 const stopJoy=()=>{drive.current={x:0,y:0};setJoystick({x:0,y:0});setMoving(false)};
 const toggleTransform=()=>{const next=!transformed;transformRef.current=next;setTransformed(next);if(next){holoOpenRef.current=false;setHoloOpen(false)}};
 const toggleHolo=()=>{if(transformed)return;const next=!holoOpen;holoOpenRef.current=next;setHoloOpen(next);if(holoRef.current){holoRef.current.visible=next;if(next)holoRef.current.scale.setScalar(.001)}};
 return <div className="robot-app">
 <header className="robot-topbar"><a className="robot-back" href="/"><ArrowLeft size={16}/> REMARKABLE</a><span className="robot-top-label"><Move3D size={15}/> ROBOT STUDIO <i>3D CONTROL</i></span><button className="robot-reset" onClick={reset}><RotateCcw size={15}/> Reset</button></header>
 <main className="robot-drive-page"><section className="robot-drive-heading"><div><div className="robot-eyebrow"><span/> REAL-TIME ROBOT SIMULATOR</div><h1>Take <em>control.</em></h1><p>A fully 3D mechanical robot. Drive it around the space using the on-screen joystick, or use WASD / arrow keys.</p></div><label className="robot-speed">SPEED <b>{speed.toFixed(1)}x</b><input type="range" min=".4" max="2.5" step=".1" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label></section>
 <section className="robot-game-area"><div className="robot-three-view" ref={mount}><div className="robot-three-loading">INITIALIZING 3D ROBOT…</div><div className="robot-three-status"><span className={moving?'active':''}/> {moving?'ROBOT MOVING':'READY · JOYSTICK CONNECTED'}</div></div>
 <div className="robot-drive-overlay"><div className="robot-joystick-label"><Gamepad2 size={15}/> VIRTUAL JOYSTICK <small>HOLD + DRAG</small></div><div className="robot-joystick" onPointerDown={startJoy} onPointerMove={e=>{if(e.buttons)moveJoy(e)}} onPointerUp={stopJoy} onPointerCancel={stopJoy} onLostPointerCapture={stopJoy}><div className="robot-joy-ring"/><div className="robot-joy-knob" style={{transform:'translate('+joystick.x+'px,'+joystick.y+'px)'}}/><span className="joy-up">▲</span><span className="joy-down">▼</span><span className="joy-left">◀</span><span className="joy-right">▶</span></div><div className="robot-drive-hint">DRAG TO WALK</div><button className={"robot-transform-button "+(transformed?"active":"")} onClick={toggleTransform}><Move3D size={15}/>{transformed?"Return to robot":"Transform into combat tank"}</button><button className={"robot-holo-button "+(holoOpen?"active":"")} onClick={toggleHolo}><Activity size={15}/>{holoOpen?"Close market hologram":"Open DexScreener hologram"}</button><a className="robot-holo-link" href="https://dexscreener.com/" target="_blank" rel="noreferrer"><ExternalLink size={12}/> Open DexScreener</a></div>
 <div className="robot-drive-help"><span><b>W A S D</b> / ARROWS <i>Move</i></span><span><b>JOYSTICK</b> <i>Mobile control</i></span><span><b>TRANSFORM</b> <i>Robot / combat tank</i></span></div></section></main>
 <footer className="robot-footer"><span>REMARKABLE / ROBOT STUDIO</span><span>THREE.JS · INTERACTIVE SIMULATION</span></footer></div>
}
createRoot(document.getElementById('robot-root')).render(<RobotStudio/>);
