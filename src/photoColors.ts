import {colors,palette,type Color} from './model.ts';
export type DetectedColor={color:Color;hex:string;share:number};
type RGB=[number,number,number];
const rgb=(hex:string):RGB=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as RGB;
const distance=(a:RGB,b:RGB)=>{const mean=(a[0]+b[0])/2;return (2+mean/256)*(a[0]-b[0])**2+4*(a[1]-b[1])**2+(2+(255-mean)/256)*(a[2]-b[2])**2};
const swatches=colors.map(color=>({color,value:rgb(palette[color])}));
const hex=(v:RGB)=>'#'+v.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
export function detectColors(pixels:Uint8ClampedArray,width:number,height:number):DetectedColor[]{
 const total=width*height;if(!total||pixels.length<total*4)return [];
 const at=(i:number):RGB=>[pixels[i*4],pixels[i*4+1],pixels[i*4+2]];
 const excluded=backgroundMask(pixels,width,height);
 const bins=new Map<Color,{n:number;sum:RGB}>();
 let count=0;
 for(let y=Math.floor(height*.12);y<Math.ceil(height*.88);y++)for(let x=Math.floor(width*.12);x<Math.ceil(width*.88);x++){
  const i=y*width+x;if(excluded[i]||pixels[i*4+3]<128)continue;
  const v=at(i);let best=swatches[0],d=Infinity;for(const c of swatches){const next=distance(c.value,v);if(next<d){best=c;d=next}}
  const bin=bins.get(best.color)||{n:0,sum:[0,0,0]};bin.n++;for(let k=0;k<3;k++)bin.sum[k]+=v[k];bins.set(best.color,bin);count++;
 }
 return [...bins].sort((a,b)=>b[1].n-a[1].n).slice(0,5).filter(([,b],i)=>i===0||b.n/count>=.08).map(([color,b])=>({color,hex:hex(b.sum.map(x=>x/b.n) as RGB),share:Math.round(b.n/count*100)}));
}

export function backgroundMask(pixels:Uint8ClampedArray,width:number,height:number){
 const total=width*height;
 const at=(i:number):RGB=>[pixels[i*4],pixels[i*4+1],pixels[i*4+2]];
 // Remove a nearly uniform backdrop connected to the border, not interior print colors.
 const corners=[0,width-1,(height-1)*width,total-1].map(at);
 const background=corners.find(c=>corners.filter(x=>distance(c,x)<1500).length>=3);
 const excluded=new Uint8Array(total);
 if(background){
  const queue:number[]=[];const visit=(i:number)=>{if(!excluded[i]&&distance(at(i),background)<2200){excluded[i]=1;queue.push(i)}};
  for(let x=0;x<width;x++){visit(x);visit((height-1)*width+x)}for(let y=0;y<height;y++){visit(y*width);visit(y*width+width-1)}
  for(let j=0;j<queue.length;j++){const i=queue[j],x=i%width,y=Math.floor(i/width);if(x)visit(i-1);if(x<width-1)visit(i+1);if(y)visit(i-width);if(y<height-1)visit(i+width)}
  if(queue.length>total*.93)excluded.fill(0);
 }
 return excluded;
}
