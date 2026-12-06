import { Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface DemoBannerProps {
  title?: string;
  description?: string;
}

export function DemoBanner({
  title = 'Foundation Preview Mode (Sample Data)',
  description = 'Displayed records are clearly labeled sample data. Live Supabase persistence, OpenRouter AI processing, and Google Meet capture are not connected yet.',
}: DemoBannerProps) {
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-xl border border-beige bg-ivory px-4 py-3 text-sm text-graphite sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-olive" aria-hidden="true" />
        <div>
          <span className="font-medium text-charcoal">{title}: </span>
          <span className="text-graphite/90">{description}</span>
        </div>
      </div>
      <Badge tone="beige" className="w-fit shrink-0">
        Demo Data Only
      </Badge>
    </div>
  );
}
