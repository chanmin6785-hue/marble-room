export type DiceRollEvent={id:number;playerId:string;dice:number[]};
export type DicePhase='waiting'|'rolling'|'first'|'revealed';
export type DiceTiming={first:number;second:number;finish:number};
export const DICE_TIMING:DiceTiming={first:1400,second:2150,finish:2850};
export const REDUCED_DICE_TIMING:DiceTiming={first:80,second:160,finish:650};
export type DicePresentation={key:number;event:DiceRollEvent|null;name:string;phase:DicePhase;timing:DiceTiming;reduced:boolean};
type Observation={code:string;lastRoll?:DiceRollEvent;players:{id:string;name:string}[]};
type Schedule=(callback:()=>void,delay:number)=>()=>void;
const schedule:Schedule=(callback,delay)=>{const timer=setTimeout(callback,delay);return()=>clearTimeout(timer);};

// Presentation never computes a game result. Every final face comes from the server.
export class DicePresentationController {
 private room:string|null=null;
 private seen:number|undefined;
 private current:DicePresentation|null=null;
 private queue:{event:DiceRollEvent;name:string}[]=[];
 private cancellations:(()=>void)[]=[];
 private serial=0;
 private notify:(value:DicePresentation|null)=>void;
 private schedule:Schedule;
 private reduced:()=>boolean;
 constructor(notify:(value:DicePresentation|null)=>void,scheduler:Schedule=schedule,reduced:()=>boolean=()=>false){this.notify=notify;this.schedule=scheduler;this.reduced=reduced;}
 isBusy(){return this.current!==null;}
 private clearTimers(){this.cancellations.splice(0).forEach(cancel=>cancel());}
 beginLocal(name:string){if(this.isBusy())return false;this.current={key:++this.serial,event:null,name,phase:'waiting',timing:DICE_TIMING,reduced:this.reduced()};this.notify(this.current);return true;}
 cancelWaiting(){if(this.current?.phase==='waiting')this.skip();}
 observe(room:Observation){
  if(room.code!==this.room){this.skip();this.room=room.code;this.seen=room.lastRoll?.id;return;}
  const event=room.lastRoll;
  if(!event||event.id===this.seen)return;
  if(!Number.isSafeInteger(event.id)||event.dice.length!==2||event.dice.some(n=>!Number.isInteger(n)||n<1||n>6)){this.cancelWaiting();return;}
  this.seen=event.id;
  const name=room.players.find(p=>p.id===event.playerId)?.name||'플레이어';
  const next={event:{...event,dice:[...event.dice]},name};
  if(this.current&&this.current.phase!=='waiting')this.queue.push(next);
  else this.play(next);
 }
 private play(next:{event:DiceRollEvent;name:string}){
  this.clearTimers();const reduced=this.reduced();const timing=reduced?REDUCED_DICE_TIMING:DICE_TIMING;
  this.current={key:++this.serial,...next,phase:'rolling',timing,reduced};this.notify(this.current);
  const phase=(phase:DicePhase)=>{if(this.current){this.current={...this.current,phase};this.notify(this.current);}};
  this.cancellations.push(this.schedule(()=>phase('first'),timing.first),this.schedule(()=>phase('revealed'),timing.second),this.schedule(()=>{const next=this.queue.shift();if(next)this.play(next);else{this.clearTimers();this.current=null;this.notify(null);}},timing.finish));
 }
 skip(){this.clearTimers();this.queue=[];this.current=null;this.notify(null);}
 dispose(){this.clearTimers();this.queue=[];this.current=null;}
}
