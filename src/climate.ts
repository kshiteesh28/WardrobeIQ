import {isThermalTop,isThermalPants,type Item} from './model.ts';
import type {LayerStack} from './layering.ts';

// Conservative outdoor styling defaults, not a measurement of windproofing or insulation.
export function weatherEligibleItem(item:Item,temp:number){
 if(isThermalTop(item)||isThermalPants(item))return false; // hidden insulation is selected separately
 if(temp<15&&item.category==='Bottom'&&item.kind==='Shorts')return false;
 if(temp<15&&item.category==='Shoes'&&item.kind==='Sandals')return false;
 if(temp<5&&item.category==='Shoes'&&!['Boots','Sneakers','Dress shoes'].includes(item.kind))return false;
 if(temp<5&&item.category==='Bottom'&&!['Jeans','Trousers','Chinos','Cargo pants','Joggers'].includes(item.kind))return false;
 if(temp<5&&item.category==='Bottom'&&item.fabric==='Linen')return false;
 if(temp<=-10&&item.category==='Shoes'&&item.kind!=='Boots')return false;
 return true;
}
export function weatherEligibleStack(stack:LayerStack,temp:number,thermalTop?:Item){
 const {base,mid,outer}=stack;
 if(isThermalTop(base))return false;
 if(temp>=12)return true;
 const layers=[base,mid,outer].filter((i):i is Item=>!!i);
 const total=layers.reduce((n,i)=>n+i.warmth,0)+(thermalTop?Math.max(2,thermalTop.warmth):0);
 if(temp<5){
  if(!outer||!['Coat','Jacket'].includes(outer.kind)||outer.warmth<3)return false;
  // A standalone thin shirt and a fashion jacket are not a winter outfit.
  const insulatedInner=!!thermalTop||[base,mid].some(i=>i&&i.warmth>=2&&!['Half-sleeve shirt','T-shirt','Oversized T-shirt','Polo'].includes(i.kind));
  if(!insulatedInner||total<(temp<=-10?8:temp<=0?6:5))return false;
  if(temp<=-10&&(!mid&&!thermalTop||outer.warmth<4))return false;
 }
 else if(!outer&&!(mid&&mid.warmth>=2&&['Sweater','Sweatshirt','Hoodie','Cardigan','Overshirt'].includes(mid.kind)))return false;
 return true;
}
export function climateRequirement(temp:number){
 if(temp<=-10)return 'Long pants, boots, thermal base or insulating midlayer, and a substantial winter coat.';
 if(temp<5)return 'Long pants, closed shoes, thermal base or insulating top, and a warm coat or jacket.';
 if(temp<12)return 'Long pants, closed shoes and a warm upper layer.';
 if(temp<15)return 'Long pants and closed shoes.';
 return 'Available tops, bottoms and shoes that match the selected filters.';
}
