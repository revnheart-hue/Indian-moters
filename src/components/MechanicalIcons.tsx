interface IconProps {
  className?: string;
}

/**
 * Clean architectural line-art SVG illustrations for Indian Motors.
 * Subtle gear and piston motion use compositor-only CSS transforms.
 */
export function TataEngineIllustration({ className = 'w-full h-full' }: IconProps) {
  return (
    <svg
      viewBox="0 0 360 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Background technical grid */}
      <g stroke="#DDE3E9" strokeWidth="1" opacity="0.7">
        <line x1="20" y1="60" x2="340" y2="60" />
        <line x1="20" y1="120" x2="340" y2="120" />
        <line x1="20" y1="180" x2="340" y2="180" />
        <line x1="90" y1="20" x2="90" y2="220" />
        <line x1="180" y1="20" x2="180" y2="220" />
        <line x1="270" y1="20" x2="270" y2="220" />
      </g>

      {/* Engine outer block */}
      <rect x="66" y="74" width="212" height="106" rx="6" stroke="#161D24" strokeWidth="2.5" fill="#FFFFFF" />
      <rect x="78" y="48" width="166" height="26" rx="4" stroke="#161D24" strokeWidth="2.2" fill="#F5F7F9" />

      {/* Animated pistons */}
      <g className="anim-piston-a">
        <rect x="96" y="92" width="32" height="26" rx="2" stroke="#325D7D" strokeWidth="2" fill="#EDF3F7" />
        <line x1="112" y1="118" x2="112" y2="156" stroke="#325D7D" strokeWidth="2.5" />
        <circle cx="112" cy="105" r="3" fill="#325D7D" />
      </g>
      <g className="anim-piston-b">
        <rect x="144" y="92" width="32" height="26" rx="2" stroke="#325D7D" strokeWidth="2" fill="#EDF3F7" />
        <line x1="160" y1="118" x2="160" y2="156" stroke="#325D7D" strokeWidth="2.5" />
        <circle cx="160" cy="105" r="3" fill="#325D7D" />
      </g>
      <g className="anim-piston-a">
        <rect x="192" y="92" width="32" height="26" rx="2" stroke="#325D7D" strokeWidth="2" fill="#EDF3F7" />
        <line x1="208" y1="118" x2="208" y2="156" stroke="#325D7D" strokeWidth="2.5" />
        <circle cx="208" cy="105" r="3" fill="#325D7D" />
      </g>

      {/* Crankcase base */}
      <path d="M84 180L96 202H248L260 180" stroke="#161D24" strokeWidth="2.5" fill="#F5F7F9" />

      {/* Rotating flywheel gear on right */}
      <g className="anim-gear-cw" style={{ transformOrigin: '278px 132px' }}>
        <circle cx="278" cy="132" r="36" stroke="#161D24" strokeWidth="2.2" fill="#FFFFFF" strokeDasharray="7 5" />
        <circle cx="278" cy="132" r="26" stroke="#325D7D" strokeWidth="1.8" />
        <circle cx="278" cy="132" r="8" stroke="#161D24" strokeWidth="2" fill="#ECF2F6" />
        <line x1="278" y1="106" x2="278" y2="124" stroke="#325D7D" strokeWidth="1.6" />
        <line x1="278" y1="140" x2="278" y2="158" stroke="#325D7D" strokeWidth="1.6" />
        <line x1="252" y1="132" x2="270" y2="132" stroke="#325D7D" strokeWidth="1.6" />
        <line x1="286" y1="132" x2="304" y2="132" stroke="#325D7D" strokeWidth="1.6" />
      </g>

      {/* Intake manifold stub */}
      <path d="M44 96H66M44 128H66M44 96V128" stroke="#161D24" strokeWidth="2.2" />
    </svg>
  );
}

