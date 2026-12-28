import {useState} from 'react';
import type {Outfit} from './model.ts';
import {initialRotation,nextCandidate,outfitKey,rotate,type Rotation} from './rotation.ts';
export function RecommendationGrid({pool,limit,initial,eligible,render}:{pool:Outfit[];limit:number;initial?:Outfit[];eligible?:(candidate:Outfit,current:Outfit)=>boolean;render:(outfit:Outfit,key:string,onNext:()=>void,canNext:boolean)=>React.ReactNode}){
 const [selection,setSelection]=useState<Rotation>(()=>initialRotation(initial||pool,limit));
 const available=new Set(pool.map(outfitKey));
 // Recover if availability changes while retaining rejected choices and occupied slots.
 const active=selection.slots.every(id=>available.has(id))&&selection.slots.length?selection:initialRotation(initial||pool,limit);
 return <div className="outfit-grid">{active.slots.map((key,index)=>{
  const outfit=pool.find(o=>outfitKey(o)===key);if(!outfit)return null;
  return <div key={index}>{render(outfit,key,()=>setSelection(rotate(pool,active,index,eligible)),!!nextCandidate(pool,active,index,eligible))}</div>
 })}</div>;
}
