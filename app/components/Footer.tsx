'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navigation } from '../lib/projects';
import WorkType from './WorkType';

export default function Footer({ onTop }: { onTop: () => void }) {
  const pathname = usePathname();
  return <footer className="footer container" id="contact"><div className="footer-inner">
    <div className="footer-head row"><div className="col col-9 offset-1 footer-heading"><Image src="/images/footer-circles.svg" width={36} height={18} alt="" unoptimized /><h2 className="h2"><WorkType text={'We would love to\u00a0hear from you.'} /></h2></div></div>
    <div className="row footer-content">
      <div className="col col-7 offset-1 footer-contact"><p className="text muted">Feel free to reach out if you want to collaborate with us, or simply have a chat.</p><a className="footer-email h5" href="mailto:contact@monopo.london">contact@monopo.london <span>→</span></a></div>
      <div className="col col-11 offset-4 footer-details"><div className="row">
        <div className="col footer-column"><h3 className="micro">Our Address</h3><address className="text muted">Unit 16C, Perseverance Works<br/>38 Kingsland Road<br/>E2 8DD, London<br/>United Kingdom<br/><br/>VAT: 319656475<br/>Company no. 11843590<br/>Registered in England &amp; Wales</address></div>
        <div className="col footer-column"><h3 className="micro">Follow us</h3><ul className="footer-socials text"><li><a href="https://www.instagram.com/monopo_london" target="_blank" rel="noopener noreferrer">Instagram</a></li><li><a href="https://www.linkedin.com/company/monopo/" target="_blank" rel="noopener noreferrer">Linkedin</a></li></ul><ul className="footer-externals"><li><a className="tertiary-link micro" href="https://monopo.co.jp/" target="_blank" rel="noopener noreferrer"><span className="tertiary-link-icon">↗</span><span className="tertiary-link-label">Monopo TKY</span></a></li><li><a className="tertiary-link micro" href="https://monopo.nyc/" target="_blank" rel="noopener noreferrer"><span className="tertiary-link-icon">↗</span><span className="tertiary-link-label">Monopo NYC</span></a></li><li><a className="tertiary-link micro" href="https://poweredby.tokyo/" target="_blank" rel="noopener noreferrer"><span className="tertiary-link-icon">↗</span><span className="tertiary-link-label">POWERED BY TOKYO</span></a></li></ul></div>
        <div className="col footer-column"><nav aria-label="Footer navigation"><ul className="footer-nav micro">{[...navigation, { label: 'Privacy policy', href: 'https://monopo.london/policy' }].map(item => <li key={item.label}><Link href={item.href} aria-current={item.href === pathname ? 'page' : undefined} className={`nav-link${item.href === pathname ? ' is-current' : ''}`}>{item.label}</Link></li>)}</ul></nav></div>
      </div></div>
    </div>
    <div className="row footer-bottom"><div className="col col-22 offset-1 footer-bottom-inner"><p className="small muted">© MONOPO LONDON LTD 2024 All rights reserved</p><button type="button" className="footer-top small" onClick={onTop}>top ↑</button></div></div>
  </div></footer>;
}
