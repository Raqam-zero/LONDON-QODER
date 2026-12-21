import type { Locale } from '../../i18n/config';
import baseContact from '../../public/contact/data.json';
import basePolicy from '../../public/policy/data.json';
import baseServices from '../../public/services/data.json';
import baseTeam from '../../public/team/data.json';
import basePress from '../../public/press/data.json';
import baseCatalog from '../../public/work/catalog.json';
import type { CaseStudyProject, CaseStudySlice, RichTextBlock } from './caseStudies';

import arContact from '../../i18n/content/ar/contact.json';
import frContact from '../../i18n/content/fr/contact.json';
import jaContact from '../../i18n/content/ja/contact.json';

import arPolicy from '../../i18n/content/ar/policy.json';
import frPolicy from '../../i18n/content/fr/policy.json';
import jaPolicy from '../../i18n/content/ja/policy.json';

import arServices from '../../i18n/content/ar/services.json';
import frServices from '../../i18n/content/fr/services.json';
import jaServices from '../../i18n/content/ja/services.json';

import arTeam from '../../i18n/content/ar/team.json';
import frTeam from '../../i18n/content/fr/team.json';
import jaTeam from '../../i18n/content/ja/team.json';

import arPress from '../../i18n/content/ar/press.json';
import frPress from '../../i18n/content/fr/press.json';
import jaPress from '../../i18n/content/ja/press.json';

import arCatalog from '../../i18n/content/ar/catalog.json';
import frCatalog from '../../i18n/content/fr/catalog.json';
import jaCatalog from '../../i18n/content/ja/catalog.json';

import arProj1 from '../../i18n/content/ar/projects-part1.json';
import arProj2 from '../../i18n/content/ar/projects-part2.json';
import arProj3 from '../../i18n/content/ar/projects-part3.json';

import frProj1 from '../../i18n/content/fr/projects-part1.json';
import frProj2 from '../../i18n/content/fr/projects-part2.json';
import frProj3 from '../../i18n/content/fr/projects-part3.json';

import jaProj1 from '../../i18n/content/ja/projects-part1.json';
import jaProj2 from '../../i18n/content/ja/projects-part2.json';
import jaProj3 from '../../i18n/content/ja/projects-part3.json';

type NonEnLocale = Exclude<Locale, 'en'>;

interface GenericSpan {
  start: number;
  end: number;
  type: string;
  url?: string | null;
  target?: string | null;
}

interface GenericBlock {
  type: string;
  text: string;
  spans: GenericSpan[];
}

function remapSpans<T extends GenericSpan>(origText: string, origSpans: T[], translatedText: string): T[] {
  if (!origSpans.length) return [];
  const next: T[] = [];
  for (const span of origSpans) {
    const snippet = origText.slice(span.start, span.end).trim();
    if (!snippet) continue;
    const idx = translatedText.indexOf(snippet);
    if (idx !== -1) {
      next.push({ ...span, start: idx, end: idx + snippet.length });
      continue;
    }
    if (span.type === 'strong' && span.start === 0 && (snippet.endsWith(':') || snippet.endsWith('：'))) {
      const colonIdx = translatedText.search(/[:：]/);
      if (colonIdx > 0 && colonIdx < 80) {
        next.push({ ...span, start: 0, end: colonIdx + 1 });
      }
    } else if (span.type === 'hyperlink' && span.end >= origText.trimEnd().length - 1) {
      const qIdx = Math.max(
        translatedText.lastIndexOf('؟ '),
        translatedText.lastIndexOf('? '),
        translatedText.lastIndexOf('？'),
        translatedText.lastIndexOf('。'),
      );
      if (qIdx !== -1 && qIdx + 1 < translatedText.length) {
        const start = translatedText.slice(qIdx + 1).search(/\S/);
        if (start !== -1) {
          next.push({ ...span, start: qIdx + 1 + start, end: translatedText.length });
        }
      }
    }
  }
  return next;
}

