import {baseColors, colorFamily,colorMatches, fits,type Item,type State,type Outfit,type Occasion} from './model.ts';
import {styles} from './styles.ts';
import {pieceMatch,recipeMatch,type Recipe} from './lookbook.ts';
type Native={_color_score:(a:number,b:number)=>number;_pair_score:(...a:number[])=>number;_outfit_score:(...a:number[])=>number;_packing_priority:(...a:number[])=>number};
let native:Native|undefined;
const clamp=(v:number)=>Math.min(100,Math.max(0,v));
const neutral=(c:number)=>c>=0&&c<=7;
const warm=(c:number)=>[7,8,10,11,13,14].includes(c);
export async function loadEngine(){try{const url=new URL('engine/scoring.js',document.baseURI).href;const response=await fetch(url,{signal:AbortSignal.timeout(1500)});if(!response.ok||!response.headers.get('content-type')?.includes('javascript'))return false;const module=await import(/* @vite-ignore */ url);native=await module.default();return true}catch{return false}}
export const engineName=()=>native?'C++ / WebAssembly':'TypeScript fallback';
export function colorScore(a:number,b:number){return native?native._color_score(a,b):a===b?92:neutral(a)&&neutral(b)?95:neutral(a)||neutral(b)?88:warm(a)===warm(b)?74:62}
export function pairScore(a:Item,b:Item){const args=[baseColors.indexOf(colorFamily(a.color)),baseColors.indexOf(colorFamily(b.color)),a.formal,b.formal,Number(a.pattern!=='Solid'&&a.pattern!=='Unknown'),Number(b.pattern!=='Solid'&&b.pattern!=='Unknown'),fits.indexOf(a.fit),fits.indexOf(b.fit)];const base=native?native._pair_score(...args):clamp(colorScore(args[0],args[1])-7*Math.abs(args[2]-args[3])-(args[4]>0&&args[5]>0?18:0)-(args[6]===3&&args[7]===3?10:0));const accents=[...(a.detectedColors||[]).slice(1).map(c=>colorScore(baseColors.indexOf(colorFamily(c.color)),args[1])),...(b.detectedColors||[]).slice(1).map(c=>colorScore(args[0],baseColors.indexOf(colorFamily(c.color))))];return accents.length?clamp(Math.round(base*.85+(accents.reduce((n,c)=>n+c,0)/accents.length)*.15)):base}
export const targetFormal:Record<Occasion,number>={Campus:1,Casual:1,'Smart casual':3,Interview:4,Business:3,Date:3,Party:3,Formal:4,Travel:1,Outdoor:1,Gym:0};
export function rankScore(c:number,f:number,t:number,w:number,temp:number,s:number,p:number,fresh:number,proportion:number){if(native)return native._outfit_score(c,f,t,w,temp,s,p,fresh,proportion);const target=temp<0?10:temp<8?8:temp<15?6:temp<23?4:2;return clamp(Math.round(.3*c+.2*Math.max(0,100-22*Math.abs(f-t))+.2*Math.max(0,100-16*Math.abs(w-target))+.12*s+.08*p+.05*fresh+.05*proportion))}
export function generate(state:State,occasion:Occasion,styleName:string,temp:number,limit=12,required?:string,recipe?:Recipe):Outfit[]{
 const style=styles.find(s=>s.name===styleName)||styles[1];const candidates=state.items.filter(i=>i.available);const by=(c:string)=>{const max=c==='Outerwear'?9:c==='Shoes'?12:18;const relevance=(i:Item)=>Number(i.id===required)*200+(recipe?Math.max(0,...recipe.pieces.map(p=>pieceMatch(i,p))):0)+Number(i.favorite)*4+Number(style.colors.some(c=>colorMatches(c,i.color)))*3+Number(style.kinds.includes(i.kind))*3-Math.abs(i.formal-targetFormal[occasion]);return candidates.filter(i=>i.category===c).sort((a,b)=>relevance(b)-relevance(a)).slice(0,max)};
 const tops=by('Top'),bottoms=by('Bottom'),shoes=by('Shoes'),outer=by('Outerwear');
 if(!tops.length||!bottoms.length||!shoes.length)return [];
 const recent=state.wear.slice(-10).filter(w=>!w.planned);const learnedWears=state.wear.filter(w=>!w.planned&&w.style===style.name).length;const used=new Map<string,number>();recent.forEach(w=>w.ids.forEach(i=>used.set(i,(used.get(i)||0)+1)));const pairCache=new Map<string,number>();const pair=(a:Item,b:Item)=>{const key=a.id+'|'+b.id;let value=pairCache.get(key);if(value===undefined){value=pairScore(a,b);pairCache.set(key,value)}return value};
 const needOuter=temp<12;const wantsLayer=recipe?.pieces.some(p=>p.category==='Outerwear');const layers=(needOuter||wantsLayer||outer.some(i=>i.id===required))&&outer.length?outer:[undefined];const result:Outfit[]=[];
 for(const top of tops)for(const bottom of bottoms)for(const shoe of shoes)for(const layer of layers){
 const pieces=[top,bottom,shoe,...(layer?[layer]:[])];if(required&&!pieces.some(i=>i.id===required))continue;
 let compatibility=0,pairs=0;for(let a=0;a<pieces.length;a++)for(let b=a+1;b<pieces.length;b++){compatibility+=pair(pieces[a],pieces[b]);pairs++}
 compatibility=Math.round(compatibility/pairs);const form=Math.round(pieces.reduce((n,i)=>n+i.formal,0)/pieces.length);
 const warmth=pieces.reduce((n,i)=>n+(i.category==='Shoes'?0:i.warmth),0);
 const styleMatch=Math.round(pieces.reduce((n,i)=>n+(style.colors.some(c=>colorMatches(c,i.color))?55:15)+(style.kinds.includes(i.kind)?45:15),0)/pieces.length);
 const rating=clamp(65+(state.feedback[style.name]||0)*5+Math.min(15,learnedWears*2)+pieces.filter(i=>i.favorite).length*4);
 const usage=pieces.reduce((n,i)=>n+(used.get(i.id)||0),0);
 const proportion=state.profile.proportions&&state.profile.height<170?(top.fit==='Oversized'&&bottom.fit==='Oversized'?55:90):80;
 const missing=needOuter&&!layer?['Warm outerwear']:[];const reasons=[compatibility>=82?'Coordinated colors and formality':'Balanced with some contrast',styleMatch>=75?'Strong '+style.name.toLowerCase()+' match':'Alternative interpretation of '+style.name.toLowerCase(),usage<3?'Fresh combination':'Uses familiar pieces'];
 if(needOuter)reasons.push(layer?'Includes a weather layer':'Add a weather-appropriate layer');
 const baseScore=rankScore(compatibility,form,targetFormal[occasion],warmth,temp,styleMatch,rating,clamp(100-8*usage),proportion)-(missing.length?12:0);
 const match=recipe?recipeMatch(pieces,recipe):0;if(recipe)reasons.push('Outfit formula match: '+match+'%');if(wantsLayer&&!layer&&!needOuter)missing.push('Reference outerwear');const score=recipe?Math.round(baseScore*.55+match*.45):baseScore;
 result.push({ids:pieces.map(i=>i.id),score:clamp(score),style:style.name,occasion,reasons,missing});
 }
 return result.sort((a,b)=>b.score-a.score||a.ids.join().localeCompare(b.ids.join())).slice(0,limit);
}
export function graph(items:Item[]){return items.map(item=>{const matches=items.filter(i=>i.id!==item.id&&i.category!==item.category).map(i=>({item:i,score:pairScore(item,i)})).sort((a,b)=>b.score-a.score);return {item,matches,strong:matches.filter(m=>m.score>=80).length}}).sort((a,b)=>b.strong-a.strong)}
export function packing(state:State,days:number,occasion:Occasion,style:string,temp:number,max:number){
 const pool=generate(state,occasion,style,temp,250).filter(o=>o.score>=55&&!o.missing.length),chosen:Outfit[]=[],bag=new Set<string>();
 while(chosen.length<days){const available=pool.filter(o=>!chosen.includes(o)&&new Set([...bag,...o.ids]).size<=max);if(!available.length)break;
 available.sort((a,b)=>{const value=(o:Outfit)=>{const n=o.ids.filter(i=>!bag.has(i)).length;return native?native._packing_priority(1,n,o.score):1000/Math.max(1,n)+o.score};return value(b)-value(a)});const next=available[0];chosen.push(next);next.ids.forEach(i=>bag.add(i))}
 return {outfits:chosen,items:state.items.filter(i=>bag.has(i.id))};
}
export function purchase(state:State,item:Item,occasion:Occasion,style:string,temp:number){
 const before=generate(state,occasion,style,temp,3000).filter(o=>o.score>=70&&!o.missing.length);const after=generate({...state,items:[...state.items,item]},occasion,style,temp,3000,item.id).filter(o=>o.score>=70&&!o.missing.length);
 const matches=graph([...state.items,item]).find(v=>v.item.id===item.id)?.strong||0;
 const similar=state.items.filter(i=>i.category===item.category&&i.kind===item.kind&&i.color===item.color).length;
 return {before:before.length,newCount:after.length,matches,similar,outfits:after.slice(0,3)};
}
