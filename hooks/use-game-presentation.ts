'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {GamePresentationController,type GameFrame} from '@/lib/game-presentation';
export function useGamePresentation(motion='full'){
 const preference=useRef(motion);preference.current=motion;
 const [frame,setFrame]=useState<GameFrame>({key:0,event:null,dice:null,positions:{},reduced:false,phase:'playing'});
 const controller=useRef<GamePresentationController|null>(null);
 if(!controller.current)controller.current=new GamePresentationController(setFrame,undefined,()=>preference.current==='reduced'||preference.current==='system'&&typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches,()=>preference.current==='fast'?.45:1);
 useEffect(()=>{controller.current!.activate();return()=>controller.current?.dispose();},[]);
 const observe=useCallback((room:Parameters<GamePresentationController['observe']>[0],actionFloor?:number)=>controller.current!.observe(room,actionFloor),[]);
 const beginLocal=useCallback((name:string)=>controller.current!.beginLocal(name),[]);
 const cancelWaiting=useCallback(()=>controller.current!.cancelWaiting(),[]);
 const isBusy=useCallback(()=>controller.current!.isBusy(),[]);
 const skip=useCallback(()=>controller.current!.skipCurrent(),[]);
 const skipAll=useCallback(()=>controller.current!.skipAll(),[]);
 return {frame,presentation:frame.dice,observe,beginLocal,cancelWaiting,isBusy,skip,skipAll};
}
