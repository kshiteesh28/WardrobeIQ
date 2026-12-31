import type {State,Outfit,Wear,Item,Inspiration} from './model.ts';

// Compare persisted content, not whether a particular device has downloaded a cached photo.
function equal(a:unknown,b:unknown):boolean{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equal(v,b[i]));
 const x=a as Record<string,unknown>,y=b as Record<string,unknown>;
 const keys=new Set([...Object.keys(x),...Object.keys(y)]);
 return [...keys].every(k=>k==='photo'&&typeof x.imagePath==='string'&&x.imagePath===y.imagePath||equal(x[k],y[k]));
}
/** Preserve an ancestor without duplicating downloaded photo bytes in IndexedDB. */
export function syncBase(state:State):State{
 return {...state,items:state.items.map(i=>({...i,photo:i.imagePath?undefined:i.photo,cutout:i.cutout?{...i.cutout,photo:i.cutout.imagePath?undefined:i.cutout.photo}:undefined})),inspiration:state.inspiration.map(i=>({...i,photo:i.imagePath?undefined:i.photo}))};
}
class Overlap extends Error{}
function choose<T>(base:T,local:T,remote:T):T{
 if(equal(local,base))return remote;
 if(equal(remote,base)||equal(local,remote))return local;
 throw new Overlap();
}
function collection<T>(base:T[],local:T[],remote:T[],key:(item:T)=>string):T[]{
 const index=(items:T[])=>new Map(items.map(item=>[key(item),item]));
 const b=index(base),l=index(local),r=index(remote);
 // Retain remote ordering, then append local additions; deletion is an actual change.
 const ids=new Set([...r.keys(),...l.keys(),...b.keys()]);
 const result:T[]=[];
 for(const id of ids){const item=choose(b.get(id),l.get(id),r.get(id));if(item!==undefined)result.push(item)}
 return result;
}
/** Three-way reconciliation: never guess changes to the same record or resurrect deletions. */
export function mergeWardrobes(base:State,local:State,remote:State):State|null{
 try{
  const saved=collection<Outfit>(base.saved,local.saved,remote.saved,o=>o.ids.join());
  const items=collection<Item>(base.items,local.items,remote.items,i=>i.id);
  // A concurrent deletion and a newly saved outfit using that garment need a decision.
  const removed=new Set(base.items.filter(i=>!items.some(x=>x.id===i.id)).map(i=>i.id));
  if(saved.some(o=>o.ids.some(id=>removed.has(id))))throw new Overlap();
  return {...remote,items,saved,wear:collection<Wear>(base.wear,local.wear,remote.wear,w=>w.id),
   inspiration:collection<Inspiration>(base.inspiration,local.inspiration,remote.inspiration,i=>i.id),
   profile:choose(base.profile,local.profile,remote.profile),feedback:choose(base.feedback,local.feedback,remote.feedback),
   taste:choose(base.taste,local.taste,remote.taste)};
 }catch(e){if(e instanceof Overlap)return null;throw e}
}
