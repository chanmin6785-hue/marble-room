'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {DicePresentationController,type DicePresentation} from '@/lib/dice-presentation';
export function useDicePresentation(){
 const [presentation,setPresentation]=useState<DicePresentation|null>(null);
 const controller=useRef<DicePresentationController|null>(null);
 if(!controller.current)controller.current=new DicePresentationController(setPresentation,undefined,()=>typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>()=>controller.current?.dispose(),[]);
 const observe=useCallback((room:Parameters<DicePresentationController['observe']>[0])=>controller.current!.observe(room),[]);
 const beginLocal=useCallback((name:string)=>controller.current!.beginLocal(name),[]);
 const cancelWaiting=useCallback(()=>controller.current!.cancelWaiting(),[]);
 const isBusy=useCallback(()=>controller.current!.isBusy(),[]);
 const skip=useCallback(()=>controller.current!.skip(),[]);
 return {presentation,observe,beginLocal,cancelWaiting,isBusy,skip};
}
