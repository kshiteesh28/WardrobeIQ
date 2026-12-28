import {useMemo,useState} from 'react';
import {ArrowUpRight,Bookmark,Check,Search} from 'lucide-react';
import {palette,type Inspiration,type Item} from './model.ts';
import {lookCategories,recipes,recipeCoverage,recipeAffinity,type Recipe,type LookCategory} from './lookbook.ts';
export function RecipePieces({recipe,items}:{recipe:Recipe;items?:Item[]}) {
 const coverage=items?recipeCoverage(items,recipe):undefined;
 return <div className="recipe-pieces">{recipe.pieces.map((piece,i)=><div className="recipe-piece" key={piece.category}>
  <span className="recipe-color" style={{background:palette[piece.color]}} title={piece.color}/>
  <div><small>{piece.category}</small><strong>{piece.label}</strong>{coverage?.[i].item&&<small className="recipe-owned">In wardrobe: {coverage[i].item.name}</small>}</div>
  {coverage&&<span className={'recipe-status '+(coverage[i].item?'owned':'')}>{coverage[i].item?<Check size={14}/>:'Missing'}</span>}
 </div>)}</div>
}
export function Lookbook({saved,items,onSave,onRecreate}:{saved:Inspiration[];items:Item[];onSave:(recipe:Recipe)=>void;onRecreate:(recipe:Recipe)=>void}){
 const [category,setCategory]=useState<LookCategory|'All'>('Casual'),[query,setQuery]=useState(''),[sort,setSort]=useState('personalized'),[page,setPage]=useState(1);
 const ids=new Set(saved.map(x=>x.id));
 const visible=useMemo(()=>recipes.filter(r=>(category==='All'||category===r.category)&&[r.title,r.style,r.notes,r.category].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>sort==='personalized'?recipeAffinity(items,b)-recipeAffinity(items,a):sort==='owned'?recipeCoverage(items,b).filter(x=>x.item).length/b.pieces.length-recipeCoverage(items,a).filter(x=>x.item).length/a.pieces.length:0),[category,query,sort,items]);
 const size=12,total=Math.max(1,Math.ceil(visible.length/size)),current=Math.min(page,total);
 return <section className="lookbook-section" aria-label="Outfit lookbook">
  <div className="section-head"><div><h2>{recipes.length}-look outfit library</h2><p>Complete outfit formulas, with wardrobe matching and styling details.</p></div></div>
  <div className="lookbook-toolbar">
   <div className="lookbook-tabs" aria-label="Lookbook categories">{(['All',...lookCategories] as const).map(c=><button key={c} type="button" className={category===c?'selected':''} aria-pressed={category===c} onClick={()=>{setCategory(c);setPage(1)}}>{c} <span>{c==='All'?recipes.length:recipes.filter(r=>r.category===c).length}</span></button>)}</div>
   <div className="lookbook-tools"><label className="search"><Search size={16}/><input aria-label="Search looks" placeholder="Search color, piece or style" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></label><label className="lookbook-sort">Sort <select aria-label="Sort lookbook" value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="personalized">Best for my wardrobe</option><option value="curated">Curated order</option><option value="owned">Most pieces owned</option></select></label></div>
  </div>
  <p className="muted" aria-live="polite">{visible.length} combinations · {category==='All'?'All categories':category}</p>
  <div className="recipe-grid">{visible.slice((current-1)*size,current*size).map(r=>{const owned=recipeCoverage(items,r).filter(x=>x.item).length;return <article className="panel recipe-card" key={r.id}>
   <div className="recipe-header"><small>{r.category} · {r.style}</small><h3>{r.title}</h3><span className="recipe-availability">{owned}/{r.pieces.length} pieces matched</span></div>
   <RecipePieces recipe={r} items={items}/><p className="recipe-tip">{r.tip}</p><div className="button-row"><button className="btn primary compact" onClick={()=>onRecreate(r)}>Recreate <ArrowUpRight size={14}/></button><button className="btn secondary compact" disabled={ids.has(r.id)} aria-label={ids.has(r.id)?'Saved '+r.title:'Save '+r.title} onClick={()=>onSave(r)}>{ids.has(r.id)?<Check size={14}/>:<Bookmark size={14}/>} {ids.has(r.id)?'Saved':'Save'}</button></div>
  </article>})}</div>
  {!visible.length&&<p className="muted">No looks match your search. Try another color or category.</p>}
  {total>1&&<div className="lookbook-pagination"><button className="btn secondary compact" disabled={current===1} onClick={()=>setPage(current-1)}>Previous</button><span>Page {current} of {total}</span><button className="btn secondary compact" disabled={current===total} onClick={()=>setPage(current+1)}>Next</button></div>}
 </section>
}
