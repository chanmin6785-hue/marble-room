export type GameEvent = {id:number;playerId:string} & (
 | {kind:'roll';dice:number[]}
 | {kind:'move';from:number;to:number;steps:number;mode:'walk'|'flight'|'teleport'}
 | {kind:'land';tile:number}
 | {kind:'money';amount:number;reason:string;to?:string;tile?:number}
 | {kind:'key';card:number}
);
export type EventInput = GameEvent extends infer E ? E extends GameEvent ? Omit<E,'id'> : never : never;

// A bounded public journal contains only events that have already happened.
// It never contains the shuffled deck or an unresolved effect.
export function recordEvent(s:{eventSeq?:number;events?:GameEvent[]},event:EventInput){
 s.eventSeq=(s.eventSeq||0)+1;
 (s.events??=[]).push({...event,id:s.eventSeq} as GameEvent);
 if(s.events.length>96)s.events.splice(0,s.events.length-96);
}
