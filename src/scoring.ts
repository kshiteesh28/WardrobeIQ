import {isThermalTop,isThermalPants,formalityScore,baseKind,baseColors, colorFamily,colorMatches, fits,type Item,type State,type Outfit,type Occasion,type Inspiration,type LayeringMode} from './model.ts';
import {colorHarmony,patternHarmony,patternStrength,textureHarmony,silhouette,contextScore,visualStyle,visualPair,preference,itemTaste,mean,fashionScore,referenceSimilarity} from './fashion.ts';
import {styles,resolveStyle} from './styles.ts';
import {weatherEligibleItem} from './climate.ts';
import {distinctLooks,upperIdentity} from './diversity.ts';
import {buildLayerStacks,canLayer,layerQuality,layerReason,outfitPieces} from './layering.ts';
import {trenchCompatible,trenchFit} from './trench.ts';
import {pieceMatch,recipeMatch,type Recipe} from './lookbook.ts';
type Native={_color_score:(a:number,b:number)=>number;_pair_score:(...a:number[])=>number;_outfit_score:(...a:number[])=>number;_packing_priority:(...a:number[])=>number;_fashion_score?:(...a:number[])=>number};
let native:Native|undefined;
const clamp=(v:number)=>Math.min(100,Math.max(0,v));
const neutral=(c:number)=>c>=0&&c<=7;
const warm=(c:number)=>[7,8,10,11,13,14].includes(c);
export async function loadEngine(){try{const url=new URL('engine/scoring.js',document.baseURI).href;const response=await fetch(url,{signal:AbortSignal.timeout(1500)});if(!response.ok||!response.headers.get('content-type')?.includes('javascript'))return false;const module=await import(/* @vite-ignore */ url);native=await module.default();return true}catch{return false}}
export const engineName=()=>native?'C++ / WebAssembly':'TypeScript fallback';
export function colorScore(a:number,b:number){return native?native._color_score(a,b):a===b?92:neutral(a)&&neutral(b)?95:neutral(a)||neutral(b)?88:warm(a)===warm(b)?74:62}
export function pairScore(a:Item,b:Item){return clamp(Math.round(.60*colorHarmony(a,b)+.25*patternHarmony(a,b)+.15*textureHarmony(a,b)-4*Math.abs(formalityScore(a)-formalityScore(b))))}
export const targetFormal:Record<Occasion,number>={Campus:1,Casual:1,'Smart casual':3,Interview:4,Business:3,Date:3,'Coffee date':2,'Dinner date':3,Party:3,Nightclub:2,Formal:4,Travel:1,Outdoor:1,Gym:0};
export function rankScore(c:number,f:number,t:number,w:number,temp:number,s:number,p:number,fresh:number,proportion:number){if(native)return native._outfit_score(c,f,t,w,temp,s,p,fresh,proportion);const target=temp<0?10:temp<8?8:temp<15?6:temp<23?4:2;return clamp(Math.round(.3*c+.2*Math.max(0,100-22*Math.abs(f-t))+.2*Math.max(0,100-16*Math.abs(w-target))+.12*s+.08*p+.05*fresh+.05*proportion))}
type PackingConstraint={fixed:ReadonlySet<string>;max:number;reserveDiversity?:boolean};
export function generate(state:State,occasion:Occasion,styleName:string,temp:number,limit=12,required?:string,recipe?:Recipe,reference?:Inspiration,layering:LayeringMode='Auto',raw=false,indoorFootwear=false,pack?:PackingConstraint):Outfit[]{
 const style=styles.find(s=>s.name===resolveStyle(styleName,occasion,temp))||styles[1];
 const fixed=pack?.fixed;
 const pinned=(item:Item)=>Number(!!fixed?.has(item.id));
 const inBudget=(pieces:Item[])=>!pack||new Set([...pack.fixed,...pieces.map(i=>i.id)]).size<=pack.max;
 const candidates=state.items.filter(i=>i.available&&weatherEligibleItem(i,temp,indoorFootwear));
 const thermal=(predicate:(i:Item)=>boolean)=>state.items.filter(i=>i.available&&predicate(i)&&(temp<5||temp<15&&i.id===required)).sort((a,b)=>Number(b.id===required)*100+pinned(b)*20+b.warmth-Number(a.id===required)*100-pinned(a)*20-a.warmth)[0];
 const thermalTop=thermal(isThermalTop),thermalPants=thermal(isThermalPants);
 const relevanceFor=(i:Item)=>Number(i.id===required)*200+pinned(i)*100+(recipe?Math.max(0,...recipe.pieces.map(p=>pieceMatch(i,p))):0)+Number(i.favorite)*4+Number(style.colors.some(c=>colorMatches(c,i.color)))*3+Number(style.kinds.includes(baseKind(i.kind)))*3+itemTaste(state,i)*2-Math.abs(formalityScore(i)-targetFormal[occasion]);
 const relevanceCache=new Map(candidates.map(i=>[i.id,relevanceFor(i)]));const relevance=(i:Item)=>relevanceCache.get(i.id)||0;
 const by=(c:string,max:number)=>candidates.filter(i=>i.category===c).sort((a,b)=>relevance(b)-relevance(a)).slice(0,max);
 const trenchRecipe=recipe?.pieces.some(p=>p.kind==='Trench coat');
 const tops=by('Top',18),bottoms=by('Bottom',18),shoes=by('Shoes',12),outer=by('Outerwear',9).filter(i=>!trenchRecipe||i.kind==='Trench coat'||i.kind==='Blazer'),accessories=by('Accessory',18);
 if((!tops.length&&!outer.some(i=>i.kind==='Overshirt'))||!bottoms.length||!shoes.length)return [];
 const used=new Map<string,number>();state.wear.filter(w=>!w.planned).slice(-10).forEach(w=>w.ids.forEach(i=>used.set(i,(used.get(i)||0)+1)));
 const needOuter=temp<12,wantsLayer=!!recipe?.pieces.some(p=>p.category==='Outerwear');
 const stacks=buildLayerStacks(tops,outer,occasion,temp,layering,required,wantsLayer,!!recipe,thermalTop,fixed);
 const featureCache=new Map<string,[number,number,number,number]>(),pairCache=new Map<string,number>();
 function pairFeatures(a:Item,b:Item){const key=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;let value=featureCache.get(key);if(!value){value=[colorHarmony(a,b),patternHarmony(a,b),textureHarmony(a,b),visualPair(a,b)];featureCache.set(key,value)}return value}
 function pair(a:Item,b:Item){const key=a.id<b.id?a.id+'|'+b.id:b.id+'|'+a.id;let value=pairCache.get(key);if(value===undefined){const [c,p,t]=pairFeatures(a,b);value=clamp(.60*c+.25*p+.15*t-4*Math.abs(formalityScore(a)-formalityScore(b)));pairCache.set(key,value)}return value}
 function bestCompatible(pool:Item[],pieces:Item[]){let best:Item|undefined,bestScore=-Infinity;for(const i of pool){const score=mean(pieces.map(p=>pair(i,p)))+relevance(i);if(score>bestScore){bestScore=score;best=i}}return best}
 const result:Outfit[]=[];
 for(const stack of stacks)for(const bottom of bottoms)for(const shoe of shoes){
  const top=stack.base,mid=stack.mid,layer=stack.outer;
  if(trenchRecipe&&layer?.kind!=='Trench coat')continue;
  if(layer?.kind==='Trench coat'&&!trenchCompatible(mid||top,bottom,shoe,occasion))continue;
  const pieces=[top,...(mid?[mid]:[]),...(layer?[layer]:[]),bottom,shoe];
  const core=[...pieces];
  if(thermalTop)pieces.push(thermalTop);if(thermalPants)pieces.push(thermalPants);
  const wanted=accessories.find(i=>i.id===required);
  if(wanted)pieces.push(wanted);
  if(!inBudget(pieces))continue;
  const accessoryKinds=temp<5?['Scarf','Gloves','Hat']:occasion==='Gym'?[]:['Belt','Watch','Sunglasses'];
  for(const kind of accessoryKinds){if(pieces.filter(i=>i.category==='Accessory').length>=3||pieces.some(i=>i.category==='Accessory'&&i.kind===kind))continue;const best=bestCompatible(accessories.filter(i=>i.kind===kind&&formalityScore(i)<=targetFormal[occasion]+1),core);if(best&&mean(core.map(p=>pair(best,p)))>=73&&inBudget([...pieces,best]))pieces.push(best)}
  if(required&&!pieces.some(i=>i.id===required))continue;
  const colors:number[]=[],patterns:number[]=[],textures:number[]=[],visualPairs:number[]=[];
  for(let a=0;a<core.length;a++)for(let b=a+1;b<core.length;b++){const [c,p,t,v]=pairFeatures(core[a],core[b]);colors.push(c);patterns.push(p);textures.push(t);visualPairs.push(v)}
  const palette=clamp(mean(colors)-Math.max(0,new Set(core.filter(i=>!['White','Cream','Beige','Grey','Black','Navy','Brown'].includes(colorFamily(i.color))).map(i=>colorFamily(i.color))).size-2)*7);
  const pattern=clamp(mean(patterns)-Math.max(0,core.filter(i=>patternStrength(i)>.65).length-1)*8);
  const form=contextScore(core,occasion,targetFormal[occasion]);
  const warmth=core.reduce((n,i)=>n+(i.category==='Shoes'?0:i.warmth),0)+(thermalTop?Math.max(2,thermalTop.warmth):0)+(thermalPants?Math.max(2,thermalPants.warmth):0);
  const target=temp<0?10:temp<8?8:temp<15?6:temp<23?4:2;
  const climate=clamp(100-14*(temp<5?Math.max(0,target-warmth):Math.abs(warmth-target)));
  const styleMatch=mean(core.map(i=>(style.colors.some(c=>colorMatches(c,i.color))?55:15)+(style.kinds.includes(baseKind(i.kind))?45:15)));
  const layerFit=mean([...(mid?[layerQuality(top,mid)]:[]),...(layer?[layerQuality(mid||top,layer)]:[])],styleMatch);
  const visual=clamp(.48*styleMatch+.20*mean(core.map(i=>visualStyle(i,style)))+.22*mean(visualPairs)+.10*layerFit);
  const personal=preference(state,core,style.name);
  const usage=pieces.reduce((n,i)=>n+(used.get(i.id)||0),0);
  const proportion=silhouette(mid||top,bottom,shoe,layer,state,style.name);
  const wearable=pieces.filter(i=>i.category==='Accessory');
  const finishing=clamp(.65*mean([pair(shoe,bottom),pair(shoe,top)])+.35*mean(wearable.flatMap(i=>core.map(p=>pair(i,p))),85));
  const values=[proportion,palette,form,visual,pattern,personal,climate,mean(textures),finishing,clamp(100-8*usage)];
  let score=native?._fashion_score?native._fashion_score(...values):fashionScore(values);
  const missing:string[]=[];
  
  
  const indoorOnly=indoorFootwear&&temp<=-10&&shoe.kind!=='Boots';
  if(indoorOnly)missing.push('Insulated winter footwear for outdoor wear');
  if(wantsLayer&&!layer&&!needOuter)missing.push('Reference outerwear');
  if((occasion==='Formal'||occasion==='Interview')&&form<=35)missing.push('Dress-code appropriate pieces');
  const reasons=[palette>=85?'Harmonious palette':'Contrasting palette',pattern>=87?'Balanced patterns':'Statement patterns',proportion>=85?'Balanced silhouette':'Relaxed proportions',visual>=75?'Strong '+style.name.toLowerCase()+' match':'Alternative aesthetic'];
  if(mid||layer){reasons.push(layerReason(stack));if(mid&&layer)reasons.push('Three coordinated upper layers');if(needOuter&&layer)reasons.push('Includes a weather layer')}
  if(wearable.length)reasons.push('Coordinated accessories');
  if(thermalTop||thermalPants)reasons.push('Uses your hidden thermal base layers for insulation');
  if(temp<5)reasons.push(indoorOnly?'Indoor styling only — outdoor footwear not verified':'Cold-weather coverage checked (estimated warmth)','Check warm socks, gloves and a hat before going outdoors');
  if(recipe){const match=recipeMatch(core,recipe);score=Math.round(.55*score+.45*match);reasons.push('Outfit formula match: '+match+'%')}
  else if(reference){const match=referenceSimilarity(core,reference);score=Math.round(.7*score+.3*match);reasons.push('Reference match: '+Math.round(match)+'%')}
  if(layer?.kind==='Trench coat'){score+=trenchFit(mid||top,bottom,shoe,layer,occasion);reasons.push('Trench styling: balanced proportions and clean full-length bottoms');}
  if(missing.length)score=Math.min(65,score-12*missing.length);
  const breakdown=Object.fromEntries(['Silhouette','Color','Occasion','Visual style','Pattern','Preference','Weather','Texture','Finishing','Freshness'].map((key,i)=>[key,Math.round(values[i])]));
  result.push({pieces:outfitPieces(stack,bottom,shoe,wearable,occasion,temp,state.profile.height,state.profile.proportions,thermalTop,thermalPants),ids:pieces.map(i=>i.id),score:clamp(score),style:style.name,occasion,reasons,missing,breakdown});
 }
 const sorted=result.sort((a,b)=>b.score-a.score||a.ids.join().localeCompare(b.ids.join()));
 if(raw){
  // Keep representatives of lower-ranked upper stacks for capsule search; large numbers of pant/shoe permutations must not crowd them out.
  const diverse:Outfit[]=[];
  if(pack?.reserveDiversity){
   const seen=new Map<string,number>();
   const index=new Map(state.items.map(i=>[i.id,i]));
   for(const o of sorted){const key=upperIdentity(o,index),count=seen.get(key)||0;if(count>=3)continue;seen.set(key,count+1);diverse.push(o);if(diverse.length>=limit)break;}
  }
  if(!fixed?.size)return [...new Set([...sorted.slice(0,limit),...diverse])];
  // Reserve high quality candidates for each fixed garment, including less common
  // pieces that could otherwise disappear from the bounded top-score list.
  const count=(o:Outfit)=>o.ids.filter(id=>fixed.has(id)).length;
  const preferred=[...sorted].sort((a,b)=>count(b)-count(a)||b.score-a.score);
  const kept=new Set([...sorted.slice(0,Math.ceil(limit/2)),...preferred.slice(0,limit),...diverse]);
  for(const id of fixed)for(const o of preferred.filter(o=>o.ids.includes(id)).slice(0,Math.min(60,limit)))kept.add(o);
  return [...kept].sort((a,b)=>count(b)-count(a)||b.score-a.score);
 }
 return distinctLooks(sorted,state.items,limit,layering==='Auto'&&!recipe&&limit>=3&&temp>=12);
}
export function graph(items:Item[]){return items.map(item=>{const matches=items.filter(i=>i.id!==item.id&&!isThermalTop(item)&&!isThermalPants(item)&&!isThermalTop(i)&&!isThermalPants(i)&&(i.category!==item.category||canLayer(item,i,'Casual',18,'mid')||canLayer(i,item,'Casual',18,'mid'))).map(i=>({item:i,score:pairScore(item,i)})).sort((a,b)=>b.score-a.score);return {item,matches,strong:matches.filter(m=>m.score>=80).length}}).sort((a,b)=>b.strong-a.strong)}
export function packing(state:State,days:number,occasion:Occasion|Occasion[],style:string,temp:number,max:number,mandatoryIds:readonly string[]=[]){
 const selected=[...new Set(Array.isArray(occasion)?occasion:[occasion])];
 const index=new Map(state.items.map(i=>[i.id,i]));
 const fixed=new Set(mandatoryIds.filter(id=>index.has(id)));
 const target=Math.max(days,selected.length);
 const mandatory=state.items.filter(i=>fixed.has(i.id));
 // Never silently remove a fixed garment, even if the user reduces the cap.
 if(fixed.size>max)return {outfits:[],items:mandatory,pool:[],covered:[],target,mandatory,unusedMandatory:mandatory,overLimit:true};
 const pack={fixed,max,reserveDiversity:true};
 const pools=new Map(selected.map(o=>[o,generate(state,o,style,temp,450,undefined,undefined,undefined,'Auto',true,false,pack).filter(x=>x.score>=55&&!x.missing.length&&x.ids.length<=max&&(!['Smart casual','Dinner date','Business','Formal','Interview'].includes(o)||!x.ids.some(id=>['Shorts','Joggers','Cargo pants'].includes(index.get(id)?.kind||''))))]));
 type Plan={outfits:Outfit[];bag:Set<string>;value:number;usedFixed:Set<string>;fixedUses:number};
 const extend=(plan:Plan,o:Outfit):Plan=>{
  const used=o.ids.filter(id=>fixed.has(id));
  return {outfits:[...plan.outfits,o],bag:new Set([...plan.bag,...o.ids]),value:plan.value+o.score,usedFixed:new Set([...plan.usedFixed,...used]),fixedUses:plan.fixedUses+used.length};
 };
 const upperKeys=new Map([...pools.values()].flat().map(o=>[o,upperIdentity(o,index)]));
 const upper=(o:Outfit)=>upperKeys.get(o)||upperIdentity(o,index);
 const fits=(plan:Plan,o:Outfit)=>new Set([...plan.bag,...o.ids]).size<=max&&!plan.outfits.some(p=>upper(p)===upper(o));
 const priority=(a:Plan,b:Plan)=>b.outfits.length-a.outfits.length||b.usedFixed.size-a.usedFixed.size||b.fixedUses-a.fixedUses||a.bag.size-b.bag.size||b.value-a.value;
 // Bounded search reserves capacity for every occasion rather than filling travel days first.
 let beam:Plan[]=[{outfits:[],bag:new Set(fixed),value:0,usedFixed:new Set(),fixedUses:0}];
 for(const o of [...selected].sort((a,b)=>pools.get(a)!.length-pools.get(b)!.length)){
  const expanded=beam.flatMap(plan=>[plan,...pools.get(o)!.filter(x=>fits(plan,x)).map(x=>extend(plan,x))]).sort(priority);
  const seen=new Set<string>();beam=[];
  for(const plan of expanded){const key=[...plan.bag].sort().join('|')+';'+plan.outfits.map(x=>x.occasion+':'+upper(x)).sort().join('|')+';'+[...plan.usedFixed].sort().join('|');if(seen.has(key))continue;seen.add(key);beam.push(plan);if(beam.length===24)break}
 }
 let plan=beam[0];
 const all=[...pools.values()].flat();
 while(plan.outfits.length<target){
  const options=all.filter(x=>fits(plan,x)).map(x=>extend(plan,x)).sort(priority);
  if(!options.length)break;plan=options[0];
 }
 const packedItems=state.items.filter(i=>plan.bag.has(i.id));
 const available=all.filter(x=>x.ids.every(id=>plan.bag.has(id)));
 // Per-occasion complete alternatives contain only garments already in the capsule.
 const recommendations=selected.flatMap(o=>distinctLooks(available.filter(x=>x.occasion===o),packedItems,60));
 const outfits=plan.outfits.map(o=>distinctLooks([o,...available.filter(x=>x.occasion===o.occasion)],packedItems,1)[0]);
 const keys=new Set(outfits.map(o=>o.occasion+'|'+o.ids.join('|')));
 return {outfits,items:packedItems,pool:[...outfits,...recommendations.filter(o=>!keys.has(o.occasion+'|'+o.ids.join('|'))&&!outfits.some(x=>upper(x)===upper(o)))],covered:selected.filter(o=>outfits.some(x=>x.occasion===o)),target,mandatory,unusedMandatory:mandatory.filter(i=>!plan.usedFixed.has(i.id)),overLimit:false};
}
export function purchase(state:State,item:Item,occasion:Occasion,style:string,temp:number){
 const before=generate(state,occasion,style,temp,3000,undefined,undefined,undefined,'Auto',true).filter(o=>o.score>=70&&!o.missing.length);const after=generate({...state,items:[...state.items,item]},occasion,style,temp,3000,item.id,undefined,undefined,'Auto',true).filter(o=>o.score>=70&&!o.missing.length);
 const matches=graph([...state.items,item]).find(v=>v.item.id===item.id)?.strong||0;
 const similar=state.items.filter(i=>i.category===item.category&&i.kind===item.kind&&i.color===item.color).length;
 return {before:before.length,newCount:after.length,matches,similar,outfits:distinctLooks(after,[...state.items,item],60)};
}

