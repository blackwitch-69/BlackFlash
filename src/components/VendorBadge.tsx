import React from 'react';

export type VendorEmblemSize = 'xs' | 'sm' | 'md' | 'lg';

interface VendorVisualSpec {
  id: string;
  label: string;
  shortCode: string;
  accent: string;
  boxClass: string;
  symbol: 'samsung' | 'hynix' | 'micron' | 'intel' | 'kioxia' | 'sandisk' | 'ymtc' | 'phison' | 'smi' | 'maxio' | 'realtek' | 'yeestor' | 'chipsbank' | 'innostor' | 'alcor' | 'firstchip' | 'jmicron' | 'sandforce' | 'initio' | 'stmicro' | 'spectek' | 'macronix' | 'winbond' | 'infineon' | 'generic';
}

const VENDOR_VISUALS: Record<string, VendorVisualSpec> = {
  // NAND Flash Manufacturers
  samsung: {
    id: 'samsung',
    label: 'Samsung',
    shortCode: 'SEC',
    accent: '#3B82F6',
    boxClass: 'bg-blue-500/15 border-blue-500/40',
    symbol: 'samsung',
  },
  'sk hynix': {
    id: 'sk-hynix',
    label: 'SK Hynix',
    shortCode: 'SK',
    accent: '#F97316',
    boxClass: 'bg-orange-500/15 border-orange-500/40',
    symbol: 'hynix',
  },
  micron: {
    id: 'micron',
    label: 'Micron',
    shortCode: 'MT',
    accent: '#0EA5E9',
    boxClass: 'bg-sky-500/15 border-sky-500/40',
    symbol: 'micron',
  },
  intel: {
    id: 'intel',
    label: 'Intel',
    shortCode: 'IN',
    accent: '#38BDF8',
    boxClass: 'bg-sky-400/15 border-sky-400/40',
    symbol: 'intel',
  },
  'toshiba / kioxia': {
    id: 'toshiba-kioxia',
    label: 'Toshiba / Kioxia',
    shortCode: 'KX',
    accent: '#FB7185',
    boxClass: 'bg-rose-400/15 border-rose-400/40',
    symbol: 'kioxia',
  },
  sandisk: {
    id: 'sandisk',
    label: 'SanDisk',
    shortCode: 'SD',
    accent: '#F43F5E',
    boxClass: 'bg-rose-500/15 border-rose-500/40',
    symbol: 'sandisk',
  },
  ymtc: {
    id: 'ymtc',
    label: 'YMTC',
    shortCode: 'YM',
    accent: '#06B6D4',
    boxClass: 'bg-cyan-500/15 border-cyan-500/40',
    symbol: 'ymtc',
  },
  spectek: {
    id: 'spectek',
    label: 'SpecTek',
    shortCode: 'SP',
    accent: '#14B8A6',
    boxClass: 'bg-teal-500/15 border-teal-500/40',
    symbol: 'spectek',
  },
  stmicro: {
    id: 'stmicro',
    label: 'STMicro',
    shortCode: 'ST',
    accent: '#818CF8',
    boxClass: 'bg-indigo-400/15 border-indigo-400/40',
    symbol: 'stmicro',
  },
  macronix: {
    id: 'macronix',
    label: 'Macronix',
    shortCode: 'MX',
    accent: '#F59E0B',
    boxClass: 'bg-amber-500/15 border-amber-500/40',
    symbol: 'macronix',
  },
  winbond: {
    id: 'winbond',
    label: 'Winbond',
    shortCode: 'WB',
    accent: '#38BDF8',
    boxClass: 'bg-sky-400/15 border-sky-400/35',
    symbol: 'winbond',
  },
  infineon: {
    id: 'infineon',
    label: 'Infineon',
    shortCode: 'IFX',
    accent: '#2DD4BF',
    boxClass: 'bg-teal-400/15 border-teal-400/40',
    symbol: 'infineon',
  },
  spansion: {
    id: 'spansion',
    label: 'Spansion',
    shortCode: 'SPN',
    accent: '#FB923C',
    boxClass: 'bg-orange-400/15 border-orange-400/40',
    symbol: 'generic',
  },
  powerchip: {
    id: 'powerchip',
    label: 'Powerchip',
    shortCode: 'PSC',
    accent: '#A78BFA',
    boxClass: 'bg-violet-400/15 border-violet-400/40',
    symbol: 'generic',
  },
  fidelix: {
    id: 'fidelix',
    label: 'Fidelix',
    shortCode: 'FDX',
    accent: '#60A5FA',
    boxClass: 'bg-blue-400/15 border-blue-400/40',
    symbol: 'generic',
  },
  gigadevice: {
    id: 'gigadevice',
    label: 'GigaDevice',
    shortCode: 'GD',
    accent: '#3B82F6',
    boxClass: 'bg-blue-500/15 border-blue-500/40',
    symbol: 'generic',
  },
  renesas: {
    id: 'renesas',
    label: 'Renesas',
    shortCode: 'RN',
    accent: '#60A5FA',
    boxClass: 'bg-blue-400/15 border-blue-400/40',
    symbol: 'generic',
  },
  ato: {
    id: 'ato',
    label: 'ATO',
    shortCode: 'ATO',
    accent: '#94A3B8',
    boxClass: 'bg-slate-400/15 border-slate-400/35',
    symbol: 'generic',
  },
  pfc: {
    id: 'pfc',
    label: 'PFC',
    shortCode: 'PFC',
    accent: '#4ADE80',
    boxClass: 'bg-green-400/15 border-green-400/40',
    symbol: 'generic',
  },
  memoright: {
    id: 'memoright',
    label: 'Memoright',
    shortCode: 'MR',
    accent: '#FB7185',
    boxClass: 'bg-rose-400/15 border-rose-400/40',
    symbol: 'generic',
  },
  smic: {
    id: 'smic',
    label: 'SMIC',
    shortCode: 'SMC',
    accent: '#22D3EE',
    boxClass: 'bg-cyan-400/15 border-cyan-400/40',
    symbol: 'generic',
  },

  // Controller & Dual Vendors
  phison: {
    id: 'phison',
    label: 'Phison',
    shortCode: 'PS',
    accent: '#10B981',
    boxClass: 'bg-emerald-500/15 border-emerald-500/40',
    symbol: 'phison',
  },
  'silicon motion': {
    id: 'silicon-motion',
    label: 'Silicon Motion',
    shortCode: 'SM',
    accent: '#22D3EE',
    boxClass: 'bg-cyan-400/15 border-cyan-400/45',
    symbol: 'smi',
  },
  maxio: {
    id: 'maxio',
    label: 'Maxio',
    shortCode: 'MX',
    accent: '#EC265F',
    boxClass: 'bg-[#EC265F]/15 border-[#EC265F]/45',
    symbol: 'maxio',
  },
  maxiotek: {
    id: 'maxiotek',
    label: 'Maxiotek',
    shortCode: 'MK',
    accent: '#F472B6',
    boxClass: 'bg-pink-400/15 border-pink-400/40',
    symbol: 'maxio',
  },
  yeestor: {
    id: 'yeestor',
    label: 'Yeestor',
    shortCode: 'YS',
    accent: '#2DD4BF',
    boxClass: 'bg-teal-400/15 border-teal-400/40',
    symbol: 'yeestor',
  },
  chipsbank: {
    id: 'chipsbank',
    label: 'Chipsbank',
    shortCode: 'CB',
    accent: '#F59E0B',
    boxClass: 'bg-amber-500/15 border-amber-500/40',
    symbol: 'chipsbank',
  },
  innostor: {
    id: 'innostor',
    label: 'Innostor',
    shortCode: 'IS',
    accent: '#A78BFA',
    boxClass: 'bg-violet-400/15 border-violet-400/40',
    symbol: 'innostor',
  },
  alcor: {
    id: 'alcor',
    label: 'Alcor',
    shortCode: 'AU',
    accent: '#FB923C',
    boxClass: 'bg-orange-400/15 border-orange-400/40',
    symbol: 'alcor',
  },
  firstchip: {
    id: 'firstchip',
    label: 'FirstChip',
    shortCode: 'FC',
    accent: '#38BDF8',
    boxClass: 'bg-sky-400/15 border-sky-400/40',
    symbol: 'firstchip',
  },
  realtek: {
    id: 'realtek',
    label: 'Realtek',
    shortCode: 'RT',
    accent: '#60A5FA',
    boxClass: 'bg-blue-400/15 border-blue-400/40',
    symbol: 'realtek',
  },
  jmicron: {
    id: 'jmicron',
    label: 'JMicron',
    shortCode: 'JM',
    accent: '#818CF8',
    boxClass: 'bg-indigo-400/15 border-indigo-400/40',
    symbol: 'jmicron',
  },
  sandforce: {
    id: 'sandforce',
    label: 'SandForce',
    shortCode: 'SF',
    accent: '#F87171',
    boxClass: 'bg-red-400/15 border-red-400/40',
    symbol: 'sandforce',
  },
  initio: {
    id: 'initio',
    label: 'Initio',
    shortCode: 'IN',
    accent: '#4ADE80',
    boxClass: 'bg-green-400/15 border-green-400/40',
    symbol: 'initio',
  },
};

