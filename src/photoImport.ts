import {guardGraphic,type PatternEvidence} from './patternRecognition.ts';
import {newItem,normalizeGarmentType,type Item,type Category,type VisualAnalysis} from './model.ts';
import {compressPhoto,readPatternEvidence} from './storage.ts';

let worker:Worker|undefined;
let recognizing=false;
export async function recognizePhoto(photo:string,onProgress:(status:string)=>void,evidence?:PatternEvidence,patternOnly=false,analysisCategory?:Category|"reference",shirtSleeveCheck=false,shirtRoleCheck=false):Promise<Partial<Item>>{
 const measured=evidence||await readPatternEvidence(photo);
 if(recognizing)return Promise.reject(Error('Recognition already running'));
 return new Promise((resolve,reject)=>{
  try{worker??=new Worker(new URL('./vision.worker.ts',import.meta.url),{type:'module'})}catch(e){reject(e);return}
  const w=worker;recognizing=true;
  const finish=()=>{recognizing=false;clearTimeout(timer);w.removeEventListener('message',message);w.removeEventListener('error',error)};
  const fail=()=>{finish();w.terminate();if(worker===w)worker=undefined;reject(Error('Recognition unavailable'))};
  const timer=setTimeout(fail,120000);
  function message(e:MessageEvent){if(e.data.progress)onProgress(e.data.progress);else if(e.data.result){finish();resolve({...e.data.result,pattern:guardGraphic(e.data.result.pattern,measured)})}else fail()}
  function error(){fail()}
  w.addEventListener('message',message);w.addEventListener('error',error);w.postMessage({photo,evidence:measured,patternOnly,analysisCategory,shirtSleeveCheck,shirtRoleCheck});
 });
}
export async function importPhoto(file:File,onProgress:(status:string)=>void,onPreview:(photo:string)=>void):Promise<Item>{
 onProgress('Analyzing colors…');const {photo,color,detectedColors,patternEvidence}=await compressPhoto(file);onPreview(photo);
 const base={...newItem('Unclassified'),color,shade:detectedColors[0]?.hex,detectedColors,photo,pattern:patternEvidence.plainLikely?'Solid':'Unknown',fabric:'Other',fit:'Regular' as const,warmth:0,formal:0,recognition:'color-only' as const,recognitionNote:'Color detected; garment type and print could not be identified. Try recognition again.'};
 let predicted:Partial<Item>={};
 try{onProgress('Loading on-device recognition… First use may download a large model.');predicted=await recognizePhoto(photo,onProgress,patternEvidence)}catch{/* retain original photo and detected colors */}
 return withRecognition(base,predicted);
}

export function withRecognition(base:Item,predicted:Partial<Item>):Item{
 const item=normalizeGarmentType({...base,...predicted});
 return {...item,name:[item.color,item.pattern!=='Unknown'&&item.pattern!=='Solid'?item.pattern.toLowerCase():'',item.category==='Unclassified'?'garment':item.kind.toLowerCase()].filter(Boolean).join(' ')};
}

// Recheck the old label without touching type, color, photo, or custom name.
export async function recheckGraphic(item:Item,onProgress:(status:string)=>void):Promise<string>{
 if(!item.photo||item.pattern!=='Graphic')return item.pattern;
 const evidence=await readPatternEvidence(item.photo);
 if(evidence.plainLikely)return 'Solid';
 const result=await recognizePhoto(item.photo,onProgress,evidence,true);
 return result.pattern&&result.pattern!=='Unknown'?result.pattern:'Graphic';
}

export function applyPatternCorrection(item:Item,pattern:string):Item{
 if(item.pattern===pattern)return item;
 const oldGenerated=[item.color,'graphic',item.kind.toLowerCase()].join(' ');
 return normalizeGarmentType({...item,pattern,name:item.name.toLowerCase()===oldGenerated.toLowerCase()
  ?[item.color,pattern==='Solid'||pattern==='Unknown'?'':pattern.toLowerCase(),item.kind.toLowerCase()].filter(Boolean).join(' '):item.name});
}

export async function analyzeExistingPhoto(photo:string,category:Category|'reference',onProgress:(status:string)=>void,shirtSleeveCheck=false,shirtRoleCheck=false):Promise<VisualAnalysis>{
 const result=await recognizePhoto(photo,onProgress,undefined,false,category,shirtSleeveCheck,shirtRoleCheck);
 if(!result.analysis)throw Error('Detailed photo analysis unavailable');
 return result.analysis;
}
