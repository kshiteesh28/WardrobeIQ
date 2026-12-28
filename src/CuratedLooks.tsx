import {ArrowUpRight,Bookmark,Check,Plus} from 'lucide-react';
import {palette,type Inspiration} from './model.ts';
import {earthyLooks,curatedImage,type CuratedLook} from './curated.ts';

export function LookImage({look}:{look:CuratedLook}) {
  return <img className="curated-photo" src={curatedImage(look)} alt={look.title+' outfit by '+look.photographer} loading="lazy" decoding="async"/>;
}
export function LookCredit({look}:{look:CuratedLook}) {
  return <a className="photo-credit" href={look.sourceUrl} target="_blank" rel="noreferrer">Photo: {look.photographer} / Pexels <ArrowUpRight size={12}/></a>;
}
export function CuratedLooks({saved,onSave,onSaveAll,onRecreate}:{saved:Inspiration[];onSave:(look:CuratedLook)=>void;onSaveAll:()=>void;onRecreate:(look:CuratedLook)=>void}) {
  const ids=new Set(saved.map(ref=>ref.id));
  const allSaved=earthyLooks.every(look=>ids.has(look.id));
  return <section className="curated-section" aria-label="Earth-tone edit">
    <div className="section-head curated-heading"><div><h2>The earth-tone edit</h2><p>Ten real-world looks for dates, campus, and evenings out.</p></div><button className="btn secondary compact" type="button" disabled={allSaved} onClick={onSaveAll}>{allSaved?<Check size={16}/>:<Plus size={16}/>} {allSaved?'All saved':'Save all looks'}</button></div>
    <div className="curated-grid">{earthyLooks.map(look=><article className="panel curated-card" key={look.id}>
      <LookImage look={look}/>
      <div className="curated-info"><div className="curated-meta">{look.style} · {look.occasion}</div><h3>{look.title}</h3><div className="swatches" aria-label={look.colors.join(', ')}>{look.colors.map(color=><i key={color} title={color} style={{background:palette[color]}}/>)}</div><p>{look.notes}</p><LookCredit look={look}/><div className="button-row"><button className="btn primary compact" type="button" onClick={()=>onRecreate(look)}>Recreate <ArrowUpRight size={14}/></button><button className="btn secondary compact" type="button" onClick={()=>onSave(look)} disabled={ids.has(look.id)} aria-label={ids.has(look.id)?'Saved '+look.title:'Save '+look.title}>{ids.has(look.id)?<Check size={14}/>:<Bookmark size={14}/>} {ids.has(look.id)?'Saved':'Save'}</button></div></div>
    </article>)}</div>
  </section>;
}