export function resolveVendorVisual(vendor: string): VendorVisualSpec {
  const clean = (vendor || '').trim();
  const key = clean.toLowerCase();
  if (VENDOR_VISUALS[key]) return VENDOR_VISUALS[key];

  if (key.includes('toshiba') || key.includes('kioxia')) return VENDOR_VISUALS['toshiba / kioxia'];
  if (key.includes('hynix')) return VENDOR_VISUALS['sk hynix'];
  if (key.includes('silicon motion')) return VENDOR_VISUALS['silicon motion'];
  if (key.includes('micron')) return VENDOR_VISUALS.micron;
  if (key.includes('samsung')) return VENDOR_VISUALS.samsung;
  if (key.includes('sandisk')) return VENDOR_VISUALS.sandisk;
  if (key.includes('intel')) return VENDOR_VISUALS.intel;
  if (key.includes('phison')) return VENDOR_VISUALS.phison;
  if (key.includes('ymtc')) return VENDOR_VISUALS.ymtc;
  if (key.includes('spectek')) return VENDOR_VISUALS.spectek;

  const shortCode = clean
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase() || 'IC';

  return {
    id: key.replace(/[^a-z0-9]+/g, '-') || 'generic',
    label: clean || 'Vendor',
    shortCode,
    accent: '#94A3B8',
    boxClass: 'bg-slate-400/15 border-slate-400/30',
    symbol: 'generic',
  };
}

