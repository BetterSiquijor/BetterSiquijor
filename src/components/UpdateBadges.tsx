import {
  AlertTriangle,
  BookOpen,
  Construction,
  FileText,
  Landmark,
  Newspaper,
  Ship,
  Zap,
} from 'lucide-react';
import {
  getCategoryLabel,
  type UpdateCategoryId,
  type UpdateUrgency,
} from '../lib/updates';

export function CategoryIcon({
  category,
  className = 'w-3.5 h-3.5',
}: {
  category: UpdateCategoryId;
  className?: string;
}) {
  switch (category) {
    case 'Road & Bridge':
      return <Construction className={className} aria-hidden="true" />;
    case 'Power & Utilities':
      return <Zap className={className} aria-hidden="true" />;
    case 'Transport & Ferries':
      return <Ship className={className} aria-hidden="true" />;
    case 'Local Ordinance':
      return <Landmark className={className} aria-hidden="true" />;
    case 'Civic & Public Services':
      return <FileText className={className} aria-hidden="true" />;
    default:
      return <Newspaper className={className} aria-hidden="true" />;
  }
}

export function UrgencyBadge({
  urgency,
  bisaya,
  compact = false,
}: {
  urgency: UpdateUrgency;
  bisaya: boolean;
  compact?: boolean;
}) {
  const pad = compact ? 'px-2 py-0.5' : 'px-2.5 py-0.5';
  const iconSize = compact ? 'w-3 h-3' : 'w-3.5 h-3.5';

  if (urgency === 'advisory') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-semibold bg-warning-100 text-warning-900 border border-warning-300/80 ${pad}`}
      >
        <AlertTriangle className={iconSize} aria-hidden="true" />
        {bisaya ? 'Pahibalo sa publiko' : 'Public advisory'}
      </span>
    );
  }
  if (urgency === 'new-guide') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-semibold bg-success-50 text-success-800 border border-success-200 ${pad}`}
      >
        <BookOpen className={iconSize} aria-hidden="true" />
        {bisaya ? 'Bag-ong giya' : 'New guide'}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-semibold bg-primary-50 text-primary-800 border border-primary-200 ${pad}`}
    >
      <Newspaper className={iconSize} aria-hidden="true" />
      {bisaya ? 'Bag-ong rekord' : 'Portal update'}
    </span>
  );
}

export function CategoryPill({
  category,
  bisaya,
}: {
  category: UpdateCategoryId;
  bisaya: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 text-gray-800 px-2.5 py-0.5 font-medium">
      <CategoryIcon
        category={category}
        className="w-3.5 h-3.5 text-primary-700"
      />
      {getCategoryLabel(category, bisaya)}
    </span>
  );
}
