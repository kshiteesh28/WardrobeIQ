import {backgroundMask} from './photoColors.ts';
export type PatternEvidence={sampleCount:number;edgeFraction:number;edgeCells:number;contrast:boolean;plainLikely:boolean};
export type Prediction={label:string;score:number};

// Examine the interior rather than garment silhouette. Sharp, distributed edges
// are more useful for print detection than colors alone (folds are often gradients).
export function inspectPattern(pixels:Uint8ClampedArray,w:number,h:number):PatternEvidence{
 const empty={sampleCount:0,edgeFraction:0,edgeCells:0,contrast:false,plainLikely:false};
 if(w<12||h<12||pixels.length<w*h*4)return empty;
 const mask=backgroundMask(pixels,w,h);
 const step=2,margin=4,cells=new Set<number>();let samples=0,edges=0;
 const valid=(x:number,y:number)=>!mask[y*w+x]&&pixels[(y*w+x)*4+3]>127;
 for(let y=Math.ceil(h*.18);y<Math.floor(h*.83);y++)for(let x=Math.ceil(w*.20);x<Math.floor(w*.80);x++){
  if(x<margin||y<margin||x>=w-margin||y>=h-margin)continue;
  if(!valid(x,y)||!valid(x-margin,y)||!valid(x+margin,y)||!valid(x,y-margin)||!valid(x,y+margin))continue;
  samples++;const j=(y*w+x)*4;
  const jump=(k:number)=>Math.max(...[0,1,2].map(c=>Math.abs(pixels[j+c]-pixels[k+c])));
  if(Math.max(jump(j+step*4),jump(j+step*w*4))>=46){
   edges++;cells.add(Math.min(3,Math.floor(x/w*4))+4*Math.min(3,Math.floor(y/h*4)));
  }
 }
 const fraction=samples?edges/samples:0;
 // A collar or one small button/logo should not make a plain shirt graphic.
 const contrast=samples>=250&&fraction>=.012&&cells.size>=3;
 return {sampleCount:samples,edgeFraction:fraction,edgeCells:cells.size,contrast,plainLikely:samples>=250&&fraction<.008};
}

export const graphicPrompt='garment with a prominent printed graphic illustration or large printed lettering on the fabric';
export const plainPrompt='plain solid unprinted garment with natural folds seams buttons or a small brand logo';
export const otherPrompt='garment with a repeating fabric pattern such as stripes checks flowers or texture';
export const patternLabels:Record<string,string>={
 [plainPrompt]:'Solid','striped fabric':'Striped','checked or plaid fabric':'Checked',
 [graphicPrompt]:'Graphic','floral print fabric':'Floral','paisley print fabric':'Paisley',
 'geometric print fabric':'Geometric','abstract multicolor printed fabric':'Abstract',
 'polka dot print':'Polka dot','animal print fabric':'Animal print','camouflage print':'Camouflage',
 'color blocked fabric':'Color block','embroidered garment':'Embroidered',
 'textured knit fabric':'Textured','allover printed clothing':'Printed'
};
// Zero-shot scores are relative to the labels, not calibrated probabilities.
// Require separation from alternatives and an independent graphic-specific vote.
export function resolvePattern(votes:Prediction[],evidence:PatternEvidence,verification:Prediction[]=[]):string{
 const ranked=[...votes].sort((a,b)=>b.score-a.score);
 const best=ranked[0];if(!best||!patternLabels[best.label])return evidence.plainLikely?'Solid':'Unknown';
 const margin=best.score-(ranked[1]?.score||0);
 const name=patternLabels[best.label];
 if(name==='Graphic'){
  const graphic=verification.find(v=>v.label===graphicPrompt)?.score||0;
  const plain=verification.find(v=>v.label===plainPrompt)?.score||0;
  if(evidence.contrast&&best.score>=.40&&margin>=.14&&graphic>=.78&&graphic-plain>=.55)return 'Graphic';
  return evidence.plainLikely||plain>=.65?'Solid':'Unknown';
 }
 if(name==='Solid')return best.score>=.30||evidence.plainLikely?'Solid':'Unknown';
 return best.score>=.32&&margin>=.09?name:evidence.plainLikely?'Solid':'Unknown';
}
export function guardGraphic(pattern:string|undefined,evidence:PatternEvidence):string{
 if(pattern==='Graphic'&&!evidence.contrast)return evidence.plainLikely?'Solid':'Unknown';
 return pattern||'Unknown';
}
