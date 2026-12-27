// Copy only the browser application. Inject exactly two validated public values.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { getConfig } from './settings.mjs'
const config=getConfig()
const out='dist'
await mkdir(out,{recursive:true})
for(const folder of ['assets','src','vendor']){
 await cp('public/'+folder,out+'/'+folder,{recursive:true,filter:path=>!path.split('/').some(p=>p.startsWith('.'))})
}
const html=(await readFile('public/index.html','utf8'))
 .replace("connect-src 'none'",'connect-src '+config.url)
 .replace('<script src="src/app.js">','<script src="vendor/supabase.js"></script>\n<script src="config.js"></script>\n<script src="src/cloud.js"></script>\n<script src="src/app.js">')
 .replace('id="app"','id="app" data-mode="cloud"')
await writeFile(out+'/config.js','window.NORI_CONFIG = Object.freeze('+JSON.stringify(config)+')\n')
await writeFile(out+'/index.html',html)
console.log('Cloud client built in dist/. The offline client stays in public/.')
