import {baseKind,sleeveOf,colorFamily,hasShirtCollar,isThermalTop,type Item,type LayeringMode,type Occasion,type OutfitPiece} from './model.ts';
import {colorHarmony,patternHarmony,patternStrength} from './fashion.ts';
import {baseWear,bottomWear,shoeWear,accessoryWear} from './wearGuide.ts';
import {weatherEligibleStack,winterShell} from './climate.ts';
export interface LayerStack {base:Item;mid?:Item;outer?:Item}
const tees=new Set(['T-shirt','Oversized T-shirt']);
const isTee=(i:Item)=>tees.has(i.kind)||baseKind(i.kind)==='Shirt'&&!hasShirtCollar(i);
// A collar and full-length cuffs must actually be visible for this preppy combination.
const cuffableShirt=(i:Item)=>hasShirtCollar(i)&&sleeveOf(i)==='Full sleeve';
const midTypes=new Set(['Shirt','Sweater','Sweatshirt','Knit vest','Hoodie','Cardigan','Overshirt']);
const outerTypes=new Set(['Jacket','Blazer','Coat','Trench coat','Cardigan','Overshirt']);
const dressy=new Set<Occasion>(['Formal','Interview','Business']);
export const canBeBase=(i:Item)=>(i.category==='Top'&&!isThermalTop(i)&&i.kind!=='Other')||i.kind==='Overshirt'&&i.category==='Outerwear';
const isBulk=(i:Item)=>i.fit==='Oversized'||i.analysis?.weight==='bulky'||i.kind==='Hoodie';
const snug=(i:Item)=>i.fit==='Slim'||i.fit==='Tailored'||i.analysis?.cut==='fitted';
const isLight=(i:Item)=>i.analysis?.weight==='light'||i.analysis?.weight!=='bulky'&&i.warmth<=2&&['Shirt','Overshirt','Knit vest'].includes(baseKind(i.kind));
// These are conservative style/fit heuristics, not measurements of actual room in a garment.
export function canLayer(inner:Item,outer:Item,occasion:Occasion,temp:number,slot:'mid'|'outer'){
 if(inner.id===outer.id||!inner.available||!outer.available||isThermalTop(inner)||isThermalTop(outer))return false;
 // A hidden tee under a pullover is functional underwear, not a visible styling combination.
 if(outer.kind==='Hoodie')return false;
 if(baseKind(outer.kind)==='Shirt'&&!hasShirtCollar(outer))return false;
 if(baseKind(outer.kind)==='Shirt'&&sleeveOf(outer)==='Half sleeve'&&sleeveOf(inner)==='Full sleeve')return false;
 if(slot==='mid'&&patternStrength(inner)>.65&&patternStrength(outer)>.65)return false;
 if(outer.kind==='Overshirt'&&['Hoodie','Sweatshirt','Sweater'].includes(inner.kind)&&!['Relaxed','Oversized'].includes(outer.fit))return false;
 if(slot==='mid'&&!midTypes.has(baseKind(outer.kind))&&outer.kind!=='Blazer'||slot==='outer'&&!outerTypes.has(outer.kind))return false;
 if(isBulk(inner)&&(snug(outer)||outer.kind==='Knit vest'||outer.kind==='Blazer'||baseKind(outer.kind)==='Shirt'&&outer.fit!=='Relaxed'&&outer.fit!=='Oversized'))return false;
 if(inner.kind==='Hoodie'&&outer.kind!=='Jacket'&&outer.kind!=='Coat'&&!(outer.kind==='Trench coat'&&['Relaxed','Oversized'].includes(outer.fit))&&!(outer.kind==='Overshirt'&&outer.fit==='Relaxed'))return false;
 if(temp>=28&&!isLight(outer))return false;
 if(temp>=23&&['Coat','Trench coat'].includes(outer.kind))return false;
 if(occasion==='Gym'&&!['Sweatshirt','Hoodie','Jacket'].includes(outer.kind))return false;
 if(dressy.has(occasion)&&['Hoodie','Sweatshirt'].includes(outer.kind))return false;
 switch(baseKind(outer.kind)){
  case 'Shirt':return isTee(inner)&&!isBulk(inner)&&!dressy.has(occasion); // open button-down over tee
  case 'Overshirt':return isTee(inner)&&!isBulk(inner)||['Polo','Shirt','Sweater','Turtleneck','Sweatshirt','Hoodie'].includes(baseKind(inner.kind))&&!isBulk(inner)||inner.kind==='Hoodie'&&outer.fit==='Relaxed';
  case 'Sweater':case 'Knit vest':return hasShirtCollar(inner)&&!isBulk(inner);
  case 'Sweatshirt':return cuffableShirt(inner)&&!isBulk(inner)&&temp<23&&occasion!=='Gym'&&!['high neck','collared','Henley'].includes(outer.analysis?.neckline||'')&&(!snug(outer)||snug(inner));
  case 'Hoodie':return false;
  case 'Cardigan':return !isBulk(inner)&&(isTee(inner)||hasShirtCollar(inner)||['Polo','Turtleneck'].includes(inner.kind));
  case 'Blazer':return !isBulk(inner)&&!['Sweatshirt','Hoodie','Overshirt'].includes(inner.kind);
  case 'Trench coat':return (inner.category!=='Outerwear'||['Blazer','Overshirt','Cardigan'].includes(inner.kind))&&!(isBulk(inner)&&outer.fit!=='Relaxed'&&outer.fit!=='Oversized')&&!(dressy.has(occasion)&&['Hoodie','Sweatshirt','Oversized T-shirt'].includes(inner.kind));
  case 'Jacket':case 'Coat':return !(isBulk(inner)&&snug(outer))&&!(outer.kind==='Jacket'&&inner.kind==='Jacket');
  default:return false;
 }
}
export function layerQuality(inner:Item,outer:Item){
 const pattern=patternHarmony(inner,outer),color=colorHarmony(inner,outer);
 return .55*color+.45*pattern+(patternStrength(outer)>.35&&inner.pattern==='Solid'?7:0)-(isBulk(inner)&&isBulk(outer)?12:0)+(outer.kind==='Sweatshirt'&&cuffableShirt(inner)&&colorFamily(inner.color)!==colorFamily(outer.color)?4:0);
}
export function layerLabel(inner:Item,upper:Item,temp=18):string{
 if(baseKind(upper.kind)==='Shirt'||upper.kind==='Overshirt')return 'Wear open over '+inner.name;
 if(upper.kind==='Cardigan')return 'Wear open or loosely buttoned';
 if(upper.kind==='Sweatshirt'&&cuffableShirt(inner))return 'Keep the sweatshirt untucked. Show the shirt collar neatly above the neckline and leave about 1–2 cm of the shirt cuffs visible; optionally fold each shirt cuff once over the sweatshirt cuff. Keep both wrists even and check for comfortable sleeve room.';
 if(upper.kind==='Sweater'||upper.kind==='Knit vest'||upper.kind==='Sweatshirt')return baseKind(inner.kind)==='Shirt'?((sleeveOf(inner)!=='Full sleeve')?'Show the shirt collar':'Show collar and cuffs'):'Wear over the base layer';
 if(upper.kind==='Blazer')return 'Wear over '+inner.name+'; check shoulder fit';
 if(upper.kind==='Trench coat')return temp<12?'Fasten the coat outdoors over the insulating layers. If belted, tie it at the natural waist without restricting movement; keep the lapels and cuffs neat. Use a scarf and keep the coat closed against wind. Check actual insulation and weather protection before prolonged exposure.':'Wear open in mild, dry weather to frame the inner layers. If belted, tie the belt neatly at the back when open; when closed, use a relaxed knot at the natural waist. Keep lapels flat and sleeves smooth; check that the hem and shoulders do not overwhelm your frame. Use the collar and fastening for wind or rain only if the fabric offers protection.';
 if(upper.kind==='Jacket'||upper.kind==='Coat')return 'Wear over the inner layer'+(upper.kind==='Coat'?'; close outdoors for warmth':'');
 return 'Wear over the base layer';
}
export function outfitPieces(stack:LayerStack,bottom:Item,shoe:Item,accessories:Item[],occasion:Occasion,temp:number,height:number,proportions:boolean,thermalTop?:Item,thermalPants?:Item):OutfitPiece[]{
 const {base,mid,outer}=stack;
 return [...(thermalTop?[{id:thermalTop.id,role:'Thermal top' as const,wear:'Wear next to skin beneath the visible top; tuck into the waistband.'}]:[]),{id:base.id,role:'Base',wear:baseWear(stack,bottom,occasion,temp,height,proportions)},
 ...(mid?[{id:mid.id,role:'Midlayer' as const,wear:layerLabel(base,mid)}]:[]),
 ...(outer?[{id:outer.id,role:'Outer layer' as const,wear:temp<12&&outer.kind!=='Trench coat'?layerLabel(mid||base,outer,temp)+'; fasten outdoors for warmth':layerLabel(mid||base,outer,temp)}]:[]),
 ...(thermalPants?[{id:thermalPants.id,role:'Thermal pants' as const,wear:'Wear beneath the long pants; check there is room to move without bunching.'}]:[]),{id:bottom.id,role:'Bottom',wear:bottomWear(bottom,shoe,temp)},{id:shoe.id,role:'Shoes',wear:shoeWear(shoe,temp)},...accessories.map(i=>({id:i.id,role:'Accessory' as const,wear:accessoryWear(i,shoe,temp)}))];
}
export function layerReason(s:LayerStack){const upper=s.mid||s.outer;if(!upper)return '';if(s.outer?.kind==='Trench coat'&&!s.mid)return 'Structured trench coat frames the base outfit';if(baseKind(upper.kind)==='Shirt'||upper.kind==='Overshirt')return 'Open shirt over a base layer';if(upper.kind==='Knit vest')return 'Knit vest over base';if(upper.kind==='Cardigan')return 'Open knit layering';if(upper.kind==='Sweatshirt'&&cuffableShirt(s.base))return 'Preppy layering: visible shirt collar and cuffs';if(upper.kind==='Sweater'||upper.kind==='Sweatshirt')return baseKind(s.base.kind)==='Shirt'?'Collared shirt under a knit':'Base and pullover';return s.mid&&s.outer?'Three coordinated upper layers':'Intentional outer layer'}
/**
 * Bounded role-aware enumeration: rank distinct stacks before the bottom/shoe
 * Cartesian product. A garment can act as a base or upper layer, never both.
 */