// Validate single-piece edits against the same complete-outfit engine using
// only the exact remaining garments. Never manufacture a swap or a score.
export function garmentEdits(state:State,outfit:Outfit,fromId:string,temp:number,allowedIds:readonly string[],context:{recipe?:Recipe;reference?:Inspiration;layering?:LayeringMode;packing?:boolean;required?:string}={}){
 const from=state.items.find(i=>i.id===fromId),piece=outfit.pieces?.find(p=>p.id===fromId);
 if(!from||!piece||context.required===fromId)return {options:[] as {item:Item;outfit:Outfit}[],removal:undefined as Outfit|undefined};
 const remaining=outfit.ids.filter(id=>id!==fromId),allowed=new Set(allowedIds);
 const validate=(replacement?:Item)=>{
  const ids=[...remaining,...(replacement?[replacement.id]:[])],set=new Set(ids);
  const scoped={...state,items:state.items.filter(i=>set.has(i.id))};
  if(scoped.items.length!==ids.length||scoped.items.some(i=>!i.available))return undefined;
  const expected=outfit.pieces!.filter(p=>p.id!==fromId).map(p=>({id:p.id,role:p.role}));
  if(replacement)expected.push({id:replacement.id,role:piece.role});
  if(context.packing&&['Smart casual','Dinner date','Business','Formal','Interview'].includes(outfit.occasion)&&scoped.items.some(i=>['Shorts','Joggers','Cargo pants'].includes(i.kind)))return undefined;
  const indoor=outfit.missing.includes('Insulated winter footwear for outdoor wear');
  return generate(scoped,outfit.occasion,outfit.style,temp,300,replacement?.id||context.required,context.recipe,context.reference,context.layering||'Auto',true,indoor,{fixed:set,max:ids.length}).find(o=>o.score>=55&&o.missing.every(m=>outfit.missing.includes(m))&&o.ids.length===ids.length&&o.ids.every(id=>set.has(id))&&expected.every(p=>o.pieces?.some(x=>x.id===p.id&&x.role===p.role)));
 };
 const options=state.items.filter(i=>allowed.has(i.id)&&i.available&&!outfit.ids.includes(i.id)&&(i.category===from.category||['Midlayer','Outer layer'].includes(piece.role)&&['Top','Outerwear'].includes(i.category))).flatMap(item=>{const candidate=validate(item);return candidate?[{item,outfit:candidate}]:[]}).sort((a,b)=>b.outfit.score-a.outfit.score);
 const removal=['Midlayer','Outer layer','Accessory','Thermal top','Thermal pants'].includes(piece.role)?validate():undefined;
 return {options,removal};
}
