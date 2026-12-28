import {cutoutVersion,inspectCutout,preserveForegroundColors,refineMatte,confirmedClothingCleanup,retainAuditedCutout,type GarmentCutout} from './cutoutCore.ts';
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
function canvas(width:number,height:number){const c=document.createElement('canvas');c.width=width;c.height=height;return c}
async function image(src:string){const img=new Image();img.src=src;await img.decode();return img}
function render(original:Uint8ClampedArray,data:Uint8ClampedArray,width:number,height:number,checked:ReturnType<typeof inspectCutout>){
 const full=canvas(width,height),ctx=full.getContext('2d')!;
 const corrected=preserveForegroundColors(original,data,width,height);
 ctx.putImageData(new ImageData(new Uint8ClampedArray(corrected),width,height),0,0);
 const b=checked.bounds,pad=Math.round(Math.max(b.width,b.height)*.035),x=Math.max(0,b.x-pad),y=Math.max(0,b.y-pad),w=Math.min(width-x,b.width+pad*2),h=Math.min(height-y,b.height+pad*2);
 const ratio=Math.min(1,640/Math.max(w,h)),output=canvas(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)));
 output.getContext('2d')!.drawImage(full,x,y,w,h,0,0,output.width,output.height);
 return output;
}
async function matchesLegacy(previous:string,baseline:HTMLCanvasElement){
 // Existing crops may have come from a different photo orientation or model.
 // Only replace if the reconstructed legacy silhouette is actually comparable.
 const img=await image(previous);
 if(Math.abs(Math.log((img.width/img.height)/(baseline.width/baseline.height)))>.05)return false;
 const a=canvas(96,96),b=canvas(96,96),ac=a.getContext('2d')!,bc=b.getContext('2d')!;
 ac.drawImage(img,0,0,96,96);bc.drawImage(baseline,0,0,96,96);
 const l=ac.getImageData(0,0,96,96).data,r=bc.getImageData(0,0,96,96).data;
 let both=0,union=0,mismatch=0;
 for(let i=0;i<l.length;i+=4){const x=l[i+3]>=128,y=r[i+3]>=128;if(x||y)union++;if(x&&y){both++;if(Math.abs(l[i]-r[i])+Math.abs(l[i+1]-r[i+1])+Math.abs(l[i+2]-r[i+2])>90)mismatch++}}
 return union>0&&both/union>.94&&mismatch/Math.max(1,both)<.08;
}
export async function prepareCutout(photo:string,progress:(message:string)=>void,footwear=false,previous?:GarmentCutout):Promise<GarmentCutout>{
 const img=await image(photo),scale=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight));
 const input=canvas(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)));
 input.getContext('2d')!.drawImage(img,0,0,input.width,input.height);
 const {data,width,height}=await matte(input.toDataURL('image/png'),progress);
 const checked=inspectCutout(data,width,height,img.naturalWidth,img.naturalHeight);
 const full=canvas(width,height),ctx=full.getContext('2d')!;ctx.drawImage(img,0,0,width,height);
 const original=ctx.getImageData(0,0,width,height).data;
 // Padded mirrored inference reduces framing bias and reveals missing soles or
 // disputed background. The padding is sampled from the source corners.
 progress('Checking the complete silhouette…');
 const pad=Math.max(12,Math.round(Math.max(input.width,input.height)*.10)),view=canvas(input.width+2*pad,input.height+2*pad),vc=view.getContext('2d')!;
 const pixels=input.getContext('2d')!.getImageData(0,0,input.width,input.height).data;
 const corners=[0,(input.width-1)*4,(input.width*(input.height-1))*4,(input.width*input.height-1)*4];
 const rgb=[0,1,2].map(c=>Math.round(corners.reduce((sum,i)=>sum+pixels[i+c],0)/4));
 vc.fillStyle='rgb('+rgb.join(',')+')';vc.fillRect(0,0,view.width,view.height);
 vc.save();vc.translate(view.width,0);vc.scale(-1,1);vc.drawImage(input,pad,pad);vc.restore();
 const alt=await matte(view.toDataURL('image/png'),progress);
 const altCanvas=canvas(alt.width,alt.height),altCtx=altCanvas.getContext('2d')!;
 altCtx.putImageData(new ImageData(new Uint8ClampedArray(alt.data),alt.width,alt.height),0,0);
 const aligned=canvas(width,height),alignedCtx=aligned.getContext('2d')!;
 alignedCtx.translate(width,0);alignedCtx.scale(-1,1);
 alignedCtx.drawImage(altCanvas,pad*alt.width/view.width,pad*alt.height/view.height,input.width*alt.width/view.width,input.height*alt.height/view.height,0,0,width,height);
 const second=alignedCtx.getImageData(0,0,width,height).data;
 const stats=refineMatte(original,data,second,width,height,footwear);
 const refined=inspectCutout(stats.matte,width,height,img.naturalWidth,img.naturalHeight);
 const review:GarmentCutout={version:cutoutVersion,status:'review',issues:[...new Set([...refined.issues,'Cutout needs visual review' as const])]};
 if(footwear){
  // Avoid displaying a badly truncated or unreliable silhouette. The original
  // remains available on the outfit board if predictions are too uncertain.
  if(!refined.usable||!stats.baseline||stats.added>stats.baseline*.85||stats.removed>stats.baseline*.12)return review;
  return {version:cutoutVersion,status:'ready',issues:refined.issues,photo:render(original,stats.matte,width,height,refined).toDataURL('image/png')};
 }
 const cleanup=refined.usable&&checked.usable&&confirmedClothingCleanup(stats);
 if(previous?.status==='ready'&&previous.photo){
  let confirmed=false;
  if(cleanup)try{confirmed=await matchesLegacy(previous.photo,render(original,data,width,height,checked))}catch{/* retain cached image */}
  if(confirmed)return {version:cutoutVersion,status:'ready',issues:refined.issues,photo:render(original,stats.matte,width,height,refined).toDataURL('image/png')};
  // The original PNG and cloud object are reused byte-for-byte unless a
  // substantial, well-supported defect was found and matched the saved crop.
  const suspicious=!checked.usable||cleanup||stats.removed>Math.max(12,stats.baseline*.025)||stats.disputed>Math.max(12,stats.baseline*.025);
  return retainAuditedCutout(previous,suspicious);
 }
 if(!checked.usable)return review;
 return {version:cutoutVersion,status:'ready',issues:cleanup?refined.issues:checked.issues,photo:render(original,cleanup?stats.matte:data,width,height,cleanup?refined:checked).toDataURL('image/png')};
}
