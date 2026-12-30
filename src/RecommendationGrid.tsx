import {useState} from 'react';
import type {Item,Outfit} from './model.ts';
import {initialRotation,nextCandidate,outfitKey,rotate,replaceSlot,type Rotation} from './rotation.ts';
export function RecommendationGrid({pool,limit,initial,eligible,render,items}:{pool:Outfit[];items:Item[];limit:number;initial?:Outfit[];eligible?:(candidate:Outfit,current:Outfit)=>boolean;render:(outfit:Outfit,key:string,onNext:()=>void,canNext:boolean,onReplace:(next:Outfit)=>boolean)=>React.ReactNode}){
 const index=new Map(items.map(i=>[i.id,i]));
 const [selection,setSelection]=useState<Rotation>(()=>initialRotation(initial||pool,limit,index));
 const [edits,setEdits]=useState<Outfit[]>([]);
 const combined=[...edits,...pool.filter(o=>!edits.some(e=>outfitKey(e)===outfitKey(o)))];
 const available=new Set(combined.map(outfitKey));
 const active=selection.slots.every(id=>available.has(id))&&selection.slots.length?selection:initialRotation(initial||pool,limit,index);
 return <div className="outfit-grid">{active.slots.map((key,slot)=>{
  const outfit=combined.find(o=>outfitKey(o)===key);if(!outfit)return null;
  const replace=(next:Outfit)=>{
   const updated=replaceSlot(combined,active,slot,next,index);if(updated===active)return false;
   setEdits(prev=>[next,...prev.filter(o=>outfitKey(o)!==outfitKey(next))]);setSelection(updated);return true;
  };
  return <div key={slot}>{render(outfit,key,()=>setSelection(rotate(combined,active,slot,eligible,index)),!!nextCandidate(combined,active,slot,eligible,index),replace)}</div>
 })}</div>;
}
