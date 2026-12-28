import {useState} from 'react';
import {Camera,ImagePlus,LoaderCircle} from 'lucide-react';
import {Modal} from './components.tsx';
import {importPhoto} from './photoImport.ts';
import type {Item} from './model.ts';
export function PhotoImport({onSave,onClose,onManual}:{onSave:(item:Item)=>void;onClose:()=>void;onManual:()=>void}){
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[photo,setPhoto]=useState(''),[error,setError]=useState('');
 async function select(file?:File){if(!file||busy)return;setBusy(true);setError('');try{const item=await importPhoto(file,setStatus,setPhoto);onSave(item)}catch(e){setError(e instanceof Error?e.message:'Photo could not be read.');setBusy(false)}}
 return <Modal title="Photograph a garment" onClose={()=>{if(!busy)onClose()}}><div className="photo-import">
 <div className="photo-preview">{photo?<img src={photo} alt="Clothing photo"/>:<Camera size={44} strokeWidth={1.3}/>}</div>
 {busy?<p role="status" className="photo-status"><LoaderCircle size={18} className="spin"/>{status}</p>:<><p>Take a clear photo of one garment against a plain background. WardrobeIQ identifies its colors, type, shirt sleeve length, dress code and pattern, then saves it automatically.</p><div className="button-row"><label className="btn primary"><Camera size={19}/> Camera<input type="file" accept="image/*" capture="environment" onChange={e=>void select(e.target.files?.[0])}/></label><label className="btn secondary"><ImagePlus size={19}/> Gallery<input type="file" accept="image/*" onChange={e=>void select(e.target.files?.[0])}/></label></div><small>Recognition runs on your device. The first scan requires an internet connection to download the model. No fields are required.</small><button className="text-link" onClick={onManual}>Enter details manually (optional)</button></>}
 {error&&<p role="alert" className="error">{error}</p>}
 </div></Modal>
}
