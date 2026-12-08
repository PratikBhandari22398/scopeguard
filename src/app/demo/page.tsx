import type { Metadata } from 'next';
import { InteractiveDemoWorkspace } from '@/components/demo/interactive-demo-workspace';

export const metadata: Metadata = {
  title: 'Interactive Demo',
  description:
    'Explore ScopeGuard meeting intelligence, evidence tracking, and scope protection without creating an account.',
};

export default function DemoPage() {
  return <InteractiveDemoWorkspace />;
}
