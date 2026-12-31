import {inspectPattern,type PatternEvidence} from './patternRecognition.ts';
import {detectColors,type DetectedColor} from './photoColors.ts';
import {createClient} from '@supabase/supabase-js';
import {initialState,colors,normalizeWardrobeTypes,type State,type Color,type Item} from './model.ts';
import {cutoutCurrent} from './cutoutCore.ts';
export const supabase=createClient(import.meta.env.VITE_SUPABASE_URL||'https://bddmztoxtqkfdsljdykz.supabase.co',import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_OUT98ACOU6Tmvc8R8cKENA_fzVuY3Fe');
// base records the last synchronized state before local edits, for safe three-way reconciliation.
export interface Snapshot {state:State;revision:number;dirty:boolean;base?:State}
const db=new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('wardrobeiq-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('profiles');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
export async function readLocal(key:string):Promise<Snapshot>{const d=await db;return new Promise((res,rej)=>{const req=d.transaction('profiles').objectStore('profiles').get(key);req.onsuccess=()=>{const snap:Snapshot=req.result||{state:initialState(key==='local'),revision:0,dirty:false};res({...snap,state:normalizeWardrobeTypes(snap.state)})};req.onerror=()=>rej(req.error)})}
export async function saveLocal(key:string,snap:Snapshot){const d=await db;return new Promise<void>((res,rej)=>{const tx=d.transaction('profiles','readwrite');tx.objectStore('profiles').put(snap,key);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})}
export async function clearLocal(key:string){const d=await db;return new Promise<void>((res,rej)=>{const tx=d.transaction('profiles','readwrite');tx.objectStore('profiles').delete(key);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})}
const bucket=()=>supabase.storage.from('wardrobe-private');
function dataUrl(blob:Blob):Promise<string>{return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(r.error);r.readAsDataURL(blob)})}
/** Retrieve an existing private object using the authenticated user's storage policy. */
export async function downloadStoredPhoto(uid:string,path:string):Promise<string>{
 if(!uid||!path.startsWith(uid+'/'))throw Error('Sign in to the account that owns this photo.');
 const {data,error}=await bucket().download(path);
 if(error||!data)throw Error('Saved photo could not be downloaded. Check your connection and retry.');
 return dataUrl(data);
}
export async function compressPhoto(file:File):Promise<{photo:string;color:Color;detectedColors:DetectedColor[];patternEvidence:PatternEvidence}>{
 if(!file.type.startsWith('image/'))throw Error('Select an image file.');
 if(file.size>35*1024*1024)throw Error('Choose an image smaller than 35 MB.');
 const img=new Image();const url=URL.createObjectURL(file);try{img.src=url;await img.decode();const scale=Math.min(1,1080/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
 const photo=canvas.toDataURL('image/webp',.78);const sample=document.createElement('canvas');sample.width=96;sample.height=96;const sc=sample.getContext('2d')!;sc.drawImage(canvas,0,0,96,96);const pixels=sc.getImageData(0,0,96,96).data;const detectedColors=detectColors(pixels,96,96);return {photo,color:detectedColors[0]?.color||'Grey',detectedColors,patternEvidence:inspectPattern(pixels,96,96)};
 }finally{URL.revokeObjectURL(url)}
}
type PhotoRecord={id:string;photo?:string;imagePath?:string};
async function uploadPhoto(uid:string,record:PhotoRecord,prefix:string){if(!record.photo||record.imagePath?.startsWith(uid+'/'))return record.imagePath;
 const blob=await (await fetch(record.photo)).blob();const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()));const token=Array.from(hash.slice(0,12),v=>v.toString(16).padStart(2,'0')).join('');const ext=blob.type==='image/png'?'png':blob.type==='image/jpeg'?'jpg':'webp';const path=uid+'/'+prefix+'/'+record.id+'-'+token+'.'+ext;
 const {error}=await bucket().upload(path,blob,{upsert:true,contentType:blob.type,cacheControl:'3600'});if(error)throw error;return path
}
async function hydrate(uid:string,state:State,local:State){async function one<T extends PhotoRecord>(record:T,old:T[]):Promise<T>{if(!record.imagePath?.startsWith(uid+'/'))return {...record,photo:undefined};const cached=old.find(i=>i.imagePath===record.imagePath)?.photo;if(cached)return {...record,photo:cached};const {data,error}=await bucket().download(record.imagePath);if(error||!data)return record;return {...record,photo:await dataUrl(data)}}
 async function garment(item:Item):Promise<Item>{
  const hydrated=await one(item,local.items),cutout=hydrated.cutout;
  if(!cutout)return hydrated;
  if(!cutoutCurrent(hydrated)||cutout.sourcePath!==hydrated.imagePath)return {...hydrated,cutout:undefined};
  if(cutout.status!=='ready'||!cutout.imagePath)return hydrated;
  const cached=local.items.find(i=>i.id===item.id&&i.cutout?.imagePath===cutout.imagePath)?.cutout?.photo;
  if(cached)return {...hydrated,cutout:{...cutout,photo:cached}};
  try{return {...hydrated,cutout:{...cutout,photo:await downloadStoredPhoto(uid,cutout.imagePath)}}}catch{return hydrated}
 }
 return {...state,items:await Promise.all(state.items.map(garment)),inspiration:await Promise.all(state.inspiration.map(i=>one(i,local.inspiration)))}
}
export async function pullCloud(uid:string,local:State):Promise<Snapshot|null>{
 const {data,error}=await supabase.from('wardrobe_state').select('payload,revision').eq('user_id',uid).maybeSingle();if(error)throw error;if(!data)return null;
 if(!validState(data.payload))throw Error('Cloud wardrobe has an unsupported format.');
 const normalized=normalizeWardrobeTypes(data.payload);
 const state=await hydrate(uid,normalized,local);return {state,revision:Number(data.revision),dirty:normalized!==data.payload,base:normalized!==data.payload?data.payload:undefined}
}
export class Conflict extends Error {constructor(){super('Another device changed this wardrobe. Choose which version to keep.');this.name='Conflict'}}
export async function pushCloud(uid:string,snap:Snapshot):Promise<Snapshot>{
 const state=normalizeWardrobeTypes(snap.state);const items=await Promise.all(state.items.map(async i=>{
  const imagePath=await uploadPhoto(uid,i,'garments');
  const cutout=cutoutCurrent(i)?i.cutout:undefined;
  if(!cutout)return {...i,imagePath,cutout:undefined};
  const cutoutPath=cutout.status==='ready'?await uploadPhoto(uid,{id:i.id,photo:cutout.photo,imagePath:cutout.imagePath},'cutouts'):undefined;
  return {...i,imagePath,cutout:{...cutout,sourcePath:imagePath,imagePath:cutoutPath}};
 }));const inspiration=await Promise.all(state.inspiration.map(async i=>({...i,imagePath:await uploadPhoto(uid,i,'inspiration')})));
 const updated={...state,items,inspiration};const payload={...updated,items:items.map(({photo,cutout,...i})=>({...i,cutout:cutout?{version:cutout.version,status:cutout.status,issues:cutout.issues,sourcePath:cutout.sourcePath,imagePath:cutout.imagePath}:undefined})),inspiration:inspiration.map(({photo,...i})=>i)};
 const next=snap.revision+1;
 const response=snap.revision===0?await supabase.from('wardrobe_state').insert({user_id:uid,payload,revision:next}).select('revision').maybeSingle():await supabase.from('wardrobe_state').update({payload,revision:next,updated_at:new Date().toISOString()}).eq('user_id',uid).eq('revision',snap.revision).select('revision').maybeSingle();
 if(response.error?.code==='23505'||(!response.error&&!response.data))throw new Conflict();if(response.error)throw response.error;
 return {state:updated,revision:next,dirty:false}
}
export function validState(data:unknown):data is State{
 if(!data||typeof data!=='object')return false;const s=data as State;return Array.isArray(s.items)&&s.items.every(i=>i&&typeof i.id==='string'&&typeof i.name==='string'&&typeof i.category==='string'&&colors.includes(i.color)&&typeof i.warmth==='number'&&typeof i.formal==='number')&&Array.isArray(s.wear)&&s.wear.every(w=>w&&Array.isArray(w.ids)&&typeof w.date==='string')&&Array.isArray(s.inspiration)&&s.inspiration.every(i=>i&&Array.isArray(i.colors))&&Array.isArray(s.saved)&&!!s.profile&&typeof s.profile.height==='number'&&typeof s.profile.city==='string'&&typeof s.profile.temperature==='number'&&!!s.feedback&&typeof s.feedback==='object';
}
export function exportBackup(state:State){const portable={...state,items:state.items.map(({imagePath,cutout,...i})=>({...i,cutout:cutout?{version:cutout.version,status:cutout.status,issues:cutout.issues,photo:cutout.photo}:undefined})),inspiration:state.inspiration.map(({imagePath,...i})=>i)};const url=URL.createObjectURL(new Blob([JSON.stringify({format:'wardrobeiq-v1',state:portable},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='WardrobeIQ-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export async function readBackup(file:File){const obj=JSON.parse(await file.text());if(obj.format!=='wardrobeiq-v1'||!validState(obj.state))throw Error('Invalid WardrobeIQ backup.');return normalizeWardrobeTypes(obj.state as State)}

export async function readPatternEvidence(photo:string):Promise<PatternEvidence>{
 const img=new Image();img.src=photo;await img.decode();const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,96,96);ctx.drawImage(img,0,0,96,96);return inspectPattern(ctx.getImageData(0,0,96,96).data,96,96);
}
