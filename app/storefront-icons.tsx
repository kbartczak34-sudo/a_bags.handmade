import type {ReactNode} from "react";
export function Icon({name, size=20}: {name:string; size?:number}) {
  const paths: Record<string, ReactNode> = {
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>,
    search: <><circle cx="10.8" cy="10.8" r="7.3"/><path d="m16.1 16.1 4.5 4.5"/></>,
    bag: <><path d="M5 8h14l1.5 13h-17L5 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></>,
    close: <path d="m6 6 12 12M6 18 18 6"/>,
    menu: <path d="M4 7h16M4 12h16M4 17h16"/>,
    compare: <><path d="M12 3v18M4 7h5v11H4zM15 5h5v13h-5z"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    minus: <path d="M5 12h14"/>,
    sparkles: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/><path d="M21 2v4M19 4h4"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></>,
    share: <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></>,
    thread: <><circle cx="12" cy="12" r="9"/><path d="M4 9c6-7 11 4 16-2M3 13c6-7 12 5 18-1M4 17c7-6 10 3 16-1M10 3c-7 10 8 11 0 18M15 4c-7 8 5 9 0 17"/></>,
    truck: <><path d="M2 5h12v12H2zM14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></>,
    gift: <><path d="M4 11h16v10H4zM2 7h20v4H2zM12 7v14"/><path d="M12 7C1 7 7-3 12 7c5-10 11 0 0 0Z"/></>,
    instagram: <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></>,
    chevron: <path d="m7 10 5 5 5-5"/>,
    zoom: <><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5M7 10.5h7M10.5 7v7"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.sparkles}</svg>;
}

