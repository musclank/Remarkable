import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as THREE from 'three';
import {ArrowLeft,RotateCcw,Move3D,Gamepad2} from 'lucide-react';
import './robot-studio.css';

function RobotStudio(){
 const mount=useRef(null),drive=useRef({x:0,y:0}),robot=useRef(null),walk=useRef(0),keys=useRef({}),speedRef=useRef(1),chargeStatusRef=useRef(null),chargeStateRef=useRef({active:false,battery:.28});
 const [speed,setSpeed]=useState(1),[joystick,setJoystick]=useState({x:0,y:0}),[moving,setMoving]=useState(false),[charging,setCharging]=useState(false),[battery,setBattery]=useState(28);
 const [maintenance,setMaintenance]=useState(false),[diagnostic,setDiagnostic]=useState(0);const maintenanceRef=useRef({active:false,elapsed:0});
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
  // Industrial hangar shell: modular wall panels, structural ribs and overhead light rails.
  const wallPanel=new THREE.MeshStandardMaterial({color:'#202d36',metalness:.72,roughness:.42});
  const wallInset=new THREE.MeshStandardMaterial({color:'#111a21',metalness:.6,roughness:.48});
  const wallRib=new THREE.MeshStandardMaterial({color:'#52616a',metalness:.84,roughness:.3});
  const hangarGlow=new THREE.MeshStandardMaterial({color:'#6be7ff',emissive:'#1b9fc4',emissiveIntensity:1.55,metalness:.3,roughness:.22});
  const safetyYellow=new THREE.MeshStandardMaterial({color:'#d7a632',metalness:.42,roughness:.45});
  const safetyBlack=new THREE.MeshStandardMaterial({color:'#171b1e',metalness:.5,roughness:.4});
  // Keep walls low enough that the orbit/follow camera can still see over them.
  box(scene,16,.16,.22,wallRib,0,3.18,-7.25,.04);
  box(scene,16,.16,.22,wallRib,0,.08,-7.25,.04);
  for(let i=0;i<8;i++){
    const x=-6.9+i*1.97;
    box(scene,1.82,2.92,.16,wallPanel,x,1.58,-7.34,.055);
    box(scene,1.58,2.36,.045,wallInset,x,1.58,-7.245,.025);
    box(scene,1.38,.035,.035,hangarGlow,x,2.72,-7.21,.015);
    box(scene,.075,2.62,.12,wallRib,x-.91,1.58,-7.22,.025);
  }
  // Side wall framing and recessed service panels.
  for(const side of [-1,1]){
    box(scene,.2,.16,14.5,wallRib,side*7.25,3.18,0,.04);
    box(scene,.2,.16,14.5,wallRib,side*7.25,.08,0,.04);
    for(let i=0;i<7;i++){
      const z=-6.1+i*2.03;
      box(scene,.16,2.92,1.86,wallPanel,side*7.34,1.58,z,.05);
      box(scene,.045,2.36,1.58,wallInset,side*7.235,1.58,z,.025);
      box(scene,.035,.035,1.38,hangarGlow,side*7.2,2.72,z,.015);
      box(scene,.12,2.62,.075,wallRib,side*7.21,1.58,z-.93,.025);
    }
  }
  // Ceiling trusses and soft luminous fixtures add depth without blocking the camera.
  for(let i=0;i<5;i++){
    const z=-5.8+i*2.9;
    box(scene,14.2,.12,.18,wallRib,0,4.05,z,.035);
    box(scene,12.8,.045,.12,hangarGlow,0,3.96,z,.02);
  }
  // Painted safety lanes and dock/service bay outlines on the concrete floor.
  const floorLine=new THREE.MeshStandardMaterial({color:'#d6a83c',metalness:.18,roughness:.72});
  box(scene,3.05,.012,.055,floorLine,-3.15,.012,-3.35,.005);
  box(scene,3.05,.012,.055,floorLine,-3.15,.012,-.35,.005);
  box(scene,.055,.012,3.05,floorLine,-4.65,.012,-1.85,.005);
  box(scene,.055,.012,3.05,floorLine,-1.65,.012,-1.85,.005);
  box(scene,3.05,.012,.055,floorLine,3.35,.012,-3.45,.005);
  box(scene,3.05,.012,.055,floorLine,3.35,.012,-.35,.005);
  box(scene,.055,.012,3.1,floorLine,1.82,.012,-1.9,.005);
  box(scene,.055,.012,3.1,floorLine,4.88,.012,-1.9,.005);
  for(let i=0;i<9;i++){
    box(scene,.12,.014,.32,safetyYellow,-4.52+i*.34,.014,-3.35,.01);
    box(scene,.12,.014,.32,safetyBlack,-4.35+i*.34,.014,-3.35,.01);
  }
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
    const pod=new THREE.Group();pod.position.set(0,-.55,.08);knee.add(pod);const treadBlocks=[],treadWheels=[];
    box(pod,.54,.42,.68,black,0,0,0);
    for(const beltSide of [-1,1]){
      const bx=beltSide*.245;
      const belt=new THREE.Mesh(new THREE.TorusGeometry(.205,.055,10,40),black);
      belt.scale.set(1,1.42,1);belt.position.set(bx,0,0);belt.rotation.y=Math.PI/2;pod.add(belt);treadWheels.push(belt);
      for(const wy of [-.12,.12]){
        const roadWheel=cyl(pod,.135,.135,.075,dark,beltSide*.29,wy,0,24);roadWheel.rotation.z=Math.PI/2;treadWheels.push(roadWheel);
        const hubWheel=cyl(pod,.085,.085,.08,metal,beltSide*.335,wy,0,24);hubWheel.rotation.z=Math.PI/2;treadWheels.push(hubWheel);
        const axle=cyl(pod,.032,.032,.085,dark,beltSide*.36,wy,0,16);axle.rotation.z=Math.PI/2;treadWheels.push(axle);
      }
      for(let i=0;i<20;i++){
        const a=i*Math.PI*2/20, py=Math.sin(a)*.205, pz=Math.cos(a)*.29;
        const cleat=box(pod,.07,.045,.07,dark,beltSide*.305,py,pz,.01);
        cleat.rotation.x=a;treadBlocks.push({mesh:cleat,side:beltSide,angle:a});
      }
    }
    box(pod,.36,.05,.48,ivory,0,.23,.02);
    box(pod,.22,.13,.27,lime,0,.26,.1);
    for(let n=0;n<4;n++)sphere(pod,.018,brass,(n-1.5)*.075,.29,.22);
    legs.push({hip,knee,side,pod,treadBlocks,treadWheels});
  }
  // Small back pack and antenna
  box(group,.48,.48,.28,dark,0,1.63,-.36);box(group,.34,.34,.08,metal,0,1.65,-.53);box(group,.2,.12,.04,lime,0,1.78,-.59);sphere(group,.055,brass,0,1.89,-.5);
  // Robot charging station integrated into the studio
  const station=new THREE.Group();station.position.set(-3.15,0,-1.85);scene.add(station);
  const stationMetal=new THREE.MeshStandardMaterial({color:'#303d49',metalness:.82,roughness:.28}),stationIvory=new THREE.MeshStandardMaterial({color:'#d7d0bf',metalness:.48,roughness:.32}),stationGlow=new THREE.MeshStandardMaterial({color:'#65eaff',emissive:'#12bde8',emissiveIntensity:1.8,metalness:.3,roughness:.22});
  box(station,2.05,.22,2.5,stationMetal,0,.12,0,.09);box(station,1.78,.12,2.18,black,0,.28,0,.05);box(station,1.48,.1,1.72,stationIvory,0,.36,.02,.06);
  for(const side of [-1,1]){box(station,.18,.22,1.86,stationMetal,side*.76,.47,-.04,.05);box(station,.08,.055,1.52,stationGlow,side*.76,.59,-.04,.025)}
  box(station,1.36,.12,.58,stationMetal,0,.25,1.15,.05);box(station,1.2,.035,.46,stationGlow,0,.32,1.15,.02);
  for(const side of [-1,1]){box(station,.22,1.72,.24,stationIvory,side*.78,1.2,-.91,.06);box(station,.13,1.42,.12,stationMetal,side*.78,1.2,-.91,.04);box(station,.28,.16,.28,stationMetal,side*.78,2.02,-.91,.05)}
  box(station,1.86,.22,.32,stationMetal,0,2.02,-.91,.06);box(station,1.48,.1,.12,stationGlow,0,2.14,-.91,.03);
  const chargerArm=new THREE.Group();chargerArm.position.set(0,2,-.91);station.add(chargerArm);box(chargerArm,.22,.5,.22,stationIvory,0,-.3,.1,.05);box(chargerArm,.34,.18,.34,stationMetal,0,-.55,.18,.06);cyl(chargerArm,.11,.13,.26,stationGlow,0,-.68,.22,24);
  box(station,.58,.32,.12,stationMetal,0,.72,-.68,.04);box(station,.42,.16,.06,stationGlow,0,.73,-.6,.025);
  const chargeCanvas=document.createElement('canvas');chargeCanvas.width=512;chargeCanvas.height=256;const chargeCtx=chargeCanvas.getContext('2d');
  const chargeTexture=new THREE.CanvasTexture(chargeCanvas);chargeTexture.colorSpace=THREE.SRGBColorSpace;const chargeDisplay=new THREE.Mesh(new THREE.PlaneGeometry(.58,.3),new THREE.MeshBasicMaterial({map:chargeTexture}));chargeDisplay.position.set(0,1.03,-.52);station.add(chargeDisplay);
  const chargeLight=new THREE.PointLight(0x55eaff,2.4,4);chargeLight.position.set(0,1.5,-.35);station.add(chargeLight);
  // Physical rear charging port and a flexible power umbilical that bridges the dock to the robot.
  const robotChargePort=new THREE.Group();robotChargePort.position.set(0,1.68,-.67);group.add(robotChargePort);
  const portHousing=new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.09,32),black);portHousing.rotation.x=Math.PI/2;robotChargePort.add(portHousing);
  const portRing=new THREE.Mesh(new THREE.TorusGeometry(.105,.025,12,32),stationGlow);portRing.rotation.y=Math.PI;portRing.position.z=-.055;robotChargePort.add(portRing);
  const portCore=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.12,24),stationMetal);portCore.rotation.x=Math.PI/2;portCore.position.z=-.09;robotChargePort.add(portCore);
  const dockingJaws=[];
  for(const side of [-1,1]){
    const jaw=new THREE.Group();jaw.position.set(side*.72,.43,.32);station.add(jaw);
    box(jaw,.32,.12,.48,stationMetal,0,0,0,.035);
    const movingJaw=box(jaw,.12,.22,.34,stationIvory,side*-.12,.15,0,.035);
    box(jaw,.055,.1,.2,stationGlow,side*-.12,.16,.02,.02);
    dockingJaws.push({jaw,movingJaw,side});
  }
  const cableCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(),new THREE.Vector3(0,-.2,0)]);
  const powerCable=new THREE.Mesh(new THREE.TubeGeometry(cableCurve,48,.065,12,false),black);scene.add(powerCable);
  const cableGlow=new THREE.Mesh(new THREE.TubeGeometry(cableCurve,48,.018,8,false),stationGlow);scene.add(cableGlow);
  powerCable.visible=false;cableGlow.visible=false;
  let cableRefresh=0;
  const updatePowerCable=(dt)=>{
   cableRefresh+=dt;
   powerCable.visible=dockState.active;cableGlow.visible=dockState.active;
   if(!dockState.active||cableRefresh<.08)return;
   cableRefresh=0;
   const start=new THREE.Vector3(station.position.x,1.72,station.position.z-.91);
   const end=robotChargePort.getWorldPosition(new THREE.Vector3());
   const mid=new THREE.Vector3().lerpVectors(start,end,.5);
   const curve=new THREE.CatmullRomCurve3([start,new THREE.Vector3(start.x-.18,start.y,start.z+.24),new THREE.Vector3(mid.x,Math.min(start.y,end.y)-.18,mid.z),new THREE.Vector3(end.x+.08,end.y+.12,end.z-.2),end]);
   powerCable.geometry.dispose();powerCable.geometry=new THREE.TubeGeometry(curve,48,.065,12,false);
   cableGlow.geometry.dispose();cableGlow.geometry=new THREE.TubeGeometry(curve,48,.018,8,false);
  };
  for(let i=0;i<5;i++)box(station,.18,.035,.1,stationGlow,-.4+i*.2,.43,.78,.015);
  const dockState=chargeStateRef.current;
  const renderChargeDisplay=(pct,active)=>{chargeCtx.fillStyle='#041722';chargeCtx.fillRect(0,0,512,256);chargeCtx.strokeStyle='#286274';chargeCtx.strokeRect(8,8,496,240);chargeCtx.fillStyle='#64eaff';chargeCtx.font='bold 32px monospace';chargeCtx.fillText(active?'CHARGING':'POWER DOCK',28,56);chargeCtx.fillStyle='#d7f7ff';chargeCtx.font='bold 52px monospace';chargeCtx.fillText(Math.round(pct*100)+'%',28,132);chargeCtx.strokeStyle='#1d5362';chargeCtx.lineWidth=22;chargeCtx.strokeRect(28,166,450,32);chargeCtx.strokeStyle=active?'#64eaff':'#70ff9c';chargeCtx.lineWidth=18;chargeCtx.strokeRect(39,177,428*Math.max(.02,pct),10);chargeCtx.fillStyle='#83aab8';chargeCtx.font='18px monospace';chargeCtx.fillText(active?'DOCKED / POWER LINK':'DRIVE INTO DOCK TO CHARGE',28,226);chargeTexture.needsUpdate=true};
  renderChargeDisplay(dockState.battery,false);

  // Realistic maintenance bay: service platform, inspection gantry, articulated tool arm and diagnostic monitor
  const maintenanceBay=new THREE.Group();maintenanceBay.position.set(3.35,0,-1.9);scene.add(maintenanceBay);
  const serviceMetal=new THREE.MeshStandardMaterial({color:'#37434c',metalness:.86,roughness:.26}),serviceIvory=new THREE.MeshStandardMaterial({color:'#c9c5b8',metalness:.52,roughness:.34}),serviceGlow=new THREE.MeshStandardMaterial({color:'#a5ff75',emissive:'#56c92a',emissiveIntensity:1.4,metalness:.25,roughness:.2}),serviceDark=new THREE.MeshStandardMaterial({color:'#111820',metalness:.55,roughness:.3});
  box(maintenanceBay,2.2,.2,2.45,serviceMetal,0,.11,0,.08);box(maintenanceBay,1.94,.12,2.18,serviceDark,0,.27,0,.05);box(maintenanceBay,1.58,.08,1.7,serviceIvory,0,.36,.02,.04);
  for(const side of [-1,1]){box(maintenanceBay,.16,2.15,.18,serviceMetal,side*.86,1.25,-.82,.04);box(maintenanceBay,.08,1.75,.1,serviceGlow,side*.86,1.25,-.82,.02);box(maintenanceBay,.3,.2,.3,serviceMetal,side*.86,2.32,-.82,.04)}
  box(maintenanceBay,1.95,.2,.28,serviceMetal,0,2.32,-.82,.05);box(maintenanceBay,1.52,.08,.1,serviceGlow,0,2.43,-.82,.02);
  const scanHead=new THREE.Group();scanHead.position.set(0,2.3,-.72);maintenanceBay.add(scanHead);box(scanHead,.48,.18,.42,serviceMetal,0,0,0,.04);box(scanHead,.32,.08,.26,serviceIvory,0,-.13,.08,.025);box(scanHead,.2,.04,.08,serviceGlow,0,-.19,.19,.015);
  const serviceArm=new THREE.Group();serviceArm.position.set(-1.05,1.62,-.48);maintenanceBay.add(serviceArm);cyl(serviceArm,.18,.2,.22,serviceMetal,0,0,0,24);const armLink=box(serviceArm,.16,.62,.16,serviceIvory,0,-.34,0,.04);armLink.rotation.z=-.34;const armJoint=sphere(serviceArm,.14,serviceMetal,-.2,-.65,0);const toolLink=box(serviceArm,.13,.48,.13,serviceIvory,-.27,-.89,0,.035);toolLink.rotation.z=.5;const toolTip=sphere(serviceArm,.075,serviceGlow,-.4,-1.12,.02);
  const diagCanvas=document.createElement('canvas');diagCanvas.width=512;diagCanvas.height=320;const diagCtx=diagCanvas.getContext('2d');const diagTexture=new THREE.CanvasTexture(diagCanvas);diagTexture.colorSpace=THREE.SRGBColorSpace;const diagScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.66),new THREE.MeshBasicMaterial({map:diagTexture}));diagScreen.position.set(1.08,1.42,-.58);diagScreen.rotation.y=-.18;maintenanceBay.add(diagScreen);
  const scanBeamMat=new THREE.MeshBasicMaterial({color:0x74ffb0,transparent:true,opacity:.24,side:THREE.DoubleSide});const scanBeam=new THREE.Mesh(new THREE.PlaneGeometry(1.45,.025),scanBeamMat);scanBeam.position.set(0,1.15,.15);scanBeam.rotation.y=Math.PI/2;maintenanceBay.add(scanBeam);scanBeam.visible=false;
  const renderDiagnostics=(progress,active)=>{diagCtx.fillStyle='#07131b';diagCtx.fillRect(0,0,512,320);diagCtx.strokeStyle='#2b5260';diagCtx.strokeRect(8,8,496,304);diagCtx.fillStyle='#9eff77';diagCtx.font='bold 26px monospace';diagCtx.fillText(active?'ROBOT DIAGNOSTICS':'SERVICE SYSTEM',24,42);diagCtx.fillStyle='#b7d1dc';diagCtx.font='18px monospace';diagCtx.fillText(active?'SCANNING MODULES':'STANDBY / READY',24,78);const rows=['ACTUATORS','POWER CELLS','OPTICAL SENSORS','MOTION CONTROL'];rows.forEach((label,i)=>{const y=118+i*42;diagCtx.fillStyle='#79909d';diagCtx.fillText(label,24,y);diagCtx.fillStyle='#18313b';diagCtx.fillRect(220,y-16,260,14);diagCtx.fillStyle='#78eaff';diagCtx.fillRect(220,y-16,260*(active?Math.min(1,Math.max(0,(progress*4-i)/.8)):0),14);diagCtx.fillStyle='#a6ff78';diagCtx.font='16px monospace';diagCtx.fillText(active&&progress>(i+1)*.22?'PASS':'WAIT',432,y);diagCtx.font='18px monospace'});diagCtx.fillStyle='#4d7887';diagCtx.fillRect(24,286,464,4);diagCtx.fillStyle='#9eff77';diagCtx.fillRect(24,286,464*Math.max(0,Math.min(1,progress)),4);diagTexture.needsUpdate=true};
  renderDiagnostics(0,false);

  // Scale and initial placement
  group.scale.setScalar(1.05);group.position.set(0,0,0);
  const resize=()=>{if(!host.clientWidth||!host.clientHeight)return;camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.clientWidth,host.clientHeight)};
  const observer=new ResizeObserver(resize);observer.observe(host);
  const clock=new THREE.Clock();let frame=0,chargeUiTick=0;
  const animate=()=>{frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);const d=drive.current;const active=!maintenanceRef.current.active&&!dockState.active&&(Math.hypot(d.x,d.y)>.06||keys.current.w||keys.current.a||keys.current.s||keys.current.d||keys.current.right||keys.current.left||keys.current.up||keys.current.down);const x=d.x+(keys.current.d?1:0)-(keys.current.a?1:0)+(keys.current.right?1:0)-(keys.current.left?1:0);const z=-d.y+(keys.current.w?1:0)-(keys.current.s?1:0)+(keys.current.up?1:0)-(keys.current.down?1:0);const len=Math.hypot(x,z);const nx=len?x/Math.max(1,len):0,nz=len?z/Math.max(1,len):0;
   if(active){group.position.x+=nx*dt*2.1*speedRef.current;group.position.z+=nz*dt*2.1*speedRef.current;const targetYaw=Math.atan2(nx,nz);const yawDelta=Math.atan2(Math.sin(targetYaw-group.rotation.y),Math.cos(targetYaw-group.rotation.y));group.rotation.y+=yawDelta*(1-Math.exp(-6*dt));walk.current+=dt*8*speedRef.current;}
   const dockDistance=Math.hypot(group.position.x-station.position.x,group.position.z-(station.position.z+.12));
   const wantsMove=Math.hypot(d.x,d.y)>.1||keys.current.w||keys.current.a||keys.current.s||keys.current.d||keys.current.up||keys.current.down||keys.current.left||keys.current.right;
   if(dockState.active&&wantsMove){dockState.active=false;setCharging(false)}
   if(!dockState.active&&dockDistance<1.08&&!wantsMove){dockState.active=true;setCharging(true)}
   const service=maintenanceRef.current;let serviceWalking=false;
   if(service.active){
    dockState.active=false;const targetX=maintenanceBay.position.x,targetZ=maintenanceBay.position.z+.18;const dx=targetX-group.position.x,dz=targetZ-group.position.z,dist=Math.hypot(dx,dz);
    if(dist>.12){serviceWalking=true;group.position.x+=dx/Math.max(dist,1)*dt*1.35*speedRef.current;group.position.z+=dz/Math.max(dist,1)*dt*1.35*speedRef.current;group.rotation.y=THREE.MathUtils.damp(group.rotation.y,Math.atan2(dx,dz),4,dt);walk.current+=dt*7.2}
    else{group.rotation.y=THREE.MathUtils.damp(group.rotation.y,Math.PI,5,dt);service.elapsed+=dt;scanBeam.visible=true;scanBeam.position.y=1.15+Math.sin(service.elapsed*1.25)*.62;scanHead.rotation.x=Math.sin(service.elapsed*1.5)*.04;serviceArm.rotation.y=Math.sin(service.elapsed*1.2)*.2;serviceArm.rotation.z=-.18+Math.sin(service.elapsed*1.8)*.12;renderDiagnostics(Math.min(1,service.elapsed/12),true);if(service.elapsed>=12){service.active=false;service.elapsed=0;setMaintenance(false);setDiagnostic(100);scanBeam.visible=false;renderDiagnostics(1,false)}}
   }else{scanBeam.visible=false;serviceArm.rotation.z=THREE.MathUtils.damp(serviceArm.rotation.z,0,3,dt);scanHead.rotation.x=THREE.MathUtils.damp(scanHead.rotation.x,0,3,dt);renderDiagnostics(0,false)}
   // Keep the robot inside the studio's drivable footprint; service and charging pads remain reachable.
   group.position.x=THREE.MathUtils.clamp(group.position.x,-5.8,5.8);group.position.z=THREE.MathUtils.clamp(group.position.z,-5.8,5.8);
   if(!active&&!service.active){head.rotation.y=Math.sin(clock.elapsedTime*.55)*.12;head.rotation.x=Math.sin(clock.elapsedTime*.8)*.035;torso.rotation.y=Math.sin(clock.elapsedTime*.4)*.025}else{head.rotation.y=THREE.MathUtils.damp(head.rotation.y,0,4,dt);head.rotation.x=THREE.MathUtils.damp(head.rotation.x,0,4,dt)}
   if(dockState.active){group.position.x=THREE.MathUtils.damp(group.position.x,station.position.x,2.8,dt);group.position.z=THREE.MathUtils.damp(group.position.z,station.position.z+.12,2.8,dt);group.position.y=THREE.MathUtils.damp(group.position.y,.36,5,dt);group.rotation.y=THREE.MathUtils.damp(group.rotation.y,0,2.8,dt);dockState.battery=Math.min(1,dockState.battery+dt*.035);chargeLight.intensity=2.4+Math.sin(clock.elapsedTime*5)*.6;chargerArm.rotation.x=Math.sin(clock.elapsedTime*2)*.035;portRing.material.emissiveIntensity=1.8+Math.sin(clock.elapsedTime*6)*.9;cableGlow.material.emissiveIntensity=1.6+Math.sin(clock.elapsedTime*4)*.65;dockingJaws.forEach(({movingJaw,side})=>{movingJaw.position.x=THREE.MathUtils.damp(movingJaw.position.x,side*-.12,7,dt)});renderChargeDisplay(dockState.battery,true)}else{group.position.y=THREE.MathUtils.damp(group.position.y,0,8,dt);chargeLight.intensity=1.2;portRing.material.emissiveIntensity=.35;cableGlow.material.emissiveIntensity=.25;dockingJaws.forEach(({movingJaw,side})=>{movingJaw.position.x=THREE.MathUtils.damp(movingJaw.position.x,side*.18,5,dt)});renderChargeDisplay(dockState.battery,false)}
   updatePowerCable(dt);
   chargeUiTick+=dt;if(chargeUiTick>.4){chargeUiTick=0;setBattery(Math.round(dockState.battery*100));if(chargeStatusRef.current)chargeStatusRef.current.classList.toggle('charging',dockState.active)}
   const walking=active||serviceWalking;const t=walk.current;legs.forEach(({hip,knee,side,pod,treadBlocks,treadWheels})=>{hip.rotation.x=walking?Math.sin(t+ (side<0?Math.PI:0))*.55:THREE.MathUtils.damp(hip.rotation.x,dockState.active?-.18:0,8,dt);knee.rotation.x=walking?Math.max(0,Math.sin(t+(side<0?Math.PI:0)))*.75:THREE.MathUtils.damp(knee.rotation.x,dockState.active?.28:0,8,dt);treadWheels.forEach(wheel=>{wheel.rotation.x=walking?t*.72:THREE.MathUtils.damp(wheel.rotation.x,0,5,dt)});treadBlocks.forEach(({mesh,side:trackSide,angle})=>{const a=angle+(walking?t*.72:0);mesh.position.set(trackSide*.305,Math.sin(a)*.205,Math.cos(a)*.29);mesh.rotation.x=a})});
   arms.forEach(({pivot,elbow,side})=>{pivot.rotation.x=walking?Math.sin(t+(side>0?Math.PI:0))*.38:THREE.MathUtils.damp(pivot.rotation.x,0,8,dt);pivot.rotation.z=THREE.MathUtils.damp(pivot.rotation.z,service.active&&!serviceWalking?side*-.12:0,5,dt);elbow.rotation.x=walking?-.25:THREE.MathUtils.damp(elbow.rotation.x,service.active?-.38:0,5,dt)});
   torso.rotation.x=walking?.075:THREE.MathUtils.damp(torso.rotation.x,0,7,dt);torso.rotation.z=walking?Math.sin(t*2)*.035:THREE.MathUtils.damp(torso.rotation.z,0,8,dt);legs.forEach(({pod,side})=>{pod.rotation.z=walking?Math.sin(t*2+(side<0?Math.PI:0))*.025:THREE.MathUtils.damp(pod.rotation.z,0,7,dt)});group.position.y=walking?Math.abs(Math.sin(t*2))*.035:THREE.MathUtils.damp(group.position.y,dockState.active?.36:0,8,dt);
   const cameraFrontX=group.position.x+Math.sin(group.rotation.y)*5.4,cameraFrontZ=group.position.z+Math.cos(group.rotation.y)*7.2;camera.position.x=THREE.MathUtils.damp(camera.position.x,cameraFrontX,2.4,dt);camera.position.z=THREE.MathUtils.damp(camera.position.z,cameraFrontZ,2.4,dt);camera.lookAt(group.position.x,1.22,group.position.z);renderer.render(scene,camera);
  };animate();
  return()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.dispose();host.removeChild(renderer.domElement);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})};
 },[]);
 useEffect(()=>{speedRef.current=speed},[speed]);
 useEffect(()=>{const down=e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){keys.current[k.replace('arrow','')]=true;keys.current[k]=true;e.preventDefault()}};const up=e=>{const k=e.key.toLowerCase();keys.current[k]=false;keys.current[k.replace('arrow','')]=false};window.addEventListener('keydown',down);window.addEventListener('keyup',up);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}},[]);
 const reset=()=>{chargeStateRef.current.active=false;maintenanceRef.current.active=false;maintenanceRef.current.elapsed=0;setMaintenance(false);setDiagnostic(0);setCharging(false);drive.current={x:0,y:0};setJoystick({x:0,y:0});setMoving(false);if(robot.current){robot.current.position.set(0,0,0);robot.current.rotation.set(0,0,0)}};
 const startJoy=e=>{e.currentTarget.setPointerCapture(e.pointerId);moveJoy(e)};
 const moveJoy=e=>{const rect=e.currentTarget.getBoundingClientRect();const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2),max=rect.width*.34,len=Math.hypot(dx,dy),k=Math.min(1,max/(len||1));const x=dx*k/max,y=dy*k/max;drive.current={x,y};setJoystick({x:x*34,y:y*34});setMoving(Math.hypot(x,y)>.06)};
 const stopJoy=()=>{drive.current={x:0,y:0};setJoystick({x:0,y:0});setMoving(false)};
 return <div className="robot-app">
 <header className="robot-topbar"><a className="robot-back" href="/"><ArrowLeft size={16}/> REMARKABLE</a><span className="robot-top-label"><Move3D size={15}/> ROBOT STUDIO <i>3D CONTROL</i></span><button className="robot-reset" onClick={reset}><RotateCcw size={15}/> Reset</button></header>
 <main className="robot-drive-page"><section className="robot-drive-heading"><div><div className="robot-eyebrow"><span/> REAL-TIME ROBOT SIMULATOR</div><h1>Take <em>control.</em></h1><p>A fully 3D mechanical robot. Drive it around the space using the on-screen joystick, or use WASD / arrow keys.</p></div><label className="robot-speed">SPEED <b>{speed.toFixed(1)}x</b><input type="range" min=".4" max="2.5" step=".1" value={speed} onChange={e=>setSpeed(Number(e.target.value))}/></label></section>
 <section className="robot-game-area"><div className="robot-three-view" ref={mount}><div className="robot-three-loading">INITIALIZING 3D ROBOT…</div><div className="robot-three-status"><span className={moving?'active':''}/> {maintenance?'DIAGNOSTICS · IN PROGRESS':diagnostic===100?'DIAGNOSTICS · PASS':charging?'DOCKED · CHARGING':moving?'ROBOT MOVING':'READY · CHARGING BAY'}</div></div>
 <div className="robot-drive-overlay"><div className="robot-joystick-label"><Gamepad2 size={15}/> VIRTUAL JOYSTICK <small>HOLD + DRAG</small></div><div className="robot-joystick" onPointerDown={startJoy} onPointerMove={e=>{if(e.buttons)moveJoy(e)}} onPointerUp={stopJoy} onPointerCancel={stopJoy} onLostPointerCapture={stopJoy}><div className="robot-joy-ring"/><div className="robot-joy-knob" style={{transform:'translate('+joystick.x+'px,'+joystick.y+'px)'}}/><span className="joy-up">▲</span><span className="joy-down">▼</span><span className="joy-left">◀</span><span className="joy-right">▶</span></div><div className="robot-drive-hint">DRAG TO WALK</div><div className={"robot-charge-status "+(charging?"charging":"")} ref={chargeStatusRef}><span className="charge-status-light"/><b>{charging?"DOCKED · CHARGING":"CHARGING BAY"}</b><small>BATTERY {battery}%</small></div><button className={"robot-maintenance-button "+(maintenance?"active":"")} onClick={()=>{if(maintenanceRef.current.active){maintenanceRef.current.active=false;maintenanceRef.current.elapsed=0;setMaintenance(false)}else{drive.current={x:0,y:0};setJoystick({x:0,y:0});setMoving(false);maintenanceRef.current.active=true;maintenanceRef.current.elapsed=0;chargeStateRef.current.active=false;setCharging(false);setDiagnostic(0);setMaintenance(true)}}}>{maintenance?"CANCEL SERVICE":"RUN DIAGNOSTICS"}<small>{diagnostic===100&&!maintenance?"LAST CHECK: PASS":"AUTO SERVICE · 12 SEC"}</small></button></div>
 <div className="robot-drive-help"><span><b>W A S D</b> / ARROWS <i>Move</i></span><span><b>JOYSTICK</b> <i>Mobile control</i></span><span><b>CHARGING BAY</b> <i>Drive into dock to recharge</i></span></div></section></main>
 <footer className="robot-footer"><span>REMARKABLE / ROBOT STUDIO</span><span>THREE.JS · INTERACTIVE SIMULATION</span></footer></div>
}
createRoot(document.getElementById('robot-root')).render(<RobotStudio/>);
