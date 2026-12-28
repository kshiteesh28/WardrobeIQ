import {visibleIdentity} from './diversity.ts';
import type {Outfit} from './model.ts';
export const outfitKey=(o:Outfit)=>o.occasion+'|'+o.ids.join('|');
export type Rotation={slots:string[];rejected:string[]};
export const initialRotation=(pool:Outfit[],limit:number):Rotation=>({slots:pool.slice(0,limit).map(outfitKey),rejected:[]});
export const nextCandidate=(pool:Outfit[],rotation:Rotation,slot:number,eligible?:(candidate:Outfit,current:Outfit)=>boolean)=>{
 const current=pool.find(o=>outfitKey(o)===rotation.slots[slot]);
 const forbidden=new Set([...rotation.slots,...rotation.rejected]);
 const visible=new Set(pool.filter(o=>forbidden.has(outfitKey(o))).map(visibleIdentity));
 return current&&pool.find(o=>!forbidden.has(outfitKey(o))&&!visible.has(visibleIdentity(o))&&(!eligible||eligible(o,current)));
};
export function rotate(pool:Outfit[],rotation:Rotation,slot:number,eligible?:(candidate:Outfit,current:Outfit)=>boolean):Rotation{
 const next=nextCandidate(pool,rotation,slot,eligible);if(!next)return rotation;
 return {slots:rotation.slots.map((key,i)=>i===slot?outfitKey(next):key),rejected:[...rotation.rejected,rotation.slots[slot]]};
}
