import React, { useState } from 'react';

export type VendorEmblemSize = 'xs' | 'sm' | 'md' | 'lg';

interface VendorLogoAsset {
  id: string;
  label: string;
  shortCode: string;
  logoFile?: string;
  logoSrc?: string;
  darkPlate?: boolean;
  accentTextClass?: string;
}

const VENDOR_ASSETS: Record<string, VendorLogoAsset> = {
  samsung: {
    id: 'samsung',
    label: 'Samsung',
    shortCode: 'SAMSUNG',
    logoFile: 'samsung.svg',
  },
  'sk hynix': {
    id: 'sk-hynix',
    label: 'SK Hynix',
    shortCode: 'SK hynix',
    logoFile: 'sk-hynix.svg',
  },
  micron: {
    id: 'micron',
    label: 'Micron',
    shortCode: 'Micron',
    logoFile: 'micron.svg',
  },
  intel: {
    id: 'intel',
    label: 'Intel',
    shortCode: 'intel',
    logoFile: 'intel.svg',
  },
  'toshiba / kioxia': {
    id: 'toshiba-kioxia',
    label: 'Toshiba / Kioxia',
    shortCode: 'KIOXIA',
    logoFile: 'toshiba-kioxia.svg',
  },
  toshiba: {
    id: 'toshiba',
    label: 'Toshiba',
    shortCode: 'TOSHIBA',
    logoFile: 'toshiba.svg',
  },
  sandisk: {
    id: 'sandisk',
    label: 'SanDisk',
    shortCode: 'SanDisk',
    logoFile: 'sandisk.svg',
  },
  ymtc: {
    id: 'ymtc',
    label: 'YMTC',
    shortCode: 'YMTC',
    logoFile: 'ymtc.jpg',
  },
  phison: {
    id: 'phison',
    label: 'Phison',
    shortCode: 'PHISON',
    logoFile: 'phison.svg',
  },
  'silicon motion': {
    id: 'silicon-motion',
    label: 'Silicon Motion',
    shortCode: 'SMI',
    logoFile: 'silicon-motion.svg',
  },
  maxio: {
    id: 'maxio',
    label: 'Maxio',
    shortCode: 'MAXIO',
    logoFile: 'maxio.svg',
    darkPlate: true,
  },
  maxiotek: {
    id: 'maxiotek',
    label: 'Maxiotek',
    shortCode: 'MAXIOTEK',
    accentTextClass: 'text-rose-700',
  },
  yeestor: {
    id: 'yeestor',
    label: 'Yeestor',
    shortCode: 'YEESTOR',
    logoFile: 'yeestor.png',
  },
  chipsbank: {
    id: 'chipsbank',
    label: 'Chipsbank',
    shortCode: 'Chipsbank',
    logoSrc: './assets/aistudio/Bottom002743-logo_9e3c7ad9.png',
  },
  alcor: {
    id: 'alcor',
    label: 'Alcor',
    shortCode: 'ALCOR',
    logoFile: 'alcor.svg',
  },
  firstchip: {
    id: 'firstchip',
    label: 'FirstChip',
    shortCode: 'FirstChip',
    logoFile: 'firstchip.jpg',
  },
  realtek: {
    id: 'realtek',
    label: 'Realtek',
    shortCode: 'REALTEK',
    logoFile: 'realtek.svg',
  },
  raymx: {
    id: 'raymx',
    label: 'RayMX',
    shortCode: 'RayMX',
    accentTextClass: 'text-sky-700',
  },
  jmicron: {
    id: 'jmicron',
    label: 'JMicron',
    shortCode: 'JMicron',
    logoFile: 'jmicron.png',
  },
  sandforce: {
    id: 'sandforce',
    label: 'SandForce',
    shortCode: 'SandForce',
    logoFile: 'sandforce.svg',
  },
  stmicro: {
    id: 'stmicro',
    label: 'STMicro',
    shortCode: 'ST',
    logoFile: 'stmicro.svg',
  },
  macronix: {
    id: 'macronix',
    label: 'Macronix',
    shortCode: 'MXIC',
    logoFile: 'macronix.svg',
  },
  winbond: {
    id: 'winbond',
    label: 'Winbond',
    shortCode: 'winbond',
    logoFile: 'winbond.svg',
  },
  infineon: {
    id: 'infineon',
    label: 'Infineon',
    shortCode: 'Infineon',
    logoFile: 'infineon.svg',
  },
  renesas: {
    id: 'renesas',
    label: 'Renesas',
    shortCode: 'RENESAS',
    logoFile: 'renesas.svg',
  },
  spansion: {
    id: 'spansion',
    label: 'Spansion',
    shortCode: 'SPANSION',
    logoFile: 'spansion.svg',
  },
  powerchip: {
    id: 'powerchip',
    label: 'Powerchip',
    shortCode: 'PSMC',
    logoFile: 'powerchip.svg',
  },
  smic: {
    id: 'smic',
    label: 'SMIC',
    shortCode: 'SMIC',
    logoFile: 'smic.svg',
  },
  gigadevice: {
    id: 'gigadevice',
    label: 'GigaDevice',
    shortCode: 'GigaDevice',
    logoFile: 'gigadevice.svg',
    darkPlate: true,
  },
  spectek: {
    id: 'spectek',
    label: 'SpecTek',
    shortCode: 'SpecTek',
    accentTextClass: 'text-teal-700',
  },
  innostor: {
    id: 'innostor',
    label: 'Innostor',
    shortCode: 'Innostor',
    accentTextClass: 'text-violet-700',
  },
  initio: {
    id: 'initio',
    label: 'Initio',
    shortCode: 'Initio',
    accentTextClass: 'text-emerald-700',
  },
  fidelix: {
    id: 'fidelix',
    label: 'Fidelix',
    shortCode: 'FIDELIX',
    accentTextClass: 'text-blue-700',
  },
  ato: {
    id: 'ato',
    label: 'ATO',
    shortCode: 'ATO',
    accentTextClass: 'text-slate-800',
  },
  pfc: {
    id: 'pfc',
    label: 'PFC',
    shortCode: 'PFC',
    accentTextClass: 'text-emerald-700',
  },
  memoright: {
    id: 'memoright',
    label: 'Memoright',
    shortCode: 'MEMORIGHT',
    accentTextClass: 'text-rose-700',
  },
};

