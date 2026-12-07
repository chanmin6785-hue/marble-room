import test from 'node:test';
import assert from 'node:assert/strict';
import {clientBasePath,roomApiUrl,roomPagePath} from '../lib/client-config.ts';
import {originAllowed,corsResponse,preflight} from '../lib/http-policy.ts';
const backend='https://marble-room-cm-1207.chanmin6785.chatgpt.site';
const origin='https://chanmin6785-hue.github.io';
test('native site retains its own URLs while Pages keeps invitations and history under the repository path',()=>{
 const g=globalThis as typeof globalThis&{MARBLE_CONFIG?:{apiOrigin?:string;basePath?:string}};
 delete g.MARBLE_CONFIG;assert.equal(roomApiUrl(),'/api/rooms');assert.equal(roomPagePath(),'/');
 g.MARBLE_CONFIG={apiOrigin:backend,basePath:'/marble-room/'};
 assert.equal(clientBasePath(),'/marble-room/');assert.equal(roomPagePath('ABCDEFGH'),'/marble-room/?room=ABCDEFGH');assert.equal(roomApiUrl('ABCDEFGH'),backend+'/api/rooms?code=ABCDEFGH');delete g.MARBLE_CONFIG;
});
test('only the actual GitHub Pages origin is accepted cross-origin',()=>{
 for(const allowed of [origin,backend])assert(originAllowed(new Request(backend+'/api/rooms',{headers:{Origin:allowed}})));
 for(const denied of ['https://unrelated.invalid','https://chanmin6785-hue.github.io.evil.invalid','http://chanmin6785-hue.github.io'])assert(!originAllowed(new Request(backend+'/api/rooms',{headers:{Origin:denied}})));
});
test('Pages preflight permits authorization without sharing cookies or accepting unlisted headers',()=>{
 const req=new Request(backend+'/api/rooms',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});
 const res=preflight(req);assert.equal(res.status,204);assert.equal(res.headers.get('Access-Control-Allow-Origin'),origin);assert.equal(res.headers.get('Access-Control-Allow-Credentials'),null);
 const invalid=new Request(req,{headers:{Origin:origin,'Access-Control-Request-Method':'DELETE'}});assert.equal(preflight(invalid).status,403);
 const unknown=new Request(req,{headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'X-Unlisted'}});assert.equal(preflight(unknown).status,403);
});
test('API errors retain exact-origin CORS so the game can display them',()=>{const req=new Request(backend+'/api/rooms',{headers:{Origin:origin}});const res=corsResponse(req,Response.json({error:'invalid session'},{status:403,headers:{'Cache-Control':'no-store'}}));assert.equal(res.status,403);assert.equal(res.headers.get('Access-Control-Allow-Origin'),origin);assert.equal(res.headers.get('Vary'),'Origin');assert.equal(res.headers.get('Cache-Control'),'no-store');});
