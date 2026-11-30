/** Small inline icons (no external assets) that tell the customer the email option is for any mail account: iCloud, Outlook, Yahoo, or any other. */
export function MailProviderIcons() {
  return (
    <span className="flex items-center gap-1.5" aria-hidden="true" dir="ltr">
      <svg viewBox="0 0 24 24" className="size-6 rounded-md" focusable="false">
        <rect width="24" height="24" rx="6" fill="#3B9BF5" />
        <path d="M8.2 17.2h8.1a3 3 0 0 0 .5-5.96 4.4 4.4 0 0 0-8.5-.9 3.45 3.45 0 0 0-.1 6.86z" fill="#fff" />
      </svg>
      <svg viewBox="0 0 24 24" className="size-6 rounded-md" focusable="false">
        <rect width="24" height="24" rx="6" fill="#0A6CCB" />
        <rect x="4.5" y="7" width="15" height="10" rx="1.6" fill="#fff" />
        <path d="M5.5 8.2 12 13l6.5-4.8" fill="none" stroke="#0A6CCB" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <svg viewBox="0 0 24 24" className="size-6 rounded-md" focusable="false">
        <rect width="24" height="24" rx="6" fill="#6001D2" />
        <path d="M6.2 7.5h3l2.3 4.2 2.3-4.2h3l-4.1 7.1V18h-2.4v-3.4z" fill="#fff" />
        <circle cx="18.3" cy="16.6" r="1.1" fill="#fff" />
      </svg>
      <svg viewBox="0 0 24 24" className="size-6 rounded-md" focusable="false">
        <rect width="24" height="24" rx="6" fill="#E9DFCF" />
        <rect x="4.5" y="7" width="15" height="10" rx="1.6" fill="none" stroke="#341A0E" strokeWidth="1.5" />
        <path d="M5.5 8.2 12 13l6.5-4.8" fill="none" stroke="#341A0E" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
