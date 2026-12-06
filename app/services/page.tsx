import type { Metadata } from 'next';
import servicesData from '../../public/services/data.json';
import Services from '../components/Services';
import './services.css';

export const metadata: Metadata = {
  title: servicesData.metaTitle,
  description: servicesData.metaDescription,
};

export default function ServicesPage() {
  return <Services />;
}
