import {useCallback,useEffect,useRef,useState} from 'react';
import {initialState,type State} from './model.ts';
import {Conflict,pullCloud,pushCloud,readLocal,saveLocal,type Snapshot} from './storage.ts';
export function useWardrobe(key:string){
 const [snapshot,setSnapshot]=useState<Snapshot>({state:initialState(),revision:0,dirty:false});
 const [ready,setReady]=useState(false),[status,setStatus]=useState('Loading wardrobe…'),[conflict,setConflict]=useState(false);
 const current=useRef(snapshot),busy=useRef(false),generation=useRef(0),conflicted=useRef(false);
 const replace=useCallback((snap:Snapshot)=>{current.current=snap;setSnapshot(snap)},[]);
 const sync=useCallback(async(mode:'normal'|'local'|'cloud'='normal')=>{
 if(key==='local'||busy.current||!navigator.onLine||(conflicted.current&&mode==='normal'))return;
 busy.current=true;const token=generation.current;const valid=()=>token===generation.current;setStatus('Syncing…');
 try{const start=current.current;const remote=await pullCloud(key,start.state);if(!valid())return;
 if(mode==='cloud'){if(remote){replace(remote);await saveLocal(key,remote)}else{const clean={state:initialState(),revision:0,dirty:false};replace(clean);await saveLocal(key,clean)}conflicted.current=false;setConflict(false);setStatus('Synced');return}
 const latest=current.current;
 if(latest.dirty||mode==='local'){
 if(mode!=='local'&&(remote?.revision||0)!==latest.revision)throw new Conflict();
 const outgoing={...latest,revision:mode==='local'?(remote?.revision||0):latest.revision};const sent=await pushCloud(key,outgoing);if(!valid())return;
 const now=current.current;const result=now===latest?sent:{...now,revision:sent.revision,dirty:true};replace(result);await saveLocal(key,result);
 }else if(remote&&remote.revision>=latest.revision){if(current.current===latest){replace(remote);await saveLocal(key,remote)}}
 else if(!remote&&latest.revision>0)throw new Conflict();
 conflicted.current=false;setConflict(false);setStatus(current.current.dirty?'Changes waiting to sync':'Synced');
 }catch(e){if(valid()){if(e instanceof Conflict){conflicted.current=true;setConflict(true);setStatus('Sync conflict • choose a version')}else setStatus('Offline / cloud unavailable: '+(e instanceof Error?e.message:(e as {message?:string})?.message||'check Supabase setup'))}}finally{if(valid())busy.current=false}
 },[key,replace]);
 useEffect(()=>{const token=++generation.current;busy.current=false;conflicted.current=false;setConflict(false);setReady(false);setStatus('Loading wardrobe…');readLocal(key).then(s=>{if(token!==generation.current)return;replace(s);setReady(true);setStatus(key==='local'?'On this device':'Ready to sync');if(key!=='local')void sync()}).catch(()=>{if(token===generation.current){setStatus('Storage unavailable');setReady(true)}});return()=>{generation.current++}},[key,replace,sync]);
 useEffect(()=>{if(!ready||key==='local')return;const onOnline=()=>void sync();window.addEventListener('online',onOnline);const timer=setInterval(onOnline,30000);return()=>{window.removeEventListener('online',onOnline);clearInterval(timer)}},[key,ready,sync]);
 useEffect(()=>{if(!ready||!snapshot.dirty||key==='local'||conflict)return;const t=setTimeout(()=>void sync(),900);return()=>clearTimeout(t)},[snapshot,ready,key,sync,conflict]);
 const update=useCallback((fn:(s:State)=>State)=>{const next={...current.current,state:fn(current.current.state),dirty:key!=='local'};replace(next);setStatus(key==='local'?'Saved on this device':'Changes saved locally');void saveLocal(key,next).catch(()=>setStatus('Local storage failed — export a backup'))},[key,replace]);
 return {state:snapshot.state,ready,status,update,sync,conflict,dirty:snapshot.dirty};
}
