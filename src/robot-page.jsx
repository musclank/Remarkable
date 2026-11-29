import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowLeft,RotateCcw,Play,Pause,Move3D,SlidersHorizontal} from 'lucide-react';
import './robot-studio.css';

function RobotStudio(){
  const [joints,setJoints]=useState({head:0,leftArm:-18,rightArm:18,leftLeg:0,rightLeg:0,torso:0});
  const [rotation,setRotation]=useState({x:-8,y:-24});
  const [walking,setWalking]=useState(false);
  const [drag,setDrag]=useState(null);
  const update=(key,value)=>setJoints(prev=>({...prev,[key]:Number(value)}));
  const reset=()=>{setJoints({head:0,leftArm:-18,rightArm:18,leftLeg:0,rightLeg:0,torso:0});setRotation({x:-8,y:-24});setWalking(false)};
  const pointerDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);setDrag({x:e.clientX,y:e.clientY,rx:rotation.x,ry:rotation.y})};
  const pointerMove=e=>{if(!drag)return;setRotation({x:Math.max(-35,Math.min(35,drag.rx+(e.clientY-drag.y)*.55)),y:drag.ry+(e.clientX-drag.x)*.65})};
  const sliders=[['Head turn','head',-55,55],['Left arm','leftArm',-100,100],['Right arm','rightArm',-100,100],['Left leg','leftLeg',-55,55],['Right leg','rightLeg',-55,55],['Torso twist','torso',-45,45]];
  return <div className="robot-app">
    <header className="robot-topbar"><a className="robot-back" href="/"><ArrowLeft size={16}/> REMARKABLE</a><span className="robot-top-label"><Move3D size={15}/> ROBOT STUDIO <i>EXPERIMENTAL</i></span><button className="robot-reset" onClick={reset}><RotateCcw size={15}/> Reset pose</button></header>
    <main className="robot-layout">
      <section className="robot-intro"><div className="robot-eyebrow"><span/> INTERACTIVE 3D LAB · 001</div><h1>Build a robot.<br/><em>Move every joint.</em></h1><p>Explore a mechanical character in 3D. Drag to orbit the view, then use the joint controls to pose your robot.</p></section>
      <section className="robot-workspace">
        <div className="robot-view-head"><span>MODEL VIEW <b>01 / 01</b></span><span>DRAG TO ROTATE</span></div>
        <div className="robot-stage" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={()=>setDrag(null)} onPointerCancel={()=>setDrag(null)}>
          <div className="robot-stage-grid"/><div className="robot-halo"/><div className="robot-floor"/>
          <div className="robot-orbit orbit-a"/><div className="robot-orbit orbit-b"/>
          <div className={'robot-model '+(walking?'robot-walking':'')} style={{'--rx':rotation.x+'deg','--ry':rotation.y+'deg','--head':joints.head+'deg','--left-arm':joints.leftArm+'deg','--right-arm':joints.rightArm+'deg','--left-leg':joints.leftLeg+'deg','--right-leg':joints.rightLeg+'deg','--torso':joints.torso+'deg'}}>
            <div className="robot-shadow"/>
            <div className="robot-torso"><div className="torso-plate"/><div className="chest-core"/><div className="chest-line"/><span className="chest-bolt bolt-a"/><span className="chest-bolt bolt-b"/><div className="waist"/></div>
            <div className="robot-neck"/>
            <div className="robot-head"><div className="head-shell"><div className="head-ear ear-left"/><div className="head-ear ear-right"/><div className="robot-face"><span className="robot-eye eye-left"/><span className="robot-eye eye-right"/><span className="robot-mouth"/></div><div className="head-topline"/></div></div>
            <div className="robot-arm arm-left"><div className="robot-shoulder"/><div className="robot-upper-arm"><span className="arm-stripe"/></div><div className="robot-elbow"/><div className="robot-forearm"><span className="forearm-light"/></div><div className="robot-hand"><i/><i/><i/></div></div>
            <div className="robot-arm arm-right"><div className="robot-shoulder"/><div className="robot-upper-arm"><span className="arm-stripe"/></div><div className="robot-elbow"/><div className="robot-forearm"><span className="forearm-light"/></div><div className="robot-hand"><i/><i/><i/></div></div>
            <div className="robot-leg leg-left"><div className="robot-hip"/><div className="robot-thigh"><span/></div><div className="robot-knee"/><div className="robot-shin"><span/></div><div className="robot-foot"/></div>
            <div className="robot-leg leg-right"><div className="robot-hip"/><div className="robot-thigh"><span/></div><div className="robot-knee"/><div className="robot-shin"><span/></div><div className="robot-foot"/></div>
          </div>
          <div className="robot-view-caption"><span><i/> MODEL ACTIVE</span><span>Y {Math.round(rotation.y)}° · X {Math.round(rotation.x)}°</span></div>
        </div>
        <div className="robot-action-row"><button className={walking?'robot-action active':'robot-action'} onClick={()=>setWalking(v=>!v)}>{walking?<Pause size={15}/>:<Play size={15}/>} {walking?'Stop walk cycle':'Preview walk cycle'}</button><span>CSS 3D · REAL-TIME JOINTS</span></div>
      </section>
      <aside className="robot-controls"><div className="robot-controls-head"><div><SlidersHorizontal size={16}/><strong>Joint controls</strong></div><span>6 AXES</span></div><p>Adjust each joint to create your own pose.</p>
        {sliders.map(([label,key,min,max])=><label className="robot-slider" key={key}><span>{label}<b>{joints[key]}°</b></span><input type="range" min={min} max={max} value={joints[key]} onChange={e=>update(key,e.target.value)}/><small><i>{min}°</i><i>{max}°</i></small></label>)}
        <button className="robot-reset-full" onClick={reset}><RotateCcw size={15}/> Reset all joints</button>
      </aside>
    </main>
    <footer className="robot-footer"><span>REMARKABLE / ROBOT STUDIO</span><span>Prototype · Made for exploration</span></footer>
  </div>
}
createRoot(document.getElementById('robot-root')).render(<RobotStudio/>);
