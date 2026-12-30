import {useState} from 'react';
import type {Outfit} from './model.ts';
import {initialRotation,nextCandidate,outfitKey,rotate,replaceSlot,type Rotation} from './rotation.ts';
export function RecommendationGrid({pool,limit,initial,eligible,render}:{pool:Outfit[];limit:number;initial?:Outfit[];eligible?:(candidate:Outfit,current:Outfit)=>boolean;render:(outfit:Outfit,key:string,onNext:()=>void,canNext:boolean,onReplace:(next:Outfit)=>boolean)=>React.ReactNode}){
 const [selection,setSelection]=useState<Rotation>(()=>initialRotation(initial||pool,limit));
 const [edits,setEdits]=useState<Outfit[]>([]);
 const combined=[...edits,...pool.filter(o=>!edits.some(e=>outfitKey(e)===outfitKey(o)))];
 const available=new Set(combined.map(outfitKey));
 const active=selection.slots.every(id=>available.has(id))&&selection.slots.length?selection:initialRotation(initial||pool,limit);
 return <div className="outfit-grid">{active.slots.map((key,index)=>{
  const outfit=combined.find(o=>outfitKey(o)===key);if(!outfit)return null;
  const replace=(next:Outfit)=>{
   const updated=replaceSlot(combined,active,index,next);if(updated===active)return false;
   setEdits(prev=>[next,...prev.filter(o=>outfitKey(o)!==outfitKey(next))]);setSelection(updated);return true;
  };
  return <div key={index}>{render(outfit,key,()=>setSelection(rotate(combined,active,index,eligible)),!!nextCandidate(combined,active,index,eligible),replace)}</div>
 })}</div>;
}
