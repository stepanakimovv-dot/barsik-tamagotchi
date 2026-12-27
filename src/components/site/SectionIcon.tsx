import type { SectionKey } from '@/lib/site/sections';

type SectionIconProps = {
  section: SectionKey;
  className?: string;
};

/** Оригинальные линейные иконки разделов (вместо эмодзи). */
export function SectionIcon({ section, className }: SectionIconProps) {
  if (section === 'projects') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M12 2.5c.7 5.3 3.7 8.3 9.5 9.5-5.8 1.2-8.8 4.2-9.5 9.5-.7-5.3-3.7-8.3-9.5-9.5 5.8-1.2 8.8-4.2 9.5-9.5z" />
      </svg>
    );
  }

  if (section === 'programming') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M9 8l-4 4 4 4" />
        <path d="M15 8l4 4-4 4" />
        <path d="M13 6l-2 12" />
      </svg>
    );
  }

  if (section === 'blog') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M4 20l4.5-1 9.3-9.3a2 2 0 0 0 0-2.8l-0.7-0.7a2 2 0 0 0-2.8 0L5 15.5 4 20z" />
        <path d="M13.5 6.5l4 4" />
      </svg>
    );
  }

  if (section === 'travel') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M21 4L3 11l7 2.5L12.5 21 21 4z" />
        <path d="M10 13.5L21 4" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 20s-7-4.35-7-9.5A4 4 0 0 1 12 7a4 4 0 0 1 7 3.5C19 15.65 12 20 12 20z" />
    </svg>
  );
}