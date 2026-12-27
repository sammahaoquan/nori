import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import './build.mjs'
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'}
const port=3000
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host)||req.method!=='GET'){
  res.writeHead(403).end();return
 }
 const path=req.url.split('?')[0]
 const name=path==='/'?'/index.html':path
 if(!/^\/(index\.html|config\.js|(src|vendor|assets)\/[a-zA-Z0-9_-]+\.(js|css|svg))$/.test(name)){
  res.writeHead(404).end();return
 }
 try{
  const data=await readFile('dist'+name)
  res.writeHead(200,{'Content-Type':types[extname(name)]})
  res.end(data)
 }catch{res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log('Nori listening at http://localhost:3000'))
