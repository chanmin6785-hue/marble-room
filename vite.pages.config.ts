import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
export default defineConfig({
 root:root+'github-pages',
 base:'/marble-room/',
 publicDir:root+'public',
 resolve:{alias:{'@':root}},
 plugins:[react(),{name:'github-pages-nojekyll',generateBundle(){this.emitFile({type:'asset',fileName:'.nojekyll',source:''});}}],
 build:{outDir:root+'docs',emptyOutDir:true,sourcemap:false}
});
