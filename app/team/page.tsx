import type { Metadata } from 'next';
import teamData from '../../public/team/data.json';
import Team from '../components/Team';
import './team.css';

export const metadata: Metadata = {
  title: teamData.metaTitle,
  description: teamData.metaDescription,
};

export default function TeamPage() {
  return <Team />;
}