export function MahindraEngineIllustration({ className = 'w-full h-full' }: IconProps) {
  return (
    <svg
      viewBox="0 0 360 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g stroke="#DDE3E9" strokeWidth="1" opacity="0.7">
        <line x1="20" y1="60" x2="340" y2="60" />
        <line x1="20" y1="120" x2="340" y2="120" />
        <line x1="20" y1="180" x2="340" y2="180" />
        <line x1="90" y1="20" x2="90" y2="220" />
        <line x1="180" y1="20" x2="180" y2="220" />
        <line x1="270" y1="20" x2="270" y2="220" />
      </g>

      {/* Cylinder head */}
      <path d="M62 84L78 54H260L276 84Z" stroke="#161D24" strokeWidth="2.4" fill="#F5F7F9" />
      {/* Twin top pulleys */}
      <g className="anim-gear-cw" style={{ transformOrigin: '112px 124px' }}>
        <circle cx="112" cy="124" r="24" stroke="#325D7D" strokeWidth="2.2" fill="#ECF2F6" strokeDasharray="6 4" />
        <circle cx="112" cy="124" r="8" stroke="#161D24" strokeWidth="2" fill="#FFFFFF" />
      </g>
      <g className="anim-gear-ccw" style={{ transformOrigin: '226px 124px' }}>
        <circle cx="226" cy="124" r="24" stroke="#325D7D" strokeWidth="2.2" fill="#ECF2F6" strokeDasharray="6 4" />
        <circle cx="226" cy="124" r="8" stroke="#161D24" strokeWidth="2" fill="#FFFFFF" />
      </g>

      {/* Main block frame */}
      <rect x="62" y="84" width="214" height="92" rx="4" stroke="#161D24" strokeWidth="2.5" />
      {/* Timing belt loop */}
      <path d="M112 100H226M112 148H226" stroke="#161D24" strokeWidth="2" strokeDasharray="4 3" />

      {/* Center piston chamber */}
      <rect x="150" y="96" width="38" height="68" rx="2" stroke="#161D24" strokeWidth="1.8" fill="#FFFFFF" />
      <g className="anim-piston-a">
        <rect x="155" y="112" width="28" height="22" rx="2" stroke="#325D7D" strokeWidth="2" fill="#EDF3F7" />
        <line x1="169" y1="134" x2="169" y2="156" stroke="#325D7D" strokeWidth="2.2" />
      </g>

      {/* Oil sump */}
      <rect x="86" y="176" width="166" height="24" rx="3" stroke="#161D24" strokeWidth="2.4" fill="#F5F7F9" />
      <line x1="112" y1="188" x2="226" y2="188" stroke="#325D7D" strokeWidth="1.8" />
    </svg>
  );
}

