// Compact illustrations stay consistent across phones without depending on emoji fonts.
export function DeskObject({ id }: { id: number }) {
  return (
    <svg
      className="desk-prop"
      viewBox="0 0 60 60"
      aria-hidden="true"
      fill="none"
      stroke="#182242"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {id === 0 && (
        <>
          <path d="M30 42V27m0 12q-13 2-15-8q10-2 15 8m0-4q5-10 14-7q-1 9-14 7" fill="#22ab7e" />
          <path d="M17 41h26l-4 16H21z" fill="#e47142" />
          <g fill="#ffb820">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
              <ellipse key={r} cx="30" cy="10" rx="5.5" ry="8" transform={'rotate(' + r + ' 30 20)'} />
            ))}
          </g>
          <circle cx="30" cy="20" r="11" fill="#ffe364" />
          <path d="M17 17h26m-23 0q4 10 8 0m4 0q4 10 8 0" strokeWidth="4" />
          <path d="M27 25q3 4 6 0" />
        </>
      )}
      {id === 1 && (
        <>
          <path d="M19 19q-6-5 0-11M30 19q-6-5 0-13" stroke="#fff" strokeWidth="4" />
          <path d="M40 29q17-3 14 9t-14 8" strokeWidth="6" />
          <path d="M8 23h36v22q0 12-12 12H20Q8 57 8 44Z" fill="#fcf7eb" />
          <path d="M17 37v3m17-3v3m-13 5q4 5 9 0" strokeWidth="3" />
        </>
      )}
      {id === 2 && (
        <>
          <path
            d="M20 41V30Q5 30 5 17a5 5 0 0110 0v2l5 1V12C20 0 40 0 40 12v14l5-1v-6a5 5 0 0110 0q3 17-15 17v5Z"
            fill="#2cb883"
          />
          <path d="M14 40h32l-5 17H19Z" fill="#d86541" />
          <path d="M19 24l11 6 11-6v13l-11-6-11 6Z" fill="#f23158" />
          <path d="M26 15v2m8-2v2" strokeWidth="3" />
        </>
      )}
      {id === 3 && (
        <>
          <path d="M22 44C22 35 10 34 10 21a20 19 0 1140 0c0 13-12 15-12 23Z" fill="#ffdb37" />
          <path d="M21 44h18v8l-5 5h-8l-5-5Z" fill="#fafbff" />
          <path d="M27 43l-4-19 7 3 7-3-4 19M22 49h16" />
        </>
      )}
      {id === 4 && (
        <>
          <path d="M15 11h30q-5 6 2 11Q65 42 43 56H17Q-5 42 13 22q7-5 2-11Z" fill="#d2f7ff" />
          <path d="M13 24h34q15 16-5 30H18Q-1 42 13 24Z" fill="#62c7f5" stroke="none" />
          <path d="M20 37l-9-7v15l9-7q14 15 25-1-9-15-25 0" fill="#ff8233" />
          <circle cx="37" cy="36" r="1" fill="#182242" />
          <circle cx="38" cy="21" r="3" fill="white" />
        </>
      )}
      {id === 5 && (
        <>
          <path d="M4 25L56 7 38 54 24 38 14 48 15 34Z" fill="#fff" />
          <path d="M15 34L56 7 24 38 14 48Z" fill="#689cff" />
        </>
      )}
      {id === 6 && (
        <>
          <path d="M29 34q8-5 12-18 18 18 7 34-8 10-34 6Q4 53 6 42q2-9 11-9" fill="#ffda36" />
          <circle cx="23" cy="26" r="13" fill="#ffdb37" />
          <path d="M13 27H3l8 7 6-3Z" fill="#f76e29" />
          <circle cx="20" cy="23" r="1.5" fill="#182242" />
          <path d="M12 15h23m-20 0V3h17v12" fill="#27334b" strokeWidth="3" />
          <path d="M17 11h13" stroke="#f35a4e" />
          <path d="M26 41q7 8 14-2" />
        </>
      )}
      {id === 7 && (
        <>
          <path d="M7 30h46v26H7z" fill="#ffacd0" />
          <path d="M7 44h46" stroke="#fff3e0" strokeWidth="6" />
          <path d="M5 24h50v11q-4 6-10 0t-10 0-10 0-10 0-10 0Z" fill="#fff6f1" />
          {[17, 30, 43].map((x) => (
            <g key={x}>
              <path d={'M' + x + ' 23V12'} strokeWidth="4" />
              <path d={'M' + x + ' 2q8 10 0 10T' + x + ' 2'} fill="#ffc115" />
            </g>
          ))}
        </>
      )}
      {id === 8 && (
        <>
          <path d="M11 26L9 8l15 10h12L51 8l-2 19Q60 54 30 56T11 26Z" fill="#ff9f36" />
          <path d="M5 41Q0 3 30 3T55 41" strokeWidth="5" />
          <path d="M7 29v14m46-14v14" strokeWidth="10" />
          <path d="M21 32v5m18-5v5m-12 4h6l-3 4Z" strokeWidth="4" />
        </>
      )}
      {id === 9 && (
        <>
          <path d="M15 13H4q1 18 18 18m23-18h11Q55 31 38 31" strokeWidth="4" />
          <path d="M15 6h30q2 28-12 31v11h10v8H17v-8h10V37Q13 32 15 6Z" fill="#ffbb24" />
          <path d="M30 12l3 6 7 1-5 5 1 6-6-3-6 3 1-6-5-5 7-1Z" fill="#fff5b5" stroke="none" />
        </>
      )}
      {id === 10 && (
        <>
          <path d="M30 0v12" />
          <circle cx="30" cy="34" r="23" fill="#9782ff" />
          <ellipse cx="30" cy="34" rx="12" ry="23" fill="#abceff" />
          <path d="M30 12v44M8 34h44M11 23h38M11 45h38" />
          <path d="M45 4l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="white" stroke="white" />
        </>
      )}
      {id === 11 && (
        <>
          <path d="M23 37L5 35l10-11 18-1m-9 13l1 19 12-9 2-17" fill="#fd5448" />
          <path d="M16 33Q28 4 55 5q1 25-28 39Z" fill="white" />
          <circle cx="38" cy="22" r="6" fill="#55c9fb" />
          <path d="M15 41l-9 13 14-9" fill="#ffb820" />
        </>
      )}
    </svg>
  )
}
