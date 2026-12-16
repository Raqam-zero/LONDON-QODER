'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { navigation } from '../lib/projects';
import LanguageSwitcher from './LanguageSwitcher';
import WorkType from './WorkType';

const NAV_KEYS: Record<string, string> = {
  '/': 'home',
  '/work': 'work',
  '/services': 'services',
  '/contact': 'contact',
  '/policy': 'policy',
};

export default function Footer({ onTop }: { onTop: () => void }) {
  const pathname = usePathname();
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const addressLines = t.raw('addressLines') as string[];

  return (
    <footer className="footer container" id="contact">
      <div className="footer-inner">
        <div className="footer-head row">
          <div className="col col-9 offset-1 footer-heading">
            <Image src="/images/raqam-zero-mark.png" width={34} height={33} alt="RAQAM ZERO" unoptimized />
            <h2 className="h2">
              <WorkType text={t('heading')} />
            </h2>
          </div>
        </div>
        <div className="row footer-content">
          <div className="col col-7 offset-1 footer-contact">
            <p className="text muted">{t('description')}</p>
            <a className="footer-email h5" href="mailto:contact@raqamzero.com">
              contact@raqamzero.com <span>→</span>
            </a>
          </div>
          <div className="col col-11 offset-4 footer-details">
            <div className="row">
              <div className="col footer-column">
                <h3 className="micro">{t('ourAddress')}</h3>
                <address className="text muted">
                  {addressLines.map((line, i) => (
                    <Fragment key={i}>
                      {i > 0 && <br />}
                      {line}
                    </Fragment>
                  ))}
                </address>
              </div>
              <div className="col footer-column">
                <h3 className="micro">{t('followUs')}</h3>
                <ul className="footer-socials text">
                  <li>
                    <a href="https://github.com/Raqam-zero" target="_blank" rel="noopener noreferrer">
                      GitHub
                    </a>
                  </li>
                  <li>
                    <a href="https://www.linkedin.com/" target="_blank" rel="noopener noreferrer">
                      LinkedIn
                    </a>
                  </li>
                </ul>
                <LanguageSwitcher />
              </div>
              <div className="col footer-column">
                <nav aria-label={tNav('footerNavAria')}>
                  <ul className="footer-nav micro">
                    {[...navigation, { label: 'Privacy policy', href: '/policy' }].map(item => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={item.href === pathname ? 'page' : undefined}
                          className={`nav-link${item.href === pathname ? ' is-current' : ''}`}
                        >
                          {tNav(NAV_KEYS[item.href] ?? 'home')}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </div>
          </div>
        </div>
        <div className="row footer-bottom">
          <div className="col col-22 offset-1 footer-bottom-inner">
            <p className="small muted">{t('copyright')}</p>
            <button type="button" className="footer-top small" onClick={onTop}>
              {t('top')}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
