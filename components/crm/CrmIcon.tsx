const paths: Record<string, React.ReactNode> = {
    vin: <><path d="M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6l-8-3Z"/><path d="m8 12 3 3 5-6"/></>,
    calculator: <><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h1m3 0h1m3 0h.01M8 15h1m3 0h1m3 0h.01M8 19h1m3 0h1m3 0h.01"/></>,
    overview: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    listings: <><path d="m5 7 2-3h10l2 3 2 3v7H3v-7l2-3Z M3 10h18 M7 14h.01 M17 14h.01 M5 17v3 M19 17v3"/></>,
    leads: <><path d="M4 4h16v16H4z M4 13h5l2 3h2l2-3h5 M8 8h8"/></>,
    clients: <><circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3 M16 5a3 3 0 0 1 0 6 M21 21v-3a6 6 0 0 0-4-5"/></>,
    content: <><path d="M12 5v16 M3 3h5l4 2 4-2h5v16h-5l-4 2-4-2H3z"/></>,
    analytics: <><path d="M4 3v18h17 M8 17v-5 M13 17V7 M18 17V4"/></>,
    settings: <><circle cx="12" cy="12" r="4"/><path d="m10 3-1 3-3 1-3 3 2 2-2 2 3 3 3 1 1 3h4l1-3 3-1 3-3-2-2 2-2-3-3-3-1-1-3z"/></>,
    plus: <path d="M12 5v14 M5 12h14"/>,
    external: <path d="M14 3h7v7 M21 3 11 13 M10 3H3v18h18v-7"/>,
};
export default function CrmIcon({ name }: {
    name: string;
}) { return <svg className="crm-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>; }
