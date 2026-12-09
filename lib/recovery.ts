const TOKEN=/^[a-f0-9]{64}$/;
export function recoveryCode(code:string,token:string){
 if(!/^[A-HJ-NP-Z2-9]{8}$/.test(code)||!TOKEN.test(token))throw Error('복구 정보를 확인해 주세요.');
 const binary=token.match(/../g)!.map(x=>String.fromCharCode(parseInt(x,16))).join('');
 return code+'.'+btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export function parseRecovery(value:string){
 const [code,secret,...extra]=value.trim().split('.');
 if(extra.length||!/^[A-HJ-NP-Z2-9]{8}$/.test(code)||!/^[A-Za-z0-9_-]{43}$/.test(secret||''))throw Error('복구코드를 그대로 붙여 넣어 주세요.');
 const token=Array.from(atob(secret.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');
 if(!TOKEN.test(token))throw Error('복구코드가 올바르지 않습니다.');return{code,token};
}
