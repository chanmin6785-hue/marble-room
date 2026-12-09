import {BOARD} from './data.ts';
import {act,canManageBuildings,type State,type Action,type RNG,secureRandom} from './game.ts';
export function botAction(s:State):{id:string;action:Action}|null{
 if(s.stage!=='play')return null;
 const bots=s.players.filter(p=>p.bot&&!p.out);
 if(s.decision){const d=s.decision,by=bots.find(p=>p.id===d.by);if(by&&d.kind==='talent'&&d.amount===undefined)return{id:by.id,action:{type:'prize',amount:10000}};
  const voter=bots.find(p=>p.id!==d.by&&!(p.id in d.votes)&&(d.kind!=='trade'||d.target===p.id));if(!voter||d.kind==='talent'&&d.amount===undefined)return null;
  return{id:voter.id,action:{type:'vote',yes:d.kind==='trade'?voter.cash>=(d.amount||0)&&(d.amount||0)<=200000:true}};
 }
 const p=s.payment?s.players.find(p=>p.id===s.payment!.from):s.players[s.turn];if(!p?.bot||p.out)return null;
 if(s.payment){if(s.payment.kind==='toll'&&p.cards.some(c=>c===13||c===26))return{id:p.id,action:{type:'usePass'}};
  if(p.cash>=s.payment.amount!)return{id:p.id,action:{type:'pay'}};
  const own=Object.entries(s.estates).filter(([,e])=>e.owner===p.id);
  for(const [tile,e]of own)for(const building of ['hotel','building','villa'] as const)if(e[building])return{id:p.id,action:{type:'sellBuilding',tile:+tile,building}};
  if(s.payment.kind==='toll'&&own.length)return{id:p.id,action:{type:'transfer',tile:+own[0][0]}};
  return{id:p.id,action:{type:'concede'}};
 }
 if(s.step==='buy')return{id:p.id,action:{type:p.cash>=BOARD[p.pos].price+100000?'buy':'skipBuy',tile:p.pos}};
 if(s.step==='end')return{id:p.id,action:{type:'end'}};
 if(s.step==='flight'){const target=BOARD.filter(t=>t.type==='city').sort((a,b)=>Number(!!s.estates[a.id])-Number(!!s.estates[b.id])||a.price-b.price)[0];return{id:p.id,action:{type:'fly',tile:target.id}};}
 if(s.step==='roll'){
  if(p.island&&p.cards.includes(3))return{id:p.id,action:{type:'escape'}};
  if(canManageBuildings(s,p.id))for(const building of ['hotel','building','villa'] as const){const index=building==='villa'?0:building==='building'?1:2;const stock=[30,18,21][index]-Object.values(s.estates).reduce((n,e)=>n+e[building],0);if(stock<=0)continue;const entry=Object.entries(s.estates).find(([id,e])=>e.owner===p.id&&BOARD[+id].cost.length&&e[building]<(building==='villa'?2:1)&&p.cash>BOARD[+id].cost[index]+500000);if(entry)return{id:p.id,action:{type:'build',tile:+entry[0],building}};}
  return{id:p.id,action:{type:'roll'}};
 }return null;
}
export function advanceBot(s:State,now=Date.now(),rng:RNG=secureRandom){if(now<(s.botAfter||0))return null;const next=botAction(s);if(!next)return null;const result=act(s,next.id,next.action,rng,now);result.botAfter=now+(next.action.type==='roll'?6500:next.action.type==='end'?1200:1800);return result;}
