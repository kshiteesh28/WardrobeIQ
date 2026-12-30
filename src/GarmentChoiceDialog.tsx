import {useState} from 'react';
import {GarmentVisual,Modal} from './components.tsx';
import type {Item} from './model.ts';
export type GarmentChoice={item:Item;score?:number;select:()=>void};
export function GarmentChoiceDialog({item,choices,description,remove,onClose}:{item:Item;choices:GarmentChoice[];description:string;remove?:()=>void;onClose:()=>void}){
 const [query,setQuery]=useState('');
 const visible=choices.filter(c=>[c.item.name,c.item.kind,c.item.color].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 return <Modal title={'Replace '+item.name} onClose={onClose}><div className="packing-picker"><p className="muted">{description}</p><input aria-label="Search replacements" placeholder="Search replacements" value={query} onChange={e=>setQuery(e.target.value)}/>{visible.length?<div className="packing-select-grid">{visible.map(c=><button type="button" className="packing-select-item" key={c.item.id} onClick={c.select} aria-label={'Replace with '+c.item.name}><GarmentVisual item={c.item} small/><strong>{c.item.name}</strong><span>{c.score===undefined?c.item.kind:c.score+'/100 match'}</span></button>)}</div>:<p className="muted">{choices.length?'No matching replacements.':'No compatible single-piece replacements found.'}</p>}<div className="packing-picker-footer">{remove&&<button className="btn secondary" onClick={remove}>Remove piece only</button>}<button className="btn secondary" onClick={onClose}>Cancel</button></div></div></Modal>
}
