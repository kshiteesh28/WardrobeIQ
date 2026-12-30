import {useEffect,useRef,useState} from 'react';
import {boardLayout,boardPieces,cutoutImage,type BoardSlot} from './cutoutCore.ts';
import {colorOf,type Item,type OutfitPiece} from './model.ts';

async function loadImage(src:string|undefined):Promise<HTMLImageElement|undefined>{
 if(!src)return undefined;
 const img=new Image();img.src=src;try{await img.decode();return img}catch{return undefined}
}
function drawItem(ctx:CanvasRenderingContext2D,slot:BoardSlot,img:HTMLImageElement|undefined,cutout:boolean){
 const {x,y,width,height,item}=slot;
 if(!img){
  ctx.fillStyle='#f9f6ee';ctx.fillRect(x+10,y+10,width-20,height-20);
  ctx.fillStyle=colorOf(item);ctx.fillRect(x+width*.18,y+height*.16,width*.64,height*.52);
  ctx.fillStyle='#49443c';ctx.font='600 18px sans-serif';ctx.textAlign='center';ctx.fillText(item.kind,x+width/2,y+height*.82,width-20);return;
 }
 const ratio=Math.min((width-16)/img.naturalWidth,(height-16)/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;
 const left=x+(width-w)/2,top=y+(height-h)/2;
 ctx.save();ctx.shadowColor='rgba(48,34,20,.20)';ctx.shadowBlur=cutout?14:7;ctx.shadowOffsetY=5;
 if(!cutout){ctx.fillStyle='#fff';ctx.fillRect(left-4,top-4,w+8,h+8);ctx.shadowColor='transparent'}
 ctx.drawImage(img,left,top,w,h);ctx.restore();
}
// One canvas is the complete look. No generated garments or per-outfit model calls.
export function OutfitBoard({items,pieces}:{items:Item[];pieces?:OutfitPiece[]}){
 const visible=boardPieces(items,pieces),layout=boardLayout(visible),ref=useRef<HTMLCanvasElement>(null);
 const [drawn,setDrawn]=useState(false);
 const parts=visible.flatMap(({item,role})=>[item.id,role,item.name,item.kind,colorOf(item),item.imagePath,item.photo,item.cutout?.photo,item.cutout?.sourcePath,item.cutout?.version,item.cutout?.status]);
 const previous=useRef<typeof parts>([]);
 if(previous.current.length!==parts.length||parts.some((v,i)=>v!==previous.current[i]))previous.current=parts;
 const key=previous.current;
 useEffect(()=>{
  let cancelled=false;const canvas=ref.current;if(!canvas)return;
  setDrawn(false);
  const draw=async()=>{
   const assets=await Promise.all(layout.slots.map(async slot=>{
    const transparent=cutoutImage(slot.item);const cut=await loadImage(transparent);
    return {slot,img:cut||await loadImage(slot.item.photo),cutout:!!cut};
   }));
   if(cancelled)return;const ctx=canvas.getContext('2d');if(!ctx)return;
   canvas.width=layout.width;canvas.height=layout.height;
   ctx.fillStyle='#eee9df';ctx.fillRect(0,0,layout.width,layout.height);
   assets.forEach(({slot,img,cutout})=>drawItem(ctx,slot,img,cutout));setDrawn(true);
  };
  void draw();return()=>{cancelled=true};
 },[key]);
 const originals=visible.filter(p=>!cutoutImage(p.item)&&p.item.photo).length,missing=visible.filter(p=>!p.item.photo&&!cutoutImage(p.item)).length;
 return <figure className="outfit-board"><canvas ref={ref} width={layout.width} height={layout.height} role="img" aria-label={'Outfit board: '+visible.map(p=>p.item.name).join(', ')} style={{aspectRatio:layout.width+'/'+layout.height}}/>{!drawn&&<figcaption>Composing outfit…</figcaption>}{drawn&&(originals>0||missing>0)&&<figcaption>{originals>0?'Original photos shown until cutouts are ready. ':''}{missing>0?'Some garment photos are unavailable.':''}</figcaption>}</figure>
}
export function OutfitInstructions({items,pieces,onReplacePiece,onExcludePiece}:{items:Item[];pieces?:OutfitPiece[];onReplacePiece?:(item:Item)=>void;onExcludePiece?:(item:Item)=>void}){
 const visible=boardPieces(items,pieces),hidden=items.filter(i=>!visible.some(p=>p.item.id===i.id));
 const actions=(item:Item)=>(onReplacePiece||onExcludePiece)&&<div className="piece-actions">{onReplacePiece&&<button type="button" className="btn secondary compact" aria-label={'Replace '+item.name} onClick={()=>onReplacePiece(item)}>Replace</button>}{onExcludePiece&&<button type="button" className="btn secondary compact" aria-label={'Exclude '+item.name} onClick={()=>onExcludePiece(item)}>Exclude</button>}</div>;
 return <div className="outfit-instructions"><h4>{pieces?.some(p=>p.wear)?'How to wear':'Outfit pieces'}</h4><ul>{visible.map(({item,role})=><li key={item.id}><span>{role}</span><strong>{item.name}</strong>{pieces?.find(p=>p.id===item.id)?.wear&&<p>{pieces.find(p=>p.id===item.id)?.wear}</p>}{actions(item)}</li>)}</ul>{hidden.length>0&&<div className="thermal-note"><strong>Hidden winter layers</strong><p>{hidden.map(i=>i.name).join(' + ')} — underneath the visible clothes.</p>{hidden.map(item=>(onReplacePiece||onExcludePiece)&&<div key={item.id}><strong>{item.name}</strong>{actions(item)}</div>)}</div>}</div>
}

export function OutfitPresentation({items,pieces}:{items:Item[];pieces?:OutfitPiece[]}){
 return <div className="outfit-presentation"><OutfitBoard items={items} pieces={pieces}/><OutfitInstructions items={items} pieces={pieces}/></div>
}
export function outfitPhotoNote(items:Item[],pieces?:OutfitPiece[]){
 const visible=boardPieces(items,pieces);
 return [visible.some(p=>!cutoutImage(p.item)&&p.item.photo)?'Original photos shown until cutouts are ready.':'',visible.some(p=>!p.item.photo&&!cutoutImage(p.item))?'Some garment photos are unavailable.':''].filter(Boolean).join(' ');
}
