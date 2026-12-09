'use client';
import {useLayoutEffect,useRef} from 'react';
import {BOARD,money} from '@/lib/data';
import {toll,canManageBuildings,type State} from '@/lib/game';
import {EstateBuildings} from './estate-buildings';
export type BuildSelection={tile:number;building:'villa'|'building'|'hotel'};
export function ConstructionPreview({selection,room,playerId,onClose,onConfirm,disabled}:{selection:BuildSelection|null;room:Omit<State,'deck'|'effects'>;playerId:string;onClose:()=>void;onConfirm:(selection:BuildSelection)=>void;disabled:boolean}){
 const ref=useRef<HTMLDialogElement>(null);useLayoutEffect(()=>{if(selection&&!ref.current?.open)ref.current?.showModal();if(!selection&&ref.current?.open)ref.current.close();},[selection]);
 const e=selection&&room.estates[selection.tile],p=room.players.find(p=>p.id===playerId);if(!selection||!e||!p)return <dialog ref={ref}/>;
 const index=['villa','building','hotel'].indexOf(selection.building),tile=BOARD[selection.tile],price=tile.cost[index],next={...e,[selection.building]:e[selection.building]+1};
 const projected={...room,estates:{...room.estates,[selection.tile]:next}};
 const stock=[30,18,21][index]-Object.values(room.estates).reduce((n,e)=>n+e[selection.building],0);
 const valid=e.owner===playerId&&canManageBuildings(room,playerId)&&stock>0&&p.cash>=price&&e[selection.building]<(selection.building==='villa'?2:1);
 return <dialog ref={ref} className="preview-dialog" aria-labelledby="build-preview-title" onCancel={ev=>{ev.preventDefault();onClose();}}><div className="dialog-head"><h2 id="build-preview-title">{tile.name} · {['별장','빌딩','호텔'][index]} 건설 미리보기</h2><button className="close" aria-label="미리보기 닫기" onClick={onClose}>×</button></div><div className="dialog-body"><EstateBuildings estate={next} large/><dl className="preview-values"><div><dt>건설비</dt><dd>{money(price)}</dd></div><div><dt>건설 후 현금</dt><dd>{money(p.cash-price)}</dd></div><div><dt>현재 통행료</dt><dd>{money(toll(room,selection.tile))}</dd></div><div><dt>건설 후 통행료</dt><dd>{money(toll(projected,selection.tile))}</dd></div><div><dt>은행 재고</dt><dd>{stock}개</dd></div></dl>{!valid&&<p role="status">현재 건설 조건·현금·재고를 확인해 주세요.</p>}<button className="button primary" disabled={disabled||!valid} onClick={()=>onConfirm(selection)}>건설 확정 · {money(price)}</button><button className="button secondary" onClick={onClose}>돌아가기</button></div></dialog>;
}
