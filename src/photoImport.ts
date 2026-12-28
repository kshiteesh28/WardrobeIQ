import {newItem,type Item} from './model.ts';
import {compressPhoto} from './storage.ts';

let worker:Worker|undefined;
let recognizing=false;
export function recognizePhoto(photo:string,onProgress:(status:string)=>void):Promise<Partial<Item>>{
 if(recognizing)return Promise.reject(Error('Recognition already running'));
 return new Promise((resolve,reject)=>{
  try{worker??=new Worker(new URL('./vision.worker.ts',import.meta.url),{type:'module'})}catch(e){reject(e);return}
  const w=worker;recognizing=true;
  const finish=()=>{recognizing=false;clearTimeout(timer);w.removeEventListener('message',message);w.removeEventListener('error',error)};
  const fail=()=>{finish();w.terminate();if(worker===w)worker=undefined;reject(Error('Recognition unavailable'))};
  const timer=setTimeout(fail,120000);
  function message(e:MessageEvent){if(e.data.progress)onProgress(e.data.progress);else if(e.data.result){finish();resolve(e.data.result)}else fail()}
  function error(){fail()}
  w.addEventListener('message',message);w.addEventListener('error',error);w.postMessage({photo});
 });
}
export async function importPhoto(file:File,onProgress:(status:string)=>void,onPreview:(photo:string)=>void):Promise<Item>{
 onProgress('Analyzing colors…');const {photo,color,detectedColors}=await compressPhoto(file);onPreview(photo);
 const base={...newItem('Unclassified'),color,shade:detectedColors[0]?.hex,detectedColors,photo,pattern:'Unknown',fabric:'Other',fit:'Regular' as const,warmth:0,formal:0,recognition:'color-only' as const,recognitionNote:'Color detected; garment type and print could not be identified. Try recognition again.'};
 let predicted:Partial<Item>={};
 try{onProgress('Loading on-device recognition… First use may download a large model.');predicted=await recognizePhoto(photo,onProgress)}catch{/* retain original photo and detected colors */}
 return withRecognition(base,predicted);
}

export function withRecognition(base:Item,predicted:Partial<Item>):Item{
 const item={...base,...predicted};
 return {...item,name:[item.color,item.pattern!=='Unknown'&&item.pattern!=='Solid'?item.pattern.toLowerCase():'',item.category==='Unclassified'?'garment':item.kind.toLowerCase()].filter(Boolean).join(' ')};
}