export function buildLayerStacks(tops:Item[],outerwear:Item[],occasion:Occasion,temp:number,mode:LayeringMode,required?:string,recipeOuter=false,recipeSelected=false,thermalTop?:Item,preferred?:ReadonlySet<string>):LayerStack[]{
 const needOuter=temp<12,needJacket=temp<5;
 const bases=[...tops,...outerwear.filter(i=>i.kind==='Overshirt')].filter(i=>canBeBase(i)&&i.kind!=='Knit vest');
 const pool=[...tops,...outerwear],midPool=pool.filter(i=>midTypes.has(baseKind(i.kind)));
 const shells=outerwear.filter(i=>outerTypes.has(i.kind)&&(temp>=5||winterShell(i,temp)));
 const choices:LayerStack[]=[];
 const wantFashion=needJacket||mode==='Layered'||mode==='Auto'&&!recipeSelected;
 const priority=(i:Item)=>Number(i.id===required)*200+Number(!!preferred?.has(i.id))*100;
 const rank=(base:Item,items:Item[],count:number)=>items.sort((a,b)=>priority(b)+layerQuality(base,b)+(needJacket?12*b.warmth:0)-priority(a)-layerQuality(base,a)-(needJacket?12*a.warmth:0)).slice(0,count);
 for(const base of bases){
  if(!needOuter&&!recipeOuter&&mode!=='Layered'&&base.kind!=='Knit vest')choices.push({base});
  const mids=wantFashion?rank(base,midPool.filter(i=>canLayer(base,i,occasion,temp,'mid')),3):[];
  if(!needJacket&&!recipeOuter&&wantFashion)for(const mid of mids)choices.push({base,mid});
  const allowOuter=needOuter||recipeOuter||mode==='Layered'||mode==='Auto'&&!recipeSelected||shells.some(i=>i.id===required);
  if(allowOuter){
   const coats=rank(base,shells.filter(i=>(i.kind!=='Coat'||temp<15||recipeOuter||i.id===required||preferred?.has(i.id))&&canLayer(base,i,occasion,temp,'outer')),recipeOuter||needOuter?4:2);
   const trench=rank(base,shells.filter(i=>i.kind==='Trench coat'&&canLayer(base,i,occasion,temp,'outer')),1)[0];if(trench&&!coats.includes(trench))coats.push(trench);
   for(const outer of coats)choices.push({base,outer});
   // A tailored jacket beneath a longer trench is a legitimate smart/formal layer.
   if(temp<18||mode==='Layered'||recipeOuter||shells.some(i=>i.kind==='Trench coat'&&(i.id===required||preferred?.has(i.id)))){
    for(const blazer of rank(base,outerwear.filter(i=>i.kind==='Blazer'&&canLayer(base,i,occasion,temp,'mid')),1)){
     for(const outer of rank(blazer,shells.filter(i=>i.kind==='Trench coat'&&canLayer(blazer,i,occasion,temp,'outer')),1))choices.push({base,mid:blazer,outer});
    }
   }
   // When cool or explicitly layered, generate purposeful three-part stacks.
   if(wantFashion&&(temp<16||mode==='Layered')&&!(!needOuter&&recipeSelected)){
    for(const mid of mids.slice(0,2)){
     const suitable=rank(mid,shells.filter(i=>i.id!==base.id&&i.id!==mid.id&&canLayer(mid,i,occasion,temp,'outer')&&i.kind!=='Cardigan'&&i.kind!=='Overshirt'&&!(mid.kind==='Hoodie'&&i.kind==='Blazer')),2);
     for(const outer of suitable)choices.push({base,mid,outer});
    }
   }
   // In cold weather show incomplete options only when no viable outer layer exists.
   if(!coats.length&&needOuter){if(mids.length)for(const mid of mids)choices.push({base,mid});else if(mode!=='Layered')choices.push({base});}
   if(!coats.length&&recipeOuter&&!needOuter&&mode!=='Layered')choices.push({base});
  }
 }
 const dedup=new Map<string,LayerStack>();
 for(const s of choices){const ids=[s.base.id,s.mid?.id,s.outer?.id].filter(Boolean);if(new Set(ids).size!==ids.length)continue;
  if(mode==='Layered'&&ids.length<2)continue;
  // A cardigan/overshirt over a base is one visible layer regardless of slot.
  const key=ids.join('|');const existing=dedup.get(key);
  if(!existing||(!existing.outer&&s.outer&&needOuter))dedup.set(key,s);
 }
 const quality=(s:LayerStack)=>{const upper=s.outer||s.mid;return 80+(s.mid?layerQuality(s.base,s.mid)-80:0)+(s.outer?layerQuality(s.mid||s.base,s.outer)-80:0)+(upper&&needOuter?8:0)+(needJacket&&s.mid&&s.outer?10:0)};
 // Keep single/double/triple options separately, and protect the explicitly selected garment.
 const all=[...dedup.values()].filter(s=>weatherEligibleStack(s,temp,thermalTop));const contains=(s:LayerStack)=>[s.base,s.mid,s.outer].some(i=>i?.id===required);
 const fixedCount=(s:LayerStack)=>[s.base,s.mid,s.outer].filter(i=>i&&preferred?.has(i.id)).length;
 const sorted=all.sort((a,b)=>Number(contains(b))*200+fixedCount(b)*100+quality(b)-Number(contains(a))*200-fixedCount(a)*100-quality(a));
 const groups=[sorted.filter(s=>!s.mid&&!s.outer).slice(0,18),sorted.filter(s=>!!s.mid!==!!s.outer).slice(0,36),sorted.filter(s=>s.mid&&s.outer).slice(0,24)];
 const included=groups.flat();if(required){for(const s of sorted.filter(contains).slice(0,24))if(!included.includes(s))included.push(s)}
 return included;
}
