import {estimateTrenchWarmth} from './climate.ts';
import {env,pipeline,type ZeroShotImageClassificationPipeline} from '@huggingface/transformers';
import {patternLabels,graphicPrompt,plainPrompt,otherPrompt,resolvePattern,type PatternEvidence} from './patternRecognition.ts';
import {analysisPrompts,resolveVisualAnalysis,shirtSleevePrompts,resolveShirtSleeve} from './visualAnalysis.ts';
import {sleeveFromAnalysis,type Category,type Item} from './model.ts';

import {shirtRolePrompts,shirtConstructionPrompts,resolveShirtRole} from './shirtRecognition.ts';

env.allowLocalModels=false;
env.useBrowserCache=true;
if(env.backends.onnx.wasm){
 env.backends.onnx.wasm.numThreads=1;
 env.backends.onnx.wasm.proxy=false;
}
const model='Xenova/clip-vit-base-patch32';
const types:[string,Category,string,number,number][]=[
 ['ordinary collared button-front dress or casual shirt, including full-length or short sleeves','Top','Shirt',2,3],['regular fit short sleeve crew-neck T-shirt','Top','T-shirt',1,1],['oversized boxy loose-fitting short sleeve T-shirt with dropped shoulders','Top','Oversized T-shirt',1,1],['polo shirt','Top','Polo',1,2],['knitted wool sweater or knitted pullover','Top','Sweater',3,2],['sleeveless knitted sweater vest with armholes worn over a shirt','Top','Knit vest',2,2],['knitted turtleneck with a high rolled collar','Top','Turtleneck',3,2],['hoodless crewneck cotton fleece sweatshirt with ribbed cuffs and hem','Top','Sweatshirt',3,1],['hooded sweatshirt with a visible hood','Top','Hoodie',3,1],['thin thermal long underwear base-layer shirt','Top','Thermal top',2,0],
 ['denim jeans','Bottom','Jeans',2,1],['tailored dress trousers','Bottom','Trousers',2,3],['cotton chino pants','Bottom','Chinos',2,2],['cargo pants with large side utility pockets','Bottom','Cargo pants',2,1],['shorts','Bottom','Shorts',1,1],['sweatpants or joggers','Bottom','Joggers',2,0],['fitted thermal underwear leggings or long johns worn as a base layer under trousers','Bottom','Thermal pants',2,0],
 ['sneakers or trainers','Shoes','Sneakers',1,1],['loafers','Shoes','Loafers',1,3],['boots','Shoes','Boots',3,2],['formal lace-up dress shoes','Shoes','Dress shoes',1,4],['sandals','Shoes','Sandals',0,1],
 ['casual jacket','Outerwear','Jacket',3,2],['suit blazer','Outerwear','Blazer',2,4],['long classic trench coat with lapels and often a waist belt or storm flap','Outerwear','Trench coat',2,3],['heavy winter coat or insulated parka','Outerwear','Coat',4,3],['knitted cardigan','Outerwear','Cardigan',3,2],['thick structured shirt jacket or heavy overshirt intended as outerwear','Outerwear','Overshirt',2,2],
 ['belt','Accessory','Belt',0,2],['wristwatch','Accessory','Watch',0,2],['scarf','Accessory','Scarf',2,2],['hat or cap','Accessory','Hat',1,1],['bag or backpack','Accessory','Bag',0,1],['winter gloves','Accessory','Gloves',2,1],['sunglasses','Accessory','Sunglasses',0,1],['non-clothing object or whole outfit with several garments','Unclassified','Other',0,0]
];
let loading:Promise<ZeroShotImageClassificationPipeline>|undefined;
const createClassifier=pipeline as unknown as (task:string,name:string,options:{device:string;dtype:string;revision:string;progress_callback:(p:{status:string;progress:number})=>void})=>Promise<ZeroShotImageClassificationPipeline>;
type Prediction={label:string;score:number};
self.onmessage=async(e:MessageEvent<{photo:string;evidence:PatternEvidence;patternOnly?:boolean;analysisCategory?:Category|"reference";shirtSleeveCheck?:boolean;shirtRoleCheck?:boolean}>)=>{
 try{
  loading??=createClassifier('zero-shot-image-classification',model,{device:'wasm',dtype:'q8',revision:'6b7c523703ae26e39be4b03774966f8571c7f523',progress_callback:p=>{if(p.status==='progress')self.postMessage({progress:'Downloading recognition model… '+Math.round(p.progress)+'%'})}});
  const classifier=await loading;
  self.postMessage({progress:'Identifying clothing and print…'});
  async function classify(labels:string[]):Promise<Prediction[]>{
   return await classifier(e.data.photo,labels) as Prediction[];
  }
  async function classifyPattern(){
   const votes=await classify(Object.keys(patternLabels));
   const verification=votes[0]?.label===graphicPrompt?await classify([graphicPrompt,plainPrompt,otherPrompt]):[];
   return resolvePattern(votes,e.data.evidence,verification);
  }
  async function shirtRole(){return resolveShirtRole(await classify([...shirtRolePrompts]),await classify([...shirtConstructionPrompts]))}
  async function analyze(category:Category|'reference',shirt=false,checkRole=false){
   const result=resolveVisualAnalysis(category,await classify(analysisPrompts(category)),category==='reference'?undefined:e.data.evidence);
   if(checkRole){result.shirtRole=await shirtRole();result.shirtRoleChecked=true}
   if(shirt||result.shirtRole==='shirt'){result.sleeve=resolveShirtSleeve(await classify([...shirtSleevePrompts]));result.shirtSleeveChecked=true}
   return result;
  }
  if(e.data.analysisCategory){self.postMessage({result:{analysis:await analyze(e.data.analysisCategory,e.data.shirtSleeveCheck,e.data.shirtRoleCheck)}});return}
  if(e.data.patternOnly){self.postMessage({result:{pattern:await classifyPattern()}});return}
  const [kind]=await classify(types.map(x=>x[0]));
  const record=types.find(x=>x[0]===kind?.label);
  if(!record||kind.score<.20||record[1]==='Unclassified')throw Error('Clothing type uncertain');
  let garmentKind=record[2],category=record[1];
  let checkedRole:'shirt'|'overshirt'|undefined;let roleChecked=false;
  if(garmentKind==='Shirt'||garmentKind==='Overshirt'){checkedRole=await shirtRole();roleChecked=true;garmentKind=checkedRole==='overshirt'?'Overshirt':'Shirt';category=garmentKind==='Overshirt'?'Outerwear':'Top';}
  if(garmentKind==='Oversized T-shirt'||garmentKind==='T-shirt'){
   const [cut]=await classify(['oversized loose boxy T-shirt with visibly dropped shoulder seams and wide sleeves','regular fit T-shirt with standard shoulder seams and regular sleeves']);
   garmentKind=cut?.label.startsWith('oversized')&&cut.score>=.75?'Oversized T-shirt':'T-shirt';
  }
  const pattern=await classifyPattern();
  const [fabric]=await classify(['cotton fabric','denim fabric','linen fabric','wool fabric','leather material','synthetic polyester fabric','unidentifiable material']);
  const fabricMap:Record<string,string>={'cotton fabric':'Cotton','denim fabric':'Denim','linen fabric':'Linen','wool fabric':'Wool','leather material':'Leather','synthetic polyester fabric':'Synthetic'};
  const result:Partial<Item>={category,kind:garmentKind,fit:garmentKind==='Oversized T-shirt'?'Oversized':'Regular',warmth:record[3],formal:garmentKind==='Shirt'?3:garmentKind==='Overshirt'?2:record[4],pattern,fabric:fabric&&fabric.score>=.45?fabricMap[fabric.label]||'Other':'Other',recognition:'vision',recognitionNote:'Visual estimates; exact fabric, fit and warmth cannot be verified from a photo.'};
  try{
   result.analysis=await analyze(category,garmentKind==='Shirt');
   if(roleChecked){result.analysis.shirtRoleChecked=true;result.analysis.shirtRole=checkedRole;}
   if(garmentKind==='Trench coat')result.warmth=estimateTrenchWarmth(result.analysis.weight,result.fabric);
   if(garmentKind==='Shirt'){
    result.sleeveLength=sleeveFromAnalysis(result.analysis.sleeve);
    if(result.sleeveLength==='Half sleeve')result.warmth=1;
   }
  }catch{/* core garment recognition remains useful */}
  self.postMessage({result});
 }catch{loading=undefined;self.postMessage({error:'Clothing recognition unavailable or uncertain.'})}
};
