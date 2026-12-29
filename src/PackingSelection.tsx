import {useState} from 'react';
import {Check,LockKeyhole,Search} from 'lucide-react';
import {GarmentVisual,Modal} from './components.tsx';
import {categories,type Category,type Item} from './model.ts';

export function PackingSelection({items,selected,max,onApply,onClose}:{items:Item[];selected:readonly string[];max:number;onApply:(ids:string[])=>void;onClose:()=>void}){
 const [draft,setDraft]=useState(()=>selected.filter(id=>items.some(i=>i.id===id)));
 const [filter,setFilter]=useState<Category|'All'|'Selected'>('All');
 const [query,setQuery]=useState('');
 const visible=items.filter(i=>(i.available||draft.includes(i.id))&&(filter==='All'||filter==='Selected'&&draft.includes(i.id)||i.category===filter)&&[i.name,i.kind,i.color,i.pattern].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const toggle=(id:string)=>setDraft(prev=>prev.includes(id)?prev.filter(x=>x!==id):prev.length<max?[...prev,id]:prev);
 return <Modal title="Choose mandatory clothing" onClose={onClose}>
  <div className="packing-picker">
   <div className="packing-picker-status"><strong>{draft.length} of {max} slots selected</strong><span>{Math.max(0,max-draft.length)} slots for suggested pieces</span></div>
   <div className="packing-picker-filters">
    <label className="packing-search"><Search size={16}/><input aria-label="Search clothing" placeholder="Search colors or garments" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <select aria-label="Filter clothing category" value={filter} onChange={e=>setFilter(e.target.value as typeof filter)}><option>All</option><option>Selected</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
   </div>
   {draft.length>=max&&<p className="muted">All slots are reserved. Deselect an item or increase the luggage limit to leave room for suggestions.</p>}
   {visible.length?<div className="packing-select-grid">{visible.map(i=>{
    const chosen=draft.includes(i.id);
    return <button key={i.id} type="button" aria-label={i.name} aria-pressed={chosen} disabled={!chosen&&draft.length>=max} className={'packing-select-item'+(chosen?' selected':'')} onClick={()=>toggle(i.id)}>
     <GarmentVisual item={i} small/><span className="packing-select-check">{chosen?<Check size={15}/>:null}</span><strong>{i.name}</strong><span>{i.kind}{!i.available?' · Unavailable':''}</span>
    </button>
   })}</div>:<p className="muted">No matching clothing. Try another category or search.</p>}
   <div className="packing-picker-footer"><button type="button" className="btn secondary" disabled={!draft.length} onClick={()=>setDraft([])}>Clear selection</button><button type="button" className="btn primary" onClick={()=>onApply(draft)}><LockKeyhole size={16}/> Apply selection</button></div>
  </div>
 </Modal>
}
