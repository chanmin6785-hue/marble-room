import test from 'node:test';
import assert from 'node:assert/strict';
import {BOARD,KEYS} from '../lib/data.ts';
import {act,addPlayer,createState,newPlayer,toll,canManageBuildings,type State} from '../lib/game.ts';
import {acceptedRange,uniformBelow,rollDice} from '../lib/random.ts';
const dice=(a=1,b=2)=>{let i=0;return()=>[a,b][i++]-1;};
function game(count=2,option=false){let s=createState('ABCDEFGH',newPlayer('p0','방장',0));for(let i=1;i<count;i++)addPlayer(s,newPlayer('p'+i,'친구'+i,i));s=act(s,'p0',{type:'settings',mode:option?'option':'ordinary',minutes:0});for(const p of s.players)s=act(s,p.id,{type:'ready',consent:true});s=act(s,'p0',{type:'start'},()=>0);s.players.forEach(p=>p.developmentTravel=40);return s;}
function land(s:State,tile:number){s.players[0].pos=(tile-3+40)%40;s.turn=0;s.step='roll';s.double=false;return act(s,'p0',{type:'roll'},dice());}

test('every estate and legal building combination charges on BOTH visits, exactly once per arrival',()=>{
 let visits=0;
 for(const t of BOARD.filter(t=>t.type==='city'))for(let villa=0;villa<=(t.cost.length?2:0);villa++)for(let building=0;building<=(t.cost.length?1:0);building++)for(let hotel=0;hotel<=(t.cost.length?1:0);hotel++){
  let s=game();s.phase=2;s.players[0].cash=1e9;s.estates[t.id]={owner:'p1',villa,building,hotel};
  const expected=!t.cost.length||!villa&&!building&&!hotel?t.rent[0]:(villa?t.rent[villa]:0)+building*t.rent[3]+hotel*t.rent[4];
  for(let visit=0;visit<2;visit++){
   const cash=s.players[0].cash,recipient=s.players[1].cash,seq=s.eventSeq||0;
   s=land(s,t.id);assert.equal(s.payment,null,t.name);assert.equal(s.step,'end');
   assert.equal(s.players[0].cash,cash+(t.id<3?200000:0)-expected,t.name+' debit '+visit);
   assert.equal(s.players[1].cash,recipient+expected,t.name+' credit '+visit);
   const payments=s.events!.filter(e=>e.id>seq&&e.kind==='money'&&e.reason==='통행료');
   assert.equal(payments.length,1,t.name+' duplicate or missing payment');
   assert.throws(()=>act(s,'p0',{type:'pay'}));visits++;
  }
 }
 console.log('Estate/combination/revisit cases:',visits);
});
test('all 29 city deeds are free before the owner unlocks and on your own land',()=>{
 for(const t of BOARD.filter(t=>t.type==='city'))for(const own of ['p0','p1']){let s=game();s.players.forEach(p=>p.developmentTravel=0);s.estates[t.id]={owner:own,villa:0,building:0,hotel:0};const cash=s.players[1].cash;s=land(s,t.id);assert.equal(s.payment,null);assert.equal(toll(s,t.id),0);assert.equal(s.players[1].cash,cash);if(own==='p0'){s.phase=2;s=land(s,t.id);assert.equal(s.players[1].cash,cash);}}
});
test('arrival at your own city permits construction before ending; other owned cities also work',()=>{
 let s=game();s.phase=2;s.estates[3]={owner:'p0',villa:0,building:0,hotel:0};s.estates[6]={owner:'p0',villa:0,building:0,hotel:0};s=land(s,3);assert.equal(s.step,'end');assert(canManageBuildings(s,'p0'));
 s=act(s,'p0',{type:'build',tile:3,building:'hotel'});s=act(s,'p0',{type:'build',tile:6,building:'villa'});assert.equal(s.estates[3].hotel,1);assert.equal(s.estates[6].villa,1);s=act(s,'p0',{type:'sellBuilding',tile:6,building:'villa'});assert.equal(s.estates[6].villa,0);
 s=act(s,'p0',{type:'end'});assert(!canManageBuildings(s,'p0'));assert.throws(()=>act(s,'p0',{type:'build',tile:3,building:'villa'}));
});
test('construction respects opening, decisions, payment, ownership, stock, funds and travel turns',()=>{
 for(const step of ['roll','end','flight','buy']){let s=game();s.phase=2;s.step=step;s.estates[6]={owner:'p0',villa:0,building:0,hotel:0};assert(canManageBuildings(s,'p0'));s=act(s,'p0',{type:'build',tile:6,building:'villa'});assert.equal(s.estates[6].villa,1);}
 const stock=game();stock.phase=2;stock.players[0].cash=1e9;for(const t of BOARD.filter(t=>t.cost.length&&t.id!==6).slice(0,21))stock.estates[t.id]={owner:'p1',villa:0,building:0,hotel:1};stock.estates[6]={owner:'p0',villa:0,building:0,hotel:0};assert.throws(()=>act(stock,'p0',{type:'build',tile:6,building:'hotel'}));
 const s=game();s.players[0].developmentTravel=0;s.estates[6]={owner:'p0',villa:0,building:0,hotel:0};assert.throws(()=>act(s,'p0',{type:'build',tile:6,building:'hotel'}));s.phase=2;s.players[0].developmentTravel=40;s.players[0].cash=0;assert.throws(()=>act(s,'p0',{type:'build',tile:6,building:'hotel'}));s.players[0].cash=1e9;assert.throws(()=>act(s,'p0',{type:'build',tile:3,building:'hotel'}));s.payment={t:'charge',from:'p0',amount:1,kind:'bank'};assert(!canManageBuildings(s,'p0'));assert.throws(()=>act(s,'p0',{type:'build',tile:6,building:'hotel'}));
});
test('insufficient rent cannot be skipped and paying after a sale resumes the same visit',()=>{
 let s=game();s.phase=2;s.players[0].cash=1000;s.estates[3]={owner:'p1',villa:0,building:0,hotel:0};s.estates[6]={owner:'p0',villa:1,building:0,hotel:0};s=land(s,3);assert.equal(s.payment?.amount,4000);assert.throws(()=>act(s,'p0',{type:'end'}));assert.throws(()=>act(s,'p0',{type:'pay'}));s=act(s,'p0',{type:'sellBuilding',tile:6,building:'villa'});const before=s.players[1].cash;s=act(s,'p0',{type:'pay'});assert.equal(s.players[1].cash,before+4000);assert.equal(s.payment,null);assert.throws(()=>act(s,'p0',{type:'pay'}));
});
test('a privilege card waives ONE arrival, then the next visit is charged normally',()=>{
 let s=game();s.phase=2;s.estates[3]={owner:'p1',villa:0,building:0,hotel:1};s.players[0].cards=[13];s.deck=s.deck.filter(c=>c!==13);s=land(s,3);assert.equal(s.payment?.amount,450000);const before=s.players[1].cash;s=act(s,'p0',{type:'usePass'});assert.equal(s.players[1].cash,before);s=land(s,3);assert.equal(s.players[1].cash,before+450000);assert.equal(s.payment,null);
});
test('rent is calculated from current ownership and buildings, not the previous visit',()=>{
 let s=game();s.phase=2;s.estates[3]={owner:'p1',villa:0,building:0,hotel:0};s=land(s,3);const first=s.players[1].cash;s.estates[3].hotel=1;s=land(s,3);assert.equal(s.players[1].cash,first+450000);s.estates[3].owner='p0';const second=s.players[1].cash;s=land(s,3);assert.equal(s.players[1].cash,second);
});
test('half-price sale works in opening as well as late game, with buildings included only when present',()=>{
 for(const phase of [1,2] as const){let s=game();s.phase=phase;s.estates[39]={owner:'p0',villa:0,building:0,hotel:0};s.deck=[24,...s.deck.filter(c=>c!==24)];const cash=s.players[0].cash;s=land(s,2);assert(!s.estates[39]);assert.equal(s.players[0].cash,cash+200000+500000);}
});
test('last unsold purchase in late game never starts initial construction again',()=>{
 let s=game();s.phase=2;for(const t of BOARD.filter(t=>t.type==='city'&&t.id!==3))s.estates[t.id]={owner:'p1',villa:0,building:0,hotel:0};s=land(s,3);s=act(s,'p0',{type:'buy'});assert.equal(s.stage,'play');assert.equal(s.phase,2);assert.equal(s.step,'end');
});
test('option-game drafting follows the printed back-and-forth order, including repeated endpoints',()=>{
 let s=game(4,true);const order=[];for(let i=0;i<12;i++){order.push(s.turn);const tile=BOARD.find(t=>t.type==='city'&&t.id!==39&&!s.estates[t.id])!;s=act(s,s.players[s.turn].id,{type:'draftBuy',tile:tile.id});}assert.deepEqual(order,[0,1,2,3,3,2,1,0,0,1,2,3]);
});
test('auction can leave a bank deed, and its later purchase leaves rent active',()=>{
 let s=game();s.stage='auction';s.auction={ids:[3],offers:{}};s=act(s,'p0',{type:'auctionOffer',yes:false});s=act(s,'p1',{type:'auctionOffer',yes:false});assert.equal(s.stage,'play');s=land(s,3);s=act(s,'p0',{type:'buy'});assert.equal(s.stage,'play');assert.equal(s.phase,2);
});
test('bankruptcy cannot erase another player’s pending payment or decision; initial building never gets stuck',()=>{
 let s=game(3);s.phase=2;s.players[1].cash=0;s.turn=1;s.players[1].pos=0;s.estates[3]={owner:'p0',villa:0,building:0,hotel:0};s=act(s,'p1',{type:'roll'},dice());assert.throws(()=>act(s,'p0',{type:'concede'}));assert.throws(()=>act(s,'p2',{type:'concede'}));assert.equal(s.payment?.from,'p1');s=act(s,'p1',{type:'concede'});assert.equal(s.payment,null);assert.equal(s.turn,2);
 let b=game(3);b.phase=2;b.stage='build';b=act(b,'p0',{type:'built'});b=act(b,'p1',{type:'concede'});assert.equal(b.turn,2);b=act(b,'p2',{type:'built'});assert.equal(b.stage,'play');
});
test('all 30 keys resolve in BOTH phases without losing cards, money, payment ordering or a legal continuation',()=>{
 for(const phase of [1,2] as const)for(const c of KEYS){let s=game(3);s.phase=phase;s.players.forEach(p=>p.cash=1e8);s.deck=[c.id,...s.deck.filter(id=>id!==c.id)];s=land(s,2);let guard=0;while((s.payment||s.decision||s.step==='buy')&&guard++<30){if(s.payment)s=act(s,s.payment.from!,{type:'pay'});else if(s.decision){if(s.decision.amount===undefined)s=act(s,s.decision.by,{type:'prize',amount:10000});else{const q=s.players.find(p=>p.id!==s.decision!.by&&!s.decision!.votes[p.id])!;s=act(s,q.id,{type:'vote',yes:true});}}else s=act(s,'p0',{type:'skipBuy'});}assert(guard<30,c.name);assert.equal(s.step,'end',c.name);assert.equal(s.deck.length+s.players.reduce((n,p)=>n+p.cards.length,0),30,c.name);}
});
test('uniform generator accepts equal sized residue classes and rejects all four biased tail values for six faces',()=>{
 const limit=acceptedRange(6);assert.equal(limit,4294967292);assert.equal(limit%6,0);const counts=Array(6).fill(limit/6);assert(counts.every(n=>n===715827882));let calls=0;const words=[4294967292,4294967293,4294967294,4294967295,5];assert.equal(uniformBelow(6,()=>{calls++;return words.shift()!;}),5);assert.equal(calls,5);for(const n of [0,-1,1.5,2**32+1])assert.throws(()=>uniformBelow(n,()=>0));
});
test('every ordered pair is reachable with two fresh draws, giving 36 combinations and the triangular sum distribution',()=>{
 const sums=Array(13).fill(0),pairs=new Set();for(let a=0;a<6;a++)for(let b=0;b<6;b++){let i=0;const p=rollDice(n=>{assert.equal(n,6);return[a,b][i++];});assert.equal(i,2);assert.deepEqual(p,[a+1,b+1]);pairs.add(p.join(','));sums[p[0]+p[1]]++;}assert.equal(pairs.size,36);assert.deepEqual(sums.slice(2),[1,2,3,4,5,6,5,4,3,2,1]);
});