export function GearboxIllustration({ className = 'w-full h-full' }: IconProps) {
  return (
    <svg
      viewBox="0 0 360 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g stroke="#DDE3E9" strokeWidth="1" opacity="0.7">
        <line x1="20" y1="60" x2="340" y2="60" />
        <line x1="20" y1="120" x2="340" y2="120" />
        <line x1="20" y1="180" x2="340" y2="180" />
        <line x1="90" y1="20" x2="90" y2="220" />
        <line x1="180" y1="20" x2="180" y2="220" />
        <line x1="270" y1="20" x2="270" y2="220" />
      </g>

      {/* Gearbox housing */}
      <path
        d="M54 92H96L114 64H238L258 92H306V148H258L238 178H114L96 148H54V92Z"
        stroke="#161D24"
        strokeWidth="2.5"
        fill="#FFFFFF"
      />

      {/* Input & output shafts */}
      <rect x="34" y="112" width="20" height="16" stroke="#161D24" strokeWidth="2.2" fill="#F5F7F9" />
      <rect x="306" y="112" width="20" height="16" stroke="#161D24" strokeWidth="2.2" fill="#F5F7F9" />

      {/* Meshing rotating gears */}
      <g className="anim-gear-cw" style={{ transformOrigin: '146px 120px' }}>
        <circle cx="146" cy="120" r="34" stroke="#325D7D" strokeWidth="2.6" fill="#ECF2F6" strokeDasharray="8 5" />
        <circle cx="146" cy="120" r="22" stroke="#161D24" strokeWidth="1.8" fill="#FFFFFF" />
        <circle cx="146" cy="120" r="7" stroke="#325D7D" strokeWidth="2" />
        <line x1="146" y1="98" x2="146" y2="113" stroke="#161D24" strokeWidth="1.6" />
        <line x1="146" y1="127" x2="146" y2="142" stroke="#161D24" strokeWidth="1.6" />
      </g>

      <g className="anim-gear-ccw" style={{ transformOrigin: '206px 120px' }}>
        <circle cx="206" cy="120" r="25" stroke="#161D24" strokeWidth="2.4" fill="#F5F7F9" strokeDasharray="6 4" />
        <circle cx="206" cy="120" r="14" stroke="#325D7D" strokeWidth="1.8" fill="#FFFFFF" />
        <circle cx="206" cy="120" r="5" fill="#161D24" />
        <line x1="192" y1="120" x2="201" y2="120" stroke="#325D7D" strokeWidth="1.6" />
        <line x1="211" y1="120" x2="220" y2="120" stroke="#325D7D" strokeWidth="1.6" />
      </g>

      {/* Selector fork */}
      <path d="M176 42V64M164 42H188" stroke="#161D24" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function ClutchPlateIllustration({ className = 'w-full h-full' }: IconProps) {
  return (
    <svg
      viewBox="0 0 360 240"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g stroke="#DDE3E9" strokeWidth="1" opacity="0.7">
        <line x1="20" y1="60" x2="340" y2="60" />
        <line x1="20" y1="120" x2="340" y2="120" />
        <line x1="20" y1="180" x2="340" y2="180" />
        <line x1="90" y1="20" x2="90" y2="220" />
        <line x1="180" y1="20" x2="180" y2="220" />
        <line x1="270" y1="20" x2="270" y2="220" />
      </g>

      <g className="anim-gear-cw" style={{ transformOrigin: '180px 120px' }}>
        {/* Outer friction disc */}
        <circle cx="180" cy="120" r="82" stroke="#161D24" strokeWidth="2.6" fill="#FFFFFF" />
        <circle cx="180" cy="120" r="68" stroke="#325D7D" strokeWidth="2" strokeDasharray="16 6" fill="#F5F7F9" />
        {/* Inner mounting plate */}
        <circle cx="180" cy="120" r="52" stroke="#161D24" strokeWidth="2" fill="#FFFFFF" />

        {/* Damper springs */}
        <rect x="169" y="74" width="22" height="12" rx="4" stroke="#325D7D" strokeWidth="2" fill="#ECF2F6" />
        <rect x="169" y="154" width="22" height="12" rx="4" stroke="#325D7D" strokeWidth="2" fill="#ECF2F6" />
        <rect x="134" y="109" width="12" height="22" rx="4" stroke="#325D7D" strokeWidth="2" fill="#ECF2F6" />
        <rect x="214" y="109" width="12" height="22" rx="4" stroke="#325D7D" strokeWidth="2" fill="#ECF2F6" />

        {/* Splined center hub */}
        <circle cx="180" cy="120" r="22" stroke="#161D24" strokeWidth="2.2" fill="#ECF2F6" />
        <circle cx="180" cy="120" r="12" stroke="#161D24" strokeWidth="2" strokeDasharray="3 2" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

export function BrandMarkIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="28" height="28" rx="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="16" cy="16" r="7.5" stroke="#325D7D" strokeWidth="2" strokeDasharray="4 2.5" />
      <circle cx="16" cy="16" r="2.8" fill="currentColor" />
    </svg>
  );
}

export function ProductPlaceholderVisual({ categorySlug, title }: { categorySlug?: string; title: string }) {
  const slug = (categorySlug || '').toLowerCase();
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#F5F7F9] px-6 py-4 select-none">
      <div className="w-32 h-24 opacity-90">
        {slug.includes('gear') ? (
          <GearboxIllustration className="w-full h-full" />
        ) : slug.includes('clutch') ? (
          <ClutchPlateIllustration className="w-full h-full" />
        ) : slug.includes('engine') ? (
          <TataEngineIllustration className="w-full h-full" />
        ) : (
          <MahindraEngineIllustration className="w-full h-full" />
        )}
      </div>
      <span className="mt-1 text-xs font-medium text-[#4E5D6C] text-center line-clamp-1">
        {title}
      </span>
    </div>
  );
}

/**
 * Clean inline SVG emblem renderer for truck brands in the endless strip.
 */
function renderBrandEmblem(slug: string, shortCode: string) {
  const s = slug.toLowerCase();

  if (s.includes('tata')) {
    return (
      <svg viewBox="0 0 40 28" className="w-9 h-6 shrink-0" fill="none" aria-hidden="true">
        <ellipse cx="20" cy="14" rx="18" ry="11.5" stroke="#E2E8F0" strokeWidth="1.8" />
        <path
          d="M9 10.5H31M20 10.5V22.5M14 10.5C16.5 13 18.5 16 19.5 22.5M26 10.5C23.5 13 21.5 16 20.5 22.5"
          stroke="#FACC15"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (s.includes('mahindra')) {
    return (
      <svg viewBox="0 0 40 28" className="w-9 h-6 shrink-0" fill="none" aria-hidden="true">
        <path
          d="M5 22L11 6L20 17L29 6L35 22"
          stroke="#F1F5F9"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M13 19L20 11L27 19" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (s.includes('ashok') || s.includes('leyland')) {
    return (
      <svg viewBox="0 0 40 28" className="w-9 h-6 shrink-0" fill="none" aria-hidden="true">
        <ellipse cx="20" cy="14" rx="17" ry="11" stroke="#CBD5E1" strokeWidth="1.6" />
        <path d="M14 7V19.5H27" stroke="#FACC15" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="24" cy="10.5" r="2.2" fill="#EA580C" />
      </svg>
    );
  }

  if (s.includes('bharatbenz')) {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="12.5" stroke="#E2E8F0" strokeWidth="1.8" />
        <path
          d="M16 4V16M16 16L6 21.5M16 16L26 21.5"
          stroke="#F1F5F9"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="2" fill="#FACC15" />
      </svg>
    );
  }

  if (s.includes('volvo')) {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" fill="none" aria-hidden="true">
        <circle cx="15" cy="17" r="10" stroke="#E2E8F0" strokeWidth="1.9" />
        <path d="M22 10L28 4M22.5 4H28V9.5" stroke="#FACC15" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="6" y1="17" x2="24" y2="17" stroke="#EA580C" strokeWidth="2" />
      </svg>
    );
  }

  if (s.includes('eicher')) {
    return (
      <svg viewBox="0 0 34 30" className="w-8 h-6 shrink-0" fill="none" aria-hidden="true">
        <path
          d="M17 3L29 8V18C29 23 23.5 26 17 28C10.5 26 5 23 5 18V8L17 3Z"
          stroke="#E2E8F0"
          strokeWidth="1.7"
          fill="#142E52"
        />
        <path
          d="M12 19L17 9L22 19M13.5 16H20.5"
          stroke="#EA580C"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (s.includes('force')) {
    return (
      <svg viewBox="0 0 34 28" className="w-8 h-6 shrink-0" fill="none" aria-hidden="true">
        <rect x="2" y="3" width="30" height="22" rx="4" stroke="#CBD5E1" strokeWidth="1.5" fill="#142E52" />
        <path d="M11 20V8H24M11 14H20" stroke="#FACC15" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (s.includes('sml')) {
    return (
      <svg viewBox="0 0 38 28" className="w-8 h-6 shrink-0" fill="none" aria-hidden="true">
        <rect x="2" y="5" width="34" height="18" rx="3" stroke="#EA580C" strokeWidth="1.6" fill="#142E52" />
        <text
          x="19"
          y="17.5"
          textAnchor="middle"
          fontSize="9"
          fontWeight="800"
          fontFamily="Archivo, sans-serif"
          fill="#FFFFFF"
          letterSpacing="0.08em"
        >
          SML
        </text>
      </svg>
    );
  }

  if (s.includes('isuzu')) {
    return (
      <svg viewBox="0 0 42 24" className="w-9 h-6 shrink-0" fill="none" aria-hidden="true">
        <rect x="1" y="4" width="40" height="16" rx="2.5" stroke="#CBD5E1" strokeWidth="1.4" fill="#142E52" />
        <text
          x="21"
          y="15.5"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="800"
          fontFamily="Archivo, sans-serif"
          fill="#EA580C"
          letterSpacing="0.1em"
        >
          ISUZU
        </text>
      </svg>
    );
  }

  if (s.includes('scania')) {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="12" stroke="#E2E8F0" strokeWidth="1.8" fill="#142E52" />
        <path d="M10 12L13 8L16 11L19 8L22 12H10Z" fill="#FACC15" />
        <path d="M11 19C12.5 16 19.5 16 21 19" stroke="#EA580C" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }

  if (s === 'man' || s.startsWith('man-')) {
    return (
      <svg viewBox="0 0 40 26" className="w-9 h-6 shrink-0" fill="none" aria-hidden="true">
        <path d="M4 7C12 3 28 3 36 7" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
        <text
          x="20"
          y="21"
          textAnchor="middle"
          fontSize="12"
          fontWeight="800"
          fontFamily="Archivo, sans-serif"
          fill="#FFFFFF"
          letterSpacing="0.06em"
        >
          MAN
        </text>
      </svg>
    );
  }

  if (s.includes('maruti') || s.includes('suzuki')) {
    return (
      <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" fill="none" aria-hidden="true">
        <path
          d="M23 7L10 13.5L22 18.5L9 25"
          stroke="#F1F5F9"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M23 7L20 11M9 25L12 21" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="6" stroke="#2E4E78" strokeWidth="1.25" fill="#142E52" />
      <text
        x="16"
        y="19.5"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="Archivo, sans-serif"
        fill="#FACC15"
        letterSpacing="0.06em"
      >
        {shortCode.slice(0, 4)}
      </text>
    </svg>
  );
}

export function TruckBrandMark({
  slug = '',
  shortCode,
  name,
  logoUrl,
}: {
  slug?: string;
  shortCode: string;
  name: string;
  logoUrl?: string;
}) {
  const hasCustomLogo = Boolean(logoUrl && /^https?:\/\//i.test(logoUrl.trim()));

  return (
    <div className="flex items-center gap-3 px-5 sm:px-7 py-1.5 whitespace-nowrap shrink-0 border-r border-[#1F3A5E]/70">
      {hasCustomLogo ? (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-6 sm:h-7 w-auto max-w-[44px] object-contain shrink-0"
        />
      ) : (
        renderBrandEmblem(slug || name, shortCode)
      )}
      <span className="text-[13px] sm:text-sm font-semibold tracking-tight text-[#F1F5F9]">
        {name}
      </span>
    </div>
  );
}
