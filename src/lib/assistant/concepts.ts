// What residents call things, mapped to the exact published records that
// answer them. This complements searchAliases.ts, which matches keywords for
// the search page; here a phrase pins records, so "san aq magbabayad amilyar"
// cannot drift to an unrelated service that also mentions payments.
//
// `terms`: a term matches when all of its words appear in the question, in any
// order and allowing small typos. `records` are listed most useful first, and
// unknown records fail the assistant smoke test.
export type Concept = Readonly<{
  id: string;
  terms: readonly string[];
  records: readonly string[];
  /** When set, one must also appear word for word. */
  phrases?: readonly string[];
  /** Context the records themselves do not carry. */
  note?: string;
}>;

export const SOLO_NEW =
  'issuance-of-solo-parent-identification-card-for-new-applicants-circumstances-';

const PWD =
  'service:issuance-of-person-with-disability-identification-card-and-purchase-booklets-';

const PWD_TRANSFER_TERMS = [
  'transfer pwd',
  'transferred pwd',
  'moving pwd',
  'moved pwd',
  'lipat pwd',
  'ilipat pwd',
  'lumipat pwd',
  'lilipat pwd',
];
const PWD_TRANSFER_OUT =
  'service:issuance-of-certificate-of-transfer-pwd-id-records';

// A named circumstance needs that application's own proofs, which the shared
// solo parent record leaves out. Its phrases match exactly: one typo away from
// "unmarried" is "married".
const SOLO_CIRCUMSTANCES: readonly Concept[] = (
  [
    [
      'death-of-spouse',
      'widow|widows|widowed|widower|biyuda|byuda|balo|namatay|namatayan|patay|died|passed away|death',
    ],
    [
      'unmarried-father-or-mother',
      'unmarried|unwed|not married|never married|hindi kasal|di kasal|hindi kami kasal|hindi po kami kasal|hindi pa kami kasal',
    ],
    ['pregnant-woman', 'pregnant|pregnancy|buntis|nagbubuntis'],
    ['overseas-filipino-worker-low-semi-skilled', 'ofw|ofws'],
    ['legal-or-de-facto-separation', 'separated|separation|hiwalay'],
    [
      'spouse-abandonment',
      'abandoned|abandonment|iniwan|iniwanan|left me|left us',
    ],
    ['rape-victim', 'rape|raped|ginahasa'],
    [
      'person-deprived-of-liberty',
      'jail|prison|kulong|nakakulong|nakulong|bilanggo|nakabilanggo|detained|deprived of liberty',
    ],
    [
      'legal-guardian-adoptive-or-foster-parent',
      'guardian|guardians|adoptive|adopted|adoption|foster|ampon',
    ],
    [
      'nullity-or-annulment-of-marriage',
      'annulled|annulment|nullity|divorced|divorce',
    ],
    [
      'relative-within-the-fourth-civil-degree',
      'relative|relatives|kamag anak|tita|tito|lola|lolo|aunt|uncle|grandparent|grandmother',
    ],
    [
      'spouse-incapacitated-due-to-physical-or-mental-condition',
      'incapacitated|disabled spouse|spouse disabled|spouse is disabled|disabled husband|husband is disabled|disabled wife|wife is disabled|asawa may sakit|may sakit ang asawa|asawang may sakit',
    ],
  ] as const
).map(([slug, phrases]) => ({
  id: `solo-${slug}`,
  terms: [
    'solo parent',
    'single parent',
    'single mom',
    'single mother',
    'soloparent',
  ],
  phrases: phrases.split('|'),
  records: [`service:${SOLO_NEW}${slug}`],
}));

