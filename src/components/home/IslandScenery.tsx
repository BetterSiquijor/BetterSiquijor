// Decorative coastal illustration. Colors follow the portal's seasonal palette.
export default function IslandScenery() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 660 320"
      preserveAspectRatio="xMaxYMax meet"
      className="absolute bottom-0 right-0 hidden h-full w-[53%] lg:block"
    >
      <defs>
        <linearGradient id="sea" x2="0" y2="1">
          <stop stopColor="#76dfcf" />
          <stop offset="1" stopColor="#26abb4" stopOpacity=".25" />
        </linearGradient>
        <linearGradient id="coast-edge">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".34" stopColor="white" />
        </linearGradient>
        <mask id="coast">
          <rect width="660" height="320" fill="url(#coast-edge)" />
        </mask>
        <path
          id="palm"
          d="M-4 0Q8-62-10-100Q11-67 5 0ZM-9-99Q-38-106-60-76Q-56-103-28-106Q-61-107-70-95Q-55-122-15-110Q-30-127-51-126Q-30-139-7-114Q9-143 33-135Q9-131 1-112Q33-134 57-108Q27-116 12-106Q48-112 53-77Q26-104-5-98Q20-93 16-63Q4-87-9-96Q-31-81-28-61Q-45-87-9-99Z"
        />
      </defs>
      <g mask="url(#coast)">
        <circle cx="357" cy="147" r="117" fill="#ffe296" opacity=".06" />
        <circle cx="357" cy="147" r="90" fill="#ffe296" opacity=".1" />
        <circle cx="357" cy="147" r="69" fill="#ffdc7b" />
        <g fill="none" stroke="white" strokeLinecap="round">
          <path
            strokeWidth="4"
            opacity=".45"
            d="M196 128h112m-48-12h35m100 6h75m-64 10h105M100 172h115m-85-11h23"
          />
          <path
            strokeWidth="2.6"
            d="M208 80q10-3 17 6 7-10 17-8m-57 23q7-3 13 3 5-7 12-5m222-34q8-3 13 4 5-8 13-6"
          />
        </g>
        <path
          fill="#83c9ab"
          d="M25 214Q85 185 132 197L177 182Q228 164 265 182T346 179Q405 154 435 160L468 142 493 144 537 122 624 142 660 130V231H25Z"
        />
        <path
          fill="#309687"
          d="M10 215Q91 176 145 186L200 169 248 185Q305 189 349 210L420 178Q489 166 533 155L574 128 617 122 660 110V228H10Z"
        />
        <path
          fill="#126b65"
          d="M66 225Q107 206 168 218L233 199 267 202 299 195 356 207 431 197Q491 159 560 179L609 142 660 123V229Z"
        />
        <g fill="#ffeac1">
          <path d="M429 207v-27l19-15 19 15v27m2 0v-44h17v44m-60 0v-15h-24v15m-30 0v-9h27v9m91 0v-17h44v17" />
          <path d="M477 133v13m-4-8h8" stroke="#ffdda2" strokeWidth="2" />
        </g>
        <path
          fill="#c96b45"
          d="M424 179l24-20 22 20h-6l-16-13-18 13zm42-16 11-19 12 19zm-68 29 9-9h12l12 9zm-31 6 9-6h15l10 6zm120-8 8-8h34l10 8z"
        />
        <path
          fill="#134d50"
          d="M444 207v-10a5 5 0 0 1 10 0v10m20-32v-6a3 3 0 1 1 6 0v6"
        />
        <circle cx="449" cy="180" r="4" fill="#c96b45" />
        <path
          fill="#084b48"
          d="M180 231Q250 215 314 216L380 205H466Q492 202 508 197Q531 191 545 193L660 166V228Z"
        />
        <path fill="url(#sea)" d="M0 220H660V320H0Z" />
        <g strokeLinecap="round" fill="none">
          <path
            stroke="#ffe095"
            strokeWidth="3.5"
            d="M300 224h119m-90 7h63m-86 8h76m-27 9h51m-89 10h56m-20 10h30m-36 12h9"
          />
          <path
            stroke="white"
            strokeWidth="2"
            opacity=".65"
            d="M15 233h118m80 0h46m162 2h80m-365 45h65m235-30h85m-95 16h30m-227 13h55m-6 19h21M63 261h97m60 30h29"
          />
        </g>
        <g transform="translate(128 216)">
          <path fill="#fff5da" d="M14 32v-8h18V8h38v10h21l9 14Z" />
          <path
            fill="#e28746"
            d="M30 7h44v4H30zM49 7V-5h3v12zm3-12 15 4-15 4z"
          />
          <path
            fill="#0a4755"
            d="M0 32h117l-17 14H17zm38-18h7v6h-7zm11 0h7v6h-7zm11 0h6v6h-6zM26 25h63v4H26z"
          />
          <path stroke="#ffcb63" strokeWidth="3" d="M8 38h100" />
          <path
            stroke="#b1eada"
            strokeLinecap="round"
            strokeWidth="3"
            d="M-25 47h137m-149 6h56m23 0h41"
          />
        </g>
        <g className="fill-primary-900">
          <use
            href="#palm"
            transform="translate(614 250) rotate(-16) scale(1.32)"
          />
          <use
            href="#palm"
            transform="translate(627 241) rotate(13) scale(.87)"
          />
          <use
            href="#palm"
            transform="translate(559 258) rotate(-20) scale(.65)"
          />
          <path d="M345 320Q416 287 490 286Q547 242 599 242L660 219V320Z" />
        </g>
        <path
          fill="#0a7970"
          d="M464 320Q502 283 551 281L600 264Q635 263 660 251V320Z"
        />
      </g>
    </svg>
  );
}