export function resolveVendorAsset(vendor: string): VendorLogoAsset {
  const clean = (vendor || '').trim();
  const key = clean.toLowerCase();
  if (VENDOR_ASSETS[key]) return VENDOR_ASSETS[key];

  if (key.includes('kioxia') || key.includes('toshiba')) return VENDOR_ASSETS['toshiba / kioxia'];
  if (key.includes('hynix')) return VENDOR_ASSETS['sk hynix'];
  if (key.includes('silicon motion')) return VENDOR_ASSETS['silicon motion'];
  if (key.includes('micron')) return VENDOR_ASSETS.micron;
  if (key.includes('samsung')) return VENDOR_ASSETS.samsung;
  if (key.includes('sandisk')) return VENDOR_ASSETS.sandisk;
  if (key.includes('intel')) return VENDOR_ASSETS.intel;
  if (key.includes('phison')) return VENDOR_ASSETS.phison;
  if (key.includes('ymtc')) return VENDOR_ASSETS.ymtc;
  if (key.includes('spectek')) return VENDOR_ASSETS.spectek;

  return {
    id: key.replace(/[^a-z0-9]+/g, '-') || 'vendor',
    label: clean || 'Vendor',
    shortCode: clean || 'IC',
    accentTextClass: 'text-slate-800',
  };
}

const PLATE_DIMENSIONS: Record<VendorEmblemSize, string> = {
  xs: 'w-14 h-6 px-1.5 py-0.5',
  sm: 'w-[72px] h-7 px-2 py-1',
  md: 'w-20 h-9 px-2.5 py-1.5',
  lg: 'w-24 h-11 px-3 py-1.5',
};

const TEXT_SIZES: Record<VendorEmblemSize, string> = {
  xs: 'text-[9px]',
  sm: 'text-[10px]',
  md: 'text-[11px]',
  lg: 'text-xs',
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
  const [imgFailed, setImgFailed] = useState(false);
  const spec = resolveVendorAsset(vendor);

  const surfaceClass = spec.darkPlate
    ? 'bg-[#23568d] border-[#386ca6]'
    : inverted
      ? 'bg-white border-white/80 shadow-xs'
      : 'bg-white border-slate-200/90 dark:border-white/15 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none';

  const textFallbackColor = spec.darkPlate
    ? 'text-white'
    : spec.accentTextClass || 'text-slate-800';

  const resolvedLogoSrc = spec.logoSrc || (spec.logoFile ? `./vendors/${spec.logoFile}` : '');
  const useImage = Boolean(resolvedLogoSrc) && !imgFailed;

  const emblemBox = (
    <span
      className={`inline-flex items-center justify-center rounded-sm border shrink-0 overflow-hidden select-none ${PLATE_DIMENSIONS[size]} ${surfaceClass} ${className}`}
      title={spec.label}
      data-testid={`vendor-emblem-${spec.id}`}
      data-vendor={spec.label}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : `Logo ${spec.label}`}
    >
      {useImage ? (
        <img
          src={resolvedLogoSrc}
          alt={decorative ? '' : spec.label}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain block"
        />
      ) : (
        <span
          className={`w-full text-center font-display font-bold tracking-tight truncate leading-none ${TEXT_SIZES[size]} ${textFallbackColor}`}
        >
          {spec.shortCode}
        </span>
      )}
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
