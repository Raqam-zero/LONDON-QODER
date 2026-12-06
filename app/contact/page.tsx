import type { Metadata } from 'next';
import contactData from '../../public/contact/data.json';
import Contact from '../components/Contact';
import './contact.css';

export const metadata: Metadata = {
  title: contactData.metaTitle,
  description: contactData.metaDescription,
};

export default function ContactPage() {
  return <Contact />;
}
