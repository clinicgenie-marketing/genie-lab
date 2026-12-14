/** The tile behind the mark: a lighter shade of the accent, so the mark sits quietly on the bar. */
const TILE = "#a59bf4";

/**
 * The platform mark with the platform name: a white flask holding the Clinic Genie brandmark.
 * It is the drawing of the browser-tab icon (`app/icon.svg`) on a lighter tile. The mark is
 * decorative: the name next to it is the label. Put it inside an element with `gl-brand`.
 */
export function Brand({ name }: { name: string }) {
  return (
    <>
      <svg className="gl-brand__mark" viewBox="0 0 64 64" width={48} height={48} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="gl-brand-body" x1=".15" y1=".1" x2="1" y2="1">
            <stop offset=".6" stopColor="#fff" />
            <stop offset="1" stopColor="#e9ecfd" />
          </linearGradient>
          <linearGradient id="gl-brand-lip" x1="0" y1="0" x2="1" y2="0">
            <stop offset=".55" stopColor="#fff" />
            <stop offset="1" stopColor="#eef0fd" />
          </linearGradient>
          <linearGradient id="gl-brand-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e2e5fb" />
            <stop offset="1" stopColor="#e2e5fb" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="15.5" fill={TILE} />
        <path d="M26 10v9.6c0 1.400-.4 2.600-1.100 3.700L9.200 47.200C6.700 51 8.900 56.800 14.400 56.800h35.200c5.500 0 7.700-5.800 5.200-9.600L39.100 23.300c-.7-1.100-1.100-2.300-1.100-3.700V10z" fill="url(#gl-brand-body)" />
        <path d="M35.300 12.200H38v7.400c0 1.400.4 2.600 1.100 3.700l15.700 23.900c.5.800.8 1.600.9 2.400l-3.300-.6-15.900-24.300c-.8-1.300-1.200-2.700-1.200-4.300z" fill="url(#gl-brand-shade)" />
        <path d="M15.800 40.400l-5.300 8.100c-2 3.200-.2 6.900 4.300 7.200-2.600-1.500-3.300-4.600-1.600-7.400l3.900-6.500z" fill="#e6e9fc" />
        <rect x="21.400" y="6" width="21.200" height="6" rx="3" fill="url(#gl-brand-lip)" />
        <path d="M51 8.900c.8 3.600 1.900 4.700 5.500 5.500-3.600.8-4.700 1.900-5.500 5.500-.8-3.600-1.900-4.700-5.500-5.500 3.600-.8 4.700-1.900 5.500-5.500z" fill="#fff" stroke="#fff" strokeWidth=".5" strokeLinejoin="round" />
        {/* Clinic Genie brandmark, unaltered: the artwork of /brand/brandmark.svg on the company website. */}
        <g transform="translate(20.250 31.600) scale(.3692)" fill="#18c4d9">
          <polygon points="46.28 27.21 36.45 27.21 36.45 17.38 27.21 17.38 27.21 27.21 17.38 27.21 17.38 36.45 27.21 36.45 27.21 46.28 36.45 46.28 36.45 36.45 46.28 36.45 46.28 27.21" />
          <path d="M46.28,27.28h7.55s.02,4.14.02,4.14c0,12.21-9.990,22.530-22.200,22.430-12.020-.1-21.750-9.820-21.850-21.850-.1-12.210,10.220-22.200,22.430-22.200h21.590c10.170,0,9.830-9.810,9.830-9.810h-31.400C14.930,0,.18,14.170,0,31.490c-.19,17.850,14.320,32.360,32.170,32.170,17.320-.18,31.490-14.930,31.490-32.250v-14.030s-17.380,0-17.380,0v9.900Z" />
        </g>
      </svg>
      <span>{name}</span>
    </>
  );
}
