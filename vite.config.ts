import { defineConfig, loadEnv } from 'vite';
import { assistantMiddleware } from './server/assistant.mjs';
export default defineConfig(({mode})=>({plugins:[{name:'email-studio-assistant',configureServer(server){server.middlewares.use(assistantMiddleware(loadEnv(mode,process.cwd(),'')));},configurePreviewServer(server){server.middlewares.use(assistantMiddleware(loadEnv(mode,process.cwd(),'')));}}],server:{host:'127.0.0.1',port:5173},build:{chunkSizeWarningLimit:1400}}));
