type ClientConfig={apiOrigin?:string;basePath?:string};
function config():ClientConfig{return (globalThis as typeof globalThis&{MARBLE_CONFIG?:ClientConfig}).MARBLE_CONFIG||{};}
export function clientBasePath(){const path=config().basePath||'/';return path.endsWith('/')?path:path+'/';}
export function roomApiUrl(code?:string){const base=(config().apiOrigin||'').replace(/\/$/,'');return base+'/api/rooms'+(code?'?code='+encodeURIComponent(code):'');}
export function roomPagePath(code?:string){return clientBasePath()+(code?'?room='+encodeURIComponent(code):'');}
