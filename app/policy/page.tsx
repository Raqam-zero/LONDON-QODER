import type { Metadata } from 'next';
import Policy from '../components/Policy';
import policyData from '../../public/policy/data.json';
import './policy.css';

export const metadata: Metadata = {
  title: policyData.metaTitle,
  description: policyData.metaDescription,
};

export default function PolicyPage() {
  return <Policy />;
}
