import {isThermalPants,isThermalTop,type Item,type OutfitPiece} from './model.ts';
export const cutoutVersion=2;
export type CutoutIssue='Low resolution'|'Garment too small in frame'|'Garment touches photo edge'|'Background difficult to separate';
export interface GarmentCutout {version:number;status:'ready'|'review';issues:CutoutIssue[];photo?:string;imagePath?:string;sourcePath?:string}
// Version 2 fixes washed-out footwear. Retain other existing cutouts to avoid a costly
// full-wardrobe rescan; all newly generated or replaced photos use version 2.
export const cutoutCurrent=(item:Item)=>!!item.cutout&&(item.cutout.version===cutoutVersion||item.cutout.version===1&&item.category!=='Shoes')&&(!item.cutout.sourcePath||item.cutout.sourcePath===item.imagePath);
export const needsCutout=(item:Item)=>!!(item.photo||item.imagePath)&&(!cutoutCurrent(item)||item.cutout?.status==='ready'&&!item.cutout.photo);
export const cutoutImage=(item:Item)=>cutoutCurrent(item)&&item.cutout?.status==='ready'?item.cutout.photo:undefined;
export const photoReview=(item:Item)=>cutoutCurrent(item)?item.cutout?.issues||[]:[];
export const qualityAdvice:Record<CutoutIssue,string>={
 'Low resolution':'Use the camera at normal resolution, not a screenshot.',
 'Garment too small in frame':'Move closer so the garment fills most of the frame.',
 'Garment touches photo edge':'Include the entire garment, with space around sleeves and hems.',
 'Background difficult to separate':'Lay it on a contrasting, uncluttered surface in even light.'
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