function renderSymbolGlyph(spec: VendorVisualSpec, strokeColor: string): React.ReactNode {
  switch (spec.symbol) {
    case 'samsung':
      return (
        <>
          <ellipse
            cx="16"
            cy="16"
            rx="10.5"
            ry="6.2"
            transform="rotate(-14 16 16)"
            stroke={strokeColor}
            strokeWidth="1.8"
            fill="none"
          />
          <path
            d="M19.5 12.6C18.7 11.9 17.2 11.6 15.8 11.8C14.1 12 13.1 12.9 13.2 14C13.3 15.3 15.1 15.6 16.7 15.9C18.4 16.2 19.5 16.8 19.4 18.2C19.3 19.6 17.7 20.4 15.6 20.4C14 20.4 12.8 19.9 12 19.1"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        </>
      );
    case 'hynix':
      return (
        <>
          <path
            d="M8.5 11.5L16 8L23.5 11.5V20.5L16 24L8.5 20.5V11.5Z"
            stroke={strokeColor}
            strokeWidth="1.6"
            fill="none"
          />
          <path
            d="M11.8 13.5C13.6 11.8 15.5 13 16 15.6C16.5 13 18.4 11.8 20.2 13.5C21.4 14.7 20.9 17.6 16 20.1C11.1 17.6 10.6 14.7 11.8 13.5Z"
            fill={strokeColor}
            fillOpacity="0.22"
            stroke={strokeColor}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      );
    case 'micron':
      return (
        <>
          <ellipse
            cx="16"
            cy="16"
            rx="11"
            ry="6.8"
            transform="rotate(-22 16 16)"
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeDasharray="18 4"
            fill="none"
          />
          <path
            d="M11 20.5V12L16 16.8L21 12V20.5"
            stroke={strokeColor}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      );
    case 'intel':
      return (
        <>
          <rect x="7.5" y="7.5" width="17" height="17" rx="2" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <rect x="19.5" y="10.2" width="2.8" height="2.8" fill={strokeColor} />
          <path d="M12.5 14V20.8M16.2 20.8V16.2C16.2 14.9 17.1 14 18.4 14C19.6 14 20.3 14.8 20.3 16.1V20.8" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </>
      );
    case 'kioxia':
      return (
        <>
          <path d="M7.5 10.5H24.5V13.6H7.5V10.5Z" fill={strokeColor} fillOpacity="0.25" stroke={strokeColor} strokeWidth="1.4" />
          <path
            d="M10 16.2V22.5M10 19.3L14.2 16.2M11.6 18.2L14.6 22.5M17.2 16.2L22 22.5M22 16.2L17.2 22.5"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      );
    case 'sandisk':
      return (
        <>
          <path
            d="M9 10H20.5L23.5 13V22H9V10Z"
            stroke={strokeColor}
            strokeWidth="1.7"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M12.2 13.5H17.2C18.9 13.5 19.8 14.4 19.8 16C19.8 17.6 18.9 18.5 17.2 18.5H12.2V13.5Z"
            stroke={strokeColor}
            strokeWidth="1.7"
            fill={strokeColor}
            fillOpacity="0.2"
          />
        </>
      );
    case 'ymtc':
      return (
        <>
          <path d="M7.5 12L16 8L24.5 12L16 16L7.5 12Z" fill={strokeColor} fillOpacity="0.26" stroke={strokeColor} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7.5 16.2L16 20.2L24.5 16.2" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M7.5 20.2L16 24.2L24.5 20.2" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'phison':
      return (
        <>
          <polygon
            points="16,7 24,11.5 24,20.5 16,25 8,20.5 8,11.5"
            stroke={strokeColor}
            strokeWidth="1.6"
            fill={strokeColor}
            fillOpacity="0.14"
          />
          <path
            d="M13 21V11.5H17C18.8 11.5 19.8 12.5 19.8 14.2C19.8 15.9 18.8 16.8 17 16.8H13"
            stroke={strokeColor}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </>
      );
    case 'smi':
      return (
        <>
          <rect x="9" y="9" width="14" height="14" rx="2" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <path d="M12.5 6.5V9M16 6.5V9M19.5 6.5V9M12.5 23V25.5M16 23V25.5M19.5 23V25.5" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M6.5 12.5H9M6.5 16H9M6.5 19.5H9M23 12.5H25.5M23 16H25.5M23 19.5H25.5" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M12.2 18.2L14.5 13.8L16.5 17.5L19.8 13.8" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'maxio':
      return (
        <>
          <path d="M7.5 22L11 10L16 17L21 10L24.5 22" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M11 22H21" stroke={strokeColor} strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'yeestor':
      return (
        <>
          <circle cx="16" cy="16" r="9.5" stroke={strokeColor} strokeWidth="1.5" fill="none" />
          <path d="M11.5 11.5L16 16.5L20.5 11.5M16 16.5V22" stroke={strokeColor} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'chipsbank':
      return (
        <>
          <rect x="8.5" y="8.5" width="15" height="15" rx="2.5" stroke={strokeColor} strokeWidth="1.6" fill={strokeColor} fillOpacity="0.14" />
          <path d="M19 12.5H14.5C13.1 12.5 12.2 13.5 12.2 15V17C12.2 18.5 13.1 19.5 14.5 19.5H19" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <circle cx="18.5" cy="16" r="1.4" fill={strokeColor} />
        </>
      );
    case 'innostor':
      return (
        <>
          <rect x="8" y="10" width="16" height="12" rx="2" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <path d="M12 13V19M15.5 13.8C16.5 13 18.8 13 19.6 14.1C20.3 15.1 18.8 15.9 17.5 16.1C16.2 16.3 15.2 17 15.8 18.2C16.5 19.3 18.8 19.2 20 18.3" stroke={strokeColor} strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </>
      );
    case 'alcor':
      return (
        <>
          <circle cx="16" cy="16" r="9.5" stroke={strokeColor} strokeWidth="1.5" strokeDasharray="12 3" fill="none" />
          <path d="M12 20.5L16 10.5L20 20.5M13.4 17.5H18.6" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'firstchip':
      return (
        <>
          <rect x="8.5" y="8.5" width="15" height="15" rx="1.5" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <path d="M12.5 20.5V12H19.5M12.5 16H17.8" stroke={strokeColor} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'realtek':
      return (
        <>
          <circle cx="16" cy="16" r="5.5" stroke={strokeColor} strokeWidth="1.8" fill={strokeColor} fillOpacity="0.18" />
          <path d="M8.5 12L11.5 14M8.5 20L11.5 18M23.5 12L20.5 14M23.5 20L20.5 18M16 7.5V10.5M16 21.5V24.5" stroke={strokeColor} strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'jmicron':
      return (
        <>
          <rect x="8.5" y="8.5" width="15" height="15" rx="2" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <path d="M18 11.5V18C18 19.6 16.9 20.5 15.2 20.5C13.7 20.5 12.8 19.7 12.6 18.4" stroke={strokeColor} strokeWidth="1.9" strokeLinecap="round" fill="none" />
        </>
      );
    case 'sandforce':
      return (
        <>
          <polygon points="16,7.5 24.5,16 16,24.5 7.5,16" stroke={strokeColor} strokeWidth="1.7" fill={strokeColor} fillOpacity="0.18" strokeLinejoin="round" />
          <path d="M13 16H19M16 13V19" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'initio':
      return (
        <>
          <circle cx="11" cy="16" r="2.5" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <circle cx="21" cy="16" r="2.5" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <path d="M13.5 16H18.5M16 9.5V22.5" stroke={strokeColor} strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'stmicro':
      return (
        <>
          <path d="M11 11H23L20.5 21H8.5L11 11Z" stroke={strokeColor} strokeWidth="1.6" fill={strokeColor} fillOpacity="0.15" strokeLinejoin="round" />
          <path d="M12.2 18.2H15.5L16.5 13.8H19.8" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'spectek':
      return (
        <>
          <rect x="8.5" y="8.5" width="15" height="15" rx="2" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <path d="M12 12H15V15H12V12ZM17 12H20V15H17V12ZM12 17H15V20H12V17ZM17 17H20V20H17V17Z" fill={strokeColor} />
        </>
      );
    case 'macronix':
      return (
        <>
          <path d="M8.5 21V11L13.5 16.5L18.5 11V21" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M20.5 12L23.5 20M23.5 12L20.5 20" stroke={strokeColor} strokeWidth="1.7" strokeLinecap="round" />
        </>
      );
    case 'winbond':
      return (
        <>
          <path d="M8 12L11.5 21L16 13.5L20.5 21L24 12" stroke={strokeColor} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    case 'infineon':
      return (
        <>
          <ellipse cx="16" cy="16" rx="10" ry="7" stroke={strokeColor} strokeWidth="1.6" fill="none" />
          <path d="M16 11.8V20.2M13.5 11.8H18.5" stroke={strokeColor} strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <rect x="9" y="9" width="14" height="14" rx="2" stroke={strokeColor} strokeWidth="1.6" fill={strokeColor} fillOpacity="0.14" />
          <path d="M13 6.5V9M19 6.5V9M13 23V25.5M19 23V25.5M6.5 13H9M6.5 19H9M23 13H25.5M23 19H25.5" stroke={strokeColor} strokeWidth="1.5" strokeLinecap="round" />
          <text
            x="16"
            y="18.2"
            textAnchor="middle"
            fill={strokeColor}
            fontSize="7"
            fontWeight="700"
            fontFamily="monospace"
          >
            {spec.shortCode.slice(0, 2)}
          </text>
        </>
      );
  }
}

const SIZE_DIMENSIONS: Record<VendorEmblemSize, string> = {
  xs: 'w-5 h-5',
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
};

interface VendorEmblemProps {
  vendor: string;
  size?: VendorEmblemSize;
  inverted?: boolean;
  showLabel?: boolean;
  className?: string;
  decorative?: boolean;
}

export const VendorEmblem: React.FC<VendorEmblemProps> = ({
  vendor,
  size = 'sm',
  inverted = false,
  showLabel = false,
  className = '',
  decorative = true,
}) => {
  const spec = resolveVendorVisual(vendor);
  const strokeColor = inverted ? '#FFFFFF' : spec.accent;
  const surfaceClass = inverted
    ? 'bg-white/15 border-white/35'
    : spec.boxClass;

  const emblemBox = (
    <span
      className={`inline-flex items-center justify-center rounded-xs border shrink-0 select-none ${SIZE_DIMENSIONS[size]} ${surfaceClass} ${className}`}
      title={spec.label}
      data-testid={`vendor-emblem-${spec.id}`}
      data-vendor={spec.label}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `Logo vendor ${spec.label}`}
    >
      <svg
        viewBox="0 0 32 32"
        className="w-[78%] h-[78%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {renderSymbolGlyph(spec, strokeColor)}
      </svg>
    </span>
  );

  if (!showLabel) {
    return emblemBox;
  }

  return (
    <span className="inline-flex items-center gap-2 min-w-0">
      {emblemBox}
      <span className="truncate">{spec.label}</span>
    </span>
  );
};