function applyTranslatedBlocks<B extends GenericBlock>(blocks: B[], translatedTexts?: string[]): B[] {
  if (!translatedTexts) return blocks;
  return blocks.map((block, i) => {
    const nextText = translatedTexts[i];
    if (typeof nextText !== 'string') return block;
    return {
      ...block,
      text: nextText,
      spans: remapSpans(block.text, block.spans, nextText),
    };
  });
}

// --- Contact ---
const contactOverlays: Record<NonEnLocale, typeof arContact> = {
  ar: arContact,
  fr: frContact,
  ja: jaContact,
};

export function getLocalizedContactData(locale: Locale) {
  if (locale === 'en') return baseContact;
  const ov = contactOverlays[locale];
  return {
    ...baseContact,
    metaTitle: ov.metaTitle,
    metaDescription: ov.metaDescription,
    contactText: ov.contactText,
    address: ov.address,
    googleMaps: { ...baseContact.googleMaps, label: ov.googleMapsLabel },
    form: ov.form,
    careers: {
      title: ov.careers.title,
      blocks: applyTranslatedBlocks(baseContact.careers.blocks, ov.careers.blocks),
    },
    freelance: {
      title: ov.freelance.title,
      blocks: applyTranslatedBlocks(baseContact.freelance.blocks, ov.freelance.blocks),
    },
  };
}

// --- Policy ---
const policyOverlays: Record<NonEnLocale, typeof arPolicy> = {
  ar: arPolicy,
  fr: frPolicy,
  ja: jaPolicy,
};

export function getLocalizedPolicyData(locale: Locale) {
  if (locale === 'en') return basePolicy;
  const ov = policyOverlays[locale];
  return {
    ...basePolicy,
    metaTitle: ov.metaTitle,
    metaDescription: ov.metaDescription,
    title: ov.title,
    subtitle: ov.subtitle,
    blocks: applyTranslatedBlocks(basePolicy.blocks, ov.blocks),
  };
}

// --- Services ---
const servicesOverlays: Record<NonEnLocale, typeof arServices> = {
  ar: arServices,
  fr: frServices,
  ja: jaServices,
};

export function getLocalizedServicesData(locale: Locale) {
  if (locale === 'en') return baseServices;
  const ov = servicesOverlays[locale];
  return {
    ...baseServices,
    metaTitle: ov.metaTitle,
    metaDescription: ov.metaDescription,
    hero: {
      ...baseServices.hero,
      lineOne: ov.hero.lineOne,
      lineTwo: ov.hero.lineTwo,
      baseline: ov.hero.baseline,
    },
    intro: ov.intro,
    citiesText: ov.citiesText,
    callUs: {
      one: { ...baseServices.callUs.one, ...ov.callUs.one },
      two: { ...baseServices.callUs.two, ...ov.callUs.two },
      three: { ...baseServices.callUs.three, ...ov.callUs.three },
    },
    clients: { ...baseServices.clients, title: ov.clientsTitle },
    awards: {
      title: ov.awards.title,
      baseline: ov.awards.baseline,
      items: baseServices.awards.items.map((item, i) => ({
        ...item,
        type: ov.awards.items[i]?.type ?? item.type,
        name: ov.awards.items[i]?.name ?? item.name,
      })),
    },
    contact: {
      ...baseServices.contact,
      title: ov.contact.title,
      text: ov.contact.text,
      ctaLabel: ov.contact.ctaLabel,
    },
  };
}

// --- Team ---
const teamOverlays: Record<NonEnLocale, typeof arTeam> = {
  ar: arTeam,
  fr: frTeam,
  ja: jaTeam,
};

