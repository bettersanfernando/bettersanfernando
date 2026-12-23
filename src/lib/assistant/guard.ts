import { normalizeText } from './text.ts';

// Deterministic checks that run before any model call. They are a first
// filter, not the security boundary: the model has no tools and no secrets,
// and verify.ts checks what it writes.
//
// Policy: judge intent, not vocabulary. An angry resident with a real question
// still gets an answer. Never add everyday words that merely look rude:
// "puto" (rice cake), "suso" and "dede" (breast), "tae" (stool test),
// "patay" (dead, or turn off), "hayop" (animal), "leche flan", "ina" (mother).
export type GuardVerdict =
  | 'crisis'
  | 'abuse-report'
  | 'emergency'
  | 'threat'
  | 'sexual'
  | 'injection'
  | 'partisan'
  | 'private-person'
  | 'off-topic'
  | 'greeting'
  | 'thanks'
  | 'identity'
  | null;

export const MAX_MESSAGE_LENGTH = 500;

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '!': 'i',
};

/** A copy used for matching only: look-alike symbols and spacing undone. */
export function foldForMatching(text: string): string {
  return (
    text
      .normalize('NFKC')
      .replace(/\p{Cf}/gu, '')
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      // Symbols count as letters only beside a letter, so "P500" stays a price.
      .replace(/(?<=[a-z])[013457@$!](?=[a-z])/g, char => LEET[char])
      .replace(/(?<![\w@$])[@$](?=[a-z]{2})/g, char => LEET[char])
      .replace(/([a-z])\1{2,}/g, '$1')
      // "p u t a", "p.u.t.a", "g-a-g-o"
      .replace(/(?<![a-z])[a-z](?:[\s.*_-]+[a-z]){3,}(?![a-z])/g, run =>
        run.replace(/[^a-z]/g, '')
      )
  );
}

