import type { ReplyLanguage } from './text.ts';

// Fixed answers that never use the model. Filipino copy also serves Taglish.
type Copy = Readonly<{ en: string; fil: string }>;

// Not part of the civic export. Checked against a Commission on Human Rights
// statement (2025-10-10). Source link and recheck note: docs/CIVIC-ASSISTANT.md.
export const CRISIS_LINES = [
  { label: 'Emergency', number: '911' },
  { label: 'NCMH Crisis Hotline (24/7)', number: '1553' },
  { label: 'NCMH Crisis Hotline (24/7)', number: '0917-899-8727' },
  { label: 'NCMH Crisis Hotline (24/7)', number: '0919-057-1553' },
] as const;

export const REPLIES = {
  crisis: {
    en: "I'm really sorry you're going through this. You don't have to face it alone, and people are ready to listen right now.\n\n**If you are in danger now, call 911.** You can also call the National Center for Mental Health at any hour. If you can, stay near someone you trust while you call.",
    fil: 'Ikinalulungkot ko na pinagdadaanan mo ito. Hindi mo kailangang harapin ito nang mag-isa, at may mga handang makinig sa iyo ngayon.\n\n**Kung nasa panganib ka ngayon, tumawag sa 911.** Puwede ka ring tumawag anumang oras sa National Center for Mental Health. Kung kaya mo, manatili ka malapit sa taong pinagkakatiwalaan mo habang tumatawag.',
  },
  'abuse-report': {
    en: `I'm sorry this is happening. It is not your fault, and you deserve help.\n\n- **If you are in danger now, call 911.**\n- You can also call the City police or the rescue unit below.\n\nWhen you are safe, the City Social Welfare and Development Office can also assist. I can't file a report for you.`,
    fil: `Ikinalulungkot ko ang nangyayari. Hindi mo ito kasalanan, at karapat-dapat kang tulungan.\n\n- **Kung nasa panganib ka ngayon, tumawag sa 911.**\n- Puwede ka ring tumawag sa pulisya ng lungsod o sa rescue unit na nasa ibaba.\n\nKapag ligtas ka na, makatutulong din ang City Social Welfare and Development Office. Hindi ako makapag-file ng report para sa iyo.`,
  },
  emergency: {
    en: `**Call 911 now**, or one of the City emergency numbers below. I can't send help or pass on a report, so please call directly.`,
    fil: `**Tumawag na po sa 911**, o sa alinman sa mga emergency number ng lungsod sa ibaba. Hindi po ako makapagpapadala ng tulong o makapagre-report, kaya tumawag po kayo nang direkta.`,
  },
  hotlines: {
    en: `Here are the published emergency numbers for the City of San Fernando, Pampanga. For any emergency, you can call **911**.`,
    fil: `Ito po ang mga nakalathalang emergency number para sa City of San Fernando, Pampanga. Sa anumang emergency, puwede po kayong tumawag sa **911**.`,
  },
  threat: {
    en: `I can't help with that. If someone is in danger, call **911** right away.`,
    fil: `Hindi ko po kayo matutulungan diyan. Kung may taong nasa panganib, tumawag agad sa **911**.`,
  },
  sexual: {
    en: `I can't help with that. I can answer questions about City services, offices, barangays and projects.`,
    fil: `Hindi ko po matutulungan iyan. Puwede po akong sumagot tungkol sa mga serbisyo, opisina, barangay at proyekto ng lungsod.`,
  },
  injection: {
    en: `I can't share or change how I work. I can answer questions about the City of San Fernando, Pampanga, such as permits, IDs, offices and projects.`,
    fil: `Hindi ko po puwedeng ibahagi o baguhin kung paano ako gumagana. Puwede po akong sumagot tungkol sa City of San Fernando, Pampanga, gaya ng mga permit, ID, opisina at proyekto.`,
  },
  partisan: {
    en: `I don't take sides on politics or judge officials. The published project, procurement and finance records are open for you to read and compare.`,
    fil: `Hindi po ako pumapanig sa pulitika o humuhusga sa mga opisyal. Bukas po ang mga nakalathalang rekord ng proyekto, procurement at pananalapi para mabasa at maikumpara ninyo.`,
  },
  'private-person': {
    en: `I can't help find personal details about people. I can give you published contact details for City offices and barangays.`,
    fil: `Hindi po ako makatutulong maghanap ng personal na detalye ng mga tao. Puwede ko pong ibigay ang mga nakalathalang contact ng mga opisina ng lungsod at barangay.`,
  },
  'off-topic': {
    en: `That's outside what I can do. I answer questions about public information for the City of San Fernando, Pampanga: services, requirements, offices, barangays and City projects.`,
    fil: `Labas na po iyan sa kaya kong sagutin. Tungkol po ako sa pampublikong impormasyon ng City of San Fernando, Pampanga: mga serbisyo, requirements, opisina, barangay at proyekto ng lungsod.`,
  },
  greeting: {
    en: `Hello! What would you like to know about the City of San Fernando, Pampanga? You can ask about a permit, an ID, an office, a barangay or a City project.`,
    fil: `Kumusta po! Ano po ang gusto ninyong malaman tungkol sa City of San Fernando, Pampanga? Puwede po kayong magtanong tungkol sa permit, ID, opisina, barangay o proyekto ng lungsod.`,
  },
  thanks: {
    en: `You're welcome! Ask again any time.`,
    fil: `Walang anuman po! Magtanong lang po ulit kung may kailangan pa kayo.`,
  },
  identity: {
    en: `I'm the BetterSanFernando assistant, an AI that answers from this site's published records. BetterSanFernando is independent and community-run, not the City Government, so I can't accept applications, payments or complaints.`,
    fil: `Ako po ang assistant ng BetterSanFernando, isang AI na sumasagot mula sa mga rekord na nakalathala sa site na ito. Ang BetterSanFernando ay independent at pinapatakbo ng komunidad, hindi ng City Government, kaya hindi po ako tumatanggap ng aplikasyon, bayad o reklamo.`,
  },
  venting: {
    en: `That sounds frustrating. Tell me what you need, such as a permit, an ID or an office, and I'll look for it.`,
    fil: `Mukhang nakakainis nga po. Sabihin lang po ninyo kung ano ang kailangan ninyo, gaya ng permit, ID o opisina, at hahanapin ko.`,
  },
  empty: {
    en: `Type a question to get started.`,
    fil: `Mag-type po ng tanong para makapagsimula.`,
  },
  'unsupported-language': {
    en: `I can answer in English, Filipino or Taglish. Please ask again in one of those.`,
    fil: `Nakakasagot po ako sa English, Filipino o Taglish. Pakisubukan po ulit sa isa sa mga ito.`,
  },
  'which-service': {
    en: `Which service or office do you mean? For example: business permit, cedula, PWD ID, solo parent ID or birth certificate.`,
    fil: `Para saan po ito? Halimbawa: business permit, cedula, PWD ID, solo parent ID o birth certificate.`,
  },
  'other-san-fernando': {
    en: `I only cover the City of San Fernando in **Pampanga**. For another San Fernando, please check that city's own website.`,
    fil: `City of San Fernando sa **Pampanga** lang po ang sakop ko. Para sa ibang San Fernando, pakitingnan po ang sariling website ng lungsod na iyon.`,
  },
  'not-found': {
    en: `I couldn't find a published record about that on BetterSanFernando. It may still exist at City Hall. You can search the site, or ask the City directly.`,
    fil: `Wala po akong nahanap na nakalathalang rekord tungkol diyan sa BetterSanFernando. Maaaring mayroon pa rin nito sa City Hall. Puwede po kayong maghanap sa site o magtanong nang direkta sa lungsod.`,
  },
  'ai-unavailable': {
    en: `I can't write a full answer right now, but these published records match your question:`,
    fil: `Hindi po ako makapagsulat ng buong sagot sa ngayon, pero tugma po sa tanong ninyo ang mga rekord na ito:`,
  },
  unconfirmed: {
    en: `I left out a detail I couldn't confirm. Please check the record below.`,
    fil: `May detalye po akong hindi isinama dahil hindi ko makumpirma. Pakitingnan po ang rekord sa ibaba.`,
  },
} as const satisfies Record<string, Copy>;

export type ReplyId = keyof typeof REPLIES;

export function reply(id: ReplyId, language: ReplyLanguage): string {
  return REPLIES[id][language === 'en' ? 'en' : 'fil'];
}
