import {colorFamily,colorOf,palette,formalityScore,type Item,type State,type Occasion,type VisualTrait,type Inspiration} from './model.ts';
import type {Style} from './styles.ts';
export const clamp=(v:number)=>Math.max(0,Math.min(100,v));
export const mean=(values:number[],fallback=80)=>values.length?values.reduce((a,b)=>a+b,0)/values.length:fallback;
const hueDistance=(a:number,b:number)=>Math.min(Math.abs(a-b),360-Math.abs(a-b));
export function hsl(hex:string){const safe=/^#[0-9a-f]{6}$/i.test(hex)?hex:'#808080';const [r,g,b]=[1,3,5].map(i=>parseInt(safe.slice(i,i+2),16)/255);const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;let h=0;if(d)h=60*(max===r?(g-b)/d%6:max===g?(b-r)/d+2:(r-g)/d+4);return {h:(h+360)%360,s:d?d/(1-Math.abs(2*l-1)):0,l}}
const neutral=(item:Item)=>['White','Cream','Beige','Grey','Black','Navy','Brown'].includes(colorFamily(item.color))||hsl(colorOf(item)).s<.16;
const earthy=(item:Item)=>['Cream','Beige','Brown','Olive'].includes(colorFamily(item.color))||['Rust','Terracotta','Sage','Moss','Forest green'].includes(item.color);
export function shadeHarmony(a:string,b:string){const x=hsl(a),y=hsl(b),d=hueDistance(x.h,y.h);if(x.s<.16||y.s<.16)return 94;if(d<22)return 94-Math.max(0,.12-Math.abs(x.l-y.l))*20;if(d<65)return 88;if(d>145)return x.s+y.s<1.1?88:73;return x.s+y.s<.8?83:64}
export function colorHarmony(a:Item,b:Item){let score=shadeHarmony(colorOf(a),colorOf(b));if(neutral(a)||neutral(b))score=Math.max(score,89);if(earthy(a)&&earthy(b))score=Math.max(score,94);if(neutral(a)&&neutral(b))score=Math.max(score,94);
 const accents=(i:Item,j:Item)=> (i.detectedColors||[]).slice(1).map(c=>({score:shadeHarmony(c.hex,colorOf(j)),share:c.share}));const colors=[...accents(a,b),...accents(b,a)];const weight=colors.reduce((n,c)=>n+c.share,0);return clamp(weight>0?score*.85+15*colors.reduce((n,c)=>n+c.score/100*c.share,0)/weight:score)}
const statement=new Set(['Graphic','Abstract','Animal print','Camouflage','Color block','Floral','Paisley']);
export function patternStrength(i:Item){if(['Solid','Unknown'].includes(i.pattern))return 0;if(i.pattern==='Textured')return .15;const prior=statement.has(i.pattern)?.8:.42;return Math.max(.15,Math.min(1,i.analysis?.patternIntensity??prior))}
export function patternHarmony(a:Item,b:Item){const x=patternStrength(a),y=patternStrength(b);if(!x||!y)return 96;if(Math.min(x,y)<.2)return 92;
 const sameScale=a.analysis?.patternScale&&a.analysis.patternScale===b.analysis?.patternScale;const differentScale=a.analysis?.patternScale&&b.analysis?.patternScale&&a.analysis.patternScale!==b.analysis.patternScale;
 return clamp(97-x*y*50-(sameScale?12:0)+(differentScale?9:0)-(a.pattern===b.pattern?5:0))}
export function textureHarmony(a:Item,b:Item){if(a.fabric==='Other'||b.fabric==='Other')return 80;if(a.fabric!==b.fabric)return 94;if(a.fabric==='Denim')return Math.abs(hsl(colorOf(a)).l-hsl(colorOf(b)).l)>.25?91:68;return 87}
export function silhouette(top:Item,bottom:Item,shoe:Item,outer:Item|undefined,state:State,style:string){if(!state.profile.proportions)return 85;const relaxed=style==='Streetwear'||style==='Korean relaxed';let s=90;
 const topVolume=top.fit==='Oversized'||top.analysis?.cut==='boxy';const bottomVolume=bottom.fit==='Oversized'||bottom.analysis?.cut==='wide-leg';if(topVolume&&bottomVolume)s-=relaxed?8:22;if(topVolume&&top.analysis?.length==='longline'&&state.profile.height<170)s-=10;if(bottom.analysis?.rise==='high-rise'&&state.profile.height<170&&top.analysis?.length!=='longline')s+=5;
 if(bottomVolume&&shoe.kind==='Sandals')s-=6;if(outer&&outer.analysis?.length==='cropped'&&state.profile.height<170)s+=4;if(topVolume&&bottom.fit==='Slim'&&relaxed)s-=8;return clamp(s)}
export function contextScore(pieces:Item[],occasion:Occasion,target:number){const core=pieces.filter(i=>i.category!=='Accessory');let score=mean(core.map(i=>100-20*Math.abs(formalityScore(i)-target)));
 const shoes=core.find(i=>i.category==='Shoes');const bottom=core.find(i=>i.category==='Bottom');const top=core.find(i=>i.category==='Top');const strict=occasion==='Formal'||occasion==='Interview';
 if(strict&&(shoes?.formal!==undefined&&formalityScore(shoes)<3||bottom?.formal!==undefined&&formalityScore(bottom)<3||top?.formal!==undefined&&formalityScore(top)<3))score=Math.min(score,35);
 if((occasion==='Dinner date'||occasion==='Business')&&bottom&&['Joggers','Shorts'].includes(bottom.kind))score-=20;
 if(occasion==='Gym'&&shoes?.kind!=='Sneakers')score-=25;return clamp(score)}
const traitsFor:Record<string,VisualTrait[]>={'Old money':['tailored','heritage','minimal'],'Smart casual':['tailored','minimal'],'Minimalist':['minimal'],'Korean relaxed':['relaxed','minimal'],'Campus casual':['relaxed','sporty'],'Winter layering':['heritage','relaxed'],'Business casual':['tailored','minimal'],'Streetwear':['relaxed','statement'],'Evening':['tailored','statement'],'Summer linen':['relaxed','minimal'],'Monochrome':['minimal'],'Classic denim':['heritage','relaxed'],'Athleisure':['sporty'],'Modern formal':['tailored'],'Weekend travel':['relaxed','sporty']};
// Semantic evidence is category-aware: a statement top works with quiet bottoms,
 // while tailoring/sportswear compatibility is judged by the role of both pieces.
export function visualPair(a:Item,b:Item){
 const x=a.analysis?.traits,y=b.analysis?.traits;if(!x||!y)return 78;
 const common=Math.max(...(['minimal','tailored','relaxed','sporty','heritage'] as VisualTrait[]).map(key=>Math.min(x[key]||0,y[key]||0)));
 const clash=Math.max((x.tailored||0)*(y.sporty||0),(y.tailored||0)*(x.sporty||0));
 const focal=Math.max((x.statement||0)*(y.minimal||0),(y.statement||0)*(x.minimal||0));
 const doubleStatement=(x.statement||0)*(y.statement||0);
 return clamp(68+22*common+10*focal-((a.category==='Shoes'||b.category==='Shoes')?12:9)*clash-10*doubleStatement);
}
export function visualStyle(i:Item,style:Style){const values=i.analysis?.traits;if(!values)return 75;const liked=traitsFor[style.name]||['minimal'];return clamp(55+45*Math.max(...liked.map(key=>values[key]||0)))}
export function tasteKeys(i:Item){return ['item:'+i.id,'color:'+colorFamily(i.color),'kind:'+i.kind,'pattern:'+i.pattern,'fit:'+i.fit]}
export function learnTaste(state:State,items:Item[],occasion:Occasion,delta:number){const taste={...state.taste};const keys=new Set(items.flatMap(tasteKeys));keys.add('occasion:'+occasion);for(const key of keys)taste[key]=Math.max(-8,Math.min(8,(taste[key]||0)+Math.sign(delta)));return taste}
export function itemTaste(state:State,i:Item){return mean(tasteKeys(i).map(key=>state.taste?.[key]||0),0)}
export function preference(state:State,pieces:Item[],style:string){return clamp(65+(state.feedback[style]||0)*3+mean(pieces.map(i=>itemTaste(state,i)),0)*4+pieces.filter(i=>i.favorite).length*3)}
export function referenceSimilarity(items:Item[],ref:Inspiration){const paletteMatch=mean(items.filter(i=>i.category!=='Accessory').map(i=>ref.colors.length?Math.max(...ref.colors.map(c=>shadeHarmony(colorOf(i),palette[c]))):75),75);
 const known=items.filter(i=>i.analysis?.traits);const keys=Object.keys(ref.analysis?.traits||{}) as VisualTrait[];if(!known.length||!keys.length)return paletteMatch;const match=mean(known.map(i=>100*(1-mean(keys.map(k=>Math.abs((i.analysis?.traits?.[k]||0)-(ref.analysis?.traits?.[k]||0))),0))));return clamp(.55*paletteMatch+.45*match)}
export function fashionScore(values:number[]){const weights=[20,18,12,12,10,10,8,5,3,2];return clamp(Math.round(values.reduce((n,v,i)=>n+v*weights[i]/100,0)))}
