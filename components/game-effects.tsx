'use client';
import type {Player} from '@/lib/game';
import type {GameFrame} from '@/lib/game-presentation';
import {BOARD,KEYS,money} from '@/lib/data';
import {PlayerCharacter} from './player-character';
function KeyIcon(){return <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="36" cy="34" r="21"/><circle cx="36" cy="34" r="8"/><path d="m51 50 33 33m-9-9 10-10m-19 1 10-10"/></svg>;}
function cardDetail(card:number){const c=KEYS.find(k=>k.id===card)!;return c.kind==='gain'?money(c.value!)+'을 받아요':c.kind==='pay'?money(c.value!)+'을 납부해요':c.kind==='move'?BOARD[c.target!].name+'으로 이동해요':c.kind==='back'?'뒤로 '+c.value+'칸 이동해요':c.kind==='escape'?'보관해서 무인도 탈출에 사용해요':c.kind==='pass'?'보관해서 통행료를 한 번 면제받아요':c.kind==='world'?'세계 한 바퀴! 월급과 복지기금을 받아요':c.kind==='island'?'무인도로 이동해요':c.kind==='space'?'우주여행으로 떠나요':c.kind==='travel'?BOARD[c.via!].name+'을 거쳐 '+BOARD[c.target!].name+'으로':c.kind==='birthday'?'친구들에게 축하금을 받아요':c.kind==='talent'?'친구들과 상금을 정해요':c.kind==='half'?'가장 비싼 부동산을 반액에 매각해요':'보유 건물에 따라 세금을 계산해요';}
export function GameEffects({frame,players,onSkip}:{frame:GameFrame;players:Player[];onSkip:()=>void}){
 const e=frame.event;if(!e||e.kind==='roll')return null;const p=players.find(p=>p.id===e.playerId);if(!p)return null;
 const name=p.name,card=e.kind==='key'?KEYS.find(c=>c.id===e.card):null,tile=e.kind==='land'?BOARD[e.tile]:null;
 const status=e.kind==='move'?name+' 님이 '+BOARD[e.to].name+'으로 이동 중':e.kind==='land'?name+' 님, '+tile!.name+' 도착!':e.kind==='key'?name+' 님의 황금열쇠':name+' 님 · '+e.reason;
 return <div className={'game-effects '+(frame.reduced?'motion-reduced':'')}>
  {e.kind!=='move'&&<div key={frame.key} className={'travel-stage effect-'+e.kind} aria-live="polite" aria-atomic="true">
   {tile&&<div className="arrival-card"><span className="effect-eyebrow">{tile.type==='city'?'HELLO, NEW CITY':'A NEW ADVENTURE'}</span><div className="arrival-flag">{tile.flag}</div><div className="city-skyline" aria-hidden="true">{[34,58,42,78,48,64,36].map((h,i)=><i key={i} style={{height:h+'px'}}/>)}</div><h2>{tile.name}<small>도착!</small></h2><p>{name} 님의 새로운 여행지</p><div className="arrival-sparkles" aria-hidden="true">✦ <span>✧</span> ✦</div></div>}
   {e.kind==='money'&&<div className={'money-card '+(e.amount>0?'money-gain':'money-pay')}><span className="effect-eyebrow">{e.amount>0?'A LITTLE MORE TO EXPLORE':'SAFE PAYMENT'}</span><p className="money-reason">{e.reason}</p><div className="money-route"><div><PlayerCharacter color={p.color} character={p.character}/><span>{name}</span></div><div className="flying-money" aria-hidden="true">{Array.from({length:5},(_,i)=><i key={i} style={{'--note-i':i} as React.CSSProperties}>₩</i>)}</div><div>{e.to?<PlayerCharacter color={players.find(q=>q.id===e.to)?.color||0} character={players.find(q=>q.id===e.to)?.character}/>:<span className="bank-icon">▥</span>}<span>{e.to?players.find(q=>q.id===e.to)?.name:e.reason.includes('기금')?'복지기금':'은행'}</span></div></div><strong className="animated-amount">{e.amount>0?'+':'−'}{money(Math.abs(e.amount))}</strong>{e.to&&<small className="recipient-gain">{players.find(q=>q.id===e.to)?.name} 님 +{money(Math.abs(e.amount))}</small>}</div>}
   {card&&<div className={'key-draw '+(frame.phase==='reveal'?'card-revealed':'')}><div className="key-aura"/><div className="golden-deck" aria-hidden="true"/><div className="golden-card"><div className="golden-card-back"><span>GOLDEN KEY</span><KeyIcon/><b>황금열쇠</b><small>어떤 행운이 기다릴까요?</small></div><div className="golden-card-front"><span className="effect-eyebrow">YOUR GOLDEN MOMENT</span><KeyIcon/><h2>{card.name}</h2><p>{cardDetail(card.id)}</p><small>{name} 님이 뽑은 카드</small></div></div></div>}
  </div>}
  <div className="animation-bar"><span className="animation-pulse"/><p role="status">{status}</p><button onClick={onSkip}>연출 건너뛰기</button></div>
 </div>;
}
