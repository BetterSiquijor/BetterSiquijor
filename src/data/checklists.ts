export type ServiceLocationKind = 'on-island' | 'hybrid' | 'off-island';

export interface ChecklistItem {
  id: string;
  en: string;
  ceb: string;
  noteEn?: string;
  noteCeb?: string;
}

export interface ServiceChecklist {
  slug: string;
  guidePath: string;
  categoryEn: string;
  categoryCeb: string;
  titleEn: string;
  titleCeb: string;
  summaryEn: string;
  summaryCeb: string;
  locationKind: ServiceLocationKind;
  locationEn: string;
  locationCeb: string;
  feeNoteEn?: string;
  feeNoteCeb?: string;
  items: ChecklistItem[];
}

export const SERVICE_CHECKLISTS: ServiceChecklist[] = [
  {
    slug: 'police-and-nbi-clearances',
    guidePath: '/services/public-safety/police-and-nbi-clearances',
    categoryEn: 'Clearances',
    categoryCeb: 'Mga clearance',
    titleEn: 'Police Clearance (Siquijor) & NBI Clearance (Dumaguete)',
    titleCeb: 'Police Clearance (Siquijor) ug NBI Clearance (Dumaguete)',
    summaryEn:
      'National Police Clearance is processed locally at Siquijor police stations; first-time/in-person NBI requires crossing to NBI Dumaguete (online renewals for 2016+ clearances can be delivered).',
    summaryCeb:
      'Sa estasyon sa pulis sa Siquijor ang Police Clearance; ang unang kuha sa NBI adto sa Dumaguete (mahimong online renewal ang 2016+ nga clearance).',
    locationKind: 'hybrid',
    locationEn: 'Police: On Siquijor · NBI in-person: Dumaguete City',
    locationCeb: 'Pulis: Dinhi sa Siquijor · NBI in-person: Dumaguete City',
    feeNoteEn:
      'NBI basic fee: ₱130 + ₱25–₱30 e-payment fee (free once for First-Time Job Seekers under RA 11261).',
    feeNoteCeb:
      'Bayranan sa NBI: ₱130 + ₱25–₱30 e-payment (libre kausa para sa First-Time Job Seekers ubos sa RA 11261).',
    items: [
      {
        id: 'acct',
        en: 'Online account & appointment at pnpclearance.ph or clearance.nbi.gov.ph',
        ceb: 'Online account ug appointment sa pnpclearance.ph o clearance.nbi.gov.ph',
      },
      {
        id: 'ref',
        en: 'Saved Appointment Reference Number / QR code',
        ceb: 'Gi-save nga Appointment Reference Number / QR code',
      },
      {
        id: 'pay',
        en: 'Proof of online payment / Electronic Official Receipt',
        ceb: 'Pamatuod sa bayad / Electronic Official Receipt',
      },
      {
        id: 'ids',
        en: 'Original unexpired valid government ID (1 for Police; 2 for NBI)',
        ceb: 'Orihinal ug balidong government ID (1 para sa Pulis; 2 para sa NBI)',
      },
      {
        id: 'ftjs',
        en: 'If First-Time Job Seeker (RA 11261): Barangay FTJS Certificate + Oath of Undertaking',
        ceb: 'Kon First-Time Job Seeker (RA 11261): Barangay FTJS Certificate + Oath of Undertaking',
      },
    ],
  },
  {
    slug: 'adult-passport',
    guidePath: '/services/citizen-services/adult-passport',
    categoryEn: 'IDs & Travel',
    categoryCeb: 'Mga ID ug Pagbiyahe',
    titleEn: 'First-Time Adult Philippine Passport',
    titleCeb: 'Unang Pasaporte sa Hamtong (DFA)',
    summaryEn:
      'Prepare original documents plus one photocopy each before traveling to your booked DFA Consular Office (e.g., Dumaguete or Cebu).',
    summaryCeb:
      'Andama ang orihinal nga dokumento ug tag-usa ka photocopy sa dili pa mobiyahe sa DFA Consular Office (pananglitan Dumaguete o Cebu).',
    locationKind: 'off-island',
    locationEn:
      'Requires off-island DFA Consular Office (e.g., Dumaguete / Cebu)',
    locationCeb:
      'Kinahanglan mobiyahe sa DFA Consular Office (pananglitan Dumaguete / Cebu)',
    feeNoteEn:
      'Published DFA fees (2025 charter): ₱950 regular, ₱1,200 expedited, plus ₱50 convenience fee. Booking is free.',
    feeNoteCeb:
      'Bayranan sa DFA (2025 charter): ₱950 regular, ₱1,200 expedited, dugang ₱50 convenience fee. Libre ang pag-book.',
    items: [
      {
        id: 'appt',
        en: 'Confirmed online DFA appointment & completed application form',
        ceb: 'Kumpirmadong online DFA appointment ug napuno nga application form',
      },
      {
        id: 'receipt',
        en: 'DFA payment e-receipt',
        ceb: 'DFA payment e-receipt',
      },
      {
        id: 'psa',
        en: 'Original PSA Certificate of Live Birth (+ 1 photocopy)',
        ceb: 'Orihinal nga PSA Birth Certificate (+ 1 photocopy)',
      },
      {
        id: 'id',
        en: 'At least one DFA-accepted valid government ID (+ 1 photocopy)',
        ceb: 'Labing menos usa ka balidong government ID nga gidawat sa DFA (+ 1 photocopy)',
      },
      {
        id: 'marriage',
        en: 'If using spouse’s surname: Original PSA Marriage Certificate (+ 1 photocopy)',
        ceb: 'Kon mogamit og apelyido sa bana: Orihinal nga PSA Marriage Certificate (+ 1 photocopy)',
      },
    ],
  },
  {
    slug: 'social-protection-ids',
    guidePath: '/services/citizen-services/social-protection-ids',
    categoryEn: 'Social Welfare',
    categoryCeb: 'Kaayohan sa Katilingban',
    titleEn: 'Senior Citizen, PWD, and Solo Parent IDs',
    titleCeb: 'Senior Citizen, PWD, ug Solo Parent ID',
    summaryEn:
      'Processed at your municipal hall (OSCA, MSWDO, PDAO, or Solo Parent Office) in Siquijor.',
    summaryCeb:
      'Giproseso sa inyong munisipyo (OSCA, MSWDO, PDAO, o Solo Parent Office) dinhi sa Siquijor.',
    locationKind: 'on-island',
    locationEn: 'Completed on Siquijor (Municipal Hall — OSCA / MSWDO / PDAO)',
    locationCeb: 'Mahuman sa Siquijor (Munisipyo — OSCA / MSWDO / PDAO)',
    feeNoteEn: 'Senior Citizen ID under RA 9994 is issued free of charge.',
    feeNoteCeb: 'Libre ang Senior Citizen ID ubos sa RA 9994.',
    items: [
      {
        id: 'form',
        en: 'Accomplished application form (e.g., PWDID-AF for PWD; local OSCA/SPO form)',
        ceb: 'Napuno nga application form (pananglitan PWDID-AF o lokal nga form sa OSCA/SPO)',
      },
      {
        id: 'id-proof',
        en: 'Valid government ID or Barangay Certificate showing age/residence',
        ceb: 'Balidong government ID o Barangay Certificate nga nagpakita sa edad ug puy-anan',
      },
      {
        id: 'photos',
        en: 'Two (2) recent 1×1 ID photos (confirm local photo size with MSWDO/OSCA)',
        ceb: 'Duha (2) ka bag-ong 1×1 ID photo (kumpirmaha sa MSWDO/OSCA)',
      },
      {
        id: 'medical',
        en: 'For non-apparent PWD disability: Certificate of Disability from a government physician/specialist',
        ceb: 'Para sa dili makita nga kakulangan (PWD): Certificate of Disability gikan sa doktor sa gobyerno',
      },
      {
        id: 'solo',
        en: 'For Solo Parent ID (SPIC): Barangay certification, children’s birth certificates, proof of income & status',
        ceb: 'Para sa Solo Parent ID: Barangay certification, birth certificate sa mga anak, pamatuod sa kita ug kahimtang',
      },
    ],
  },
  {
    slug: 'municipal-business-permit',
    guidePath: '/services/business/municipal-business-permit',
    categoryEn: 'Business',
    categoryCeb: 'Negosyo',
    titleEn:
      'Starting a Local Business in Siquijor (DTI → Mayor’s Permit → BIR)',
    titleCeb: 'Pagsugod og Negosyo sa Siquijor (DTI → Mayor’s Permit → BIR)',
    summaryEn:
      'Core registration sequence before operating a sole proprietorship in any of Siquijor’s six municipalities.',
    summaryCeb:
      'Mga batakang lakang sa pagparehistro sa dili pa magsugod og negosyo sa bisan unsang lungsod sa Siquijor.',
    locationKind: 'on-island',
    locationEn: 'Online + Municipal Hall (BPLO) & BIR RDO 79',
    locationCeb: 'Online + Munisipyo (BPLO) ug BIR RDO 79',
    items: [
      {
        id: 'dti',
        en: 'DTI Business Name Registration Certificate (sole proprietors via bnrs.dti.gov.ph) or SEC (corporations/partnerships)',
        ceb: 'DTI Business Name Certificate (via bnrs.dti.gov.ph) o SEC (korporasyon/partnership)',
      },
      {
        id: 'barangay',
        en: 'Barangay Business Clearance from the barangay where the business operates',
        ceb: 'Barangay Business Clearance gikan sa barangay diin nahimutang ang negosyo',
      },
      {
        id: 'bplo',
        en: 'Municipal Business/Mayor’s Permit application & local clearances (confirm town checklist with BPLO)',
        ceb: 'Aplikasyon sa Mayor’s Permit ug lokal nga clearance (kumpirmaha sa BPLO sa munisipyo)',
      },
      {
        id: 'bir',
        en: 'BIR tax registration at Revenue District Office 79 (Certificate of Registration / receipts)',
        ceb: 'Pagparehistro sa buhis sa BIR Revenue District Office 79',
      },
    ],
  },
  {
    slug: 'birth-certificates',
    guidePath: '/services/civil-documents/birth-certificates',
    categoryEn: 'Civil Registry',
    categoryCeb: 'Rehistro Sibil',
    titleEn: 'PSA Birth, Marriage, or Death Certificate Request',
    titleCeb: 'Pagkuha og PSA Birth, Marriage, o Death Certificate',
    summaryEn:
      'Order online with delivery to Siquijor or prepare exact details before visiting a PSA outlet or Local Civil Registrar.',
    summaryCeb:
      'Mahimong mag-order online paingon sa Siquijor o andamon ang eksaktong detalye sa dili pa moadto sa PSA o Local Civil Registrar.',
    locationKind: 'hybrid',
    locationEn: 'Online delivery available · LCR corrections at Municipal Hall',
    locationCeb: 'Naa online delivery · Pagtul-id sa rekord sa Munisipyo (LCR)',
    items: [
      {
        id: 'details',
        en: 'Complete full name, exact date, and place of birth/marriage/death',
        ceb: 'Kompletong ngalan, eksaktong petsa, ug lugar sa pagkatawo/kasal/kamatayon',
      },
      {
        id: 'parents',
        en: 'Complete names of parents (including mother’s maiden name)',
        ceb: 'Kompletong ngalan sa ginikanan (apil ang apelyido sa inahan sa dalaga pa)',
      },
      {
        id: 'valid-id',
        en: 'Valid government ID of requester (plus authorization letter if claiming for someone else)',
        ceb: 'Balidong government ID sa naghangyo (ug authorization letter kon laing tawo ang mokuha)',
      },
      {
        id: 'channel',
        en: 'Check whether you need a plain copy (PSA) or a clerical correction (Municipal Local Civil Registrar first)',
        ceb: 'Susiha kon kopya lang (PSA) o pagtul-id sa sayop (Municipal Local Civil Registrar una)',
      },
    ],
  },
  {
    slug: 'dswd-aics',
    guidePath: '/services/citizen-services/dswd-aics',
    categoryEn: 'Social Welfare',
    categoryCeb: 'Kaayohan sa Katilingban',
    titleEn: 'DSWD Crisis Assistance (AICS)',
    titleCeb: 'Tabang sa Krisis gikan sa DSWD (AICS)',
    summaryEn:
      'Prepare basic identification and crisis-specific documents before contacting DSWD SWAD Siquijor or your municipal MSWDO.',
    summaryCeb:
      'Andama ang ID ug mga dokumento sa krisis sa dili pa makigkontak sa DSWD SWAD Siquijor o MSWDO.',
    locationKind: 'on-island',
    locationEn: 'On Siquijor (DSWD SWAD Siquijor / Municipal MSWDO)',
    locationCeb: 'Dinhi sa Siquijor (DSWD SWAD Siquijor / Municipal MSWDO)',
    items: [
      {
        id: 'id',
        en: 'Valid ID of the client/claimant (+ photocopy)',
        ceb: 'Balidong ID sa nangayo og tabang (+ photocopy)',
      },
      {
        id: 'indigency',
        en: 'Barangay Certificate of Indigency or Residency',
        ceb: 'Barangay Certificate of Indigency o Residency',
      },
      {
        id: 'crisis-doc',
        en: 'Crisis supporting record (medical abstract/hospital bill/prescription, funeral contract/death certificate, or enrollment proof)',
        ceb: 'Pamatuod sa krisis (medical abstract/hospital bill/reseta, kontrata sa punerarya/death certificate, o pamatuod sa pag-eskwela)',
      },
      {
        id: 'social-case',
        en: 'Confirm with DSWD SWAD Siquijor (035-542-6236) if a Social Case Study Report from MSWDO is needed',
        ceb: 'Kumpirmaha sa DSWD SWAD Siquijor (035-542-6236) kon kinahanglan ang Social Case Study Report gikan sa MSWDO',
      },
    ],
  },
];
