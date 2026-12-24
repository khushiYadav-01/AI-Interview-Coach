export type Mood = "speaking" | "listening" | "thinking" | "waiting";

/** The interviewer on the video call. Drawn, not a photo, so she can blink, nod and speak. */
export function Interviewer({ mood }: { mood: Mood }) {
  return (
    <svg className={`interviewer ${mood}`} viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="iv-wall" x1="0" x2="1" y2="1">
          <stop stopColor="#8b9691" />
          <stop offset="1" stopColor="#4c5753" />
        </linearGradient>
        <linearGradient id="iv-window" x2="0" y2="1">
          <stop stopColor="#eef5f6" />
          <stop offset="1" stopColor="#b9cbd0" />
        </linearGradient>
        <linearGradient id="iv-face" x1=".1" x2=".95" y2=".5">
          <stop stopColor="#d9a27c" />
          <stop offset=".6" stopColor="#c98e67" />
          <stop offset="1" stopColor="#ad7450" />
        </linearGradient>
        <linearGradient id="iv-neck" x2="0" y2="1">
          <stop stopColor="#8f5c3d" />
          <stop offset=".6" stopColor="#bd835d" />
        </linearGradient>
        <linearGradient id="iv-hair" x1="0" x2="1" y2=".6">
          <stop stopColor="#4a3329" />
          <stop offset=".5" stopColor="#271a16" />
          <stop offset="1" stopColor="#17100e" />
        </linearGradient>
        <linearGradient id="iv-blazer" x1="0" x2="1" y2="1">
          <stop stopColor="#34425c" />
          <stop offset="1" stopColor="#1a2336" />
        </linearGradient>
        <radialGradient id="iv-cheek">
          <stop stopColor="#c4674f" stopOpacity=".34" />
          <stop offset="1" stopColor="#c4674f" stopOpacity="0" />
        </radialGradient>
        <filter id="iv-far" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="iv-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <clipPath id="iv-eyes">
          <path d="M276 172q14-13 29 1q-14 9-29-1zM335 173q15-14 29-1q-15 10-29 1z" />
        </clipPath>
        <clipPath id="iv-mouth">
          <path d="M297 226q12-6 23-3q11-3 23 3q-10 17-23 17t-23-17z" />
        </clipPath>
      </defs>

      {/* An office, out of focus. */}
      <path fill="url(#iv-wall)" d="M0 0h640v400H0z" />
      <g filter="url(#iv-far)">
        <path fill="url(#iv-window)" d="M36 20h150v230H36z" />
        <path stroke="#75827e" strokeWidth="7" d="M111 20v230M36 130h150" />
        <path fill="#4f3b2d" d="M470 92h170v10H470zM470 188h170v10H470z" />
        <path fill="#a7503f" d="M486 40h15v52h-15z" />
        <path fill="#d7c9a8" d="M504 34h13v58h-13z" />
        <path fill="#2f5d62" d="M520 46h18v46h-18z" />
        <path fill="#c79a4b" d="M560 60h44v32h-44z" />
        <path fill="#e4ded0" d="M492 140h54v48h-54z" />
        <path fill="#3b7a57" d="M590 190c-24-20-22-54-6-74 4 22 10 30 10 30s4-26 22-36c4 28-6 58-22 80z" />
        <path fill="#5e4a3a" d="M0 330h640v70H0z" opacity=".5" />
      </g>

      <g className="iv-body">
        {/* Hair behind the shoulders */}
        <path fill="url(#iv-hair)" d="M320 66c-62 0-88 44-88 102 0 54-14 92-22 128 30 22 190 22 220 0-8-36-22-74-22-128 0-58-26-102-88-102z" />
        {/* Shoulders, shirt and blazer */}
        <path fill="url(#iv-neck)" d="M290 226h60v50c0 14 22 24 40 30l-70 60-70-60c18-6 40-16 40-30z" />
        <path fill="#f3f1ec" d="M262 296l58 50 58-50 22 14-24 90H264l-24-90z" />
        <path fill="#bd835d" d="M284 288l36 58 36-58-6-14h-60z" />
        <path fill="url(#iv-blazer)" d="M268 288c-62 14-118 32-134 112h178c-10-34-30-76-44-112zM372 288c62 14 118 32 134 112H328c10-34 30-76 44-112z" />
        <path fill="#0f1626" opacity=".45" d="M268 288l-22 40 24 10-12 10 54 52c-10-34-30-76-44-112zM372 288l22 40-24 10 12 10-54 52c10-34 30-76 44-112z" />

        <g className="iv-head">
          <path fill="#b87c57" d="M255 170c-10-4-14 6-11 18s9 20 16 17zM385 170c10-4 14 6 11 18s-9 20-16 17z" />
          <circle cx="250" cy="208" r="3.5" fill="#e8c67a" />
          <circle cx="390" cy="208" r="3.5" fill="#e8c67a" />
          <path fill="url(#iv-face)" d="M320 88c-46 0-67 32-67 74 0 50 20 104 67 104s67-54 67-104c0-42-21-74-67-74z" />
          <ellipse cx="277" cy="205" rx="22" ry="17" fill="url(#iv-cheek)" />
          <ellipse cx="363" cy="205" rx="22" ry="17" fill="url(#iv-cheek)" />

          {/* Eyes */}
          <path fill="#8a5437" opacity=".3" filter="url(#iv-soft)" d="M272 166q18-14 36 2v6q-18-10-36-2zM332 168q18-16 36-2v6q-18-8-36 2z" />
          <path fill="#fbf7f2" d="M276 172q14-13 29 1q-14 9-29-1zM335 173q15-14 29-1q-15 10-29 1z" />
          <g clipPath="url(#iv-eyes)">
            <g className="iv-gaze">
              <circle cx="291" cy="171" r="7" fill="#4b2c1c" />
              <circle cx="349" cy="171" r="7" fill="#4b2c1c" />
              <circle cx="291" cy="171" r="3.2" fill="#0d0705" />
              <circle cx="349" cy="171" r="3.2" fill="#0d0705" />
              <circle cx="293.500" cy="168.500" r="1.800" fill="#fff" />
              <circle cx="351.500" cy="168.500" r="1.800" fill="#fff" />
            </g>
          </g>
          <g className="iv-lids">
            <path fill="#c08661" d="M275 173q14-16 31 1q-15 11-31-1zM334 174q16-17 31-1q-16 12-31 1z" />
          </g>
          <path fill="none" stroke="#24140e" strokeWidth="2.800" strokeLinecap="round" d="M274 172q15-15 31 1M335 173q16-16 31-1" />
          <path className="iv-brows" fill="none" stroke="#33211a" strokeWidth="5" strokeLinecap="round" d="M271 155q15-10 34-4M335 151q19-6 34 4" />

          {/* Nose */}
          <path fill="none" stroke="#9c6343" strokeWidth="2.400" strokeLinecap="round" opacity=".75" d="M309 205q4 5 11 5t11-5" />
          <path fill="#e7b793" opacity=".45" filter="url(#iv-soft)" d="M317 165h6l2 34h-10z" />

          {/* Mouth: the lower lip and jaw drop while she speaks */}
          <g className="iv-talk">
            <path fill="#5a1d20" d="M297 226q12-6 23-3q11-3 23 3q-10 17-23 17t-23-17z" />
            <path clipPath="url(#iv-mouth)" fill="#f7f1ec" d="M302 222h36v7q-18 5-36 0z" />
            <path fill="none" stroke="#b4574f" strokeWidth="4.500" strokeLinejoin="round" d="M297 226q12-6 23-3q11-3 23 3q-10 17-23 17t-23-17z" />
          </g>
          <g className="iv-smile">
            <path fill="#ab4f49" d="M292 222q15-4 28-2q13-2 28 2q-13 7-28 7t-28-7z" />
            <path fill="#c26a60" d="M292 222q13 7 28 7t28-7q-11 17-28 17t-28-17z" />
            <path fill="none" stroke="#6d2b2a" strokeWidth="1.600" strokeLinecap="round" d="M290 221q13 8 30 8t30-8" />
          </g>

          {/* Hair in front, parted to one side */}
          <path fill="url(#iv-hair)" d="M334 84c-18 32-52 40-74 66-8 12-9 32-12 48-10-26-14-72 10-102 20-24 62-32 92-16 36 14 48 58 40 118-3-16-6-34-14-46-16-22-34-34-42-68z" />
          <path fill="none" stroke="#6d4c3c" strokeWidth="2" strokeLinecap="round" opacity=".55" d="M326 86c-20 26-46 34-62 56M344 86c10 26 24 36 36 56M306 82c-24 10-38 24-44 44" />
        </g>
      </g>
    </svg>
  );
}
