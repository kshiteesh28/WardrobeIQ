import {useEffect,useRef,useState} from 'react';
import {cutoutCurrent,cutoutVersion,needsCutout} from './cutoutCore.ts';
import {prepareCutout,releaseCutoutWorker} from './cutoutProcessing.ts';
import {downloadStoredPhoto} from './storage.ts';
import {sameStoredPhoto} from './visualAnalysis.ts';
import type {State,Item} from './model.ts';

// Sequential, idle-delayed background preparation; originals and manual garment labels stay intact.
export function useGarmentCutouts({items,uid,enabled,update}:{items:Item[];uid:string;enabled:boolean;update:(fn:(s:State)=>State)=>void}){
 const [progress,setProgress]=useState(''),[error,setError]=useState(''),[paused,setPaused]=useState(false),[pulse,setPulse]=useState(0);
 const running=useRef(false),alive=useRef(true),attempted=useRef(new Set<string>());
 const pending=items.filter(needsCutout),waiting=pending.filter(i=>!attempted.current.has(i.id)).sort((a,b)=>Number(b.category==='Shoes')-Number(a.category==='Shoes')||b.created.localeCompare(a.created));
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;releaseCutoutWorker()}},[]);
 useEffect(()=>{
  if(!enabled||paused||error||running.current||!waiting.length)return;
  const original=waiting[0];
  const timer=setTimeout(async()=>{
   if(!alive.current||running.current)return;
   running.current=true;attempted.current.add(original.id);setProgress('Preparing '+original.name+'…');
   try{
    const photo=original.photo||await downloadStoredPhoto(uid,original.imagePath||'');
    const old=cutoutCurrent(original)?original.cutout:undefined;
    const previous=old?.status==='ready'&&!old.photo&&old.imagePath?{...old,photo:await downloadStoredPhoto(uid,old.imagePath)}:old;
    const cutout=previous?.version===cutoutVersion&&(previous.status==='review'||previous.photo)?previous:await prepareCutout(photo,msg=>{if(alive.current)setProgress(original.name+' · '+msg)},original.category==='Shoes',previous);
    if(alive.current)update(s=>({...s,items:s.items.map(i=>sameStoredPhoto(i,original,photo)&&i.category===original.category&&i.cutout?.version===original.cutout?.version&&i.cutout?.imagePath===original.cutout?.imagePath&&i.cutout?.status===original.cutout?.status?{...i,photo:i.photo||photo,cutout:{...cutout,sourcePath:i.imagePath}}:i)}));
    attempted.current.delete(original.id);
   }catch(e){if(alive.current){setError(e instanceof Error?e.message:'Cutout preparation unavailable.');releaseCutoutWorker()}}
   finally{running.current=false;if(alive.current){setProgress('');setPulse(n=>n+1)}}
  },1500);
  return()=>clearTimeout(timer);
 },[enabled,paused,error,items,pulse,uid,update]);
 useEffect(()=>{if(!running.current&&(paused||!pending.length||error))releaseCutoutWorker()},[enabled,paused,pending.length,error,pulse]);
 return {progress,error,paused,pending:pending.length,pause:()=>setPaused(true),resume:()=>{attempted.current.clear();setError('');setPaused(false);setPulse(n=>n+1)}};
}
