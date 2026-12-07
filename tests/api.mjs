import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const base=process.argv[2]||'http://127.0.0.1:5173';
const tokens=Array.from({length:7},()=>randomBytes(32).toString('hex'));
let checks=0;
async function call(data,token='',expect=200){const r=await fetch(base+'/api/rooms',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});const result=await r.json();assert.equal(r.status,expect,JSON.stringify(result));checks++;return result;}
async function read(code,token,expect=200){const r=await fetch(base+'/api/rooms?code='+code,{headers:{Authorization:'Bearer '+token}});const result=await r.json();assert.equal(r.status,expect,JSON.stringify(result));checks++;return result;}
const first=await call({type:'create',name:'검증 방장',token:tokens[0]},'',201);
assert.match(first.room.code,/^[A-HJ-NP-Z2-9]{8}$/);checks++;
let p=first;
const replay=await call({type:'create',name:'검증 방장',token:tokens[0]});assert.equal(replay.room.code,p.room.code);checks++;
await read(p.room.code,tokens[6],403);
assert(!('deck' in p.room)&&!('effects' in p.room)&&!JSON.stringify(p).includes(tokens[0]));checks++;
const joined=await Promise.all([1,2,3].map(i=>call({type:'join',code:p.room.code,name:'검증 친구'+i,token:tokens[i]})));
p=await read(p.room.code,tokens[0]);assert.equal(p.room.players.length,4);checks++;
await call({type:'join',code:p.room.code,name:'다섯째',token:tokens[4]},'',400);
const rejoin=await call({type:'join',code:p.room.code,name:'다른이름',token:tokens[1]});assert.equal(rejoin.playerId,joined[0].playerId);checks++;
await call({type:'start',code:p.room.code,version:p.version},tokens[1],400);
await call({type:'ready',consent:false,code:p.room.code,version:p.version},tokens[0],400);
// Two commands using one exact revision: only one is allowed to mutate the room.
const racing=await Promise.all([0,1].map(i=>fetch(base+'/api/rooms',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tokens[0]},body:JSON.stringify({type:'ready',consent:true,code:p.room.code,version:p.version})})));
assert.deepEqual(racing.map(r=>r.status).sort(),[200,409]);checks++;
p=await read(p.room.code,tokens[0]);assert.equal(p.room.players[0].ready,true);checks++;
for(let i=1;i<4;i++)p=await call({type:'ready',consent:true,code:p.room.code,version:p.version},tokens[i]);
p=await call({type:'start',code:p.room.code,version:p.version},tokens[0]);assert.equal(p.room.stage,'play');checks++;
await call({type:'roll',code:p.room.code,version:p.version},tokens[1],400);
p=await call({type:'roll',code:p.room.code,version:p.version},tokens[0]);const dice=[...p.room.dice];
await call({type:'roll',code:p.room.code,version:p.version},tokens[0],400);
const guest=await read(p.room.code,tokens[2]);assert.deepEqual(guest.room.dice,dice);assert.equal(guest.version,p.version);checks++;
await call({type:'join',code:p.room.code,name:'늦은 참가자',token:tokens[4]},'',400);
const other=await call({type:'create',name:'격리된 방',token:tokens[5]},'',201);
await read(other.room.code,tokens[0],403);
await call({type:'ready',consent:true,code:other.room.code,version:other.version},tokens[0],403);
const alien=await fetch(base+'/api/rooms',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://unrelated.invalid'},body:JSON.stringify({type:'create',name:'X',token:tokens[6]})});assert.equal(alien.status,403);checks++;
const malformed=await fetch(base+'/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:'not-json'});assert.equal(malformed.status,400);checks++;
const oversized=await fetch(base+'/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({x:'a'.repeat(17000)})});assert.equal(oversized.status,413);checks++;
const summary={checks,concurrentJoiners:3,players:4,concurrentMutations:'one success, one conflict',reconnect:'same player',isolation:'verified',tokenAndDeckDisclosure:false};
console.log(JSON.stringify(summary,null,2));
