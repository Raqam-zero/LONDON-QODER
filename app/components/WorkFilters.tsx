'use client';

import catalog from '../../public/work/catalog.json';

const items = [{ uid: '', name: 'All' }, ...catalog.categories];

export default function WorkFilters({ category, selected, onChange }: { category: string; selected: string; onChange: (value: string) => void }) {
  return <div className="work-filters">
    <div className="work-filter-ruler" aria-hidden="true">
      {catalog.categories.map(cat => <div key={cat.uid} className="work-filter-ruler-cm">{Array.from({ length: 4 }, (_, i) => <div key={i} className="work-filter-ruler-mm" />)}</div>)}
      <div className="work-filter-ruler-cm" />
    </div>
    <ul className="work-filter-list">{items.map(item => <li key={item.uid}>
      <button type="button" className={`micro${category === item.uid ? ' is-active' : ''}`} aria-pressed={category === item.uid} onClick={() => onChange(item.uid)}>{item.name}</button>
    </li>)}</ul>
    <div className="work-filter-select"><label className="work-sr-only" htmlFor="work-category">Filter projects by category</label><select className="micro" id="work-category" value={selected} onChange={event => onChange(event.target.value)}>{items.map(item => <option key={item.uid} value={item.uid}>{item.name}</option>)}</select></div>
  </div>;
}
