/**
 * The cars on the drive-in screen: three from each decade, drawn from the side at one scale
 * (66 units to the metre, ground at y=150, nose to the right). Drawings, scores and lines are our own.
 */
export type Ink = "body" | "two" | "glass" | "chrome" | "black" | "lamp" | "tail" | "line";
/** A filled shape, or with a width, a stroke. */
export type Stroke = [Ink, string, number?];
export type Rim = "hub" | "white" | "steel" | "wire" | "alloy" | "gold" | "dark";

export interface DeckCar {
  id: string;
  year: number;
  name: string;
  /** Without the make, for sentences. */
  short: string;
  line: string;
  paint: string;
  two?: string;
  len: number;
  /** Rear x, front x, radius. Skirted rear wheels sit behind the bodywork. */
  wheels: [number, number, number];
  rim: Rim;
  skirt?: boolean;
  art: Stroke[];
  /** boxy, loud, look-back and size run 0 to 4. sport, lux, rugged and quirk run 0 to 5, as they do for new cars. */
  is: { boxy: number; loud: number; retro: number; size: number; sport: number; lux: number; rugged: number; quirk: number };
}

const is = (boxy: number, loud: number, retro: number, size: number, sport: number, lux: number, rugged: number, quirk: number) => ({ boxy, loud, retro, size, sport, lux, rugged, quirk });

