import {advanceBot} from '@/lib/bots';
import { env } from 'cloudflare:workers';
import { act,addPlayer,createState,newPlayer,view,GameError,secureRandom,type State,type Action } from '@/lib/game';
import {originAllowed,corsResponse,preflight} from '@/lib/http-policy';
export const dynamic='force-dynamic';
type Envelope={game:State;members:{id:string;hash:string}[]};
type Row={code:string;payload:string;revision:number;expires:number};
const codeRE=/^[A-HJ-NP-Z2-9]{8}$/;
const tokenRE=/^[a-f0-9]{64}$/;
function db(){if(!env.DB)throw new GameError('게임 데이터베이스를 준비 중입니다.',503);return env.DB;}
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(v=>v.toString(16).padStart(2,'0')).join('');}
function name(value:unknown){if(typeof value!=='string')throw new GameError('닉네임을 입력해 주세요.');const n=value.normalize('NFC').trim();if(n.length<1||n.length>16||/[\x00-\x1f\x7f]/.test(n))throw new GameError('닉네임은 1~16자로 입력해 주세요.');return n;}
function token(value:unknown){if(typeof value!=='string'||!tokenRE.test(value))throw new GameError('접속 정보가 올바르지 않습니다.',401);return value;}
function roomCode(value:unknown){if(typeof value!=='string'||!codeRE.test(value))throw new GameError('8자리 방 코드를 확인해 주세요.');return value;}
async function rate(req:Request,kind:string,max:number){const now=Date.now();const ip=req.headers.get('cf-connecting-ip')||'local';const key=(await hash(ip)).slice(0,32)+':'+kind+':'+Math.floor(now/60000);const row=await db().prepare('INSERT INTO request_limits (key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,now+120000).first<{count:number}>();if((row?.count||0)>max)throw new GameError('요청이 많습니다. 잠시 후 다시 시도해 주세요.',429);}
async function load(code:string){const row=await db().prepare('SELECT code,payload,revision,expires FROM rooms WHERE code=?').bind(code).first<Row>();if(!row||row.expires<Date.now())throw new GameError('방을 찾을 수 없습니다. 코드를 확인해 주세요. 방은 생성 후 24시간 유지됩니다.',404);return {row,envelope:JSON.parse(row.payload) as Envelope};}
function result(row:Pick<Row,'revision'|'expires'>,s:State,id?:string){return {room:view(s),version:row.revision,expires:row.expires,...(id?{playerId:id}:{})};}
async function save(row:Row,e:Envelope){const r=await db().prepare('UPDATE rooms SET payload=?,revision=revision+1 WHERE code=? AND revision=?').bind(JSON.stringify(e),row.code,row.revision).run();if(r.meta.changes!==1)throw new GameError('다른 참가자가 먼저 행동했습니다. 화면을 갱신한 뒤 다시 시도해 주세요.',409);return row.revision+1;}
async function member(req:Request,e:Envelope){const h=await hash(token(req.headers.get('authorization')?.replace(/^Bearer /,'')));const m=e.members.find(m=>m.hash===h);if(!m||!e.game.players.some(p=>p.id===m.id))throw new GameError('방에 다시 입장해 주세요.',403);return m;}
async function handleGET(req:Request){try{await rate(req,'read',900);const code=roomCode(new URL(req.url).searchParams.get('code'));const {row,envelope:e}=await load(code);const m=await member(req,e);if(e.game.deadline&&Date.now()>=e.game.deadline&&e.game.stage!=='ended'){e.game=act(e.game,m.id,{type:'tick'});row.revision=await save(row,e);}const bot=advanceBot(e.game);if(bot){e.game=bot;try{row.revision=await save(row,e);}catch(err){if(err instanceof GameError&&err.status===409){const latest=await load(code);return json(result(latest.row,latest.envelope.game,m.id));}throw err;}}return json(result(row,e.game,m.id));}catch(err){return failure(err);}}
async function handlePOST(req:Request){try{
 const origin=req.headers.get('origin');if(origin&&!originAllowed(req))throw new GameError('다른 사이트에서는 요청할 수 없습니다.',403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))throw new GameError('JSON 요청이 필요합니다.',415);
 const reader=req.body?.getReader();if(!reader)throw new GameError('요청 내용이 없습니다.');let length=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>16000){await reader.cancel();throw new GameError('요청이 너무 큽니다.',413);}chunks.push(value);}const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}const raw=new TextDecoder().decode(bytes);let a:Record<string,unknown>;try{a=JSON.parse(raw);}catch{throw new GameError('요청 형식을 확인해 주세요.');}if(!a||typeof a!=='object'||Array.isArray(a))throw new GameError('요청 형식을 확인해 주세요.');
 if(a.type==='create'){
  await rate(req,'create',20);const h=await hash(token(a.token));const existing=await db().prepare('SELECT code,payload,revision,expires FROM rooms WHERE create_hash=?').bind(h).first<Row>();if(existing&&existing.expires>Date.now()){const e=JSON.parse(existing.payload) as Envelope;return json(result(existing,e.game,e.game.players[0].id));}
  const p=newPlayer(crypto.randomUUID(),name(a.name),0),now=Date.now();let code='';for(let tries=0;tries<5;tries++){
   const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';code=Array.from({length:8},()=>chars[secureRandom(chars.length)]).join('');const s=createState(code,p,now);const e:Envelope={game:s,members:[{id:p.id,hash:h}]};
   try{await db().prepare('INSERT INTO rooms(code,create_hash,payload,revision,expires) VALUES (?,?,?,1,?)').bind(code,h,JSON.stringify(e),now+86400000).run();await db().batch([db().prepare('DELETE FROM rooms WHERE expires<?').bind(now),db().prepare('DELETE FROM request_limits WHERE expires<?').bind(now)]);return json(result({revision:1,expires:now+86400000},s,p.id),201);}catch(err){if(String(err).includes('UNIQUE'))continue;throw err;}
  }throw new GameError('방 생성에 실패했습니다. 다시 시도해 주세요.',503);
 }
 if(a.type==='join'){
  await rate(req,'join',60);const code=roomCode(a.code),h=await hash(token(a.token));for(let retry=0;retry<3;retry++){
   const {row,envelope:e}=await load(code);const existing=e.members.find(m=>m.hash===h);if(existing&&e.game.players.some(p=>p.id===existing.id))return json(result(row,e.game,existing.id));const used=e.game.players.map(p=>p.color);const p=newPlayer(crypto.randomUUID(),name(a.name),[0,1,2,3].find(x=>!used.includes(x))??0);addPlayer(e.game,p);e.members.push({id:p.id,hash:h});try{const version=await save(row,e);return json(result({...row,revision:version},e.game,p.id));}catch(err){if(err instanceof GameError&&err.status===409&&retry<2)continue;throw err;}
  }
 }
 await rate(req,'action',240);const {row,envelope:e}=await load(roomCode(a.code));const m=await member(req,e);if(!Number.isInteger(a.version)||a.version!==row.revision)throw new GameError('새로운 게임 상태가 있습니다. 갱신 후 다시 행동해 주세요.',409);e.game=act(e.game,m.id,a as Action);const version=await save(row,e);return json(result({...row,revision:version},e.game,m.id));
 }catch(err){return failure(err);}}
function failure(err:unknown){if(err instanceof GameError)return json({error:err.message},err.status);console.error('Room API failure:',err instanceof Error?err.message:'unknown');return json({error:'서버 연결에 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.'},500);}

export async function GET(req:Request){return corsResponse(req,await handleGET(req));}
export async function POST(req:Request){return corsResponse(req,await handlePOST(req));}
export function OPTIONS(req:Request){return preflight(req);}
