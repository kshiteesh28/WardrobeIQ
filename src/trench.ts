import {colorFamily,formalityScore,type Item,type Occasion} from './model.ts';
import {patternStrength} from './fashion.ts';
const polished=new Set<Occasion>(['Smart casual','Date','Coffee date','Dinner date','Party','Nightclub','Business','Formal','Interview']);
/** Trench-specific outfit eligibility, keeping casual denim distinct from tailored looks. */
export function trenchCompatible(top:Item,bottom:Item,shoe:Item,occasion:Occasion){
 if(occasion==='Gym'||['Shorts','Joggers'].includes(bottom.kind)||shoe.kind==='Sandals')return false;
 if(polished.has(occasion)&&bottom.kind==='Cargo pants')return false;
 if(['Formal','Interview','Business'].includes(occasion)&&(!['Chinos','Trousers'].includes(bottom.kind)||formalityScore(shoe)<3||formalityScore(top)<2))return false;
 return true;
}
/** Modest adjustment on top of the usual palette, weather, occasion and fit scores. */
export function trenchFit(top:Item,bottom:Item,shoe:Item,coat:Item,occasion:Occasion){
 const tailored=['Chinos','Trousers'].includes(bottom.kind);
 const balanced=top.fit!=='Oversized'&&bottom.fit!=='Oversized';
 const quiet=patternStrength(top)<.6&&patternStrength(bottom)<.35;
 const contrast=colorFamily(coat.color)!==colorFamily(top.color)||colorFamily(coat.color)!==colorFamily(bottom.color);
 let score=(balanced?2:-3)+(quiet?1:-1)+(contrast?1:0);
 if(polished.has(occasion))score+=(tailored?2:0)+(['Dress shoes','Loafers','Boots'].includes(shoe.kind)?1:0);
 else if(bottom.kind==='Jeans'&&['Sneakers','Boots'].includes(shoe.kind))score+=2;
 return Math.max(-5,Math.min(6,score));
}
