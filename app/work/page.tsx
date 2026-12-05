import type { Metadata } from 'next';
import Work from '../components/Work';
import './work.css';

export const metadata: Metadata = {
  title: 'Work | monopo london',
  description: 'Every project is a chance to try something new. Explore monopo london’s branding, campaigns, spatial experiences and digital work.',
};

export default function WorkPage() {
  return <Work/>;
}
