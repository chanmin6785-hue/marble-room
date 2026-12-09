'use client';
import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import type {Player} from '@/lib/game';
import type {GameFrame} from '@/lib/game-presentation';
import {BOARD} from '@/lib/data';
import {PlayerCharacter,PLAYER_COLORS} from './player-character';
export function BoardPawns({players,frame}:{players:Player[];frame:GameFrame}){
 const layer=useRef<HTMLDivElement>(null);const [points,setPoints]=useState<{x:number;y:number}[]>([]);
 useLayoutEffect(()=>{const board=layer.current?.closest('.board');if(!board)return;const measure=()=>{const b=board.getBoundingClientRect();setPoints(Array.from(board.querySelectorAll<HTMLElement>('[data-tile]')).map(t=>{const r=t.getBoundingClientRect();return{x:(r.left-b.left+r.width/2)/b.width*100,y:(r.top-b.top+r.height/2)/b.height*100};}));};measure();const observer=new ResizeObserver(measure);observer.observe(board);return()=>observer.disconnect();},[]);
 const event=frame.event;
 useLayoutEffect(()=>{if(event?.kind!=='move')return;const el=layer.current?.querySelector<HTMLElement>('[data-player="'+event.playerId+'"]'),scroll=layer.current?.closest('.board-scroll');if(!el||!scroll)return;const r=el.getBoundingClientRect(),s=scroll.getBoundingClientRect(),behavior=frame.reduced?'instant':'smooth';if(r.left<s.left+20||r.right>s.right-20)scroll.scrollBy({left:r.left+r.width/2-s.left-s.width/2,behavior});const top=r.top<75?r.top-90:r.bottom>innerHeight-110?r.bottom-innerHeight+130:0;if(top)window.scrollBy({top,behavior});},[event?.id,frame.positions,frame.reduced]);
 return <div ref={layer} className={'pawn-layer '+(frame.reduced?'motion-reduced':'')} aria-label="플레이어 말">
  {players.filter(p=>!p.out).map(p=>{const pos=frame.positions[p.id]??p.pos,point=points[pos];const peers=players.filter(q=>!q.out&&(frame.positions[q.id]??q.pos)===pos),index=peers.findIndex(q=>q.id===p.id);const offset=peers.length>1?(index-(peers.length-1)/2)*14:0;const moving=event?.kind==='move'&&event.playerId===p.id,arrived=event?.kind==='land'&&event.playerId===p.id;
   return <div key={p.id} data-player={p.id} data-position={pos} className={'board-pawn '+(moving?'pawn-travelling ':'')+(moving&&event.mode!=='walk'?'pawn-flying ':'')+(arrived?'pawn-arrived':'')} style={{left:(point?.x||50)+'%',top:(point?.y||50)+'%','--pawn-offset':offset+'px','--pawn-color':PLAYER_COLORS[p.color]} as CSSProperties} title={p.name+' · '+BOARD[pos].name} aria-label={p.name+' · '+BOARD[pos].name}>
    <span className="pawn-base"/><PlayerCharacter color={p.color} character={p.character}/><span className="pawn-name">{p.name}</span>
   </div>;
  })}
 </div>;
}
