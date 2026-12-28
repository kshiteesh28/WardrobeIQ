import {analysisVersion,normalizeGarmentType,sleeveOf,sleeveFromAnalysis,baseKind,type Category,type VisualAnalysis,type VisualTrait,type Item,type Inspiration} from './model.ts';
import type {Prediction,PatternEvidence} from './patternRecognition.ts';
type Group={key:Exclude<keyof VisualAnalysis,'version'|'traits'|'patternIntensity'|'shirtSleeveChecked'|'shirtRoleChecked'|'shirtRole'>;labels:Record<string,string>};
const group=(key:Group['key'],labels:Record<string,string>):Group=>({key,labels});
const topGroups=[
 group('neckline',{'crew neck':'round crewneck neckline','v-neck':'V-shaped neckline','high neck':'high turtleneck neckline','Henley':'buttoned Henley neckline','collared':'folded shirt collar','unknown':'neckline not visible'}),
 group('collar',{'Cuban':'open Cuban camp collar','Oxford':'button-down Oxford collar','spread':'spread point shirt collar','mandarin':'standing mandarin collar','none':'collarless garment','unknown':'collar not visible'}),
 group('sleeve',{'short':'short sleeves','long':'long sleeves','dropped':'wide short sleeves with dropped shoulders','unknown':'sleeves not visible'}),
 group('cut',{'boxy':'boxy oversized garment silhouette','straight':'straight regular garment silhouette','fitted':'narrow fitted garment silhouette','unknown':'silhouette unclear'}),
 group('length',{'cropped':'cropped short garment hem','standard':'standard length top hem','longline':'elongated longline garment hem','unknown':'hem unclear'})
];
const bottomGroups=[
 group('cut',{'straight':'straight leg pants','tapered':'tapered leg pants','wide-leg':'wide leg loose pants','slim':'slim leg pants','unknown':'pants shape unclear'}),
 group('rise',{'high-rise':'visible high waist long rise trousers','mid-rise':'visible medium rise trousers','low-rise':'visible low rise trousers','unknown':'waistband rise not clear'}),
 group('length',{'cropped':'cropped ankle length pants','standard':'full length pants','unknown':'pant length unclear'})
];
const commonGroups=[
 group('texture',{'smooth':'smooth plain woven fabric','ribbed':'visible ribbed fabric texture','knitted':'visible knitted yarn texture','brushed':'soft brushed fleece material','denim':'visible denim weave','corduroy':'visible corduroy ridges','unknown':'fabric texture unclear'}),
 group('weight',{'light':'thin lightweight garment material','medium':'medium weight woven fabric','bulky':'thick bulky insulated clothing','unknown':'material thickness unclear'}),
 group('details',{'utility pockets':'large visible patch cargo pockets','buttons':'visible row of front buttons','zipper':'visible front zipper','embroidery':'decorative embroidery','plain':'simple construction without prominent details','unknown':'details not visible'}),
 group('patternScale',{'fine':'small fine dense repeated pattern','medium':'medium sized repeated print','large':'large bold motifs or graphic','none':'plain solid fabric','unknown':'print scale unclear'})
];
const traitLabels:Record<VisualTrait,string>={minimal:'clean understated minimalist fashion aesthetic',tailored:'polished tailored structured menswear aesthetic',relaxed:'relaxed draped casual menswear aesthetic',sporty:'athletic sportswear fashion aesthetic',heritage:'classic heritage textured menswear aesthetic',statement:'bold expressive statement fashion aesthetic'};
export function analysisGroups(category:Category|'reference'){return category==='reference'?[]:[...(category==='Top'||category==='Outerwear'?topGroups:category==='Bottom'?bottomGroups:[]),...commonGroups.filter(g=>category!=='Accessory'&&category!=='Shoes'||g.key==='texture'||g.key==='details')]}
// One CLIP inference for all semantic prompts; within each group normalize scores
// and abstain unless one label wins clearly. These are relative votes, not calibrated confidence.
export function analysisPrompts(category:Category|'reference'){return [...new Set([...analysisGroups(category).flatMap(g=>Object.values(g.labels)),...Object.values(traitLabels)])]}
export const shirtSleevePrompts=['button-front shirt with full length sleeves reaching the wrists','button-front shirt with short sleeves ending above the elbows','shirt sleeve length is obscured folded or not visible'] as const;
export function resolveShirtSleeve(votes:Prediction[]):'long'|'short'|undefined{
 const ranked=shirtSleevePrompts.map((label,index)=>({index,score:votes.find(v=>v.label===label)?.score||0})).sort((a,b)=>b.score-a.score);
 if(ranked[0].index===2||ranked[0].score<.70||ranked[0].score-ranked[1].score<.28)return undefined;
 return ranked[0].index===0?'long':'short';
}
export function resolveVisualAnalysis(category:Category|'reference',votes:Prediction[],evidence?:PatternEvidence):VisualAnalysis{
 const scores=new Map(votes.map(v=>[v.label,v.score]));
 const analysis:VisualAnalysis={version:analysisVersion};
 for(const g of analysisGroups(category)){
  const ranked=Object.entries(g.labels).map(([value,label])=>({value,score:scores.get(label)||0})).sort((a,b)=>b.score-a.score);const total=ranked.reduce((n,v)=>n+v.score,0);
  if(total>0&&ranked[0].value!=='unknown'&&ranked[0].score/total>=.65&&(ranked[0].score-ranked[1].score)/total>=.25)analysis[g.key]=ranked[0].value;
 }
 const traits=Object.entries(traitLabels).map(([key,label])=>[key,scores.get(label)||0] as const);const max=Math.max(0,...traits.map(x=>x[1]));
 if(max>0)analysis.traits=Object.fromEntries(traits.map(([key,v])=>[key,Math.round(v/max*100)/100]));
 if(evidence&&evidence.sampleCount>=250&&(evidence.plainLikely||evidence.contrast))analysis.patternIntensity=evidence.plainLikely?0:Math.min(1,Math.round(evidence.edgeFraction*600)/100);
 return analysis;
}
// A photo may be hydrated by cloud sync while a scan is running. Accept only the
// same photo/path; a replacement or deleted record must never receive stale analysis.
export function sameStoredPhoto(current:{id:string;photo?:string;imagePath?:string},original:{id:string;photo?:string;imagePath?:string},loaded?:string):boolean{
 if(current.id!==original.id||current.imagePath!==original.imagePath)return false;
 if(current.photo===original.photo)return true;
 return !!original.imagePath&&!original.photo&&!!loaded&&current.photo===loaded;
}
export function applyVisualAnalysis(current:Item,original:Item,analysis:VisualAnalysis,loaded?:string):Item{
 if(!sameStoredPhoto(current,original,loaded)||current.category!==original.category||current.kind!==original.kind)return current;
 const corrected=current.kind==='Overshirt'&&analysis.shirtRole==='shirt';
 const name=corrected&&current.name.toLowerCase().endsWith(' overshirt')?current.name.replace(/overshirt$/i,'shirt'):current.name;
 const next={...current,photo:current.photo||loaded,analysis,name,...(corrected?{category:'Top' as const,kind:'Shirt'}:{})};
 if(baseKind(next.kind)==='Shirt'&&sleeveOf(current)==='Unknown'&&analysis.shirtSleeveChecked&&analysis.sleeve)next.sleeveLength=sleeveFromAnalysis(analysis.sleeve);
 return normalizeGarmentType(next);
}
export function applyReferenceAnalysis(current:Inspiration,original:Inspiration,analysis:VisualAnalysis,loaded?:string):Inspiration{
 if(!sameStoredPhoto(current,original,loaded))return current;
 return {...current,photo:current.photo||loaded,analysis};
}
