import {upperIdentity} from './diversity.ts';
import type {Item,Outfit} from './model.ts';
export const outfitKey=(o:Outfit)=>o.occasion+'|'+o.ids.join('|');
export type Rotation={slots:string[];rejected:string[]};
type GarmentIndex=ReadonlyMap<string,Item>;
export const initialRotation=(pool:Outfit[],limit:number,items?:GarmentIndex):Rotation=>{
 const seen=new Set<string>();
 return {slots:pool.filter(o=>{const key=upperIdentity(o,items);if(seen.has(key))return false;seen.add(key);return true}).slice(0,limit).map(outfitKey),rejected:[]};
};
export const nextCandidate=(pool:Outfit[],rotation:Rotation,slot:number,eligible?:(candidate:Outfit,current:Outfit)=>boolean,items?:GarmentIndex)=>{
 const current=pool.find(o=>outfitKey(o)===rotation.slots[slot]);
 const forbidden=new Set([...rotation.slots,...rotation.rejected]);
 const visible=new Set(pool.filter(o=>forbidden.has(outfitKey(o))).map(o=>upperIdentity(o,items)));
 return current&&pool.find(o=>!forbidden.has(outfitKey(o))&&!visible.has(upperIdentity(o,items))&&(!eligible||eligible(o,current)));
};
export function rotate(pool:Outfit[],rotation:Rotation,slot:number,eligible?:(candidate:Outfit,current:Outfit)=>boolean,items?:GarmentIndex):Rotation{
 const next=nextCandidate(pool,rotation,slot,eligible,items);if(!next)return rotation;
 return {slots:rotation.slots.map((key,i)=>i===slot?outfitKey(next):key),rejected:[...rotation.rejected,rotation.slots[slot]]};
}

// Ratings, saved outfits, wear logs and photo cutout updates do not invalidate
// the current recommendations. Actual garment/profile edits do.
export function planningKey(state:import('./model.ts').State){
 return JSON.stringify([state.profile.height,state.profile.proportions,state.profile.style,state.items.map(({photo,cutout,imagePath,recognitionNote,...item})=>item).sort((a,b)=>a.id.localeCompare(b.id))],(_,value)=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))):value);
}
export function replaceSlot(pool:Outfit[],rotation:Rotation,slot:number,next:Outfit,items?:GarmentIndex):Rotation{
 if(slot<0||slot>=rotation.slots.length)return rotation;
 const key=outfitKey(next);
 if(rotation.slots.some((id,i)=>i!==slot&&(id===key||pool.some(o=>outfitKey(o)===id&&upperIdentity(o,items)===upperIdentity(next,items)))))return rotation;
 return {...rotation,slots:rotation.slots.map((id,i)=>i===slot?key:id),rejected:[...new Set([...rotation.rejected.filter(id=>id!==key),rotation.slots[slot]])].filter(id=>id!==key)};
}
