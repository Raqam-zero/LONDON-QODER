import Image from 'next/image';
import WorkType from './WorkType';
import catalog from '../../public/work/catalog.json';

const lines=['We choose a','different →','starting point'];

export default function WorkIntro({ onScroll }: { onScroll: () => void }) {
  return <section className="work-intro container" aria-labelledby="work-heading"><div className="row work-intro-row">
    <div className="col col-22 work-intro-content"><div className="row work-intro-row">
      <div className="col work-intro-heading"><h1 id="work-heading">{lines.map((line,index)=><span key={line} style={{transitionDelay:`${.5+index*.1}s`}}><WorkType text={line}/></span>)}</h1></div>
      <div className="col work-intro-paragraph"><p className="work-intro-body text">{catalog.paragraph}</p></div>
    </div></div>
    <div className="col col-1 offset-1 work-intro-arrow"><button type="button" className="work-scroll-arrow" onClick={onScroll} aria-label="Scroll to all projects"><Image src="/images/arrow-scroll.png" width={17} height={52.5} alt="" /></button></div>
  </div></section>;
}
