import Image from 'next/image';
import Link from 'next/link';
import { projects } from '../lib/projects';

export default function ProjectShowcase({ active }: { active: number }) {
  return <section id="work" className="work" aria-label="Recent work">
    {projects.map(project=><div className="work-section container" key={project.slug}><div className="row"><div className="col col-13 offset-6 project-mobile-image"><Link href={`https://monopo.london/work/${project.slug}`} aria-label={`View ${project.title}`}><Image src={project.image} alt={project.title} width={1900} height={1188} loading="eager" sizes="(max-width: 767px) 93vw, 54vw" /></Link></div></div></div>)}
    <div className="work-sticky">
      <div className="work-image-wrap container"><div className="row"><div className="col col-13 offset-6 project-image-column"><Link href={`https://monopo.london/work/${projects[active].slug}`} className="work-image-region" aria-label={`View ${projects[active].title}`} /></div></div></div>
      <div className="work-meta container"><div className="row">
        <div className="col col-1 offset-2 ruler-column"><div className="ruler" aria-hidden="true"><span className="ruler-marker" style={{transform:`translateY(${active*153}px)`}}/>{Array.from({length:28},(_,index)=><i className={index%9===0?'major':''} key={index}/>)}</div></div>
        <div className="col col-9 project-copy"><div className="small recent-work">RECENT WORK</div><div className="project-titles">{projects.map((project,index)=><div className={`project-title${index===active?' is-active':index<active?' is-previous':' is-next'}`} key={project.slug} aria-hidden={index!==active}><h2 className="h3">{project.title}</h2><ul className="project-categories micro">{project.categories.map(category=><li key={category}>{category}</li>)}</ul></div>)}</div></div>
      </div></div>
      <Link href="https://monopo.london/work" className="pill all-projects"><span>Discover all projects</span><span>→</span></Link>
    </div>
  </section>;
}