export function getLocalizedTeamData(locale: Locale) {
  if (locale === 'en') return baseTeam;
  const ov = teamOverlays[locale];
  const memberMap = ov.members as Record<string, { roles: string[] }>;
  return {
    ...baseTeam,
    metaTitle: ov.metaTitle,
    metaDescription: ov.metaDescription,
    hero: {
      ...baseTeam.hero,
      lineOne: ov.hero.lineOne,
      lineTwo: ov.hero.lineTwo,
      lineThree: ov.hero.lineThree,
      baseline: ov.hero.baseline,
      introText: ov.hero.introText,
    },
    membersTitle: ov.membersTitle,
    members: baseTeam.members.map(member => ({
      ...member,
      roles: memberMap[member.uid]?.roles ?? member.roles,
    })),
    weAre: {
      ...baseTeam.weAre,
      lines: baseTeam.weAre.lines.map((line, i) => ({
        ...line,
        text: ov.weAre.lines[i] ?? line.text,
      })),
      baseline: ov.weAre.baseline,
      paragraphs: ov.weAre.paragraphs,
    },
    tokyoFounders: {
      ...baseTeam.tokyoFounders,
      date: ov.tokyoFounders.date,
      title: ov.tokyoFounders.title,
      paragraphs: ov.tokyoFounders.paragraphs,
    },
    londonFounders: {
      ...baseTeam.londonFounders,
      date: ov.londonFounders.date,
      title: ov.londonFounders.title,
      paragraphs: ov.londonFounders.paragraphs,
    },
    network: {
      ...baseTeam.network,
      places: baseTeam.network.places.map((place, i) => ({
        ...place,
        text: ov.networkPlaces[i]?.text ?? place.text,
        linkLabel: ov.networkPlaces[i]?.linkLabel ?? place.linkLabel,
      })),
    },
    community: {
      ...baseTeam.community,
      title: ov.community.title,
      paragraphs: ov.community.paragraphs,
      list: ov.community.list,
    },
    studio: {
      ...baseTeam.studio,
      title: ov.studioTitle,
    },
    jobs: {
      title: ov.jobs.title,
      careers: {
        title: ov.jobs.careers.title,
        blocks: applyTranslatedBlocks(baseTeam.jobs.careers.blocks, ov.jobs.careers.blocks),
      },
      freelance: {
        title: ov.jobs.freelance.title,
        blocks: applyTranslatedBlocks(baseTeam.jobs.freelance.blocks, ov.jobs.freelance.blocks),
      },
    },
  };
}

// --- Press ---
const pressOverlays: Record<NonEnLocale, typeof arPress> = {
  ar: arPress,
  fr: frPress,
  ja: jaPress,
};

export function getLocalizedPressData(locale: Locale) {
  if (locale === 'en') return basePress;
  const ov = pressOverlays[locale];
  const catMap = ov.categories as Record<string, string>;
  const newsMap = ov.news as Record<string, string>;
  return {
    ...basePress,
    metaTitle: ov.metaTitle,
    metaDescription: ov.metaDescription,
    title: ov.title,
    categories: basePress.categories.map(cat => ({
      ...cat,
      name: catMap[cat.uid] ?? cat.name,
    })),
    news: basePress.news.map(item => ({
      ...item,
      title: newsMap[item.id] ?? item.title,
      category: {
        ...item.category,
        name: catMap[item.category.uid] ?? item.category.name,
      },
    })),
    series: basePress.series.map((series, sIdx) => ({
      ...series,
      name: ov.series[sIdx]?.name ?? series.name,
      volumes: series.volumes.map((vol, vIdx) => ({
        ...vol,
        title: ov.series[sIdx]?.volumes[vIdx] ?? vol.title,
      })),
    })),
    contact: {
      ...basePress.contact,
      description: ov.contact.description,
      emailLabel: ov.contact.emailLabel,
      pressKitLabel: ov.contact.pressKitLabel,
    },
  };
}

// --- Work Catalog ---
const catalogOverlays: Record<NonEnLocale, typeof arCatalog> = {
  ar: arCatalog,
  fr: frCatalog,
  ja: jaCatalog,
};

