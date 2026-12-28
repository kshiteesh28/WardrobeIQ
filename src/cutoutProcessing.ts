import {cutoutVersion,inspectCutout,preserveForegroundColors,type GarmentCutout} from './cutoutCore.ts';
let worker:Worker|undefined;
type Matte={data:Uint8ClampedArray;width:number;height:number};
function matte(photo:string,progress:(message:string)=>void):Promise<Matte>{
 return new Promise((resolve,reject)=>{
  try{worker??=new Worker(new URL('./cutout.worker.ts',import.meta.url),{type:'module'})}catch(e){reject(e);return}
  const w=worker;
  const finish=()=>{clearTimeout(timer);w.removeEventListener('message',message);w.removeEventListener('error',fail)};
  function fail(){finish();w.terminate();if(worker===w)worker=undefined;reject(Error('Background removal unavailable. Retry in Settings.'))}
  function message(e:MessageEvent){if(e.data.progress)progress(e.data.progress);else if(e.data.result){finish();resolve(e.data.result)}else fail()}
  const timer=setTimeout(fail,240000);
  w.addEventListener('message',message);w.addEventListener('error',fail);w.postMessage({photo});
 });
}
export function releaseCutoutWorker(){worker?.terminate();worker=undefined}
export async function prepareCutout(photo:string,progress:(message:string)=>void):Promise<GarmentCutout>{
 const img=new Image();img.src=photo;await img.decode();
 const input=document.createElement('canvas'),scale=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight));input.width=Math.max(1,Math.round(img.naturalWidth*scale));input.height=Math.max(1,Math.round(img.naturalHeight*scale));
 input.getContext('2d')!.drawImage(img,0,0,input.width,input.height);
 const {data,width,height}=await matte(input.toDataURL('image/png'),progress);
 const checked=inspectCutout(data,width,height,img.naturalWidth,img.naturalHeight);
 if(!checked.usable)return {version:cutoutVersion,status:'review',issues:checked.issues};
 const full=document.createElement('canvas');full.width=width;full.height=height;
 const ctx=full.getContext('2d')!;ctx.drawImage(img,0,0,width,height);
 const original=ctx.getImageData(0,0,width,height);
 const corrected=preserveForegroundColors(original.data,data,width,height);
 ctx.putImageData(new ImageData(new Uint8ClampedArray(corrected),width,height),0,0);
 const b=checked.bounds,pad=Math.round(Math.max(b.width,b.height)*.035),x=Math.max(0,b.x-pad),y=Math.max(0,b.y-pad),w=Math.min(width-x,b.width+pad*2),h=Math.min(height-y,b.height+pad*2);
 const output=document.createElement('canvas'),ratio=Math.min(1,640/Math.max(w,h));output.width=Math.max(1,Math.round(w*ratio));output.height=Math.max(1,Math.round(h*ratio));output.getContext('2d')!.drawImage(full,x,y,w,h,0,0,output.width,output.height);
 // Lossless encoding avoids further color or lighting changes after masking.
 const encoded=output.toDataURL('image/png');
 return {version:cutoutVersion,status:'ready',issues:checked.issues,photo:encoded};
}
