import type {GameEvent} from './game-events.ts';
import {DICE_TIMING,REDUCED_DICE_TIMING,type DicePresentation} from './dice-presentation.ts';

type Room={code:string;events?:GameEvent[];players:{id:string;pos:number;name:string}[]};
type Schedule=(fn:()=>void,ms:number)=>()=>void;
export type GameFrame={key:number;event:GameEvent|null;dice:DicePresentation|null;positions:Record<string,number>;reduced:boolean;phase:'playing'|'reveal'};
const scheduler:Schedule=(fn,ms)=>{const t=setTimeout(fn,ms);return()=>clearTimeout(t);};
const positions=(room:Room)=>Object.fromEntries(room.players.map(p=>[p.id,p.pos]));
export function movementPath(from:number,steps:number){return Array.from({length:Math.abs(steps)},(_,i)=>((from+(i+1)*Math.sign(steps))%40+40)%40);}

export class GamePresentationController{
 private room:Room|null=null;
 private seen=0;
 private queue:GameEvent[]=[];
 private timers:(()=>void)[]=[];
 private serial=0;
 private frame:GameFrame={key:0,event:null,dice:null,positions:{},reduced:false,phase:'playing'};
 private notify:(frame:GameFrame)=>void;
 private schedule:Schedule;
 private reduced:()=>boolean;
 private speed:()=>number;
 constructor(notify:(frame:GameFrame)=>void,schedule:Schedule=scheduler,reduced:()=>boolean=()=>false,speed:()=>number=()=>1){this.notify=notify;this.schedule=schedule;this.reduced=reduced;this.speed=speed;}
 isBusy(){return !!(this.frame.event||this.frame.dice||this.queue.length);}
 private publish(){this.notify({...this.frame,positions:{...this.frame.positions}});}
 private clear(){this.timers.splice(0).forEach(fn=>fn());}
 private later(fn:()=>void,ms:number){this.timers.push(this.schedule(fn,ms));}
 observe(room:Room,actionFloor?:number){
  const events=room.events||[];
  if(this.room?.code!==room.code){this.clear();this.queue=[];this.room=room;this.seen=actionFloor??(events.at(-1)?.id||0);this.frame={key:++this.serial,event:null,dice:null,positions:positions(room),reduced:this.reduced(),phase:'playing'};if(actionFloor===undefined){this.publish();return;}for(const e of [...events].reverse())if(e.id>actionFloor&&e.kind==='move')this.frame.positions[e.playerId]=e.from;this.publish();}
  this.room=room;
  // After a long disconnect, snap to the authoritative board instead of replaying an incomplete journal.
  if(events.length&&this.seen<events[0].id-1){if(actionFloor!==undefined){this.clear();this.queue=[];this.seen=Math.max(actionFloor,events[0].id-1);this.frame={...this.frame,event:null,dice:null};}else{this.seen=events.at(-1)!.id;this.skipAll();return;}}
  const fresh=events.filter(e=>e.id>this.seen);
  if(fresh.length){this.seen=fresh.at(-1)!.id;this.queue.push(...fresh.map(e=>structuredClone(e)));}
  for(const p of room.players)if(!(p.id in this.frame.positions))this.frame.positions[p.id]=p.pos;
  if(!this.frame.event&&(!this.frame.dice||this.frame.dice.phase==='waiting')){
   if(this.queue.length)this.next();
   else if(!this.frame.dice){this.frame.positions=positions(room);this.publish();}
  }
 }
 beginLocal(name:string){
  if(this.isBusy())return false;
  const reduced=this.reduced();this.frame={...this.frame,key:++this.serial,reduced,dice:{key:this.serial,event:null,name,phase:'waiting',timing:reduced?REDUCED_DICE_TIMING:DICE_TIMING,reduced}};this.publish();return true;
 }
 cancelWaiting(){if(this.frame.dice?.phase==='waiting'){this.frame.dice=null;this.publish();}}
 private next(){
  this.clear();const event=this.queue.shift()||null,reduced=this.reduced(),factor=reduced?1:Math.max(.25,Math.min(2,this.speed()));
  this.frame={...this.frame,key:++this.serial,event,dice:null,reduced,phase:'playing'};
  if(!event){if(this.room)this.frame.positions=positions(this.room);this.publish();return;}
  if(event.kind==='roll'){
   const timing=reduced?REDUCED_DICE_TIMING:{first:DICE_TIMING.first*factor,second:DICE_TIMING.second*factor,finish:DICE_TIMING.finish*factor};
   this.frame.dice={key:this.serial,event:{id:event.id,playerId:event.playerId,dice:event.dice},name:this.room?.players.find(p=>p.id===event.playerId)?.name||'플레이어',phase:'rolling',timing,reduced};
   this.publish();
   for(const [phase,at] of [['first',timing.first],['revealed',timing.second]] as const)this.later(()=>{if(this.frame.dice){this.frame.dice={...this.frame.dice,phase};this.publish();}},at);
   this.later(()=>this.next(),timing.finish);return;
  }
  if(event.kind==='move'){
   const path=movementPath(event.from,event.steps);
   this.frame.positions[event.playerId]=event.from;this.publish();
   if(reduced||event.mode!=='walk'||!path.length){this.later(()=>{this.frame.positions[event.playerId]=event.to;this.publish();},reduced?0:180*factor);this.later(()=>this.next(),reduced?100:850*factor);}
   else{const step=Math.min(165,2800/path.length)*factor;path.forEach((pos,i)=>this.later(()=>{this.frame.positions[event.playerId]=pos;this.publish();},(i+1)*step));this.later(()=>this.next(),path.length*step+170*factor);}
   return;
  }
  this.publish();
  if(event.kind==='key')this.later(()=>{this.frame.phase='reveal';this.publish();},reduced?0:520*factor);
  this.later(()=>this.next(),reduced?300:(event.kind==='key'?2200:event.kind==='money'?1200:1000)*factor);
 }
 // Skipping dice continues to the movement. The global skip goes straight to the latest state.
 skipCurrent(){if(this.frame.dice?.phase==='waiting'){this.cancelWaiting();return;}this.next();}
 skipAll(){this.clear();this.queue=[];this.frame={...this.frame,key:++this.serial,event:null,dice:null,positions:this.room?positions(this.room):{},phase:'playing'};this.publish();}
 activate(){this.publish();}
 dispose(){this.clear();this.queue=[];this.frame={...this.frame,event:null,dice:null,positions:this.room?positions(this.room):{}};}
}
