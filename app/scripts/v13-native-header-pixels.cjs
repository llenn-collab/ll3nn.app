const fs=require('node:fs'),path=require('node:path'),{inflateSync}=require('node:zlib'),assert=require('node:assert/strict')
function decode(filename){
 const b=fs.readFileSync(filename);assert.equal(b.subarray(1,4).toString(),'PNG');
 let pos=8,w,h,depth,color,interlace,idat=[];
 while(pos<b.length){let n=b.readUInt32BE(pos),tag=b.subarray(pos+4,pos+8).toString(),d=b.subarray(pos+8,pos+8+n);pos+=12+n;if(tag==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);depth=d[8];color=d[9];interlace=d[12];}if(tag==='IDAT')idat.push(d);}
 assert(depth===8&&[2,6].includes(color)&&interlace===0, 'unsupported fixture PNG '+[depth,color,interlace]);
 const stride=w*(color===6?4:3),channels=color===6?4:3,rows=inflateSync(Buffer.concat(idat)),pixels=Buffer.alloc(stride*h);
 let read=0;
 const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
 for(let y=0;y<h;y++){const f=rows[read++];assert(f<5);for(let x=0;x<stride;x++){const at=y*stride+x,left=x>=channels?pixels[at-channels]:0,up=y?pixels[at-stride]:0,ul=y&&x>=channels?pixels[at-stride-channels]:0;const add=f===0?0:f===1?left:f===2?up:f===3?Math.floor((left+up)/2):paeth(left,up,ul);pixels[at]=(rows[read++]+add)&255}}
 return {w,h,channels,pixels};
}
function lights(png){
 const {w,h,channels,pixels}=decode(png),roiW=Math.min(w,170),roiH=Math.min(h,130);
 const masks={red:(r,g,b)=>r>215&&g<150&&b<160,yellow:(r,g,b)=>r>210&&g>160&&b<80,green:(r,g,b)=>g>r+12&&g>b+12&&g>100};
 const out={};
 for(const [label,test] of Object.entries(masks)){
  const marked=new Uint8Array(roiW*roiH);
  for(let y=0;y<roiH;y++)for(let x=0;x<roiW;x++){const i=(y*w+x)*channels;if(test(pixels[i],pixels[i+1],pixels[i+2]))marked[y*roiW+x]=1}
  const comps=[];
  for(let i=0;i<marked.length;i++)if(marked[i]){marked[i]=0;const stack=[i];let count=0,left=Infinity,right=-1,top=Infinity,bottom=-1;while(stack.length){const n=stack.pop(),x=n%roiW,y=Math.floor(n/roiW);count++;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);for(const [xx,yy] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){if(xx<0||yy<0||xx>=roiW||yy>=roiH)continue;const q=yy*roiW+xx;if(marked[q]){marked[q]=0;stack.push(q)}}}const width=right-left+1,height=bottom-top+1;if(width>=12&&width<=42&&height>=12&&height<=42&&count>=100&&(label!=='green'||(left>=110&&right<=165)))comps.push({left,right,top,bottom,width,height,count});}
  out[label]=comps.sort((a,b)=>b.count-a.count);
 }
 return {filename:path.basename(png),w,h,components:out};
}

module.exports={lights}
