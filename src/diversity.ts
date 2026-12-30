import {baseKind,sleeveOf,type Item,type Outfit,type OutfitPiece,type OutfitAlternative} from './model.ts';
const upperRoles=['Base','Midlayer','Outer layer'] as const;
const visibleRoles=[...upperRoles,'Bottom'] as const;
const rolePiece=(o:Outfit,role:OutfitPiece['role'])=>o.pieces?.find(p=>p.role===role);
const fingerprint=(i?:Item)=>i?JSON.stringify([baseKind(i.kind),i.color,i.pattern,i.fit,i.fabric,baseKind(i.kind)==='Shirt'?sleeveOf(i):'',i.analysis?.neckline||'',i.analysis?.collar||'',i.analysis?.texture||'',i.pattern==='Solid'?'':i.id]):'';
 // Printed or unknown patterns may have distinct artwork even with identical tags; do not merge those garments.
/** The visible upper stack defines a look. Pants, shoes, accessories and thermals never make a second primary look. */
export function upperIdentity(o:Outfit,items?:ReadonlyMap<string,Item>){
 const upper=upperRoles.map(role=>rolePiece(o,role)?.id);
 if(!upper.some(Boolean)){
  const tops=items?o.ids.filter(id=>['Top','Outerwear'].includes(items.get(id)?.category||'')&&!['Thermal top','Thermal pants'].includes(items.get(id)?.kind||'')):[o.ids[0]];
  return JSON.stringify(tops.map(id=>fingerprint(items?.get(id))||id));
 }
 return JSON.stringify(upper.map(id=>id?fingerprint(items?.get(id))||id:''));
}
export function similarLook(a:Outfit,b:Outfit,items:ReadonlyMap<string,Item>){
 return upperIdentity(a,items)===upperIdentity(b,items);
}
export const baseIdentity=(o:Outfit,items:ReadonlyMap<string,Item>)=>{
 const id=rolePiece(o,'Base')?.id||o.ids.find(id=>items.get(id)?.category==='Top')||o.ids[0];
 return fingerprint(items.get(id))||id;
};
export const visibleIdentity=(o:Outfit)=>visibleRoles.map(r=>rolePiece(o,r)?.id||'').join('|');
/** Prioritize different bases, then real upper-layer variations. Group lower-body changes under the matching look. */
export function distinctLooks(sorted:Outfit[],items:Item[],limit:number,preferLayered=false){
 if(limit<=0)return [];
 const index=new Map(items.map(i=>[i.id,i])),selected:Outfit[]=[],upperKeys=new Set<string>(),baseKeys=new Set<string>();
 const add=(o:Outfit)=>{
  const upper=upperIdentity(o,index);if(upperKeys.has(upper)||selected.length>=limit)return;
  upperKeys.add(upper);baseKeys.add(baseIdentity(o,index));selected.push(o);
 };
 // Favour a different base before using another valid layering of any base.
 for(const o of sorted){if(!baseKeys.has(baseIdentity(o,index)))add(o);if(selected.length>=limit)break;}
 for(const o of sorted){add(o);if(selected.length>=limit)break;}
 const layered=(o:Outfit)=>o.pieces?.some(p=>p.role==='Midlayer'||p.role==='Outer layer');
 if(preferLayered&&selected.length&&!selected.some(layered)){
  const alt=sorted.find(o=>layered(o)&&!o.missing.length&&o.score>=selected[0].score-12&&!upperKeys.has(upperIdentity(o,index)));
  if(alt){if(selected.length===limit)selected.pop();selected.push(alt);}
 }
 // Index candidates by all other IDs; only actual scored single substitutions qualify.
 const swaps=new Map<string,{outfit:Outfit;piece:OutfitPiece}[]>();
 const key=(o:Outfit,p:OutfitPiece)=>p.role+'|'+o.ids.filter(id=>id!==p.id).sort().join('|');
 const requestedKeys=new Set(selected.flatMap(o=>(o.pieces||[]).map(p=>key(o,p))));
 for(const o of sorted){
  if(o.missing.length)continue;
  for(const p of o.pieces||[]){const k=key(o,p);if(!requestedKeys.has(k))continue;
   const list=swaps.get(k)||[];if(list.length<16){list.push({outfit:o,piece:p});swaps.set(k,list)}
  }
 }
 return selected.map(o=>{
  const alternatives:OutfitAlternative[]=[];
  for(const p of o.pieces||[]){
   const candidates=(swaps.get(key(o,p))||[]).filter(x=>x.piece.id!==p.id&&x.outfit.score>=Math.max(55,o.score-12));
   const seen=new Set<string>();
   for(const {outfit,piece} of candidates){if(seen.has(piece.id))continue;seen.add(piece.id);alternatives.push({fromId:p.id,toId:piece.id,role:p.role,wear:piece.wear,score:outfit.score});if(seen.size>=3)break;}
  }
  const alternateLooks:Outfit[]=[];
  for(const candidate of sorted){
   if(candidate.missing.length||candidate.score<Math.max(55,o.score-12)||!similarLook(o,candidate,index))continue;
   const changes=visibleRoles.filter(r=>rolePiece(o,r)?.id!==rolePiece(candidate,r)?.id).length;
   const bottom=rolePiece(candidate,'Bottom')?.id;
   // Single garment swaps belong in the piece list; retain scored multi-piece lower-body variations.
   if(!changes||!bottom||bottom===rolePiece(o,'Bottom')?.id||alternateLooks.some(a=>rolePiece(a,'Bottom')?.id===bottom))continue;
   if(changes===1&&alternatives.some(a=>visibleRoles.includes(a.role as typeof visibleRoles[number])&&candidate.ids.includes(a.toId)&&o.ids.map(id=>id===a.fromId?a.toId:id).sort().join('|')===candidate.ids.slice().sort().join('|')))continue;
   alternateLooks.push(candidate);if(alternateLooks.length>=4)break;
  }
  return {...o,alternatives,alternateLooks};
 }).sort((a,b)=>b.score-a.score||a.ids.join().localeCompare(b.ids.join()));
}
