import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inspectPattern,resolvePattern,guardGraphic,graphicPrompt,plainPrompt,otherPrompt} from '../src/patternRecognition.ts';
const image=(fill:(x:number,y:number)=>[number,number,number])=>{const pixels=new Uint8ClampedArray(96*96*4);for(let y=0;y<96;y++)for(let x=0;x<96;x++)pixels.set([...fill(x,y),255],(y*96+x)*4);return pixels};
const bounds=(x:number,y:number)=>x>=12&&x<84&&y>=10&&y<87;
const outside:[number,number,number]=[247,247,247];
const graphicVotes=[{label:graphicPrompt,score:.65},{label:plainPrompt,score:.18}];
const graphicYes=[{label:graphicPrompt,score:.91},{label:plainPrompt,score:.05},{label:otherPrompt,score:.04}];
test('plain garment with smooth folds cannot be called graphic even with a strong misleading model vote',()=>{
 const pixels=image((x,y)=>{if(!bounds(x,y))return outside;const n=Math.round(22*Math.sin(x/12)+9*Math.cos(y/9));return [100+n,112+n,92+n]});
 const ev=inspectPattern(pixels,96,96);assert.equal(ev.plainLikely,true);assert.equal(ev.contrast,false);assert.equal(resolvePattern(graphicVotes,ev,graphicYes),'Solid');assert.equal(guardGraphic('Graphic',ev),'Solid');
});
test('small brand logo or a few buttons do not support a graphic tag',()=>{
 const pixels=image((x,y)=>{if(!bounds(x,y))return outside;return (x>=42&&x<45&&y>=47&&y<50)?[200,200,200]:[70,80,65]});
 const ev=inspectPattern(pixels,96,96);assert.equal(ev.contrast,false);assert.notEqual(resolvePattern(graphicVotes,ev,graphicYes),'Graphic');
});
test('large high-contrast monochrome artwork remains eligible when model independently confirms it',()=>{
 const pixels=image((x,y)=>{if(!bounds(x,y))return outside;return x>=27&&x<68&&y>=30&&y<61&&((x+y)%12<6)?[220,220,220]:[45,45,45]});
 const ev=inspectPattern(pixels,96,96);assert.equal(ev.contrast,true);assert.equal(resolvePattern(graphicVotes,ev,graphicYes),'Graphic');
 assert.equal(resolvePattern(graphicVotes,ev,[{label:plainPrompt,score:.73},{label:graphicPrompt,score:.2}]),'Solid');
 assert.equal(resolvePattern([{label:graphicPrompt,score:.23},{label:plainPrompt,score:.21}],ev,graphicYes),'Unknown');
});
test('other strongly supported prints remain distinct',()=>{
 const ev=inspectPattern(image((x,y)=>!bounds(x,y)?outside:x%12<6?[50,50,50]:[230,230,230]),96,96);
 assert.equal(resolvePattern([{label:'striped fabric',score:.66},{label:graphicPrompt,score:.18}],ev),'Striped');
});
