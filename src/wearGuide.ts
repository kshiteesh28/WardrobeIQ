import {baseKind,hasShirtCollar,type Item,type Occasion} from './model.ts';
import type {LayerStack} from './layering.ts';

const formal=new Set<Occasion>(['Formal','Interview','Business']);
const polished=new Set<Occasion>(['Smart casual','Date','Dinner date','Party','Nightclub','Coffee date']);
const longSleeve=(i:Item)=>i.kind==='Full-sleeve shirt'||i.analysis?.sleeve==='long';
export function baseWear(stack:LayerStack,bottom:Item,occasion:Occasion,temp:number,height:number,proportions=true){
 const {base,mid,outer}=stack;
 const shirt=baseKind(base.kind)==='Shirt'||base.kind==='Overshirt';
 const collar=hasShirtCollar(base)||base.kind==='Overshirt'||base.kind==='Polo';
 const dressy=formal.has(occasion);
 const tailored=['Trousers','Chinos'].includes(bottom.kind);
 const relaxed=base.fit==='Oversized'||base.fit==='Relaxed'||base.analysis?.cut==='boxy';
 const cropped=base.analysis?.length==='cropped';
 const long=base.analysis?.length==='longline';
 const highRise=bottom.analysis?.rise==='high-rise';
 const shorter=proportions&&height<170;
 const openLayer=mid&&(baseKind(mid.kind)==='Shirt'||mid.kind==='Overshirt')||outer?.kind==='Overshirt';
 const knit=mid&&['Sweater','Sweatshirt','Knit vest'].includes(mid.kind);
 if(base.kind==='Thermal top')return 'Tuck fully into the waistband; keep it hidden beneath the insulating layer.';
 let tuck:string;
 if(base.kind==='Oversized T-shirt'||['Sweatshirt','Hoodie','Sweater','Knit vest'].includes(base.kind))tuck='Leave untucked; keep the hem sitting naturally, without bunching.';
 else if(collar&&(dressy||knit||tailored&&polished.has(occasion)&&!relaxed||long&&!cropped))tuck='Full tuck; smooth excess fabric around the waistband.';
 else if(!cropped&&!openLayer&&!dressy&&relaxed&&tailored&&temp>=12)tuck='Front tuck (semi-tuck) a small section at the center; leave the sides and back loose.';
 else if(!cropped&&!relaxed&&tailored&&(shorter||highRise||polished.has(occasion)))tuck='Full tuck for a clean waistline; avoid excess fabric.';
 else if(!cropped&&!relaxed&&openLayer)tuck=shorter?'Full tuck beneath the open layer to define the waist.':'Leave untucked if the hem is short; keep it above the outer shirt hem.';
 else tuck=long?'Full tuck if the hem hangs below the hips; otherwise leave untucked.':'Leave untucked; the hem should finish around the upper-to-mid fly, not cover the entire fly.';
 const neck=collar?(mid?.kind==='Sweatshirt'?' Keep the collar visible above the sweatshirt neckline, with the top shirt button open.':dressy?' Keep the collar neat and button appropriately for the dress code.':' Leave the top button open; avoid an excessively deep neckline.'):'';
 const sleeve=shirt&&longSleeve(base)?(mid?.kind==='Sweatshirt'?' Keep shirt sleeves full-length; reveal the cuffs at the wrists instead of rolling to the elbow.':temp<12||dressy?' Keep sleeves down and cuffs fastened.':' If worn alone, roll sleeves neatly to just below the elbow for a relaxed look.'):'';
 return tuck+neck+sleeve;
}
export function bottomWear(bottom:Item,shoe:Item,temp:number){
 if(bottom.kind==='Shorts')return 'Keep the waistband at its natural rise; choose a neat hem above or near the knee.';
 const loose=bottom.fit==='Oversized'||bottom.analysis?.cut==='wide-leg';
 return (loose?'Keep the wide hem clean, without pooling on the ground.':'Aim for a clean ankle line or a slight break over the shoe; avoid bulky stacking.')+(temp<12?' Keep ankles covered.':'')+(shoe.kind==='Boots'?' Let the trouser hem fall neatly over the boot shaft.':'');
}
export function shoeWear(shoe:Item,temp:number){
 if(shoe.kind==='Sandals')return 'Keep footwear clean and straps secure.';
 if(temp<5)return 'Wear warm socks; check insulation, grip and weather protection before going outdoors.';
 if(temp<15)return 'Wear full-length socks; keep the shoes clean and dry.';
 return shoe.kind==='Loafers'?'Use discreet socks for relaxed outfits; dress socks for formal occasions.':'Keep laces and uppers neat; coordinate socks with the trousers.';
}
export function accessoryWear(i:Item,shoe:Item,temp:number){
 if(i.kind==='Belt')return ['Loafers','Dress shoes','Boots'].includes(shoe.kind)?'If the trousers have belt loops, coordinate leather with the shoes.':'Use a discreet buckle if the trousers have loops.';
 if(i.kind==='Watch')return 'Keep the watch understated; let the outfit be the focus.';
 if(i.kind==='Scarf')return 'Wrap neatly around the neck and tuck the ends inside a closed coat.';
 if(i.kind==='Gloves'||i.kind==='Hat')return temp<5?'Wear outdoors for warmth.':'Keep the accessory coordinated with the outfit.';
 return 'Keep accessories simple and avoid competing statement pieces.';
}