export const CONCEPTS: readonly Concept[] = [
  {
    id: 'police-clearance',
    terms: ['police clearance'],
    records: ['office:city-government-main'],
    note: "Police clearance comes from the police, not City Hall, and its steps are not published on BetterSanFernando. It is different from a Mayor's Clearance. Say so.",
  },
  {
    id: 'mayors-office',
    terms: ['mayor phone', 'mayor number', 'mayor contact', 'mayor email'],
    records: [
      'office:city-mayors-office',
      'office:office-of-the-city-vice-mayor',
    ],
  },
  {
    id: 'business-renewal',
    terms: [
      'renew business',
      'renewal business',
      'renew mayors permit',
      'renewal permit negosyo',
      'renew permit negosyo',
      'irenew negosyo',
    ],
    records: [
      'service:mayors-permit-for-business-renewal',
      'office:business-license-permit-division',
    ],
  },
  {
    id: 'business-closure',
    terms: [
      'close business',
      'closing business',
      'closure business',
      'retire business',
      'retirement business',
      'isara negosyo',
      'isasara negosyo',
      'magsara negosyo',
      'retiring business',
      'close store',
      'close shop',
      'stop business',
      'dissolve business',
      'dissolve partnership',
      'magsasara negosyo',
      'isasarado negosyo',
      'sarado negosyo',
      'itigil negosyo',
      'ititigil negosyo',
    ],
    records: ['service:issuance-of-business-retirement-certificate'],
  },
  {
    id: 'business-permit',
    terms: [
      'business permit',
      'business license',
      'mayors permit',
      'mayor permit',
      'permit negosyo',
      'lisensya negosyo',
      'magtayo negosyo',
      'magnegosyo',
      'magbukas negosyo',
      'open business',
      'start business',
      'register business',
      'sari store permit',
      'permit tindahan',
      'boss permit',
    ],
    records: [
      'service:mayors-permit-for-business-new-business',
      'service:mayors-permit-for-business-renewal',
      'service:mayors-permit-for-business-special-permit',
    ],
    note: 'New applications, renewals and special permits are separate services with different requirements.',
  },
  {
    id: 'cedula',
    terms: ['cedula', 'sedula', 'community tax certificate', 'ctc'],
    records: [
      'service:securing-community-tax-certificate-individual',
      'office:city-treasurers-office',
    ],
  },
  {
    id: 'property-tax',
    terms: [
      'amilyar',
      'amelyar',
      'real property tax',
      'property tax',
      'buwis lupa',
      'buwis bahay',
      'tax lupa',
      'rpt',
    ],
    records: [
      'service:payment-of-real-property-tax-or-amilyar',
      'office:city-treasurers-office',
    ],
  },
  {
    id: 'transfer-tax',
    terms: ['transfer tax', 'transfer property ownership', 'transfer titulo'],
    records: [
      'service:payment-of-tax-on-transfer-of-real-property-ownership',
      'service:availing-of-transfer-of-ownership',
    ],
  },
  {
    id: 'tax-declaration',
    terms: ['tax declaration', 'tax dec', 'taxdec'],
    records: [
      'service:issuance-of-certified-true-copy-of-tax-declaration',
      'service:issuance-of-owners-copy-of-tax-declaration',
      'office:city-assessors-office',
    ],
  },
  {
    id: 'pwd-cinema',
    terms: ['cinema pwd', 'movie pwd', 'sine pwd', 'cinema booklet'],
    records: ['service:issuance-of-pwd-cinema-booklet'],
  },
  {
    id: 'pwd-philhealth',
    terms: [
      'philhealth pwd',
      'philhealth disability',
      'philhealth disabilities',
      'philhealth disabled',
      'philhealth kapansanan',
      'phil health pwd',
      'pil health pwd',
      'philhealth certification',
      'philhealth certificate',
      'prpwd',
      'verify pwd',
      'verified pwd',
      'verification pwd',
    ],
    records: [
      'service:issuance-of-philhealth-certification-and-verification-to-prpwd-system',
    ],
  },
  {
    id: 'pwd-transfer',
    terms: PWD_TRANSFER_TERMS,
    records: [PWD_TRANSFER_OUT],
    note: 'Issuance of Certificate of Transfer is for moving out of the City. The Issuance of PWD Identification Card for Transferred Registrants is the current Charter procedure for moving in. Acceptance of Certificate of Transfer comes from the older 2nd Edition only.',
  },
  {
    id: 'pwd-transfer-in',
    terms: PWD_TRANSFER_TERMS,
    records: [
      'service:issuance-of-pwd-identification-card-for-transferred-registrants-pwd-id-records',
      'service:acceptance-of-certificate-of-transfer-pwd-id-records',
    ],
  },
  {
    id: 'pwd-lost',
    terms: [
      'lost pwd',
      'nawala pwd',
      'nawalan pwd',
      'replace pwd',
      'replacement pwd',
      'nawawala pwd',
    ],
    records: [`${PWD}replace-lost-or-stolen-id`],
  },
  {
    id: 'pwd-renew',
    terms: ['renew pwd', 'renewal pwd', 'expired pwd', 'irenew pwd'],
    records: [`${PWD}for-renewal`],
  },
  {
    id: 'pwd-id',
    terms: [
      'pwd',
      'person disability id',
      'persons disability',
      'may kapansanan',
      'kapansanan',
    ],
    records: [
      `${PWD}for-new-applicants`,
      `${PWD}for-renewal`,
      `${PWD}replace-lost-or-stolen-id`,
      PWD_TRANSFER_OUT,
    ],
    note: 'New, renewal and lost-card PWD ID applications are separate services.',
  },
  {
    id: 'solo-lost',
    terms: ['lost solo parent', 'nawala solo parent', 'replace solo parent'],
    records: [
      'service:issuance-of-solo-parent-identification-card-replace-lost-or-stolen-id',
    ],
  },
  {
    id: 'solo-renew',
    terms: ['renew solo parent', 'renewal solo parent', 'expired solo parent'],
    records: [
      'service:issuance-of-solo-parent-identification-card-for-applicants-renewal',
    ],
  },
  ...SOLO_CIRCUMSTANCES,
  {
    id: 'solo-parent',
    terms: [
      'solo parent',
      'single parent',
      'single mom',
      'single mother',
      'soloparent',
    ],
    records: [
      'solo-parent-new',
      'service:issuance-of-solo-parent-identification-card-for-applicants-renewal',
      'service:issuance-of-solo-parent-identification-card-replace-lost-or-stolen-id',
      'office:city-social-welfare-development-office',
    ],
  },
  {
    id: 'senior-lost',
    terms: [
      'lost senior',
      'nawala senior',
      'replace senior',
      'replacement senior',
      'nawalan senior',
    ],
    records: [
      'service:applying-for-the-replacement-of-the-lost-senior-citizens-card',
    ],
  },
  {
    id: 'senior-water',
    terms: ['senior tubig', 'senior water'],
    records: ['service:senior-citizen-discount'],
  },
  {
    id: 'senior-id',
    terms: ['senior', 'senior citizen', 'nakatatanda', 'osca'],
    records: [
      'service:applying-for-a-new-senior-citizens-card-id',
      'service:applying-for-the-replacement-of-the-lost-senior-citizens-card',
      'office:office-for-senior-citizens-affairs',
      'service:senior-citizen-discount',
    ],
  },
  {
    id: 'centenarian',
    terms: ['centenarian', '100 years old', '95 years old', '100 anyos'],
    records: [
      'service:issuance-of-social-case-study-100-years-old-and-above-centenarian-award',
      'service:issuance-of-social-case-study-95-years-old-and-above-one-time-cash-incentive-award',
    ],
  },
  {
    id: 'medical-assistance',
    terms: [
      'medical assistance',
      'medical help',
      'tulong medikal',
      'tulong pampagamot',
      'tulong ospital',
      'hospital bill',
      'bayad ospital',
      'tulong gamot',
      'financial assistance medical',
      'help hospital',
    ],
    records: [
      'service:issuance-of-general-intake-sheet-medical-assistance',
      'service:issuance-of-e-aics-social-case-study-medical-assistance',
      'service:issuance-of-medical-certificate-for-medical-assistance',
    ],
    note: 'These records cover how to apply. They do not state how much help is given or guarantee approval.',
  },
  {
    id: 'burial-assistance',
    terms: [
      'burial assistance',
      'funeral assistance',
      'tulong libing',
      'pampalibing',
      'tulong pampalibing',
      'burol tulong',
    ],
    records: ['service:issuance-of-general-intake-sheet-burial-assistance'],
  },
  {
    id: 'education-assistance',
    terms: [
      'educational assistance',
      'scholarship',
      'iskolar',
      'eskolar',
      'tulong pag aaral',
      'tulong pang eskwela',
      'school assistance',
    ],
    records: [
      'service:issuance-of-general-intake-sheet-educational-assistance',
      'service:issuance-of-social-case-study-scholarship-grants',
      'service:issuance-of-certificate-of-indigency-scholarship-grants-educational-assistance',
    ],
  },
  {
    id: 'financial-assistance',
    terms: [
      'financial assistance',
      'ayuda',
      'tulong pinansyal',
      'tulong pinansiyal',
      'aics',
      'cash assistance',
      'humingi tulong',
      'hihingi tulong',
    ],
    records: [
      'office:city-social-welfare-development-office',
      'service:issuance-of-general-intake-sheet-medical-assistance',
      'service:issuance-of-general-intake-sheet-educational-assistance',
      'service:issuance-of-general-intake-sheet-burial-assistance',
    ],
    note: 'Assistance is published by purpose: medical, educational and burial. No amounts are published.',
  },
  {
    id: 'indigency',
    terms: ['indigency', 'indigent', 'indigensya', 'certificate indigency'],
    records: [
      'service:issuance-of-certificate-of-indigency-legal-assistance',
      'service:issuance-of-certificate-of-indigency-point-of-service-financially-incapable',
      'service:issuance-of-certificate-of-indigency-scholarship-grants-educational-assistance',
    ],
    note: 'City certificates of indigency are issued by purpose, each with its own requirements.',
  },
  {
    id: 'radiology',
    terms: ['xray', 'x-ray', 'x ray', 'ultrasound', 'radiology'],
    records: ['service:availment-of-radiology-services'],
  },
  {
    id: 'youth-facility',
    terms: [
      'cydo gym',
      'cydo gymnasium',
      'youth gym',
      'reserve gym',
      'reserve court',
      'youth hub',
      'gym kabataan',
      'youth facility',
    ],
    records: ['service:approval-of-facility-reservation-request'],
  },
  {
    id: 'out-of-school-youth',
    terms: ['out of school youth', 'osy certificate', 'osy'],
    records: ['service:issuance-of-out-of-school-youth-certificate'],
  },
  {
    id: 'medicines',
    terms: [
      'free medicine',
      'libre gamot',
      'libreng gamot',
      'gamot',
      'medicines',
    ],
    records: [
      'service:availment-of-medicines',
      'service:availment-of-medicines-philhealth-gamot-medicines',
      'office:city-health-office',
    ],
  },
  {
    id: 'checkup',
    terms: [
      'checkup',
      'check up',
      'magpacheck up',
      'magpacheckup',
      'pa check up',
      'konsulta',
      'magpakonsulta',
      'consultation doctor',
      'health center',
      'doktor',
      'rhu',
    ],
    records: [
      'service:out-patient-consultation-at-the-rural-health-units-and-barangay-health-stations',
      'health-centers',
    ],
  },
  {
    id: 'rabies',
    terms: [
      'rabies',
      'anti rabies',
      'animal bite',
      'dog bite',
      'nakagat aso',
      'kagat aso',
      'nakagat pusa',
      'kagat pusa',
      'nakalmot pusa',
    ],
    records: [
      'service:availment-of-post-exposure-prophylaxis-anti-rabies-vaccine',
      'office:city-health-office',
    ],
    note: 'Bites need prompt medical attention: wash the wound with soap and running water and see a health facility right away.',
  },
  {
    id: 'pet-vaccine',
    terms: [
      'vaccinate dog',
      'vaccine aso',
      'bakuna aso',
      'bakuna pusa',
      'pet vaccine',
      'animal vaccination',
    ],
    records: [
      'service:request-for-animal-vaccination-and-treatment',
      'office:city-agriculture-veterinary',
    ],
  },
  {
    id: 'immunization',
    terms: [
      'bakuna',
      'immunization',
      'vaccine baby',
      'vaccination',
      'bakuna sanggol',
    ],
    records: [
      'service:basic-immunization-services',
      'health-centers',
      'service:request-for-animal-vaccination-and-treatment',
    ],
  },
  {
    id: 'dental',
    terms: [
      'dental',
      'dentist',
      'dentista',
      'bunot ngipin',
      'ngipin',
      'tooth extraction',
    ],
    records: [
      'service:availment-of-dental-services-tooth-extraction',
      'service:availment-of-dental-services-oral-examination',
    ],
  },
  {
    id: 'mental-health',
    terms: ['mental health', 'depression', 'counseling mental', 'psychiatrist'],
    records: ['service:mental-health-gap-action-programme-access-sites'],
  },
  {
    id: 'hiv',
    terms: ['hiv', 'hiv test'],
    records: ['service:availment-of-hiv-testing-and-counselling'],
  },
  {
    id: 'dialysis',
    terms: ['dialysis', 'hemodialysis'],
    records: [
      'office:san-fernando-super-health-center',
      'service:issuance-of-medical-certificate-for-pre-hemodialysis-medical-certificate-to-be-referred-at-the-fernandino-dialysis-center',
    ],
  },
  {
    id: 'prenatal',
    terms: [
      'buntis',
      'prenatal',
      'pre natal',
      'pregnant',
      'maternal',
      'manganganak',
    ],
    records: [
      'service:pre-natal-services-in-birthing-stations',
      'service:maternal-care-services',
    ],
  },
  {
    id: 'ambulance',
    terms: ['ambulance', 'ambulansya', 'ambulansiya'],
    records: [
      'service:ambulance-request-home-to-hospital',
      'service:ambulance-request-hospital-to-home',
      'hotlines',
    ],
  },
  {
    id: 'health-certificate',
    terms: ['health certificate', 'health card'],
    records: ['service:issuance-of-health-certificate'],
  },
  {
    id: 'medical-certificate',
    terms: ['medical certificate', 'med cert', 'medcert'],
    records: [
      'service:issuance-of-medical-certificate-pre-employment-for-private-employee',
      'service:issuance-of-medical-certificate-for-absentees',
      'service:issuance-of-medical-certificate-for-students-seeking-medical-clearance',
    ],
    note: 'Medical certificates are issued by purpose, and fees differ.',
  },
  {
    id: 'sanitary-permit',
    terms: ['sanitary permit', 'sanitary'],
    records: [
      'service:issuance-of-sanitary-permit-new-business',
      'service:issuance-of-sanitary-permit-new-business-food-establishments-restaurant-fastfood-canteen-eatery-and-caterers',
    ],
  },
  {
    id: 'late-birth-registration',
    terms: [
      'late registration',
      'delayed registration',
      'late register birth',
      'hindi nakarehistro kapanganakan',
    ],
    records: [
      'service:registration-of-live-birth-for-marital-legitimate-and-non-marital-illegitimate-child-delayed',
    ],
  },
  {
    id: 'register-birth',
    terms: [
      'register birth',
      'registration birth',
      'iparehistro anak',
      'parehistro sanggol',
      'register baby',
    ],
    records: [
      'service:registration-of-live-birth-for-marital-legitimate-child-timely',
      'service:registration-of-live-birth-for-non-marital-illegitimate-child-timely',
    ],
  },
  {
    id: 'correct-birth',
    terms: [
      'mali birth certificate',
      'correction birth certificate',
      'correct birth certificate',
      'change first name',
      'maling pangalan',
      'clerical error',
    ],
    records: [
      'service:petition-for-correction-of-clerical-error-change-of-first-name-change-of-sex-and-correction-of-day-and-month-of-birth-r-a-9048-and-r-a-10172',
    ],
  },
  {
    id: 'birth-certificate',
    terms: [
      'birth certificate',
      'marriage certificate',
      'death certificate',
      'birth cert',
      'marriage cert',
      'death cert',
      'sertipiko kapanganakan',
      'sertipiko kasal',
      'sertipiko kamatayan',
    ],
    records: [
      'service:requesting-certified-copy-of-birth-death-marriage-and-other-civil-registry-documents',
      'office:city-civil-registry-office',
      'service:petition-for-correction-of-clerical-error-change-of-first-name-change-of-sex-and-correction-of-day-and-month-of-birth-r-a-9048-and-r-a-10172',
    ],
  },
  {
    id: 'register-death',
    terms: ['register death', 'registration death', 'iparehistro namatay'],
    records: ['service:registration-of-death-or-fetal-death-timely'],
  },
  {
    id: 'marriage-license',
    terms: [
      'marriage license',
      'marriage licence',
      'magpakasal',
      'magpapakasal',
      'ikakasal',
      'lisensya kasal',
      'civil wedding',
    ],
    records: [
      'service:applying-for-a-marriage-license',
      'service:securing-of-pre-marriage-orientation-and-counseling-schedule',
    ],
  },
  {
    id: 'business-tax',
    terms: ['business tax', 'buwis negosyo'],
    records: [
      'service:mayors-permit-for-business-renewal',
      'office:city-treasurers-office',
    ],
  },
  {
    id: 'not-published-assistance',
    terms: ['ofw', 'foster'],
    records: [
      'office:city-social-welfare-development-office',
      'solo-parent-new',
    ],
    note: 'No general assistance programme for OFWs or foster parents is published on BetterSanFernando. Say so, mention that some of them can apply for a Solo Parent ID, and point to the office.',
  },
  {
    id: 'mayors-clearance',
    terms: ['mayors clearance', 'mayor clearance'],
    records: ['service:issuance-of-mayors-clearance'],
  },
  {
    id: 'working-permit',
    terms: ['working permit', 'work permit', 'occupational permit'],
    records: ['service:issuance-of-working-permit'],
  },
  {
    id: 'jobs',
    terms: [
      'trabaho',
      'looking job',
      'find job',
      'job referral',
      'job hiring',
      'hiring',
      'peso office',
      'mag apply trabaho',
      'job fair',
      'jobs',
    ],
    records: [
      'service:job-referral-walk-in',
      'service:job-referral-online',
      'office:cippeso-cpeso',
    ],
    note: 'BetterSanFernando does not publish current job openings.',
  },
  {
    id: 'skills-training',
    terms: [
      'skills training',
      'libreng training',
      'training livelihood',
      'kabuhayan',
    ],
    records: [
      'service:skills-training',
      'service:community-based-skills-training',
    ],
  },
  {
    id: 'water-operator',
    terms: ['primewater', 'prime water'],
    records: ['water-resources', 'service:various-maintenance-services'],
    note: 'Who operates the water service today is not confirmed in these records. Say that, do not name a current operator, and point to CSFWD and the dated notes on the water service pages.',
  },
  {
    id: 'water-bill',
    terms: [
      'water bill',
      'bill tubig',
      'bayad tubig',
      'magbabayad tubig',
      'magbayad tubig',
      'bayarin tubig',
    ],
    records: ['service:acceptance-of-water-bill-payments', 'water-resources'],
  },
  {
    id: 'water-reconnect',
    terms: [
      'reconnect water',
      'reconnection water',
      'naputulan tubig',
      'putol tubig',
      'pabalik tubig',
    ],
    records: [
      'service:reconnection-of-accounts-disconnected-after-twenty-four-24-hours',
      'service:reconnection-of-accounts-disconnected-within-twenty-four-24-hours',
    ],
  },
  {
    id: 'water-new',
    terms: [
      'water connection',
      'new water',
      'pakabit tubig',
      'magpakabit tubig',
      'linya tubig',
      'kabit tubig',
    ],
    records: ['service:new-service-application'],
  },
  {
    id: 'water-leak',
    terms: [
      'water leak',
      'water leek',
      'water leaking',
      'leak pipe',
      'leaking pipe',
      'dirty water',
      'tulo gripo',
    ],
    records: ['service:various-maintenance-services'],
  },
  {
    id: 'water-district',
    terms: ['water district', 'csfwd', 'walang tubig', 'no water', 'tubig'],
    records: [
      'service:various-maintenance-services',
      'water-resources',
      'service:acceptance-of-water-bill-payments',
      'service:new-service-application',
      'service:reconnection-of-accounts-disconnected-after-twenty-four-24-hours',
      'service:senior-citizen-discount',
    ],
    note: 'BetterSanFernando does not publish live water-interruption notices.',
  },
  {
    id: 'building-permit',
    terms: [
      'building permit',
      'occupancy permit',
      'electrical permit',
      'permit magpatayo bahay',
      'magpatayo bahay',
      'construction permit',
    ],
    records: [
      'office:office-of-the-city-building-official',
      'service:annual-inspection-certificate-certificate-of-operation',
    ],
    note: 'The building permit procedure itself is not published on BetterSanFernando. Point to the Office of the City Building Official.',
  },
  {
    id: 'tree-cutting',
    terms: ['tree cutting', 'cut tree', 'putol puno', 'pagputol puno'],
    records: ['office:cenro'],
    note: 'No tree-cutting procedure is published on BetterSanFernando. Point to the City Environment and Natural Resources Office.',
  },
  {
    id: 'officials',
    terms: [
      'who mayor',
      'sino mayor',
      'sinong mayor',
      'name mayor',
      'pangalan mayor',
      'sino alkalde',
      'sino vice mayor',
      'who vice mayor',
      'city councilors',
      'sino konsehal',
      'congressman',
      'governor',
    ],
    records: [
      'office:city-mayors-office',
      'office:office-of-the-city-vice-mayor',
    ],
    note: 'BetterSanFernando does not publish the names of current elected city officials. Say that, name nobody, and give the office contact.',
  },
  {
    id: 'garbage',
    terms: [
      'basura',
      'garbage',
      'trash',
      'hakot basura',
      'waste collection',
      'garbage collection',
      'solid waste',
    ],
    records: ['office:cenro', 'resolution:res-2015-121'],
    note: 'No garbage collection schedule is published on BetterSanFernando.',
  },
  {
    id: 'complaint',
    terms: [
      'reklamo',
      'complaint',
      'magreklamo',
      'irereklamo',
      'ireklamo',
      'report problem',
      'sumbong',
      'magsumbong',
    ],
    records: [
      'service:processing-of-complaints-and-other-issues-related-to-the-territorial-jurisdiction-of-the-city-of-san-fernando-pampanga-operations-management-services',
      'office:city-administrators-office',
    ],
    note: 'BetterSanFernando cannot receive or forward complaints.',
  },
  {
    id: 'traffic',
    terms: ['traffic', 'trapik', 'towing', 'parking', 'clamping'],
    records: [
      'office:city-public-order-safety-coordinating-office',
      'hotlines',
    ],
  },
  {
    id: 'cctv',
    terms: ['cctv'],
    records: ['service:viewing-copying-of-cctv-footage'],
  },
  {
    id: 'city-college',
    terms: [
      'city college',
      'ccsfp',
      'admission college',
      'mag enroll college',
      'entrance exam college',
      'kolehiyo',
    ],
    records: ['service:admission', 'office:city-college-san-fernando-pampanga'],
  },
  // Before 'farmers', which this replaces for seed requests.
  {
    id: 'seeds',
    terms: [
      'vegetable seeds',
      'garden seeds',
      'free seeds',
      'binhi gulay',
      'buto gulay',
      'punla',
      'seedlings',
    ],
    // Exact, because "punta" (go) is one letter from "punla".
    phrases: ['seeds', 'seedlings', 'binhi', 'buto', 'punla'],
    records: [
      'service:request-for-vegetable-seeds-and-request-for-vegetable-and-fruit-bearing-seedlings',
    ],
  },
  {
    id: 'farmers',
    terms: ['farmer', 'magsasaka', 'binhi', 'fertilizer', 'abono'],
    // Exact, because "magsasara" (will close) is one letter from "magsasaka".
    phrases: ['farmer', 'farmers', 'magsasaka', 'binhi', 'fertilizer', 'abono'],
    records: [
      'service:issuance-of-certificate-for-bonafide-farmers',
      'service:request-for-vegetable-seeds-and-request-for-vegetable-and-fruit-bearing-seedlings',
      'service:sale-of-compost-fertilizer',
    ],
  },
  {
    id: 'cemetery',
    terms: [
      'cemetery',
      'sementeryo',
      'himlayang fernandino',
      'burial permit',
      'cremation',
    ],
    records: [
      'service:availment-of-himlayang-fernandino-services',
      'service:burial-cremation-transfer-and-exhumation-permit',
    ],
  },
  {
    id: 'hotlines',
    terms: [
      'emergency number',
      'emergency hotline',
      'number emergency',
      'numero emergency',
      'numero emerhensiya',
      'hotline',
      'hotlines',
      'police number',
      'number pulis',
      'pulis',
      'police station',
      'bumbero',
      'fire station',
      'fire department',
      'fire truck',
      'rescue number',
      'cdrrmo',
      'safru',
    ],
    records: ['hotlines'],
  },
  {
    id: 'city-hall',
    terms: ['city hall', 'cityhall', 'munisipyo', 'city government contact'],
    records: ['office:city-government-main'],
    note: 'Office hours published for many City offices: 8:00 AM to 7:00 PM, Monday to Thursday.',
  },
  {
    id: 'heroes-hall',
    terms: ['heroes hall'],
    records: [
      'office:city-mayors-office',
      'office:city-social-welfare-development-office',
    ],
  },
  {
    id: 'city-budget',
    terms: [
      'city budget',
      'annual budget',
      'budget city',
      'budget lungsod',
      'pondo lungsod',
    ],
    records: [
      'finance:finance-report-annual-budget-2025',
      'page:/transparency/finance',
    ],
  },
  {
    id: 'national-budget',
    terms: ['national budget', '2027 budget', 'house bill 10858', 'nep 2027'],
    records: ['page:/transparency/2027-budget'],
  },
  {
    id: 'population',
    terms: [
      'population',
      'populasyon',
      'ilan tao',
      'how many people',
      'residente ilan',
      'census',
    ],
    records: ['city-population', 'page:/statistics/population'],
  },
  {
    id: 'barangay-list',
    terms: [
      'how many barangays',
      'ilan barangay',
      'ilang barangay',
      'list barangays',
      'lahat barangay',
    ],
    records: ['city-population', 'page:/barangays'],
  },
  {
    id: 'barangay-clearance',
    terms: [
      'barangay clearance',
      'barangay certificate',
      'barangay certification',
      'certificate residency',
      'barangay indigency',
    ],
    records: ['page:/barangays'],
    note: 'Barangay clearances and certificates are issued by the barangay hall. Their requirements and fees are not published on BetterSanFernando.',
  },
  {
    id: 'about-site',
    terms: [
      'bettersanfernando',
      'better san fernando',
      'official website ba ito',
      'official government site',
      'who made this website',
      'sino gumawa website',
    ],
    records: ['about-site'],
  },
];
