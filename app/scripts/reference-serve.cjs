const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const roots={recording:path.resolve(__dirname,'../../design-reference/local-evidence'),kit:path.resolve(__dirname,'../../upgrade-handoff/T3 Code/T3-Code-Design-Kit'),app:path.resolve(__dirname,'../out/design-reference')}
const mime={'.mp4':'video/mp4','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.md':'text/plain; charset=utf-8','.tsx':'text/plain; charset=utf-8','.ts':'text/plain; charset=utf-8'}
const server=http.createServer((req,res)=>{
 try{if(!['GET','HEAD'].includes(req.method))throw Error('method');const raw=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname),isKit=raw.startsWith('/kit/'),isRecording=raw.startsWith('/recording/'),root=roots[isKit?'kit':isRecording?'recording':'app'],relative=isKit?raw.slice(5):isRecording?raw.slice(11):raw.slice(1)||'reference.html';const file=fs.realpathSync(path.resolve(root,relative)),base=fs.realpathSync(root);if(!file.startsWith(base+path.sep)||!fs.statSync(file).isFile())throw Error('path')
 const size=fs.statSync(file).size,headers={'Content-Type':mime[path.extname(file)]||'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Accept-Ranges':'bytes'}
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 if(range){const start=Number(range[1]),end=Math.min(size-1,range[2]?Number(range[2]):size-1);if(start>end||start<0||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});if(req.method==='HEAD')res.end();else fs.createReadStream(file,{start,end}).pipe(res)}
 else{res.writeHead(200,{...headers,'Content-Length':size});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res)}

 }catch{res.writeHead(404);res.end('Not found')}
})
server.listen(Number(process.env.LL3NN_REFERENCE_PORT||4179),'127.0.0.1',()=>console.log('Developer catalogue: http://127.0.0.1:'+server.address().port))
