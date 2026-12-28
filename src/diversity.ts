import {baseKind,colorFamily,type Item,type Outfit,type OutfitPiece,type OutfitAlternative} from './model.ts';
const visibleRoles=['Base','Midlayer','Outer layer','Bottom'] as const;
const rolePiece=(o:Outfit,role:OutfitPiece['role'])=>o.pieces?.find(p=>p.role===role);
const fingerprint=(i?:Item)=>i?[baseKind(i.kind),colorFamily(i.color),i.pattern,i.fit].join('|'):'';
/** Shoes, accessories and hidden thermals are finishing details, not distinct looks. */
export function similarLook(a:Outfit,b:Outfit,items:Map<string,Item>){
 const af=visibleRoles.map(r=>fingerprint(items.get(rolePiece(a,r)?.id||'')));
 const bf=visibleRoles.map(r=>fingerprint(items.get(rolePiece(b,r)?.id||'')));
 // A genuine change in layer structure (e.g. open shirt over tee) is meaningful.
 if(af.some((v,i)=>!!v!==!!bf[i]))return false;
 return af.filter((v,i)=>v!==bf[i]).length<=1;
}
/** Group only independently evaluated one-for-one replacements; do not suggest untested combinations. */
export function distinctLooks(sorted:Outfit[],items:Item[],limit:number,preferLayered=false){
 const index=new Map(items.map(i=>[i.id,i])),selected:Outfit[]=[];
 for(const o of sorted){
  if(selected.some(s=>similarLook(s,o,index)))continue;
  selected.push(o);if(selected.length>=limit)break;
 }
 const layered=(o:Outfit)=>o.pieces?.some(p=>p.role==='Midlayer'||p.role==='Outer layer');
 if(preferLayered&&selected.length&&!selected.some(layered)){
  const alt=sorted.find(o=>layered(o)&&!o.missing.length&&o.score>=selected[0].score-12&&!selected.some(s=>similarLook(s,o,index)));
  if(alt){if(selected.length===limit)selected.pop();selected.push(alt)}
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
  return {...o,alternatives};
 }).sort((a,b)=>b.score-a.score||a.ids.join().localeCompare(b.ids.join()));
}
