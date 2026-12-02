/**
 * Dekorasi kaki halaman: anggrek bulan (Puspa Pesona) dan cenderawasih,
 * dua ikon Nusantara. Garis tipis dan gerak lambat supaya tetap tenang;
 * seluruh elemen dekoratif disembunyikan dari pembaca layar.
 */
export function SiteFooterGarden() {
  return (
    <div className="nh-garden mx-auto max-w-[560px]" aria-hidden="true">
      <svg viewBox="0 0 520 160" role="presentation" focusable="false">
        <defs>
          <g
            id="nh-bloom"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.6"
          >
            <ellipse cx="0" cy="-8.5" rx="5" ry="9" />
            <ellipse cx="0" cy="-8.5" rx="5" ry="9" transform="rotate(72)" />
            <ellipse cx="0" cy="-8.5" rx="5" ry="9" transform="rotate(144)" />
            <ellipse cx="0" cy="-8.5" rx="5" ry="9" transform="rotate(216)" />
            <ellipse cx="0" cy="-8.5" rx="5" ry="9" transform="rotate(288)" />
            <path d="M0 2c-3 5-3 8 0 11 3-3 3-6 0-11z" strokeWidth="1" opacity="0.85" />
            <circle cx="0" cy="0" r="1.4" fill="#e7d3a4" stroke="none" opacity="0.9" />
          </g>
        </defs>

        <path className="nh-garden__line nh-garden__line--soft" d="M8 150c110-10 300-12 504-4" />

        <g className="nh-garden__frond nh-garden__frond--a">
          <path className="nh-garden__line" d="M42 148C56 122 78 96 116 74" />
          <path className="nh-garden__line" d="M48 138q10-1 16-9" />
          <path className="nh-garden__line" d="M55 128q11-2 18-10" />
          <path className="nh-garden__line" d="M63 118q11-3 18-11" />
          <path className="nh-garden__line" d="M72 108q11-4 18-11" />
          <path className="nh-garden__line" d="M81 98q10-4 17-11" />
          <path className="nh-garden__line" d="M91 88q9-4 15-10" />
          <path className="nh-garden__line" d="M48 138q-8-6-10-14" />
          <path className="nh-garden__line" d="M55 128q-8-5-11-13" />
          <path className="nh-garden__line" d="M63 118q-8-5-11-13" />
          <path className="nh-garden__line" d="M72 108q-8-5-11-13" />
          <path className="nh-garden__line" d="M81 98q-8-4-11-12" />
        </g>

        <g className="nh-garden__orchid">
          <path className="nh-garden__line" d="M210 148c-4-28 4-52 28-76 10-10 20-16 28-20" />
          <path className="nh-garden__line" d="M206 148c-16-2-30-12-34-26 18 2 30 12 36 26z" />
          <path className="nh-garden__line" d="M212 148c16-6 30-6 42 2-14 8-28 8-42-2z" />
          <use className="nh-garden__line" href="#nh-bloom" transform="translate(240 80)" />
          <use className="nh-garden__line" href="#nh-bloom" transform="translate(258 60) scale(.82)" />
          <use className="nh-garden__line" href="#nh-bloom" transform="translate(270 44) scale(.64)" />
          <path className="nh-garden__line" d="M250 69c4-6 4-11 2-16" />
        </g>

        <g className="nh-garden__frond nh-garden__frond--b">
          <path className="nh-garden__line" d="M318 150c-2-18 4-34 16-48" />
          <path className="nh-garden__line" d="M323 140q-9-2-14-9" />
          <path className="nh-garden__line" d="M326 130q-9-2-14-9" />
          <path className="nh-garden__line" d="M330 120q-8-3-12-10" />
          <path className="nh-garden__line" d="M323 140q9-1 13-8" />
          <path className="nh-garden__line" d="M326 130q9-1 13-8" />
        </g>

        <path className="nh-garden__line nh-garden__line--soft" d="M286 128c42-8 92-10 150-4" />
        <path className="nh-garden__line nh-garden__line--soft" d="M330 125q8-8 19-9" />
        <path className="nh-garden__line nh-garden__line--soft" d="M452 123q10-6 21-4" />

        <g className="nh-garden__tail">
          <path className="nh-garden__line" d="M394 110c-30 8-62 14-94 22" />
          <path className="nh-garden__line nh-garden__line--soft" d="M398 114c-28 16-56 26-86 32" />
          <path className="nh-garden__line nh-garden__line--soft" d="M392 106c-32-4-64 0-96 10" />
          <path className="nh-garden__line" d="M300 132c-6 3-10 8-12 14" />
          <path className="nh-garden__line" d="M312 146c-6 2-10 6-12 11" />
        </g>

        <g className="nh-garden__bird">
          <path className="nh-garden__line" d="M392 112c-8-6-12-16-8-26 4-11 15-18 27-16 10 2 16 9 18 18 2 10-3 19-12 24-8 4-18 4-25 0z" />
          <g className="nh-garden__wing">
            <path className="nh-garden__line nh-garden__line--soft" d="M396 92c8-2 16 1 22 8-9 3-17 1-22-8z" />
          </g>
          <circle className="nh-garden__line" cx="414" cy="70" r="9" />
          <path className="nh-garden__line" d="M423 68l14 3-14 5z" />
          <circle className="nh-garden__dot" cx="417" cy="67" r="1.6" />
          <path className="nh-garden__line" d="M410 62c-4-8-2-16 4-22 2 8 2 15 1 21" />
          <path className="nh-garden__line" d="M416 61c0-9 4-16 11-20-1 8-4 14-8 19" />
          <path className="nh-garden__line" d="M404 64c-7-6-10-13-8-21 5 6 8 12 10 19" />
          <path className="nh-garden__line" d="M402 112l-2 10M412 112l3 10" />
        </g>

        <g className="nh-garden__butterfly">
          <g className="nh-garden__wing-pair">
            <path className="nh-garden__line" d="M314 56c-8-9-18-9-22-2-3 6 3 12 14 12" />
            <path className="nh-garden__line" d="M314 56c8-9 18-9 22-2 3 6-3 12-14 12" />
          </g>
          <path className="nh-garden__line" d="M314 52v13" />
          <path className="nh-garden__line nh-garden__line--soft" d="M314 52c-2-4-1-7 1-9M314 52c2-4 1-7-1-9" />
        </g>

        <circle className="nh-garden__firefly" cx="96" cy="40" r="1.8" style={{ animationDelay: "0s" }} />
        <circle className="nh-garden__firefly" cx="186" cy="28" r="1.4" style={{ animationDelay: "1.6s" }} />
        <circle className="nh-garden__firefly" cx="304" cy="88" r="1.6" style={{ animationDelay: "3.2s" }} />
        <circle className="nh-garden__firefly" cx="470" cy="52" r="1.5" style={{ animationDelay: "2.4s" }} />
        <circle className="nh-garden__firefly" cx="360" cy="30" r="1.2" style={{ animationDelay: "4.4s" }} />
      </svg>
    </div>
  );
}