const DRAWN: DeckCar[] = [
  { id: "bel-air", year: 1957, name: "Chevrolet Bel Air", short: "Bel Air", line: "Tail fins, two-tone paint and enough chrome to shave in.", paint: "#3aa7a3", two: "#f6f1e2", len: 335, wheels: [84, 277, 23], rim: "white",
    is: is(2, 4, 4, 3, 2, 3, 0, 3), art: [
      ["two", "M76 88C86 62 100 51 130 50L182 50C206 52 218 68 234 87Z"],
      ["glass", "M98 83C104 66 114 57 132 56L150 56V83Z"], ["glass", "M155 56H180C196 58 206 70 216 84L155 83Z"],
      ["body", "M6 130L3 108L1 76L24 82L74 86L230 86C262 82 292 82 314 84Q332 82 336 92L334 118Q332 130 322 130Z"],
      ["two", "M3 92L110 98L204 112L110 114L4 110Z"], ["chrome", "M3 91L112 97L206 112M4 111L206 113L330 113", 2],
      ["chrome", "M320 112H341Q344 120 338 126H318Z"], ["chrome", "M-4 112H20V125H0Q-6 118 -4 112Z"],
      ["lamp", "M322 88H334Q338 96 333 104H322Z"], ["tail", "M1 80L8 82V94L3 93Z"]] },
  { id: "ds", year: 1956, name: "Citroën DS", short: "DS", line: "The suspension pumps itself up before you leave, like it is clearing its throat.", paint: "#39495c", two: "#e9e2cd", len: 320, wheels: [44, 252, 22], rim: "hub", skirt: true,
    is: is(0, 3, 3.5, 2, 1, 4, 0, 5), art: [
      ["two", "M50 84C76 58 110 52 145 52C180 53 204 66 224 86Z"],
      ["glass", "M76 81C94 63 112 58 129 58V82Z"], ["glass", "M134 58C166 58 189 67 208 84L134 82Z"],
      ["body", "M8 128C2 118 2 106 10 99C30 87 50 81 72 79L216 84C262 86 302 97 318 116Q322 128 312 130Q300 131 14 131Z"],
      ["line", "M132 82V128M206 86C202 100 202 116 206 129M72 82C84 96 84 116 80 130", 1.4], ["chrome", "M20 100L210 92", 1.6],
      ["lamp", "M292 98A8 8 0 1 0 307 106Q302 100 292 98Z"], ["chrome", "M296 121L322 119Q324 126 316 129L296 129Z"], ["tail", "M50 76L60 72L62 77L52 82Z"]] },
  { id: "beetle", year: 1958, name: "Volkswagen Beetle", short: "Beetle", line: "The engine is in the trunk and the trunk is in the front. Nobody minded.", paint: "#a9c7b4", len: 269, wheels: [56, 215, 23], rim: "hub",
    is: is(0, 1, 4, 0, 1, 0, 1, 4), art: [
      ["body", "M18 126C14 92 42 62 84 53C104 49 126 48 144 51C162 55 172 70 180 84C208 82 236 92 247 122V129H18Z"],
      ["glass", "M70 82C78 68 92 60 110 57L111 82Z"], ["glass", "M117 57C136 55 150 60 166 82L117 82Z"],
      ["line", "M114 56V126M172 84C168 100 166 114 168 127M70 90L180 92", 1.4],
      ["body", "M6 126Q8 88 52 87Q90 88 98 130H8Z"], ["body", "M174 130Q180 88 222 87Q258 90 263 122L262 130Z"],
      ["line", "M6 126Q8 88 52 87Q90 88 98 130M174 130Q180 88 222 87Q258 90 263 122", 1.6], ["black", "M94 126H178V132H94Z"],
      ["lamp", "M240 92A9 9 0 1 1 250 108Z"], ["tail", "M12 101L20 96V107L11 110Z"], ["chrome", "M-3 114H3V128H12V132H-1Q-5 124 -3 114ZM266 114H272Q275 124 270 132H258V128H266Z"]] },

  { id: "e-type", year: 1961, name: "Jaguar E-Type", short: "E-Type", line: "Mostly hood. The passengers are an afterthought, and do not care.", paint: "#7c1f24", len: 294, wheels: [58, 218, 22], rim: "wire",
    is: is(0, 3, 4, 1, 5, 3, 0, 4), art: [
      ["body", "M24 102C48 78 80 69 110 69C132 69 148 80 164 92Z"],
      ["glass", "M50 90C64 78 80 74 94 74L95 90Z"], ["glass", "M99 74H112C128 75 140 83 149 91L99 90Z"],
      ["body", "M3 114C7 101 30 93 60 91L160 89C204 84 252 91 282 106Q296 114 291 121Q284 129 268 129H22Q4 126 3 114Z"],
      ["line", "M96 92V126M160 92C154 104 156 118 158 127M164 90C204 92 240 96 272 104", 1.3],
      ["lamp", "M258 99Q274 101 280 108Q268 108 258 99Z"], ["black", "M282 111Q294 113 291 120L282 118Z"], ["chrome", "M268 120H294M0 112H20", 3], ["tail", "M4 106L14 101V108L3 111Z"]] },
  { id: "continental", year: 1961, name: "Lincoln Continental", short: "Continental", line: "The back doors open backwards, so everyone gets an entrance.", paint: "#22262c", len: 356, wheels: [80, 285, 23], rim: "white",
    is: is(3, 2, 3.5, 4, 1, 5, 0, 3), art: [
      ["body", "M80 88L103 62Q106 59 112 59H202Q208 59 212 63L238 88Z"],
      ["glass", "M104 83L117 66H159V83Z"], ["glass", "M164 66H202L222 83H164Z"],
      ["body", "M3 126L4 91Q5 85 12 85L342 84Q353 84 354 92L355 124Q355 131 346 131H10Q3 131 3 126Z"],
      ["chrome", "M5 86L350 85", 2.4], ["chrome", "M4 124H354", 3], ["line", "M162 88V128M234 88V126M104 88C100 100 104 112 112 120", 1.3], ["chrome", "M150 97H159M165 97H174", 2.4],
      ["lamp", "M344 90H354V102H344Z"], ["chrome", "M342 110H360V122H342ZM-3 110H12V122H-3Z"], ["tail", "M3 92H9V106H3Z"]] },
  { id: "mustang", year: 1965, name: "Ford Mustang", short: "Mustang", line: "A sensible Ford Falcon underneath, in a much better jacket.", paint: "#c23a2c", len: 304, wheels: [62, 243, 22], rim: "steel",
    is: is(2, 3, 3.5, 2, 4, 2, 0, 2), art: [
      ["body", "M68 90C82 70 94 64 110 63H142C156 64 166 76 180 90Z"],
      ["glass", "M98 86L108 69H140C150 70 158 78 165 87Z"],
      ["body", "M4 124L6 97Q8 90 18 89L96 86L172 88L286 88Q301 88 299 98L303 110L298 124Q296 130 288 130H12Q4 130 4 124Z"],
      ["line", "M94 88V126M176 90C172 104 174 118 176 128", 1.3], ["line", "M108 102L250 100M108 102L100 110L112 114L176 112", 1.6],
      ["chrome", "M12 126H290", 2], ["lamp", "M288 92A7 7 0 1 1 292 105Z"], ["chrome", "M288 113H308V121H286ZM-3 112H14V120H-3Z"], ["tail", "M5 96H10V108H5Z"]] },

  { id: "trans-am", year: 1977, name: "Pontiac Trans Am", short: "Trans Am", line: "There is a bird the size of a pizza on the hood. It is not a secret.", paint: "#17181b", two: "#d5a83e", len: 330, wheels: [70, 252, 23], rim: "gold",
    is: is(1, 4, 3, 3, 4, 1, 0, 4), art: [
      ["body", "M50 92C78 74 102 66 128 66H152C170 67 184 80 198 92Z"],
      ["glass", "M100 87C110 74 122 71 134 71H150C164 73 173 82 180 89Z"],
      ["body", "M5 120L8 102L1 86L24 89L110 89L190 88C236 88 292 93 322 105L327 113L318 127L300 131H14Z"],
      ["black", "M214 89L220 81H240L246 90Z"], ["two", "M9 104L104 98L186 97C232 96 282 100 318 109", 1.8], ["two", "M218 84H238", 1.6],
      ["line", "M98 90V126M194 90C188 106 190 118 192 128", 1.2], ["lamp", "M302 99L318 105V111L303 107Z"], ["tail", "M8 102L13 101V112H6Z"]] },
  { id: "fj40", year: 1978, name: "Toyota Land Cruiser FJ40", short: "Land Cruiser", line: "Corners everywhere, comfort nowhere, still running.", paint: "#c9a15c", two: "#f4efe0", len: 253, wheels: [54, 205, 27], rim: "steel",
    is: is(4, 2, 3.5, 2, 0, 0, 5, 4), art: [
      ["black", "M-12 62H2V104H-12Z"], ["two", "M3 72L8 26Q9 20 15 20H128Q134 20 135 26L143 72Z"],
      ["glass", "M13 31H60V66H10Z"], ["glass", "M66 31H94V66H66Z"], ["glass", "M99 31H126L133 66H99Z"],
      ["body", "M3 112V71H143L147 77L226 79Q231 79 231 85V112H172V120H84V112Z"],
      ["line", "M64 73V112M97 73V118M143 76V118M152 88H170M152 93H170M152 98H170", 1.5], ["body", "M160 102L172 84H243V93H234V112H228L222 96H186L178 112H160Z"], ["line", "M160 102L172 84H243V93", 1.5],
      ["lamp", "M227 92H235V103H227Z"], ["black", "M230 110H250V119H230ZM-4 112H12V118H-4Z"], ["tail", "M1 94H7V104H1Z"]] },
  { id: "911", year: 1973, name: "Porsche 911", short: "911", line: "The engine is in the wrong place. They have been correcting for it ever since.", paint: "#e98a2b", len: 274, wheels: [62, 211, 22], rim: "dark",
    is: is(0, 2, 3, 1, 5, 2, 0, 3), art: [
      ["body", "M6 120C2 108 8 101 17 97L9 87L32 88C62 72 96 62 126 62C150 62 164 76 180 88C202 90 226 88 240 91C258 96 269 105 271 115Q270 127 258 129H16Q8 127 6 120Z"],
      ["glass", "M66 85C82 73 100 68 117 68L118 86Z"], ["glass", "M122 68C141 69 153 78 164 88L122 86Z"],
      ["line", "M119 68V126M168 90C164 104 166 118 168 128M20 97C40 90 60 88 80 88", 1.3], ["black", "M88 119H184V123H88Z"],
      ["lamp", "M238 91Q252 93 255 104Q243 105 238 91Z"], ["black", "M250 116H274V121H250ZM2 114H20V119H2Z"], ["tail", "M10 102L20 100V107L7 109Z"]] },

  { id: "volvo-240", year: 1985, name: "Volvo 240 wagon", short: "Volvo 240", line: "Drawn with a ruler, by someone who disapproves of curves.", paint: "#b9b08f", len: 316, wheels: [76, 250, 21], rim: "steel",
    is: is(4, 0, 3, 3, 0, 2, 1, 3), art: [
      ["body", "M6 122V92L13 86L23 58Q25 53 32 53H172Q179 53 184 58L216 86L298 89Q306 90 306 97V122Q306 129 298 129H14Q6 129 6 122Z"],
      ["glass", "M23 83L31 60H84V83Z"], ["glass", "M89 60H132V84H89Z"], ["glass", "M137 60H171L198 85L137 84Z"],
      ["line", "M87 86V126M134 86V126M206 88V126M8 99H304", 1.4], ["black", "M34 51H168", 2.5],
      ["black", "M-3 105H22V117H-3ZM292 105H318V117H292Z"], ["lamp", "M294 92H306V103H294Z"], ["tail", "M6 88L13 86V104H6Z"]] },
  { id: "countach", year: 1985, name: "Lamborghini Countach", short: "Countach", line: "To reverse, people open the door and sit on the sill. This is considered fine.", paint: "#e4b71e", len: 273, wheels: [52, 214, 22], rim: "gold",
    is: is(2, 4, 2.5, 1, 5, 2, 0, 5), art: [
      ["black", "M18 76H26L34 92H24Z"], ["black", "M-4 69H46L40 77H-2Z"],
      ["body", "M6 124L3 98L18 89L82 82L112 78H138L208 99L268 117L270 124L258 130H14Z"],
      ["glass", "M94 92L113 82H136L174 95L152 97Z"], ["black", "M50 89L82 84L78 95L56 97Z"], ["black", "M88 104L130 100L120 113H84Z"],
      ["line", "M150 98L160 128M86 100L90 128M208 99L196 104", 1.3], ["black", "M88 126H196V131H88Z"],
      ["lamp", "M244 109L262 115V119L244 115Z"], ["tail", "M4 100L12 99V109H4Z"]] },
  { id: "gti", year: 1983, name: "Volkswagen Rabbit GTI", short: "Rabbit GTI", line: "A box of groceries with a red stripe and something to prove.", paint: "#d9dcdc", two: "#c0281e", len: 260, wheels: [50, 207, 20], rim: "alloy",
    is: is(3, 1, 2.5, 0, 4, 1, 0, 2), art: [
      ["body", "M6 122L8 92Q12 84 20 80L36 59Q39 56 46 56H136Q143 56 149 62L173 86L246 90Q254 91 254 97L256 122Q256 129 248 129H12Q6 129 6 122Z"],
      ["glass", "M28 82L43 62H84V83Z"], ["glass", "M89 62H134L160 85L89 84Z"],
      ["line", "M86 85V126M168 88V126", 1.4], ["black", "M8 107H254V111H8Z"], ["black", "M-4 108H14V119H-4ZM244 108H264V119H244Z"],
      ["two", "M246 92H255V94H246ZM246 104H256V106H246Z"], ["lamp", "M247 94H255V104H247Z"], ["tail", "M7 91L14 89V103H7Z"]] },

  { id: "miata", year: 1990, name: "Mazda MX-5 Miata", short: "Miata", line: "Headlights that pop up to say hello. That is the whole personality, and it is enough.", paint: "#cf2f2a", len: 262, wheels: [57, 207, 20], rim: "alloy",
    is: is(0, 1, 2.5, 0, 5, 0, 0, 3), art: [
      ["glass", "M150 91L133 70L138 70L162 91Z"], ["black", "M160 92L136 69", 3], ["black", "M94 94V80Q95 73 101 73Q108 74 110 81L115 94Z"], ["black", "M56 95Q64 84 92 89V95Z"], ["black", "M136 92L128 82", 2.4],
      ["body", "M6 118C4 105 14 97 34 95L92 92L160 91C202 88 238 95 252 107Q260 115 256 122Q252 129 240 129H18Q8 127 6 118Z"],
      ["line", "M98 94C96 108 98 118 102 127M156 93C152 106 154 118 156 127M14 108Q130 100 248 110", 1.3], ["body", "M214 93L217 83H230L236 97Z"], ["line", "M214 93L217 83H230L236 97", 1.3], ["lamp", "M228 84H232L237 96H231Z"],
      ["tail", "M8 104Q14 99 22 99V107L6 111Z"], ["black", "M244 117Q254 116 256 121L246 124Z"]] },
  { id: "ls400", year: 1990, name: "Lexus LS 400", short: "LS 400", line: "They advertised it by balancing champagne glasses on the hood. Nothing spilled.", paint: "#8f979d", two: "#747b80", len: 330, wheels: [76, 263, 22], rim: "alloy",
    is: is(2, 0, 2, 3, 1, 5, 0, 1), art: [
      ["body", "M4 120L8 93Q10 87 20 86L72 85C90 65 102 57 126 56H170C194 57 208 71 228 86L302 90Q322 93 325 105L327 120Q326 129 316 129H14Q4 129 4 120Z"],
      ["glass", "M88 83C100 68 112 62 128 62H147V84Z"], ["glass", "M152 62H169C188 63 199 73 213 85L152 84Z"],
      ["two", "M5 109H326L327 120Q326 129 316 129H14Q4 129 4 120Z"], ["line", "M149 86V126M220 88V126M94 86C90 98 94 110 102 118M8 98H318", 1.3], ["chrome", "M5 109H326", 1.6],
      ["lamp", "M306 93Q320 95 323 103H306Z"], ["tail", "M7 93H20V103H5Z"]] },
  { id: "ram", year: 1994, name: "Dodge Ram", short: "Dodge Ram", line: "Someone finally asked what a pickup would look like if it were a semi.", paint: "#7d1a1f", len: 376, wheels: [82, 313, 27], rim: "alloy",
    is: is(3, 3, 2, 4, 1, 1, 5, 2), art: [
      ["body", "M4 116V66H150L153 34Q154 26 162 26H224Q233 26 239 33L260 64L338 62Q350 62 353 71L364 79V118H4Z"],
      ["glass", "M161 62L164 33H221Q229 33 233 39L248 64Z"], ["line", "M152 68V116M252 66V116M6 74H150M160 74H174", 1.5], ["line", "M262 84Q300 70 360 80", 2],
      ["black", "M4 114H366V120H4Z"], ["chrome", "M352 106H376V121H350ZM-3 108H12V119H-3Z"], ["chrome", "M352 74L363 80V103H354Z"], ["lamp", "M344 82H357V93H344Z"], ["tail", "M4 72H10V92H4Z"]] },

  { id: "aztek", year: 2001, name: "Pontiac Aztek", short: "Aztek", line: "You could order it with a tent. The tent was the good-looking part.", paint: "#c9b02c", two: "#6d6f70", len: 305, wheels: [60, 243, 24], rim: "alloy",
    is: is(2, 4, 1, 2, 1, 1, 2, 5), art: [
      ["body", "M6 116L8 84L17 69L42 46C62 39 92 37 122 37L152 38C172 42 188 57 208 75L264 83Q290 89 296 103L300 118Q298 129 286 129H14Z"],
      ["glass", "M29 71L49 50Q70 44 92 43V73Z"], ["glass", "M97 43H139V74H97Z"], ["glass", "M144 43C163 47 177 60 192 75L144 74Z"],
      ["two", "M7 105H96L150 101H297L300 118Q298 129 286 129H14L6 116Z"], ["line", "M94 75V126M142 75V126M204 78V126", 1.3], ["black", "M52 42Q90 34 148 35", 2.4],
      ["lamp", "M266 86L286 92V96L266 91Z"], ["lamp", "M282 103H296V112H284Z"], ["tail", "M9 76L22 72L20 80L9 84Z"]] },
  { id: "h2", year: 2003, name: "Hummer H2", short: "Hummer H2", line: "For people who wanted the building to come too.", paint: "#e0a81c", len: 318, wheels: [60, 262, 31], rim: "alloy",
    is: is(4, 4, 1.2, 4, 0, 2, 5, 4), art: [
      ["black", "M-10 46H8V92H-10Z"], ["body", "M6 112V60L13 24Q14 17 22 17H178Q184 17 187 23L206 60L298 64Q307 65 307 73V112Z"],
      ["glass", "M19 51L24 29H70V51Z"], ["glass", "M76 29H123V51H76Z"], ["glass", "M129 29H175L188 51H129Z"],
      ["line", "M73 20V112M126 20V112M198 62V112M8 84H306", 1.6], ["black", "M6 108H307V115H6Z"], ["black", "M30 14H170", 3], ["lamp", "M140 11H146V16H140ZM150 11H156V16H150ZM160 11H166V16H160Z"],
      ["chrome", "M300 70H309V94H300Z"], ["lamp", "M292 74H302V86H292Z"], ["black", "M288 98H322V112H288Z"], ["tail", "M6 64H12V82H6Z"]] },
  { id: "prius", year: 2004, name: "Toyota Prius", short: "Prius", line: "Shaped by a wind tunnel, and the wind got the final say.", paint: "#9fb9c2", len: 294, wheels: [54, 232, 20], rim: "alloy",
    is: is(0, 1, 0.4, 1, 0, 1, 0, 4), art: [
      ["body", "M6 118L4 92L13 72Q40 59 82 53C112 49 142 49 167 59C193 69 220 83 252 91C277 97 290 107 290 118Q288 129 276 129H16Q6 128 6 118Z"],
      ["glass", "M35 76C60 62 90 57 109 56L111 81L44 80Z"], ["glass", "M116 56C146 55 171 67 200 84L116 81Z"],
      ["line", "M113 82V126M198 86C194 100 196 116 198 127M10 96Q140 88 262 98M62 82C58 94 62 106 68 114", 1.3],
      ["lamp", "M254 93Q276 98 282 108L264 105Z"], ["tail", "M7 78L17 74V96L5 96Z"]] },

  { id: "model-s", year: 2012, name: "Tesla Model S", short: "Model S", line: "No engine, no noise, no comment. The door handles hide when you look at them.", paint: "#5b1a24", len: 328, wheels: [70, 265, 25], rim: "dark",
    is: is(0, 1, 0, 3, 4, 3, 0, 3), art: [
      ["body", "M4 112C4 99 10 93 22 89C60 74 96 56 142 55C180 55 204 70 232 87C264 88 298 92 314 105Q326 113 322 122Q318 129 304 129H18Q6 127 4 112Z"],
      ["glass", "M60 84C90 67 112 62 137 61L140 84Z"], ["glass", "M145 61C174 61 194 72 216 87L145 84Z"],
      ["line", "M142 86V126M226 89C220 104 222 118 224 127M80 86C78 98 84 108 92 116M14 101Q160 88 300 102", 1.3], ["chrome", "M58 85C90 65 114 60 140 60C176 60 198 72 220 88", 1.4],
      ["lamp", "M290 95Q308 98 314 108L296 104Z"], ["tail", "M12 94L32 88L30 98L6 104Z"]] },
  { id: "challenger", year: 2015, name: "Dodge Challenger", short: "Challenger", line: "It is 1970 in there, with Bluetooth.", paint: "#e0641c", two: "#17181b", len: 331, wheels: [70, 265, 26], rim: "dark",
    is: is(2, 4, 3, 3, 5, 1, 0, 2), art: [
      ["body", "M4 120L6 91Q8 84 18 83L60 83C84 62 102 54 132 53H166C186 54 200 68 218 83L306 87Q323 88 323 97L325 120Q323 130 312 130H14Q5 129 4 120Z"],
      ["glass", "M94 82C106 65 118 60 134 59H162C177 60 190 72 201 84Z"],
      ["two", "M14 94L90 90L150 96L312 96L312 100L150 101L90 96L14 99Z"], ["line", "M110 86V126M212 86C206 102 208 118 210 128", 1.4],
      ["black", "M8 82H52V85H8Z"], ["black", "M316 91H325V104H316Z"], ["lamp", "M312 93H321V102H312Z"], ["tail", "M5 92H11V104H5Z"], ["black", "M308 120H330V125H308Z"]] },
  { id: "soul", year: 2010, name: "Kia Soul", short: "Soul", line: "A toaster sold to us by dancing hamsters. It worked.", paint: "#8fb339", len: 271, wheels: [48, 215, 24], rim: "alloy",
    is: is(3, 3, 1, 0, 1, 1, 1, 4), art: [
      ["body", "M6 118L8 76L21 50Q24 44 34 44L142 43Q155 44 163 53L190 81L242 87Q260 91 262 105L264 120Q262 129 250 129H14Q6 128 6 118Z"],
      ["glass", "M23 74L35 53H78V76Z"], ["glass", "M83 53H122V78L83 76Z"], ["glass", "M127 53H144Q152 55 157 60L175 81L127 78Z"],
      ["line", "M80 78V126M124 80V126M186 84V126", 1.3], ["black", "M88 124H176V130H88Z"],
      ["lamp", "M236 90Q254 93 258 104L240 103Z"], ["tail", "M12 54L20 51L17 84H9Z"]] },

  { id: "ioniq5", year: 2022, name: "Hyundai IONIQ 5", short: "IONIQ 5", line: "An 1980s arcade game's idea of a car, finally in production.", paint: "#b7c0c4", two: "#4b5257", len: 306, wheels: [52, 250, 27], rim: "alloy",
    is: is(3, 3, 1, 2, 2, 2, 0, 5), art: [
      ["body", "M6 112L10 84L25 65L44 49Q48 45 57 45L152 44Q168 45 178 54L217 82L276 89Q294 93 296 103L298 118L286 129H16Z"],
      ["glass", "M39 67L54 51H98V77L42 76Z"], ["glass", "M103 51H150Q162 52 170 58L199 83L103 78Z"],
      ["line", "M82 122L196 90M100 78V126M150 80V126M210 86V124", 1.5], ["two", "M84 122H218V129H84ZM6 112H24L20 129H16Z"],
      ["lamp", "M276 92H282V98H276ZM285 92H291V98H285Z"], ["tail", "M10 80H16V86H10ZM10 89H16V95H10Z"]] },
  { id: "cybertruck", year: 2024, name: "Tesla Cybertruck", short: "Cybertruck", line: "The first drawing, shipped.", paint: "#a9b0b3", len: 375, wheels: [74, 311, 29], rim: "dark",
    is: is(4, 4, 0, 4, 3, 2, 4, 5), art: [
      ["body", "M4 110L6 74L196 31L354 86L370 92L368 112L352 123H16Z"],
      ["glass", "M112 66L196 39L296 75L288 78L112 76Z"], ["line", "M6 76L112 80L292 82L368 94M200 41L196 120M130 80V120M286 82L270 120", 1.5],
      ["black", "M36 118L44 88L56 82H92L106 92L114 120H270L278 92L292 82H328L342 92L350 121L340 126H24Z"], ["lamp", "M350 86L371 92V95L350 89Z"], ["tail", "M5 78H10V86H5Z"]] },
  { id: "telluride", year: 2020, name: "Kia Telluride", short: "Telluride", line: "Carries the whole soccer team and never brings it up.", paint: "#37483c", len: 330, wheels: [73, 265, 26], rim: "alloy",
    is: is(3, 1, 0.8, 4, 1, 3, 3, 1), art: [
      ["body", "M6 116L8 78L18 42Q20 35 31 34L167 33Q183 34 193 44L223 74L302 79Q316 80 318 89L320 116Q319 129 308 129H14Q6 128 6 116Z"],
      ["glass", "M23 71L32 44H84V72Z"], ["glass", "M89 44H146V73H89Z"], ["glass", "M151 44H168Q179 45 187 53L205 74L151 73Z"],
      ["line", "M86 74V126M148 74V126M214 78V126M10 84L312 88", 1.4], ["black", "M38 31L164 30", 2.6], ["black", "M100 124H238V130H100Z"],
      ["chrome", "M22 73L32 42H168Q180 43 189 52L208 75", 1.3], ["chrome", "M312 88H321V103H312Z"], ["lamp", "M300 83H311V98H300Z"], ["tail", "M8 76L15 74V98H7Z"]] },
];

/** In order of year. Reactions travel in links by position, so only ever add cars by starting a new deck. */
export const DECK: DeckCar[] = [...DRAWN].sort((a, b) => a.year - b.year);
export const deckById = new Map(DECK.map((c) => [c.id, c]));
export const decadeOf = (c: DeckCar) => Math.floor(c.year / 10) * 10;
export const DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
