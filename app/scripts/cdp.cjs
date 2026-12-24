const {readFileSync,writeFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
async function connect(log,target="index.html"){
 let url
 for(let i=0;i<80;i++){
  try{url=readFileSync(log,'utf8').match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1]}catch{}
  if(url)break;await delay(100)
 }
 if(!url)throw Error('DevTools endpoint missing')
 const base=new URL(url);base.protocol='http:';base.pathname='/json/list'
 let page
 for(let i=0;i<80;i++){
  try{page=(await(await fetch(base)).json()).find(t=>t.type==='page'&&t.url.includes(target))}catch{}
  if(page)break;await delay(100)
 }
 if(!page)throw Error('App page not found')
 const ws=new WebSocket(page.webSocketDebuggerUrl)
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j})
 let id=0;const pending=new Map();const errors=[]
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(m.error.message)):resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails)}
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));setTimeout(()=>{if(pending.delete(n))reject(Error('CDP timeout '+method))},10000).unref()})
 const evaluate=async expression=>{const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value}
 const wait=async(expression)=>{for(let i=0;i<100;i++){const value=await evaluate(expression);if(value)return value;await delay(100)}throw Error('Timed out: '+expression)}
 const point=async selector=>{const r=await evaluate('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');assert(r,'Missing '+selector);return r}
 const mouse=async(type,p,options={})=>call('Input.dispatchMouseEvent',{type,x:p.x,y:p.y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1,...options})
 const click=async p=>{if(typeof p==='string')p=await point(p);await mouse('mousePressed',p);await mouse('mouseReleased',p);await delay(80)}
 const doubleClick=async p=>{if(typeof p==='string')p=await point(p);await mouse('mousePressed',p);await mouse('mouseReleased',p);await mouse('mousePressed',p,{clickCount:2});await mouse('mouseReleased',p,{clickCount:2});await delay(100)}
 const key=async(key,code,modifiers=0)=>{await call('Input.dispatchKeyEvent',{type:'rawKeyDown',key,code,modifiers});await call('Input.dispatchKeyEvent',{type:'keyUp',key,code,modifiers});await delay(80)}
 const type=async text=>{await call('Input.insertText',{text});await delay(100)}
 const screenshot=async path=>{const image=await call('Page.captureScreenshot',{format:'png'});writeFileSync(path,Buffer.from(image.data,'base64'))}
 await call('Runtime.enable');await call('Page.enable')
 return {call,evaluate,wait,point,mouse,click,doubleClick,key,type,screenshot,errors,close:()=>ws.close()}
}
module.exports={connect,delay}
