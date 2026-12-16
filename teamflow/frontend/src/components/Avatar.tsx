import { useState } from 'react';
import { getInitials, sanitizeAvatarUrl } from '../utils/projectMetrics';

interface AvatarProps {
  name: string;
  url?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export function Avatar({ name, url, size = 'md' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);
  const safeUrl = sanitizeAvatarUrl(url);
  const initials = getInitials(name);

  if (safeUrl && !imgError) {
    return (
      <img
        src={safeUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} rounded-lg object-cover border border-[#E5E7EB] dark:border-[#2A2D32] shrink-0`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      className={`${SIZE_CLASSES[size]} inline-flex items-center justify-center rounded-lg bg-[#4F46E5]/10 dark:bg-[#818CF8]/15 text-[#4F46E5] dark:text-[#818CF8] font-medium border border-[#4F46E5]/20 dark:border-[#818CF8]/25 shrink-0 select-none`}
    >
      {initials}
    </span>
  );
}
