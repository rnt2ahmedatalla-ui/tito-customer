interface MailGlyphProps {
  className?: string;
}

/** قلم ظرف بسيط: بيقول «إيميل» من غير ما يمثّل مزوّد معيّن (Gmail/Outlook/iCloud). */
export function MailGlyph({ className = 'size-4 shrink-0' }: MailGlyphProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.9" y="5.2" width="18.2" height="13.6" rx="3" />
      <path d="M3.9 7.4 12 13.1l8.1-5.7" />
    </svg>
  );
}
