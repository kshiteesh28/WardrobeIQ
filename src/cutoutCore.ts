import {isThermalPants,isThermalTop,type Item,type OutfitPiece} from './model.ts';
export const cutoutVersion=3;
export type CutoutIssue='Low resolution'|'Garment too small in frame'|'Garment touches photo edge'|'Background difficult to separate'|'Cutout needs visual review';
export interface GarmentCutout {version:number;status:'ready'|'review';issues:CutoutIssue[];photo?:string;imagePath?:string;sourcePath?:string}
// Keep the original cutout available to audit; never discard a good cached garment.
export const cutoutCurrent=(item:Item)=>!!item.cutout&&[1,2,cutoutVersion].includes(item.cutout.version)&&(!item.cutout.sourcePath||item.cutout.sourcePath===item.imagePath);
export const needsCutout=(item:Item)=>!!(item.photo||item.imagePath)&&(!cutoutCurrent(item)||item.cutout!.version<cutoutVersion||item.cutout?.status==='ready'&&!item.cutout.photo);
export const cutoutImage=(item:Item)=>cutoutCurrent(item)&&item.cutout?.status==='ready'&&(item.category!=='Shoes'||item.cutout.version===cutoutVersion)?item.cutout.photo:undefined;
export const photoReview=(item:Item)=>cutoutCurrent(item)?item.cutout?.issues||[]:[];
export const qualityAdvice:Record<CutoutIssue,string>={
 'Low resolution':'Use the camera at normal resolution, not a screenshot.',
 'Garment too small in frame':'Move closer so the garment fills most of the frame.',
 'Garment touches photo edge':'Include the entire garment, with space around sleeves and hems.',
 'Background difficult to separate':'The original photo is safer to use; a contrasting surface may help.',
 'Cutout needs visual review':'Compare the cutout with the saved original before replacing or recapturing it.'
};
export function inspectCutout(rgba:Uint8ClampedArray,width:number,height:number,originalWidth=width,originalHeight=height){
 if(width<1||height<1||rgba.length!==width*height*4)throw Error('Invalid segmentation output');
 let minX=width,minY=height,maxX=-1,maxY=-1,solid=0,uncertain=0,edge=0;
 const border=Math.max(1,Math.round(Math.min(width,height)*.015));
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const a=rgba[(y*width+x)*4+3];
  if(a>32&&a<192)uncertain++;
  if(a<128)continue;
  solid++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
  if(x<border||y<border||x>=width-border||y>=height-border)edge++;
 }
 const coverage=solid/(width*height),issues:CutoutIssue[]=[];
 if(Math.min(originalWidth,originalHeight)<320)issues.push('Low resolution');
 if(coverage<.04||coverage>.94||uncertain/(width*height)>.30)issues.push('Background difficult to separate');
 if(coverage>=.04&&Math.max((maxX-minX+1)/width,(maxY-minY+1)/height)<.48)issues.push('Garment too small in frame');
 if(solid&&edge/solid>.025)issues.push('Garment touches photo edge');
 const usable=solid>0&&coverage>=.04&&coverage<=.94&&uncertain/(width*height)<=.30;
 return {usable,issues,bounds:{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}};
}
// The segmentation worker is used as an alpha mask only. Copy RGB from the original
// photo and make the selected subject opaque, so light boards cannot bleach dark leather.
// A one-pixel fringe preserves subtle anti-aliasing outside the confirmed silhouette.
export function preserveForegroundColors(source:Uint8ClampedArray,matte:Uint8ClampedArray,width:number,height:number):Uint8ClampedArray{
 if(width<1||height<1||source.length!==width*height*4||matte.length!==source.length)throw Error('Invalid source or segmentation dimensions');
 const result=new Uint8ClampedArray(source);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4+3,a=matte[i];
  if(a>=128){result[i]=source[i];continue}
  let near=false;
  if(a>=96)for(let dy=-1;dy<=1&&!near;dy++)for(let dx=-1;dx<=1;dx++){
   const xx=x+dx,yy=y+dy;if(xx>=0&&xx<width&&yy>=0&&yy<height&&matte[(yy*width+xx)*4+3]>=128){near=true;break}
  }
  result[i]=near?Math.round(source[i]*a/255):0;
 }
 return result;
}
// The second view is aligned to the original before refinement. Border colors
// are sampled only from pixels both predictions identify as background.
export function refineMatte(source:Uint8ClampedArray,first:Uint8ClampedArray,second:Uint8ClampedArray,width:number,height:number,footwear:boolean){
 const n=width*height;if(n<1||source.length!==n*4||first.length!==source.length||second.length!==source.length)throw Error('Invalid refinement dimensions');
 const borderColors:number[][]=[];
 const stride=Math.max(1,Math.floor(Math.min(width,height)/12));
 for(let y=0;y<height;y+=stride)for(let x=0;x<width;x+=stride){
  if(x>stride&&y>stride&&x<width-2*stride&&y<height-2*stride)continue;
  const i=(y*width+x)*4;if(first[i+3]<25&&second[i+3]<25)borderColors.push([source[i],source[i+1],source[i+2]]);
 }
 const bg=new Uint8Array(n),mask=new Uint8Array(n),allow=new Uint8Array(n);
 const queue=new Int32Array(n);let tail=0;
 function neighbors(p:number,fn:(q:number)=>void){const x=p%width;if(x>0)fn(p-1);if(x+1<width)fn(p+1);if(p>=width)fn(p-width);if(p+width<n)fn(p+width)}
 for(let p=0;p<n;p++){
  const i=p*4,a=first[i+3],b=second[i+3],hi=Math.max(a,b);
  // Avoid using color alone to delete any garment: only low-consensus pixels qualify.
  if(Math.min(a,b)<100&&borderColors.length>=4){
   for(const c of borderColors){const dr=source[i]-c[0],dg=source[i+1]-c[1],db=source[i+2]-c[2];if(dr*dr+dg*dg+db*db<22*22){bg[p]=1;break}}
  }
  if(footwear){
   if(hi>=150||a>=105&&b>=105){mask[p]=1;queue[tail++]=p}
   allow[p]=hi>=65&&(!bg[p]||hi>=115)?1:0;
  }else if(a>=128)mask[p]=1;
 }
 if(footwear){
  // Connected low-confidence recovery preserves soles/laces; a second confident
  // shoe need not be connected to the first shoe.
  for(let head=0;head<tail;head++)neighbors(queue[head],q=>{if(!mask[q]&&allow[q]){mask[q]=1;queue[tail++]=q}});
 }else{
  // Only remove background-like, disputed pixels connected to the exterior.
  // Preserve the original garment's high-confidence interior and printed detail.
  tail=0;const seen=new Uint8Array(n);
  for(let p=0;p<n;p++)if(!mask[p]){seen[p]=1;queue[tail++]=p}
  for(let head=0;head<tail;head++)neighbors(queue[head],q=>{
   if(seen[q])return;const i=q*4+3;
   if(mask[q]&&bg[q]&&first[i]<215&&second[i]<80){mask[q]=0;seen[q]=1;queue[tail++]=q}
  });
 }
 // Identify disconnected specks without assuming footwear is one component.
 const visited=new Uint8Array(n),components:{pixels:number[];bg:number}[]=[];
 for(let p=0;p<n;p++)if(mask[p]&&!visited[p]){
  tail=1;queue[0]=p;visited[p]=1;let countBg=0;
  for(let head=0;head<tail;head++){const v=queue[head];countBg+=bg[v];neighbors(v,q=>{if(mask[q]&&!visited[q]){visited[q]=1;queue[tail++]=q}})}
  components.push({pixels:Array.from(queue.subarray(0,tail)),bg:countBg});
 }
 const largest=components.reduce((max,c)=>Math.max(max,c.pixels.length),0);
 for(const c of components)if(c.pixels.length<Math.max(6,largest*.008)&&(footwear||c.bg/c.pixels.length>.7))for(const p of c.pixels)mask[p]=0;
 // Fill only tiny enclosed gaps in footwear; do not bridge the space between shoes.
 if(footwear){
  visited.fill(0);
  for(let p=0;p<n;p++)if(!mask[p]&&!visited[p]){
   tail=1;queue[0]=p;visited[p]=1;let exterior=false,plausible=0;
   for(let head=0;head<tail;head++){const v=queue[head],x=v%width;if(x===0||x===width-1||v<width||v>=n-width)exterior=true;if(!bg[v]&&Math.max(first[v*4+3],second[v*4+3])>=35)plausible++;neighbors(v,q=>{if(!mask[q]&&!visited[q]){visited[q]=1;queue[tail++]=q}})}
   if(!exterior&&tail<=Math.max(5,largest*.012)&&plausible/tail>=.75)for(let k=0;k<tail;k++)mask[queue[k]]=1;
  }
 }
 const result=new Uint8ClampedArray(source.length);let baseline=0,removed=0,added=0,removedBackground=0,disputed=0;
 for(let p=0;p<n;p++){
  const i=p*4+3,old=first[i]>=128;if(old){baseline++;if(bg[p]&&first[i]>=215&&second[i]<40)disputed++}
  if(old&&!mask[p]){removed++;if(bg[p])removedBackground++}
  if(!old&&mask[p])added++;
  result[i]=mask[p]?255:0;
 }
 return {matte:result,baseline,removed,added,removedBackground,disputed};
}
export function confirmedClothingCleanup(stats:ReturnType<typeof refineMatte>){
 // Meaningful leaked background only. Never replace an already good cutout
 // for a trivial one-pixel fringe or a large/ambiguous silhouette change.
 return stats.baseline>0&&stats.removed>=Math.max(12,stats.baseline*.008)&&stats.removed/stats.baseline<=.20&&stats.removedBackground/stats.removed>=.85&&stats.added===0;
}
export function retainAuditedCutout(previous:GarmentCutout,suspicious:boolean):GarmentCutout{
 return {...previous,version:cutoutVersion,issues:suspicious?[...new Set([...previous.issues,'Cutout needs visual review' as const])]:previous.issues};
}
export interface BoardPiece {item:Item;role:OutfitPiece['role']}
export function boardPieces(items:Item[],pieces?:OutfitPiece[]):BoardPiece[]{
 const seen=new Set<string>();return items.flatMap(item=>{
  if(seen.has(item.id))return [];seen.add(item.id);
  const role=pieces?.find(p=>p.id===item.id)?.role||(isThermalTop(item)?'Thermal top':isThermalPants(item)?'Thermal pants':item.category==='Outerwear'?'Outer layer':item.category==='Bottom'?'Bottom':item.category==='Shoes'?'Shoes':item.category==='Accessory'?'Accessory':'Base');
  return role==='Thermal top'||role==='Thermal pants'?[]:[{item,role}];
 });
}
export interface BoardSlot extends BoardPiece {x:number;y:number;width:number;height:number}
export function boardLayout(pieces:BoardPiece[]){
 const tops=pieces.filter(p=>['Base','Midlayer','Outer layer'].includes(p.role)).sort((a,b)=>['Outer layer','Midlayer','Base'].indexOf(a.role)-['Outer layer','Midlayer','Base'].indexOf(b.role));
 const bottoms=pieces.filter(p=>p.role==='Bottom'),shoes=pieces.filter(p=>p.role==='Shoes'),accessories=pieces.filter(p=>p.role==='Accessory');
 const slots:BoardSlot[]=[];const width=720;
 // Coat at the back, base and midlayer offset so each layer remains visible.
 const upperHeight=tops.length?390:0, lowerHeight=bottoms.length||shoes.length?350:0;
 tops.forEach((p,i)=>{const n=tops.length;slots.push({...p,x:n===1?105:30+i*(n===2?250:340/Math.max(1,n-1)),y:20+Math.min(i,3)*35,width:n===1?510:n===2?410:340,height:340-Math.min(i,3)*23})});
 if(bottoms.length||shoes.length){
  const lower=[...bottoms,...shoes];const w=680/lower.length;
  lower.forEach((p,i)=>slots.push({...p,x:20+i*w,y:upperHeight+12+(p.role==='Shoes'?95:0),width:w-14,height:p.role==='Shoes'?220:330}));
 }
 const accessoryRows=Math.ceil(accessories.length/4);
 accessories.forEach((p,i)=>slots.push({...p,x:18+(i%4)*172,y:upperHeight+lowerHeight+10+Math.floor(i/4)*145,width:158,height:130}));
 return {width,height:Math.max(220,upperHeight+lowerHeight+accessoryRows*145+20),slots};
}
