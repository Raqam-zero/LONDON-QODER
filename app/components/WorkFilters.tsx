'use client';

import type { CSSProperties } from 'react';
import catalog from '../../public/work/catalog.json';

const items=[{uid:'',name:'All'},...catalog.categories];

export default function WorkFilters({ category, selected, onChange }: { category: string; selected: string; onChange: (value: string) => void }) {
  return <div className="work-filters">
    <div className="work-filter-ruler" aria-hidden="true" style={{'--rows':items.length} as CSSProperties}/>
    <ul className="work-filter-list">{items.map(item=><li key={item.uid}>
      <button type="button" className={`micro${category===item.uid?' is-active':''}`} aria-pressed={category===item.uid} onClick={()=>onChange(item.uid)}>{item.name}</button>
    </li>)}</ul>
    <div className="work-filter-select"><label className="work-sr-only" htmlFor="work-category">Filter projects by category</label><select className="micro" id="work-category" value={selected} onChange={event=>onChange(event.target.value)}>{items.map(item=><option key={item.uid} value={item.uid}>{item.name}</option>)}</select></div>
  </div>;
}
