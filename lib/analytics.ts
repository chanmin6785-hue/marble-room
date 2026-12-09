import type {State,Action} from './game.ts';
import {asset} from './game.ts';
export type PlayerStats={income:number;expense:number;rentEarned:number;rentPaid:number;visits:number;purchases:number;builds:number};
export type Analytics={serial:number;players:Record<string,PlayerStats>;cities:Record<number,number>;snapshots:{id:number;at:number;values:Record<string,number>}[]};
const empty=():PlayerStats=>({income:0,expense:0,rentEarned:0,rentPaid:0,visits:0,purchases:0,builds:0});
export function updateAnalytics(before:State,s:State,id:string,a:Action,now:number){
 if(s.stage==='lobby')return;
 const stats=s.analytics??={serial:0,players:{},cities:{},snapshots:[]};
 for(const p of s.players)stats.players[p.id]??=empty();
 const events=(s.events||[]).filter(e=>e.id>(before.eventSeq||0));
 for(const e of events){const p=stats.players[e.playerId];if(!p)continue;
  if(e.kind==='land')p.visits++;
  if(e.kind==='money'){
   if(e.amount>0)p.income+=e.amount;else p.expense-=e.amount;
   if(e.to&&stats.players[e.to]){if(e.amount<0)stats.players[e.to].income-=e.amount;else stats.players[e.to].expense+=e.amount;}
   if(e.reason==='통행료'){p.rentPaid-=e.amount;if(e.to&&stats.players[e.to])stats.players[e.to].rentEarned-=e.amount;if(e.tile!==undefined)stats.cities[e.tile]=(stats.cities[e.tile]||0)-e.amount;}
  }
 }
 if(a.type==='buy'&&stats.players[id]&&events.some(e=>e.kind==='money'&&e.playerId===id&&e.reason.endsWith('증서 구입')))stats.players[id].purchases++;
 if(a.type==='build'&&stats.players[id]&&events.some(e=>e.kind==='money'&&e.playerId===id&&e.reason.endsWith(' 건설')))stats.players[id].builds++;
 const values=Object.fromEntries(s.players.map(p=>[p.id,p.out?0:asset(s,p)]));const last=stats.snapshots.at(-1);
 if(!last||s.stage==='ended'||Object.entries(values).some(([id,v])=>last.values[id]!==v)){
  stats.snapshots.push({id:++stats.serial,at:now,values});
  if(stats.snapshots.length>240)stats.snapshots=stats.snapshots.filter((_,i)=>i%2===0||i===stats.snapshots.length-1);
 }
}