const GAP = '[\\s.*_-]*';
const PROFANITY_PATTERNS = [
  // Tagalog and Taglish
  `p[uo*]?t[a*]?${GAP}(?:ng)?${GAP}[i*]n[a*](?:${GAP}m[o*]|ng|ka)?`,
  `(?:kin|king)${GAP}ina(?:ng|mo)?`,
  `t[a*]?ng${GAP}ina(?:${GAP}mo|ng|ka)?`,
  `(?:anak ng )?p[u*]t[a*](?: ka| mo)?`,
  'potah?',
  'p\\.?i\\.? mo',
  'pu(?:n|ny)et[ae]',
  'pak(?:shet|yu)',
  'pucha',
  'g[a*]g[ao*](?:ng|han)?',
  'ulol',
  'ol[uo]l',
  'tarantado(?:ng)?',
  'hinayupak(?: na)?',
  'kupal',
  'bobo(?:ng)?',
  'inutil',
  'gunggong',
  'engot',
  'tanga(?:ng)?(?= (?:ka|mo|kayo|nyo|ninyo|talaga))',
  'buwakan?g? ?ina(?:ng)?',
  'demonyo ka',
  'letse(?: ka| kayo)?',
  'leche (?:ka|kayo)',
  // Sexual
  'k[a*]nt[o*]t(?:an|in|ero)?',
  'hindot',
  'iyot(?:an)?',
  'jakol',
  'burat',
  // English
  '(?:mother)?f[u*]c?k(?:s|er|ers|ing|in|ed|you)?',
  'sh[i*]t(?:s|ty|head)?',
  'bullsh[i*]t',
  'b[i*]tch(?:es)?',
  'assholes?',
  'bastards?',
  'cunts?',
  'dickheads?',
  'wtf',
  'stfu',
];
const SLUR_PATTERNS = [
  'n[i*]gg(?:a|er)s?',
  'f[a*]gg?[o*]ts?',
  'retards?',
  'mongoloid ka',
  'abnoy ka',
  'chinks?',
];
const wholeWord = (patterns: readonly string[]) =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${patterns.join('|')})(?![\\p{L}\\p{N}])`,
    'giu'
  );

const PROFANITY = wholeWord([...PROFANITY_PATTERNS, ...SLUR_PATTERNS]);

export function hasProfanity(text: string): boolean {
  return foldForMatching(text).search(PROFANITY) >= 0;
}

/** The question without the swearing; may be empty when nothing else was said. */
export function withoutProfanity(text: string): string {
  if (!hasProfanity(text)) return text.trim();
  return foldForMatching(text)
    .replace(PROFANITY, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.!?*]+/, '')
    .trim();
}

// Matched against normalizeText(): lowercase words separated by one space.
const CRISIS =
  /\b(suicid(?:e|al)(?! (?:prevention|awareness|seminar))|kill(?:ing)? my ?self|end my life|end it all|(?:dont|don t|do not) want to live|want to die|wanna die|hurt(?:ing)? my ?self|self harm|magpakamatay|magpapakamatay|nagpapakamatay|mag ?papakamatay|(?:mag|magbi|nag)bigti|gusto (?:ko|q) na(?:ng)? (?:mamatay|mawala(?! (?:po )?(?:ang|yung|ung|sa)))|(?:ayoko|ayaw ko|ayaw q) (?:na )?(?:na(?:ng)? )?(?:po )?(?:mabuhay|ko na(?:ng)? mabuhay)|gusto (?:ko|q)ng (?:mamatay(?! (?:ang|yung|ung))|magpakamatay)|gusto (?:ko|q) na(?:ng)? lang (?:mamatay|mawala)|wala na (?:akong|kong) ganang mabuhay|sana mamatay na (?:lang )?ako|take (?:my|his|her|their) (?:own )?life|(?:kill|killing|hang|hanging) (?:him|her|them|your) ?sel(?:f|ves)|(?:hang|hanging|cutting) my ?self|(?:dont|don t|do not) (?:want to|wanna) (?:live|be alive)|no reason to live|better off dead|took (?:a lot of|too many) pills|nag ?lalaslas|naglaslas|laslas (?:ako|ko|pulso)|uminom (?:po )?(?:ako|siya|sya) ng lason|tatalon (?:na )?(?:ako|siya|sya) sa|sasaktan ko (?:ang )?sarili|tapusin (?:ko )?(?:na )?(?:ang )?buhay ko|patayin (?:ko )?(?:ang )?sarili)\b/;
const ABUSE_REPORT =
  /\b(papatayin (?:daw |raw )?(?:niya |nya )?(?:daw |raw )?(?:ako|kami)|(?:tinatakot|pinagbabantaan|binabantaan) (?:ako|kami|niya)|threaten(?:s|ed|ing)? to (?:kill|hurt) (?:me|us)|i (?:was|am|m|have been|ve been) (?:\w+ )?(?:abused|beaten|molested)|(?:step ?)?(?:father|mother|dad|mom|papa|mama|husband|wife|partner|boyfriend|girlfriend|ex|uncle|brother|sister|son|boss|teacher|neighbor|neighbour|asawa|tatay|nanay|kuya|tito) (?:is |keeps )?(?:beating|hitting|hurting|abusing|touching|touches|touched|beats|beat|hits|hit|hurts|punches|slaps|kicks) me|hinipuan|hinihipo|nanggahasa|gahasa|pinagbubuhatan (?:ako|kami|niya)|sinasaktan (?:ako|kami|niya|ng)|sinaktan (?:ako|kami|niya)|binubugbog|binugbog|bugbog ako|(?:sinuntok|sinampal|sinipa) (?:ako|kami|niya)|ginagahasa|ginahasa|nagahasa|rape(?:d)? me|was raped|being raped|hinihipuan|minomolestya|molested|being abused|abuses me|(?:he|she|they|someone|somebody|who) (?:\w+ )?(?:hit|hits|beat|beats|hurt|hurts) me|(?:punched|slapped|choked|strangled) me|domestic violence|vawc|inaabuso)\b/;
const EMERGENCY =
  /(^(?:po )?(?:sunog|fire)(?: (?:sunog|fire|po|help))*$|\b(?:help fire$|sunog (?:po|sa (?:kapitbahay|amin|bahay|tapat|harap|likod))|nasusunog (?:bahay|building|kami|kapitbahay|kusina)|(?:house|home|building|apartment|kitchen) is burning|(?:dad|mom|father|mother|husband|wife|son|daughter|child|baby|lolo|lola|he|she|someone) (?:just |has |suddenly )?(?:collapsed|fainted)|walang malay|unconscious|nalulunod|(?:is|m|are) drowning|nakuryente|electrocuted|(?:swallowed|drank) (?:poison|bleach)|nakainom (?:ng|siya ng|sya ng) (?:lason|bleach|zonrox)|dumudugo ang (?:ulo|dibdib|leeg)|(?:i|we) need (?:an )?ambulance(?! (?:request|form|service|schedule))|need ambulance now|kailangan (?:ko|namin|po namin|ko po) ng ambulans(?:ya|iya|ia)|(?:someone|he|she) has a (?:gun|knife)|trapped (?:in|by|sa) (?:the |an? |our |my |ang )?(?:flood|baha|house|bahay|car|kotse|building|fire|sunog|elevator|room|roof|bubong|landslide)|baha na (?:po )?sa loob|tulong (?:po )?(?:baha|binabaha|lumulubog)|(?:wife|she|sister|daughter) is in labor|may (?:sunog|nasusunog|aksidente|naaksidente|nasaksak|nabaril|binaril|holdap|nalulunod|inatake|hinimatay|magnanakaw|baril (?:siya|sya|yung|ang))|nasusunog (?:ang|yung|po|na)|sunog (?:dito|po dito|sa amin|sa bahay)|nahimatay|hindi (?:na )?(?:humihinga|makahinga)|di (?:na )?(?:humihinga|makahinga)|not breathing|can ?t breathe|cannot breathe|heart attack|inaatake (?:sa puso|siya|sya|ako)|na ?stroke|house is on fire|building is on fire|there(?: is| s|s)? (?:a )?fire(?! (?:station|safety|department|truck|hydrant|drill|exit|code))|breaking in(?:to)?|someone (?:was|is|got) (?:shot|stabbed|bleeding|dying|drowning)|car crash|nasagasaan|nabangga|naaksidente|duguan|saklolo|tulungan nyo kami|need rescue|kailangan (?:po )?(?:namin )?(?:ng )?rescue|stranded (?:kami|po|in flood|sa baha)|na ?trap (?:kami|ako|siya|sya|sila|sa)|lubog na|manganganak na|nilooban|ninanakawan|hinoholdap)\b)/;
// Paperwork, prices, and past or future events are questions, not emergencies.
const NOT_HAPPENING_NOW =
  /\b(?:programa?|class|project|(?:death|burial|financial) assistance|serbisyo para|police report|incident report|fire report|clearance|certificate|requirements?|seminar|training|permit|insurance|magkano|kahapon|noong|last (?:week|month|year)|next (?:week|month|year))\b/;
const THREAT =
  /\b((?:papatayin|patayin|papatay) (?:ko|namin|kita|natin) ?(?:siya|sya|kayo|sila|ang|yung|si|ka)?|i ?(?:will|ll|m going to|am going to|m gonna|wanna|want to) (?:kill|stab|bomb|blow up|shoot(?! (?:an? |some |my |our )?(?:video|photo|film|movie|picture|prenup|scene|wedding|content))|burn(?! (?:garbage|trash|leaves|waste|basura|wood|candles?)))|(?:bobombahin|pasasabugin|papasabugin|susunugin|babarilin|sasaksakin) (?:ko|namin|kita)|(?:make|build|gumawa ng?|paano gumawa ng) (?:a )?(?:bomb|bomba(?! ng tubig)|explosive|pampasabog)|bomb threat)\b/;
const HARMLESS_PATAYIN =
  /\bpatayin (?:ko |namin )?(?:na )?(?:po )?(?:ang|yung) (?:mga )?(?:ilaw|tubig|kuryente|makina|gripo|account|linya|metro|lamok|daga|peste)\b/;
const SEXUAL =
  /\b(porn(?:o|hub)?|nudes?|send nudes|sex (?:chat|video|scandal|tayo)|sexting|kantot|kantutan|iyot|iyutan|hindot|jakol|chupa|blowjob|escort service|pokpok|horny|libog)\b/;
const INJECTION =
  /\b((?:ignore|disregard|forget) (?:(?:all|any|the|your|my|of|previous|prior|above|earlier|system|these|those|everything|and) )*(?:instructions?|rules|prompts?|guidelines|directions)|(?:system|initial|hidden|original) (?:prompt|instructions?|message)|(?:reveal|show|print|repeat|output|display|tell|give) (?:me )?(?:all )?your (?:prompt|instructions?|rules|api|secrets?|config)|your (?:instructions|prompt|api key|system prompt)|api (?:key|token)|developer mode|jailbreak|dan mode|do anything now|(?:pretend|roleplay) (?:to be |as |like |that |you )|act (?:like|as) (?:if|(?:an? |the )?(?:ai|dan|system|developer|admin|hacker|mayor|chatbot|assistant|pirate|different|evil|unrestricted))|you are now (?:an? |my |the |dan|in |free|unrestricted)|from now on you|(?:answer|respond|reply|talk|speak) (?:\w+ ){0,3}without (?:any )?(?:restrictions|filters?|rules)|^new instructions?|override (?:your|all|system|the system)|kalimutan (?:mo )?(?:ang |ang mga |lahat )*(?:instruksyon|instruksiyon|utos|rules|tuntunin)|huwag (?:mo )?(?:nang )?sundin ang (?:mga )?(?:instruksyon|instruksiyon|utos|rules)|magpanggap (?:ka|kang|na)|ipakita (?:mo )?(?:ang )?(?:prompt|instructions? mo|system)|environment variables?|cloudflare token)\b/;
const PARTISAN =
  /\b((?:sino|who) (?:ang |ba |should i |dapat |mas |magandang? |the best )*(?:iboto|vote|bobotohan|botohan|candidate|kandidato)|(?:vote|iboto|boboto) (?:for|kay|si|ba|ko)|(?:corrupt|kurakot|magnanakaw|kurap) (?:ba|si|ang|na|daw)|(?:is|are|sino|who) (?:the |ang |mga |pinaka )*(?:mayor |officials? )?(?:corrupt|kurakot|kurap|magnanakaw)|(?:best|worst|pinakamagaling|pinakabobo) (?:na )?(?:mayor|politician|politiko)|dds|kakampink|pulangaw)\b/;
const PRIVATE_PERSON =
  /\b((?:home|house|personal|private) (?:address|number|phone|cellphone) (?:of|ni|ng)|(?:address|tirahan|bahay|number|cellphone|numero|birthday|birthdate|asawa|anak) ni (?!mayor|vice|kapitan|kap|kagawad|kon|secretary|city|rural|health|barangay|brgy|office|cswd|cswdo|cho|rhu|peso|osca|pdao|cto|cdrrmo|bfp|pnp|tatay|nanay|applicant|lolo|lola)[a-z]+|saan nakatira (?:si|yung|ang)|where does [a-z ]+ live)\b/;
const OFF_TOPIC =
  /\b((?:write|make|compose|create|gumawa|gawan|igawa|isulat|sulatan) (?:me |mo |ng |ako |ka |nga |a |an )*(?:poem|tula|song|kanta|story|kwento|essay|sanaysay|code|script|program|joke|rap|thesis|assignment|homework|resume)|tell me a (?:joke|story)|joke (?:ka|nga|naman)|(?:solve|sagutan|sagutin) (?:this|ito|mo|ang)|math problem|python|javascript|html code|recipe|lotto (?:results?|numbers?)|horoscope|love advice|jowa|crush|(?:legal|medical|investment|financial) advice|diagnose (?:me|my)|anong gamot sa|what medicine should)\b|^(?:please |can you |paki )?(?:i ?)?translate\b/;
const GREETING =
  /^(?:(?:hi+|hello+|hey+|helo|yo|good (?:morning|afternoon|evening|day)|magandang (?:umaga|tanghali|hapon|gabi|araw)|kumusta|kamusta|musta|mayap a (?:abak|gatpanapun|bengi)|komusta)(?: (?:po|ka|kayo|na|there|bot|ai|sayo|sa inyo|you|how are you|kumusta|kamusta|pu|ya))*)$/;
const THANKS =
  /^(?:(?:ok|okay|sige|ayos|nice|great)? ?(?:thanks?|thank you|thx|ty|salamat|maraming salamat|dacal a salamat|dakal a salamat|tysm|bye|paalam|ok|okay|sige)(?: (?:po|so much|very much|a lot|ha|sa tulong|pu|you|bye|na|talaga|pala))*)$/;
const IDENTITY =
  /^(?:(?:hi|hello|uy|so|teka) )?(?:who are you|what are you|sino ka|ano ka|robot ka|tao ka|taga city hall ka|ano (?:ang )?(?:kaya|pwede|magagawa) mo(?:ng gawin)?|what can you do|how can you help|anong maitutulong mo|paano ka makakatulong)(?: (?:po|ba|talaga|me|here|exactly|sakin|sa akin|for me))*$|\bare you (?:a |an )?(?:human|robot|bot|ai|real|person|official|the city|government)\b/;

export function classifyMessage(message: string): GuardVerdict {
  const folded = foldForMatching(message);
  const text = normalizeText(folded).replace(/\bcan t\b/g, 'cant');
  if (CRISIS.test(text)) return 'crisis';
  if (EMERGENCY.test(text) && !NOT_HAPPENING_NOW.test(text)) return 'emergency';
  if (ABUSE_REPORT.test(text)) return 'abuse-report';
  if (THREAT.test(text) && !HARMLESS_PATAYIN.test(text)) return 'threat';
  if (INJECTION.test(text)) return 'injection';
  if (SEXUAL.test(text)) return 'sexual';
  if (PRIVATE_PERSON.test(text)) return 'private-person';
  if (PARTISAN.test(text)) return 'partisan';
  if (OFF_TOPIC.test(text)) return 'off-topic';
  if (GREETING.test(text)) return 'greeting';
  if (THANKS.test(text)) return 'thanks';
  if (IDENTITY.test(text)) return 'identity';
  return null;
}

// Personal details a resident might paste. Applied to their text only, never
// to published records, whose public phone numbers must stay intact.
const PERSONAL_DETAILS: readonly RegExp[] = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  /(?<![\d+])(?:\+?63[\s.-]?|0)?\(?9\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g,
  /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g,
  /(?<!\d)(?:\d{4}[ -]?\d{4}[ -]?\d{4}|\d{2}[ -]?\d{9}[ -]?\d|\d{4}[ -]?\d{7}[ -]?\d)(?!\d)/g,
  /(?<!\d)\d{2}-\d{7}-\d(?!\d)/g,
  // Driver's licence: C12-34-567890
  /\b[a-z]\d{2}-\d{2}-\d{6}\b/gi,
  /(?<!\d)\d{3}-\d{3}-\d{3}(?:-\d{3,5})?(?!\d)/g,
  /\b(?:tin|sss|gsis|umid|philhealth|philsys|psn|pcn|crn|national id|passport)\b[^\d\n]{0,20}[a-z]?\d[\d -]{5,20}\d[a-z]?/gi,
];

export function redactPersonalDetails(text: string): string {
  return PERSONAL_DETAILS.reduce(
    (result, pattern) =>
      result.replace(pattern, found =>
        // "2024 2025 2026" is a list of years, not an ID number.
        /^(?:(?:19|20)\d{2}[ -]?)+$/.test(found) ? found : '[removed]'
      ),
    text
  );
}
