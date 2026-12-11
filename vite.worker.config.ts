import {defineConfig} from 'vite';
export default defineConfig({build:{outDir:'dist/server',emptyOutDir:true,minify:true,lib:{entry:'worker/index.mjs',formats:['es'],fileName:()=> 'index.js'},rolldownOptions:{platform:'browser',output:{codeSplitting:false}}}});
