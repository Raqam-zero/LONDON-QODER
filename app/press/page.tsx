import type { Metadata } from 'next';
import Press from '../components/Press';
import pressData from '../../public/press/data.json';
import './press.css';

export const metadata: Metadata = {
  title: pressData.metaTitle,
  description: pressData.metaDescription,
};

export default function PressPage() {
  return <Press />;
}