export function getLocalizedCatalogData(locale: Locale) {
  const visibleCatalogProjects = baseCatalog.projects.filter(project => !('hidden' in project && project.hidden));
  const visibleUids = new Set(visibleCatalogProjects.map(project => project.uid));
  const visibleCollections = baseCatalog.collections
    .map(col => ({ ...col, projects: col.projects.filter(uid => visibleUids.has(uid)) }))
    .filter(col => col.projects.length > 0);

  if (locale === 'en') {
    return {
      ...baseCatalog,
      projects: visibleCatalogProjects,
      collections: visibleCollections,
    };
  }
  const ov = catalogOverlays[locale];
  const catMap = ov.categories as Record<string, string>;
  const projMap = ov.projects as Record<string, string>;
  return {
    ...baseCatalog,
    title: ov.title,
    paragraph: ov.paragraph,
    categories: baseCatalog.categories.map(cat => ({
      ...cat,
      name: catMap[cat.uid] ?? cat.name,
    })),
    projects: visibleCatalogProjects.map(project => ({
      ...project,
      title: projMap[project.uid] ?? project.title,
    })),
    collections: visibleCollections.map((col, i) => ({
      ...col,
      subtitle: ov.collections[i]?.subtitle ?? col.subtitle,
      title: ov.collections[i]?.title ?? col.title,
    })),
  };
}

// --- Case Study Projects ---
interface ProjectTranslation {
  title: string;
  metaTitle: string;
  metaDescription: string;
  roles: string[];
  deliverables: string[];
  recognitions: string[];
  introLeft: string[];
  introRight: string[];
  textSlices: Record<string, { subtitle: string; title: string; paragraphs: string[] }>;
  teamRoles: string[];
  partnerRoles: string[];
}

const projectOverlays: Record<NonEnLocale, Record<string, ProjectTranslation>> = {
  ar: { ...arProj1, ...arProj2, ...arProj3 } as Record<string, ProjectTranslation>,
  fr: { ...frProj1, ...frProj2, ...frProj3 } as Record<string, ProjectTranslation>,
  ja: { ...jaProj1, ...jaProj2, ...jaProj3 } as Record<string, ProjectTranslation>,
};

export function getLocalizedProject(project: CaseStudyProject, locale: Locale): CaseStudyProject {
  if (locale === 'en') return project;
  const ov = projectOverlays[locale]?.[project.uid];
  if (!ov) return project;

  const slices: CaseStudySlice[] = project.slices.map((slice, idx) => {
    if (slice.type !== 'text') return slice;
    const tSlice = ov.textSlices?.[String(idx)];
    if (!tSlice) return slice;
    return {
      ...slice,
      subtitle: tSlice.subtitle ?? slice.subtitle,
      title: tSlice.title ?? slice.title,
      paragraphs: applyTranslatedBlocks(slice.paragraphs as RichTextBlock[], tSlice.paragraphs),
    };
  });

  return {
    ...project,
    title: ov.title || project.title,
    metaTitle: ov.metaTitle || project.metaTitle,
    metaDescription: ov.metaDescription || project.metaDescription,
    roles: ov.roles?.length === project.roles.length ? ov.roles : project.roles,
    deliverables: ov.deliverables?.length === project.deliverables.length ? ov.deliverables : project.deliverables,
    recognitions: project.recognitions.map((rec, i) => ({
      ...rec,
      label: ov.recognitions?.[i] ?? rec.label,
    })),
    introLeft: applyTranslatedBlocks(project.introLeft, ov.introLeft),
    introRight: applyTranslatedBlocks(project.introRight, ov.introRight),
    slices,
    team: project.team.map((member, i) => ({
      ...member,
      role: ov.teamRoles?.[i] ?? member.role,
    })),
    partners: project.partners.map((partner, i) => ({
      ...partner,
      role: ov.partnerRoles?.[i] ?? partner.role,
    })),
  };
}

export function getLocalizedProjects(projects: CaseStudyProject[], locale: Locale): CaseStudyProject[] {
  if (locale === 'en') return projects;
  return projects.map(p => getLocalizedProject(p, locale));
}
