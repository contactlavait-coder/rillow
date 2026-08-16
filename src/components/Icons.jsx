/* Single-source icon set: 24px grid, currentColor, 1.8 stroke. */
const base = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
  'aria-hidden': true, focusable: 'false',
};
const S = (props) => ({ ...base, ...props });

export const IcSearch = (p) => (<svg {...S(p)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.2-3.2" /></svg>);
export const IcHeart = ({ filled, ...p }) => (
  <svg {...S(p)} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 20.3s-7.5-4.6-7.5-9.4A4.4 4.4 0 0 1 12 8.1a4.4 4.4 0 0 1 7.5 2.8c0 4.8-7.5 9.4-7.5 9.4Z" />
  </svg>);
export const IcMap = (p) => (<svg {...S(p)}><path d="m9 4-6 2.5v13L9 17l6 3 6-2.5v-13L15 7 9 4Z" /><path d="M9 4v13M15 7v13" /></svg>);
export const IcList = (p) => (<svg {...S(p)}><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>);
export const IcSliders = (p) => (<svg {...S(p)}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h10M18 18h2" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="16" cy="18" r="2" /></svg>);
export const IcClose = (p) => (<svg {...S(p)}><path d="m6 6 12 12M18 6 6 18" /></svg>);
export const IcChevron = (p) => (<svg {...S(p)}><path d="m9 5 7 7-7 7" /></svg>);
export const IcChevronDown = (p) => (<svg {...S(p)}><path d="m5 9 7 7 7-7" /></svg>);
export const IcCheck = (p) => (<svg {...S(p)}><path d="m4.5 12.5 5 5 10-11" /></svg>);
export const IcShield = (p) => (<svg {...S(p)}><path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>);
export const IcTrend = (p) => (<svg {...S(p)}><path d="M3 17.5 9.5 11l4 4L21 7.5" /><path d="M15.5 7.5H21v5.5" /></svg>);
export const IcTrendDown = (p) => (<svg {...S(p)}><path d="M3 7.5 9.5 14l4-4 7.5 7.5" /><path d="M15.5 17.5H21V12" /></svg>);
export const IcCalendar = (p) => (<svg {...S(p)}><rect x="3.5" y="5" width="17" height="16" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>);
export const IcClock = (p) => (<svg {...S(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>);
export const IcUser = (p) => (<svg {...S(p)}><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></svg>);
export const IcPhone = (p) => (<svg {...S(p)}><path d="M6 3.5h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.7 2 2 0 0 1 6 3.5Z" /></svg>);
export const IcMail = (p) => (<svg {...S(p)}><rect x="3" y="5.5" width="18" height="13" rx="3" /><path d="m4 7.5 8 5.5 8-5.5" /></svg>);
export const IcPin = (p) => (<svg {...S(p)}><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" /><circle cx="12" cy="10" r="2.6" /></svg>);
export const IcMetro = (p) => (<svg {...S(p)}><path d="M4 18h16" /><path d="m5 18 2.5-11L12 14l4.5-7L19 18" /></svg>);
export const IcArea = (p) => (<svg {...S(p)}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h5V4M20 15h-5v5" /></svg>);
export const IcFloor = (p) => (<svg {...S(p)}><path d="M4 19h16M4 14h16M4 9h16M4 4.5h16" /></svg>);
export const IcBed = (p) => (<svg {...S(p)}><path d="M3 18v-8M3 13h18v5M21 18v-3" /><path d="M6.5 13V9.5h5a2.5 2.5 0 0 1 2.5 2.5V13" /></svg>);
export const IcBath = (p) => (<svg {...S(p)}><path d="M4 11h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3Z" /><path d="M7 11V6.5A2 2 0 0 1 9 4.5c1 0 1.6.6 1.9 1.4M7.5 21l-1 1.5M16.5 21l1 1.5" /></svg>);
export const IcCompare = (p) => (
  <svg {...S(p)}>
    <rect x="3" y="7" width="7.5" height="14" rx="2" />
    <rect x="13.5" y="3" width="7.5" height="18" rx="2" />
    <path d="M3 12h7.5M13.5 9H21" />
  </svg>);
export const IcShare = (p) => (<svg {...S(p)}><circle cx="6" cy="12" r="2.5" /><circle cx="17" cy="6" r="2.5" /><circle cx="17" cy="18" r="2.5" /><path d="m8.3 10.8 6.4-3.4M8.3 13.2l6.4 3.4" /></svg>);
export const IcPrint = (p) => (<svg {...S(p)}><path d="M7 9V4h10v5" /><rect x="4" y="9" width="16" height="7" rx="2" /><path d="M7 14h10v6H7z" /></svg>);
export const IcStar = ({ filled, ...p }) => (<svg {...S(p)} fill={filled ? 'currentColor' : 'none'}><path d="m12 4 2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8L12 4Z" /></svg>);
export const IcGlobe = (p) => (<svg {...S(p)}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.2 2.4 3.3 5.4 3.3 8.5s-1.1 6.1-3.3 8.5c-2.2-2.4-3.3-5.4-3.3-8.5S9.8 5.9 12 3.5Z" /></svg>);
export const IcCalc = (p) => (<svg {...S(p)}><rect x="4.5" y="3" width="15" height="18" rx="3" /><path d="M8 7.5h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" /></svg>);
export const IcDoc = (p) => (<svg {...S(p)}><path d="M6 3h7l5 5v13H6z" /><path d="M13 3v5h5M9 13h6M9 17h4" /></svg>);
export const IcVideo = (p) => (<svg {...S(p)}><rect x="3" y="6" width="12" height="12" rx="3" /><path d="m15 11 6-3.5v9L15 13" /></svg>);
export const IcHome = (p) => (<svg {...S(p)}><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10" /><path d="M10 20v-6h4v6" /></svg>);
export const IcKey = (p) => (<svg {...S(p)}><circle cx="8" cy="8" r="4" /><path d="m11 11 8 8M16 16l2-2M14 14l1.5-1.5" /></svg>);
export const IcSpark = (p) => (<svg {...S(p)}><path d="M12 3.5 13.7 9 19 10.7 13.7 12.4 12 18l-1.7-5.6L5 10.7 10.3 9 12 3.5Z" /><path d="M18.5 16.5 19 18l1.5.5L19 19l-.5 1.5-.5-1.5L16.5 18l1.5-.5.5-1z" /></svg>);
export const IcInfo = (p) => (<svg {...S(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.8h.01" /></svg>);
export const IcWarn = (p) => (<svg {...S(p)}><path d="M12 4.5 21 19H3l9-14.5Z" /><path d="M12 10v4M12 16.8h.01" /></svg>);
export const IcMenu = (p) => (<svg {...S(p)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
export const IcGrid = (p) => (<svg {...S(p)}><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></svg>);
export const IcPlus = (p) => (<svg {...S(p)}><path d="M12 5v14M5 12h14" /></svg>);
export const IcMinus = (p) => (<svg {...S(p)}><path d="M5 12h14" /></svg>);
export const IcArrowRight = (p) => (<svg {...S(p)}><path d="M4 12h15M13 6l6 6-6 6" /></svg>);
export const IcArrowLeft = (p) => (<svg {...S(p)}><path d="M20 12H5M11 6l-6 6 6 6" /></svg>);
export const IcEye = (p) => (<svg {...S(p)}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></svg>);
export const IcCar = (p) => (<svg {...S(p)}><path d="M4 16v-3.5L6 8h12l2 4.5V16" /><path d="M3 16h18v3h-3v-3M6 19H3v-3" /><circle cx="7.5" cy="16.5" r="1.2" /><circle cx="16.5" cy="16.5" r="1.2" /></svg>);
