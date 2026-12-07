'use client';
import {useLayoutEffect,useRef,type CSSProperties} from 'react';
import type {DicePresentation} from '@/lib/dice-presentation';
const pips=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
const orientations=['','rotateX(0deg) rotateY(0deg)','rotateY(-90deg)','rotateX(-90deg)','rotateX(90deg)','rotateY(90deg)','rotateY(-180deg)'];
function Die({value,index,stopped,waiting,duration}:{value:number;index:number;stopped:boolean;waiting:boolean;duration:number}){
 return <div className={'cinematic-die die-'+index+(stopped?' is-stopped':' is-spinning')+(waiting?' is-waiting':'')} style={{'--stop-after':duration+'ms'} as CSSProperties} aria-hidden="true">
  <div className="die-shadow"/><div className="die-hop"><div className="die-motion"><div className="die-cube" style={{transform:orientations[value]}}>
   {[1,2,3,4,5,6].map(face=><div key={face} className={'die-face die-face-'+face}>{pips[face].map(position=><i key={position} className="die-pip" style={{gridArea:Math.ceil(position/3)+' / '+((position-1)%3+1)}}/>)}</div>)}
  </div></div></div><div className="die-caption">{stopped?value:'?'}</div>
 </div>;
}
export function DiceRollOverlay({presentation,onSkip}:{presentation:DicePresentation|null;onSkip:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useLayoutEffect(()=>{const el=dialog.current;if(!el)return;if(presentation&&!el.open)el.showModal();else if(!presentation&&el.open)el.close();},[presentation]);
 const phase=presentation?.phase,waiting=phase==='waiting',revealed=phase==='revealed';
 const values=presentation?.event?.dice||[1,6],sum=values[0]+values[1],double=values[0]===values[1];
 return <dialog ref={dialog} className={'dice-roll-modal '+(revealed?'is-revealed ':'')+(presentation?.reduced?'reduced-roll':'')} aria-labelledby="dice-roll-title" aria-describedby="dice-roll-description" onCancel={e=>{e.preventDefault();onSkip();}}>
  {presentation&&<div className="dice-cinematic" key={presentation.key}>
   <p className="dice-eyebrow">A LITTLE DICE. A BIG MOMENT.</p><h2 id="dice-roll-title">{presentation.name} 님의 주사위</h2>
   <p id="dice-roll-description" className="dice-suspense">{revealed?(double?'같은 눈! 한 번 더 기회가 찾아왔어요.':'주사위가 멈췄습니다.'):(phase==='first'?'마지막 하나는, 과연…':'어떤 도시가 기다리고 있을까요?')}</p>
   <div className="dice-arena"><div className="dice-table-ring"/>{[0,1].map(i=><Die key={i} value={values[i]} index={i} waiting={waiting} stopped={i===0?(phase==='first'||revealed):revealed} duration={i===0?presentation.timing.first:presentation.timing.second}/>)}</div>
   <div className="dice-outcome" role="status" aria-live="polite" aria-atomic="true">{revealed?<><span className="dice-addition">{values[0]} + {values[1]}</span><strong>{sum}<small>칸</small></strong>{double&&<span className="dice-double">DOUBLE!</span>}</>:<span className="dice-dots" aria-label="주사위를 굴리는 중"><i/><i/><i/></span>}</div>
   <button className="dice-skip" onClick={onSkip}>{waiting?'연출 건너뛰기':'결과 바로 보기'}<kbd>Esc</kbd></button>
  </div>}
 </dialog>;
}
