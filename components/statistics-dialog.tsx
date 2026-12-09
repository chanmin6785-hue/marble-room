'use client';
import {useLayoutEffect,useRef} from 'react';
import type {State} from '@/lib/game';
import {GameStatistics} from './game-statistics';
export function StatisticsDialog({open,onClose,room}:{open:boolean;onClose:()=>void;room:Omit<State,'deck'|'effects'>}){const ref=useRef<HTMLDialogElement>(null);useLayoutEffect(()=>{if(open&&!ref.current?.open)ref.current?.showModal();if(!open&&ref.current?.open)ref.current.close();},[open]);return <dialog ref={ref} className="statistics-dialog" aria-labelledby="stats-title" onCancel={e=>{e.preventDefault();onClose();}}><div className="dialog-head"><h2 id="stats-title">여행의 기록 · 게임 통계</h2><button className="close" aria-label="통계 닫기" onClick={onClose}>×</button></div><div className="dialog-body"><GameStatistics room={room}/></div></dialog>;}
