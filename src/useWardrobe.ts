import {useCallback,useEffect,useRef,useState} from 'react';
import {initialState,type State} from './model.ts';
import {Conflict,pullCloud,pushCloud,readLocal,saveLocal,type Snapshot} from './storage.ts';
import {mergeWardrobes,syncBase} from './syncMerge.ts';
export function useWardrobe(key:string){
 const [snapshot,setSnapshot]=useState<Snapshot>({state:initialState(),revision:0,dirty:false});
 const [ready,setReady]=useState(false),[status,setStatus]=useState('Loading wardrobe…'),[conflict,setConflict]=useState(false);
 const current=useRef(snapshot),busy=useRef(false),generation=useRef(0),conflicted=useRef(false),queued=useRef(false);
 const replace=useCallback((snap:Snapshot)=>{current.current=snap;setSnapshot(snap)},[]);
 const sync=useCallback(async(mode:'normal'|'local'|'cloud'='normal')=>{
  if(key==='local'||!navigator.onLine||(conflicted.current&&mode==='normal'))return;
  if(busy.current){if(mode==='normal')queued.current=true;return}
  busy.current=true;const token=generation.current;const valid=()=>token===generation.current;setStatus('Syncing…');
  try{
   for(let attempt=0;attempt<3;attempt++){
    const remote=await pullCloud(key,current.current.state);if(!valid())return;
    if(mode==='cloud'){
     const clean=remote||{state:initialState(),revision:0,dirty:false};replace(clean);await saveLocal(key,clean);
     break;
    }
    const latest=current.current;
    if(latest.dirty||mode==='local'){
     let outgoing=latest;
     if(mode==='local')outgoing={...latest,revision:remote?.revision||0};
     else if((remote?.revision||0)!==latest.revision){
      // Old dirty snapshots without a known common ancestor still require explicit resolution.
      if(!remote||!latest.base||remote.revision<latest.revision)throw new Conflict();
      const merged=mergeWardrobes(latest.base,latest.state,remote.state);
      if(!merged)throw new Conflict();
      outgoing={state:merged,revision:remote.revision,dirty:true,base:syncBase(remote.state)};
      replace(outgoing);await saveLocal(key,outgoing);if(!valid())return;
     }
     let sent:Snapshot;
     try{sent=await pushCloud(key,outgoing)}catch(e){if(e instanceof Conflict&&mode==='normal'&&attempt<2)continue;throw e}
     if(!valid())return;
     const now=current.current;
     const result=now===outgoing||now===latest?sent:{...now,revision:sent.revision,dirty:true,base:syncBase(sent.state)};
     replace(result);await saveLocal(key,result);
    }else if(remote&&remote.revision>=latest.revision){if(current.current===latest){replace(remote);await saveLocal(key,remote)}}
    else if(!remote&&latest.revision>0)throw new Conflict();
    break;
   }
   if(valid()){conflicted.current=false;setConflict(false);setStatus(current.current.dirty?'Changes waiting to sync':'Synced')}
  }catch(e){if(valid()){if(e instanceof Conflict){conflicted.current=true;setConflict(true);setStatus('Sync conflict • choose a version')}else setStatus('Offline / cloud unavailable: '+(e instanceof Error?e.message:(e as {message?:string})?.message||'check Supabase setup'))}}
  finally{if(valid()){busy.current=false;if(queued.current){queued.current=false;void sync()}}}
 },[key,replace]);
 useEffect(()=>{const token=++generation.current;busy.current=false;queued.current=false;conflicted.current=false;setConflict(false);setReady(false);setStatus('Loading wardrobe…');readLocal(key).then(s=>{if(token!==generation.current)return;replace(s);setReady(true);setStatus(key==='local'?'On this device':'Ready to sync');if(key!=='local')void sync()}).catch(()=>{if(token===generation.current){setStatus('Storage unavailable');setReady(true)}});return()=>{generation.current++}},[key,replace,sync]);
 useEffect(()=>{
  if(!ready||key==='local')return;
  const refresh=()=>{if(document.visibilityState==='visible')void sync()};
  window.addEventListener('online',refresh);window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);
  const timer=setInterval(refresh,15000);
  return()=>{window.removeEventListener('online',refresh);window.removeEventListener('focus',refresh);window.removeEventListener('pageshow',refresh);document.removeEventListener('visibilitychange',refresh);clearInterval(timer)}
 },[key,ready,sync]);
 useEffect(()=>{if(!ready||!snapshot.dirty||key==='local'||conflict)return;const t=setTimeout(()=>void sync(),900);return()=>clearTimeout(t)},[snapshot,ready,key,sync,conflict]);
 const update=useCallback((fn:(s:State)=>State)=>{
  const old=current.current,state=fn(old.state);if(state===old.state)return;
  const next={...old,state,dirty:key!=='local',base:key==='local'?undefined:old.dirty?old.base:syncBase(old.state)};
  replace(next);setStatus(conflicted.current?'Sync conflict • choose a version':key==='local'?'Saved on this device':'Changes saved locally');void saveLocal(key,next).catch(()=>setStatus('Local storage failed — export a backup'))
 },[key,replace]);
 return {state:snapshot.state,ready,status,update,sync,conflict,dirty:snapshot.dirty};
}
