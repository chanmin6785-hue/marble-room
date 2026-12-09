import { BOARD, KEYS, money } from './data.ts';
import type {DiceRollEvent} from './dice-presentation.ts';
import {recordEvent,type GameEvent} from './game-events.ts';
import {secureRandom,rollDice,type RNG} from './random.ts';
export {secureRandom,type RNG} from './random.ts';
export class GameError extends Error { status:number;constructor(message:string,status=400){super(message);this.status=status;} }
export type Player={id:string;name:string;color:number;developmentTravel?:number;ready:boolean;consent:boolean;cash:number;pos:number;laps:number;island:number;flight:boolean;cards:number[];debt:number;dueLap:number;loanUsed:boolean;out:boolean};
export type Estate={owner:string;villa:number;building:number;hotel:number};
type Effect={mode?:'walk'|'flight'|'teleport';t:string;from?:string;to?:string;amount?:number;kind?:string;target?:number;steps?:number;salary?:boolean;free?:boolean;card?:number};
type Decision={kind:'auction'|'talent'|'loan'|'trade';by:string;amount?:number;target?:string;card?:number;votes:Record<string,boolean>};
export type State={code:string;host:string;players:Player[];stage:'lobby'|'draft'|'auction'|'build'|'play'|'ended';phase:1|2;mode:'ordinary'|'option';draftDirection?:1|-1;minutes:number;created:number;deadline:number;turn:number;step:string;double:boolean;dice:number[];lastRoll?:DiceRollEvent;events?:GameEvent[];eventSeq?:number;estates:Record<number,Estate>;deck:number[];effects:Effect[];payment:Effect|null;decision:Decision|null;auction:{ids:number[];offers:Record<string,boolean>}|null;built:string[];fund:number;lastCard:number|null;history:{id:number;text:string}[];seq:number;ranking:{id:string;total:number}[];closed:boolean};
export type Action={type:string;[key:string]:unknown};
function requireGame(v:unknown,msg:string):asserts v {if(!v)throw new GameError(msg);}
function log(s:State,text:string){s.history.push({id:++s.seq,text});if(s.history.length>100)s.history.shift();}
export const active=(s:State)=>s.players.filter(p=>!p.out);
const player=(s:State,id:string)=>{const p=s.players.find(p=>p.id===id);if(!p)throw new GameError('방 참가자가 아닙니다.',403);return p;};
function cash(s:State,p:Player,amount:number,reason:string,to?:string){p.cash+=amount;if(to)player(s,to).cash-=amount;if(amount)recordEvent(s,{kind:'money',playerId:p.id,amount,reason,...(to?{to}:{})});}
const owner=(s:State,id:number)=>s.estates[id]?.owner;
const roll=rollDice;
function shuffle(rng:RNG){const a=KEYS.map(c=>c.id);for(let i=a.length-1;i>0;i--){const j=rng(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function newPlayer(id:string,name:string,color:number):Player{return{id,name,color,ready:false,consent:false,cash:0,pos:0,laps:0,island:0,flight:false,cards:[],debt:0,dueLap:0,loanUsed:false,out:false};}
export function createState(code:string,p:Player,now=Date.now()):State{return {code,host:p.id,players:[p],stage:'lobby',phase:1,mode:'ordinary',minutes:60,created:now,deadline:0,turn:0,step:'roll',double:false,dice:[],estates:{},deck:[],effects:[],payment:null,decision:null,auction:null,built:[],fund:0,lastCard:null,history:[{id:1,text:`${p.name} 님이 방을 만들었습니다.`}],seq:1,ranking:[],closed:false};}
export function addPlayer(s:State,p:Player){requireGame(s.stage==='lobby'&&!s.closed,'이미 시작했거나 종료된 방입니다.');requireGame(s.players.length<4,'방이 가득 찼습니다.');requireGame(!s.players.some(x=>x.name===p.name),'같은 이름이 있습니다. 다른 이름을 입력해 주세요.');s.players.push(p);log(s,`${p.name} 님이 입장했습니다.`);}
export function buildingCost(id:number,e:Estate){const c=BOARD[id].cost;return c.length?e.villa*c[0]+e.building*c[1]+e.hotel*c[2]:0;}
export function asset(s:Pick<State,'estates'>,p:Player){return p.cash-p.debt+Object.entries(s.estates).reduce((v,[k,e])=>v+(e.owner===p.id?BOARD[+k].price+buildingCost(+k,e):0),0);}
export function developmentProgress(s:Pick<State,'players'|'estates'>,id:string):number|null{const p=s.players.find(p=>p.id===id);if(!p)return null;return p.developmentTravel??(Object.values(s.estates).some(e=>e.owner===id)?0:null);}
export function developmentReady(s:Pick<State,'players'|'estates'>,id:string){const p=s.players.find(p=>p.id===id);return !!p&&!p.out&&(developmentProgress(s,id)??-1)>=40;}
function normalizeDevelopment(s:State){for(const p of s.players)if(p.developmentTravel===undefined&&Object.values(s.estates).some(e=>e.owner===p.id))p.developmentTravel=0;}
export function toll(s:Pick<State,'estates'|'players'>,id:number){const t=BOARD[id],e=s.estates[id];if(!e||!developmentReady(s,e.owner))return 0;if(!t.cost.length)return t.rent[0];if(!e.villa&&!e.building&&!e.hotel)return t.rent[0];return (e.villa?t.rent[e.villa]:0)+e.building*t.rent[3]+e.hotel*t.rent[4];}
export function canManageBuildings(s:Pick<State,'stage'|'estates'|'turn'|'players'|'payment'|'decision'>,id:string){return developmentReady(s,id)&&s.players[s.turn]?.id===id&&!s.players.find(p=>p.id===id)?.out&&!s.payment&&!s.decision&&(s.stage==='build'||s.stage==='play');}
export const unsold=(s:Pick<State,'estates'>)=>BOARD.filter(t=>t.type==='city'&&!s.estates[t.id]);
function finish(s:State){s.stage='ended';s.ranking=s.players.map(p=>({id:p.id,total:p.out?0:asset(s,p)})).sort((a,b)=>Number(player(s,a.id).out)-Number(player(s,b.id).out)||b.total-a.total);s.effects=[];s.payment=null;s.decision=null;log(s,'게임이 끝났습니다. 최종 자산을 확인하세요.');}
function second(s:State){const distributing=s.stage==='auction'||s.stage==='draft';s.phase=2;s.stage='play';if(distributing){s.turn=s.players.findIndex(p=>!p.out);s.step=s.players[s.turn].flight?'flight':'roll';s.double=false;}log(s,'증서 배분을 마쳤습니다. 건설·통행료는 각자 첫 땅 취득 후 한 바퀴 완주 시 열립니다.');}
function advanceBuild(s:State){const remaining=active(s).find(q=>!s.built.includes(q.id));if(remaining)s.turn=s.players.findIndex(q=>q.id===remaining.id);else{s.stage='play';s.turn=s.players.findIndex(q=>!q.out);s.step=s.players[s.turn].flight?'flight':'roll';log(s,'준비를 마쳤습니다. 첫 땅 취득 후 한 바퀴 완주 여부에 따라 건설·통행료가 열립니다.');}}
function next(s:State){if(active(s).length<=1){finish(s);return;}s.turn=(s.turn+1)%s.players.length;while(s.players[s.turn].out)s.turn=(s.turn+1)%s.players.length;s.step=s.players[s.turn].flight?'flight':'roll';s.double=false;s.dice=[];s.lastCard=null;}
function advanceDraft(s:State){let direction=s.draftDirection||1;for(let i=0;i<s.players.length*2+2;i++){let turn=s.turn+direction;if(turn<0||turn>=s.players.length){direction=direction===1?-1:1;turn=s.turn;}s.turn=turn;s.draftDirection=direction;const q=s.players[turn];if(!q.out&&unsold(s).some(t=>t.id!==39&&t.price<=q.cash))return;}s.stage='auction';s.auction={ids:unsold(s).map(t=>t.id),offers:{}};}
function endTurn(s:State){if(s.double){s.step='roll';s.double=false;}else next(s);}
function pushMove(s:State,id:string,target:number,salary=true,mode:'walk'|'flight'|'teleport'='walk'){s.effects.push({mode,t:'move',from:id,target,salary},{t:'land',from:id});}
function returnCard(s:State,p:Player,id:number){const i=p.cards.indexOf(id);requireGame(i>=0,'해당 카드를 가지고 있지 않습니다.');p.cards.splice(i,1);s.deck.push(id);}
function bankrupt(s:State,p:Player){s.effects=s.effects.filter(e=>e.from!==p.id&&e.to!==p.id);p.out=true;p.cash=0;p.debt=0;p.cards.forEach(id=>s.deck.push(id));p.cards=[];for(const k of Object.keys(s.estates))if(s.estates[+k].owner===p.id)delete s.estates[+k];log(s,`${p.name} 님이 파산했습니다. 증서를 은행으로 반환합니다.`);if(s.host===p.id)s.host=active(s)[0]?.id||p.id;if(active(s).length<=1)finish(s);}
function move(s:State,p:Player,e:Effect){const old=p.pos;const delta=e.steps??((e.target!-old+40)%40);const raw=old+delta;p.pos=((raw%40)+40)%40;recordEvent(s,{kind:'move',playerId:p.id,from:old,to:p.pos,steps:delta,mode:e.mode||'walk'});if(p.developmentTravel!==undefined&&p.developmentTravel<40&&e.mode!=='teleport'){p.developmentTravel=Math.min(40,p.developmentTravel+delta);if(p.developmentTravel===40)log(s,`${p.name} 님이 첫 땅 취득 후 한 바퀴를 완주했습니다. 건설과 통행료 수령이 열립니다.`);}if(delta>0&&e.salary!==false&&raw>=40){const laps=Math.floor(raw/40);p.laps+=laps;cash(s,p,200000*laps,'출발 월급');log(s,`${p.name} 님이 출발을 지나 월급 ${money(200000*laps)}을 받았습니다.`);if(p.debt&&p.laps>=p.dueLap)s.effects.unshift({t:'charge',from:p.id,amount:p.debt,kind:'loan'});}}
function charge(s:State,e:Effect){const p=player(s,e.from!);if(p.out)return;if(e.kind==='toll'&&e.to&&!developmentReady(s,e.to)){log(s,player(s,e.to).name+' 님이 첫 땅 취득 후 한 바퀴를 완주하지 않아 통행료가 없습니다.');return;}const amount=e.amount||0;if(!amount)return; // Keep a choice when a privilege card or insufficient funds requires one.
 if(e.kind==='toll'&&p.cash>=amount&&!p.cards.some(c=>c===13||c===26)){settlePayment(s,p,e);return;}
 s.payment={...e};s.step='pay';log(s,`${p.name}: ${e.kind==='toll'?'통행료':e.kind==='loan'?'대출 상환':'납부'} ${money(amount)}${e.to?' · '+player(s,e.to).name+' 님에게':''}`);
}
function settlePayment(s:State,p:Player,e:Effect){const amount=e.amount!;cash(s,p,-amount,e.kind==='toll'?'통행료':e.kind==='fund'?'복지기금 납부':e.kind==='loan'?'대출 상환':e.kind==='birthday'?'생일 축하금':'은행 납부',e.to&&!player(s,e.to).out?e.to:undefined);if(e.kind==='fund')s.fund+=amount;if(e.kind==='loan')p.debt-=amount;log(s,`${p.name} 님이 ${e.kind==='toll'?'통행료':e.kind==='loan'?'대출 상환금':'납부금'} ${money(amount)}을 ${e.to&&!player(s,e.to).out?player(s,e.to).name+' 님에게':e.kind==='fund'?'사회복지기금에':'은행에'} 지불했습니다.`);}
function resolveCard(s:State,p:Player,id:number){const c=KEYS.find(c=>c.id===id)!;s.lastCard=id;recordEvent(s,{kind:'key',playerId:p.id,card:id});log(s,`${p.name} 님의 황금열쇠: ${c.name}`);if(c.kind==='escape'||c.kind==='pass'){p.cards.push(id);return;}s.deck.push(id);
 if(c.kind==='gain'){cash(s,p,c.value!,'황금열쇠');log(s,`${money(c.value!)}을 은행에서 받았습니다.`);}
 if(c.kind==='pay')s.effects.push({t:'charge',from:p.id,amount:c.value,kind:'bank'});
 if(c.kind==='tax'){const sum=Object.values(s.estates).filter(e=>e.owner===p.id).reduce((v,e)=>v+e.villa*c.rates![0]+e.building*c.rates![1]+e.hotel*c.rates![2],0);s.effects.push({t:'charge',from:p.id,amount:sum,kind:'bank'});}
 if(c.kind==='half'){const entries=Object.entries(s.estates).filter(([,e])=>e.owner===p.id).sort((a,b)=>(BOARD[+b[0]].price+buildingCost(+b[0],b[1]))-(BOARD[+a[0]].price+buildingCost(+a[0],a[1])));if(entries[0]){const [k,e]=entries[0];const amount=(BOARD[+k].price+buildingCost(+k,e))/2;cash(s,p,amount,'부동산 반액 매각');delete s.estates[+k];log(s,`${BOARD[+k].name}을 반액 ${money(amount)}에 매각했습니다.`);}}
 if(c.kind==='birthday')for(const q of active(s))if(q.id!==p.id)s.effects.push({t:'charge',from:q.id,to:p.id,amount:c.value,kind:'birthday'});
 if(c.kind==='talent'){s.decision={kind:'talent',by:p.id,votes:{}};s.step='talent';}
 if(c.kind==='move')pushMove(s,p.id,c.target!);
 if(c.kind==='back')s.effects.push({t:'move',from:p.id,steps:-c.value!,salary:false},{t:'land',from:p.id});
 if(c.kind==='island'){move(s,p,{t:'move',target:10,salary:false,mode:'teleport'});recordEvent(s,{kind:'land',playerId:p.id,tile:10});p.island=3;p.flight=false;s.double=false;}
 if(c.kind==='space'){s.effects.push({t:'move',from:p.id,target:30,salary:true},{t:'land',from:p.id,free:true});}
 if(c.kind==='world'){s.effects.push({t:'move',from:p.id,steps:40,salary:true},{t:'fund',from:p.id});}
 if(c.kind==='travel'){
  s.effects.push({t:'move',from:p.id,target:c.via,salary:true});const own=owner(s,c.via!);if(own&&own!==p.id)s.effects.push({t:'charge',from:p.id,to:own,amount:BOARD[c.via!].rent[0],kind:'toll'});
  pushMove(s,p.id,c.target!);
 }
}
function drain(s:State){while(s.effects.length&&!s.payment&&!s.decision&&s.stage!=='ended'){
 const e=s.effects.shift()!,p=e.from?player(s,e.from):null;if(p?.out)continue;
 if(e.t==='move')move(s,p!,e);
 if(e.t==='charge')charge(s,e);
 if(e.t==='fund'){cash(s,p!,s.fund,'복지기금 수령');log(s,`${p!.name} 님이 복지기금 ${money(s.fund)}을 받았습니다.`);s.fund=0;}
 if(e.t==='card')resolveCard(s,p!,e.card!);
 if(e.t==='land'){
  const t=BOARD[p!.pos];recordEvent(s,{kind:'land',playerId:p!.id,tile:t.id});log(s,`${p!.name} 님이 ${t.name}에 도착했습니다.`);
  if(t.type==='city'){
   const own=owner(s,t.id);if(!own){s.step='buy';return;}if(own===p!.id)log(s,'내 도시입니다. 첫 땅 취득 후 한 바퀴를 완주하면 자기 차례에 건설할 수 있습니다.');else{const amount=toll(s,t.id);if(amount)s.effects.unshift({t:'charge',from:p!.id,to:own,amount,kind:'toll'});else log(s,player(s,own).name+' 님이 첫 땅 취득 후 한 바퀴를 완주하지 않아 통행료가 없습니다.');}
  }else if(t.type==='key'){const card=s.deck.shift();requireGame(card,'황금열쇠 카드가 없습니다.');s.effects.unshift({t:'card',from:p!.id,card});}
  else if(t.special==='island'){p!.island=3;s.double=false;}
  else if(t.special==='space'){p!.flight=true;s.double=false;if(!e.free){const own=owner(s,32);if(own&&own!==p!.id)s.effects.unshift({t:'charge',from:p!.id,to:own,amount:200000,kind:'toll'});}}
  else if(t.special==='fund')s.effects.unshift({t:'fund',from:p!.id});
  else if(t.special==='donate')s.effects.unshift({t:'charge',from:p!.id,amount:150000,kind:'fund'});
 }
 }if(!s.payment&&!s.decision&&s.stage!=='ended')s.step='end';}
function settleAuction(s:State,rng:RNG){const a=s.auction!,id=a.ids[0];let candidates=active(s).filter(p=>a.offers[p.id]&&p.cash>=BOARD[id].price);if(candidates.length>1){while(candidates.length>1){const results=candidates.map(p=>({p,d:roll(rng)}));const max=Math.max(...results.map(r=>r.d[0]+r.d[1]));log(s,'경매 주사위 · '+results.map(r=>`${r.p.name} ${r.d.join('+')}`).join(' / '));candidates=results.filter(r=>r.d[0]+r.d[1]===max).map(r=>r.p);}}
 if(candidates[0])purchase(s,candidates[0],id,false);else log(s,`${BOARD[id].name}: 구입 희망자가 없어 은행에 남깁니다.`);a.ids.shift();a.offers={};if(!a.ids.length){s.auction=null;second(s);}}
function purchase(s:State,p:Player,id:number,check=true){requireGame(BOARD[id]?.type==='city'&&!s.estates[id],'구입할 수 없는 증서입니다.');requireGame(p.cash>=BOARD[id].price,'현금이 부족합니다.');cash(s,p,-BOARD[id].price,BOARD[id].name+' 증서 구입');s.estates[id]={owner:p.id,villa:0,building:0,hotel:0};if(p.developmentTravel===undefined){p.developmentTravel=0;log(s,p.name+' 님의 첫 땅 취득입니다. 지금부터 한 바퀴(40칸)를 완주하면 건설·통행료 수령이 열립니다.');}log(s,`${p.name} 님이 ${BOARD[id].name}을 ${money(BOARD[id].price)}에 샀습니다.`);if(check&&s.phase===1&&unsold(s).length===0)second(s);}
function vote(s:State,p:Player,yes:boolean,rng:RNG){const d=s.decision!;requireGame(d,'진행 중인 동의 요청이 없습니다.');requireGame(p.id!==d.by||d.kind==='auction','다른 참가자의 동의가 필요합니다.');d.votes[p.id]=yes;
 if(d.kind==='trade')requireGame(d.target===p.id,'거래 상대방만 응답할 수 있습니다.');
 if(d.kind==='talent')requireGame(Number.isSafeInteger(d.amount),'상금 제안을 먼저 기다려 주세요.');
 if(!yes){s.decision=null;log(s,`${p.name} 님이 동의하지 않았습니다.`);if(d.kind==='talent'){s.decision={kind:'talent',by:d.by,votes:{}};s.step='talent';}return;}
 if(d.kind==='trade'){const q=player(s,d.by);const i=q.cards.indexOf(d.card!);requireGame(i>=0&&p.cash>=d.amount!,'카드나 구입 현금이 부족합니다.');q.cards.splice(i,1);p.cards.push(d.card!);cash(s,p,-d.amount!,'보유 카드 거래',q.id);s.decision=null;log(s,`${q.name} 님이 ${p.name} 님에게 ${KEYS.find(c=>c.id===d.card)?.name}을 ${money(d.amount!)}에 팔았습니다.`);}
 else if(d.kind==='loan'){const q=player(s,d.by);cash(s,q,d.amount!,'은행 대출');q.debt=d.amount!;q.dueLap=q.laps+3;q.loanUsed=true;s.decision=null;log(s,`${p.name} 님의 동의로 ${q.name} 님이 ${money(d.amount!)}을 대출받았습니다.`);}
 else if(active(s).filter(q=>q.id!==d.by).every(q=>d.votes[q.id])){
  s.decision=null;if(d.kind==='talent'){cash(s,player(s,d.by),d.amount!,'장기자랑 상금');log(s,`장기자랑 상금 ${money(d.amount!)}에 모두 동의했습니다.`);drain(s);}
  else{s.stage='auction';s.auction={ids:unsold(s).map(t=>t.id),offers:{}};s.double=false;log(s,'남은 증서 경매를 시작합니다. 표시가격에 구입을 신청해 주세요.');}
 }
}
export function act(input:State,id:string,a:Action,rng:RNG=secureRandom,now=Date.now()):State{
 const s=structuredClone(input);normalizeDevelopment(s);const p=player(s,id);if(s.deadline&&now>=s.deadline&&s.stage!=='ended'){finish(s);return s;}
 if(a.type==='leave'){
  requireGame(s.stage==='lobby','진행 중에는 파산 선언을 이용해 주세요.');s.players=s.players.filter(q=>q.id!==id);if(s.host===id)s.host=s.players[0]?.id||'';if(!s.players.length){s.closed=true;s.stage='ended';}log(s,`${p.name} 님이 나갔습니다.`);return s;
 }
 if(a.type==='ready'){requireGame(s.stage==='lobby','대기실에서만 준비할 수 있습니다.');requireGame(a.consent===true,'자료 확인 안내에 동의해 주세요.');p.consent=true;p.ready=!p.ready;return s;}
 if(a.type==='settings'){requireGame(s.stage==='lobby'&&s.host===id,'방장만 대기실 설정을 바꿀 수 있습니다.');requireGame(a.mode==='ordinary'||a.mode==='option','게임 방식을 확인해 주세요.');requireGame([0,30,60,90,120].includes(Number(a.minutes)),'제한시간을 확인해 주세요.');s.mode=a.mode;s.minutes=Number(a.minutes);s.players.forEach(q=>{q.ready=false;});return s;}
 if(a.type==='start'){
  requireGame(s.stage==='lobby'&&s.host===id,'방장만 시작할 수 있습니다.');requireGame(s.players.length>=2,'2명 이상이 필요합니다.');requireGame(s.players.every(q=>q.ready&&q.consent),'모두 자료 안내를 확인하고 준비해 주세요.');s.players.forEach(q=>q.cash=(s.players.length===2?5860000:2930000)+(s.mode==='option'?1000000:0));s.deck=shuffle(rng);s.stage=s.mode==='option'?'draft':'play';s.deadline=s.minutes?now+s.minutes*60000:0;log(s,`${s.mode==='option'?'선택게임':'정식놀이'}을 시작합니다. 건설·통행료는 첫 땅 취득 후 한 바퀴 완주부터 가능합니다.`);return s;
 }
 requireGame(s.stage!=='lobby'&&s.stage!=='ended','진행 중인 게임이 아닙니다.');requireGame(!p.out,'이미 파산한 참가자입니다.');
 if(s.payment?.kind==='toll'&&s.payment.to&&!developmentReady(s,s.payment.to)&&s.payment.from===id){s.payment=null;log(s,'새 규칙의 한 바퀴 조건이 충족되지 않아 대기 중 통행료를 취소했습니다.');drain(s);return s;}
 if(a.type==='concede'){
  requireGame(!s.decision,'동의 요청을 마치거나 취소한 뒤 파산을 선언해 주세요.');
  requireGame(!s.payment||s.payment.from===id,'다른 참가자의 납부가 끝난 뒤 파산을 선언해 주세요.');
  const was=s.players[s.turn].id===id;bankrupt(s,p);if(active(s).length<=1)return s;
  if(s.payment?.from===id){s.payment=null;drain(s);}
  if(s.stage==='build'){s.built.push(id);advanceBuild(s);}
  else if(s.stage==='auction'){if(active(s).every(q=>q.id in s.auction!.offers))settleAuction(s,rng);}
  else if(s.stage==='draft'){if(was)advanceDraft(s);}
  else if(was){s.effects=[];s.payment=null;next(s);}return s;
 }
 if(a.type==='vote'){requireGame(typeof a.yes==='boolean','동의 여부를 확인해 주세요.');vote(s,p,a.yes,rng);return s;}
 if(s.decision){
  if(a.type==='prize'){requireGame(s.decision.kind==='talent'&&s.decision.by===id,'장기자랑 참가자만 제안할 수 있습니다.');const amount=Number(a.amount);requireGame(Number.isSafeInteger(amount)&&amount>=0&&amount<=100000000,'상금을 확인해 주세요.');s.decision.amount=amount;s.decision.votes={};return s;}
  if(a.type==='cancelDecision'){requireGame(s.decision.by===id&&s.decision.kind!=='talent','요청자만 취소할 수 있습니다.');s.decision=null;return s;}
  throw new GameError('진행 중인 동의 요청을 먼저 마쳐 주세요.');
 }
 if(a.type==='auctionOffer'){requireGame(s.stage==='auction'&&s.auction,'경매 중이 아닙니다.');requireGame(typeof a.yes==='boolean','구입 여부를 확인해 주세요.');if(a.yes)requireGame(p.cash>=BOARD[s.auction.ids[0]].price,'현금이 부족합니다.');s.auction.offers[id]=a.yes;if(active(s).every(q=>q.id in s.auction!.offers))settleAuction(s,rng);return s;}
 const current=s.players[s.turn];const debtor=s.payment?.from;
 requireGame(id===current.id||id===debtor,'내 차례가 아닙니다.');
 if(a.type==='tradeCard'){const target=String(a.target),card=Number(a.card),amount=Number(a.amount);requireGame([3,13,26].includes(card)&&p.cards.includes(card),'판매 가능한 보유 카드가 아닙니다.');requireGame(active(s).some(q=>q.id===target&&target!==id),'거래 상대를 선택해 주세요.');requireGame(Number.isSafeInteger(amount)&&amount>=0&&amount<=100000000,'판매 금액을 확인해 주세요.');s.decision={kind:'trade',by:id,target,card,amount,votes:{}};return s;}
 if(a.type==='loan'){
  requireGame(['play','build'].includes(s.stage)&&!p.loanUsed&&!p.debt,'대출은 게임 중 한 번만 가능합니다.');const amount=Number(a.amount);requireGame(Number.isSafeInteger(amount)&&amount>0&&amount<=1000000,'대출은 100만원 이내입니다.');s.decision={kind:'loan',by:id,amount,votes:{}};return s;
 }
 if(a.type==='repay'){requireGame(p.debt>0&&p.cash>0,'상환할 대출이나 현금이 없습니다.');const amount=Number(a.amount);requireGame(Number.isSafeInteger(amount)&&amount>0&&amount<=p.debt&&amount<=p.cash,'상환 금액을 확인해 주세요.');p.debt-=amount;cash(s,p,-amount,'대출 상환');if(s.payment?.from===id&&s.payment.kind==='loan'){s.payment.amount=p.debt;if(!p.debt){s.payment=null;drain(s);}}log(s,`${p.name} 님이 대출 ${money(amount)}을 갚았습니다.`);return s;}
 if(a.type==='sellEscape'){requireGame(!s.payment||debtor===id,'납부 차례를 기다려 주세요.');returnCard(s,p,3);cash(s,p,200000,'무인도 탈출권 매각');log(s,`${p.name} 님이 무인도 탈출권을 20만원에 팔았습니다.`);return s;}
 if(a.type==='sellBuilding'||a.type==='build'){
  requireGame(!s.payment||debtor===id,'현재 납부자만 자산을 처분할 수 있습니다.');const tile=Number(a.tile),e=s.estates[tile],t=BOARD[tile];requireGame(e?.owner===id&&t.cost.length,'내가 가진 건설 가능한 도시를 선택해 주세요.');const k=a.building;requireGame(k==='villa'||k==='building'||k==='hotel','건물 종류를 확인해 주세요.');const idx=k==='villa'?0:k==='building'?1:2;const price=t.cost[idx];
  if(a.type==='build'){requireGame(canManageBuildings(s,id),'첫 땅 취득 후 한 바퀴(40칸)를 완주하고 자기 차례의 납부·동의 요청을 마친 뒤 건설할 수 있습니다.');requireGame(e[k]<(k==='villa'?2:1),'이 도시에 지을 수 있는 수량을 채웠습니다.');const total=Object.values(s.estates).reduce((n,x)=>n+x[k],0);requireGame(total<[30,18,21][idx],'은행의 해당 건물 재고가 없습니다.');requireGame(p.cash>=price,'현금이 부족합니다.');cash(s,p,-price,t.name+' 건설');e[k]++;}
  else{requireGame(e[k]>0,'팔 건물이 없습니다.');requireGame(s.payment?.from===id||canManageBuildings(s,id),'내 차례 시작 전 또는 납부 중에 매각할 수 있습니다.');e[k]--;cash(s,p,price,t.name+' 건물 매각');}
  log(s,`${p.name} · ${t.name} ${k==='villa'?'별장':k==='building'?'빌딩':'호텔'} ${a.type==='build'?'건설':'매각'} ${money(price)}`);return s;
 }
 if(s.payment){requireGame(id===debtor,'지금은 다른 참가자의 납부 차례입니다.');const e=s.payment;
  if(a.type==='pay'){const amount=e.amount!;requireGame(p.cash>=amount,'현금이 부족합니다. 건물을 팔거나 증서 인계·대출을 이용하세요.');settlePayment(s,p,e);s.payment=null;drain(s);return s;}
  if(a.type==='usePass'){requireGame(e.kind==='toll','우대권은 통행료에만 사용할 수 있습니다.');const card=p.cards.find(c=>c===13||c===26);requireGame(card,'우대권이 없습니다.');returnCard(s,p,card);s.payment=null;log(s,`${p.name} 님이 우대권으로 통행료를 면제받았습니다.`);drain(s);return s;}
  if(a.type==='transfer'){requireGame(e.kind==='toll'&&e.to,'통행료를 받을 상대방에게만 증서를 인계할 수 있습니다.');const tile=Number(a.tile),estate=s.estates[tile];requireGame(estate?.owner===id,'내 증서가 아닙니다.');requireGame(!estate.villa&&!estate.building&&!estate.hotel,'건물을 먼저 은행에 팔아 주세요.');estate.owner=e.to;if(player(s,e.to).developmentTravel===undefined)player(s,e.to).developmentTravel=0;e.amount=Math.max(0,e.amount!-BOARD[tile].price);log(s,`${p.name} 님이 ${BOARD[tile].name} 증서를 인계했습니다. 차액은 돌려받지 않습니다.`);if(!e.amount){s.payment=null;drain(s);}return s;}
  throw new GameError('납부를 먼저 해결해 주세요.');
 }
 requireGame(id===current.id,'내 차례가 아닙니다.');
 if(s.stage==='draft'){
  requireGame(a.type==='draftBuy','구입할 증서를 선택해 주세요.');const tile=Number(a.tile);requireGame(tile!==39,'서울은 마지막 경매로 구입합니다.');purchase(s,p,tile,false);if(unsold(s).every(t=>t.id===39)){s.stage='auction';s.auction={ids:[39],offers:{}};}else advanceDraft(s);return s;
 }
 if(s.stage==='build'){requireGame(a.type==='built','건설을 마치면 준비 완료를 눌러 주세요.');s.built.push(id);advanceBuild(s);return s;}
 requireGame(s.stage==='play','경매 응답을 기다리고 있습니다.');
 if(a.type==='proposeAuction'){requireGame(s.phase===1&&s.step==='roll'&&unsold(s).length>0&&unsold(s).length<=6,'전반전 증서가 6장 이하 남고 주사위를 굴리기 전 제안할 수 있습니다.');s.decision={kind:'auction',by:id,votes:{[id]:true}};return s;}
 if(a.type==='escape'){requireGame(s.step==='roll'&&p.island>0,'무인도에서 내 차례 시작에 사용하세요.');returnCard(s,p,3);p.island=0;return s;}
 if(a.type==='fly'){requireGame(s.step==='flight'&&p.flight,'우주여행 차례가 아닙니다.');const target=Number(a.tile);requireGame(Number.isInteger(target)&&target>=0&&target<40&&target!==30,'우주여행 이외의 목적지를 선택해 주세요.');p.flight=false;pushMove(s,id,target,true,'flight');drain(s);return s;}
 if(a.type==='roll'){
  requireGame(s.step==='roll','지금은 주사위를 굴릴 수 없습니다.');s.dice=roll(rng);s.lastCard=null;log(s,`${p.name} 님의 주사위 ${s.dice.join(' + ')}`);s.lastRoll={id:s.seq,playerId:id,dice:[...s.dice]};recordEvent(s,{kind:'roll',playerId:id,dice:[...s.dice]});const isDouble=s.dice[0]===s.dice[1];
  if(p.island){if(isDouble){p.island=0;s.step='roll';log(s,'더블로 무인도 탈출! 이동할 주사위를 다시 굴려 주세요.');}else{p.island--;s.double=false;s.step='end';log(s,`무인도 대기 ${3-p.island}/3회`);}return s;}
  s.double=isDouble;s.effects.push({t:'move',from:id,steps:s.dice[0]+s.dice[1],salary:true},{t:'land',from:id});drain(s);return s;
 }
 if(a.type==='buy'||a.type==='skipBuy'){requireGame(s.step==='buy','구입할 수 있는 도시에 있지 않습니다.');if(a.type==='buy')purchase(s,p,p.pos);if(s.stage==='play')drain(s);return s;}
 if(a.type==='end'){requireGame(s.step==='end','도착한 칸의 처리를 먼저 마쳐 주세요.');endTurn(s);return s;}
 throw new GameError('이 상황에서 할 수 없는 행동입니다.');
}
export function view(s:State){const {deck,effects,...rest}=s;return {...rest,keyCount:deck.length};}
