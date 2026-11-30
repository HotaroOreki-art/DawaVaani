import type { Medication, MealRelation, SupportedLanguage } from '../types/prescription';

/* ─── Translation Structure ──────────────────────────────── */
interface MedicationInstruction {
  takeMedicine: string;
  times: { morning: string; afternoon: string; night: string };
  mealRelation: Record<MealRelation, string>;
  duration: (days: number) => string;
  tablets: (count: number) => string;
  warningsLabel: string;
  instructionsLabel: string;
  emergencyLabel: string;
}

const T: Record<SupportedLanguage, MedicationInstruction> = {
  en: {
    takeMedicine: 'Take',
    times: { morning: 'Morning', afternoon: 'Afternoon', night: 'Night' },
    mealRelation: { BEFORE_FOOD: 'Before food', AFTER_FOOD: 'After food', EMPTY_STOMACH: 'Empty stomach', IRRESPECTIVE_OF_FOOD: 'Irrespective of food', UNKNOWN: '' },
    duration: (d) => `for ${d} days`,
    tablets: (n) => `${n} tablet${n > 1 ? 's' : ''}`,
    warningsLabel: 'Warnings',
    instructionsLabel: 'Instructions',
    emergencyLabel: 'Emergency',
  },
  hi: {
    takeMedicine: 'लें',
    times: { morning: 'सुबह', afternoon: 'दोपहर', night: 'रात' },
    mealRelation: { BEFORE_FOOD: 'खाने से पहले', AFTER_FOOD: 'खाने के बाद', EMPTY_STOMACH: 'खाली पेट', IRRESPECTIVE_OF_FOOD: 'खाने का कोई फर्क नहीं', UNKNOWN: '' },
    duration: (d) => `${d} दिन तक`,
    tablets: (n) => `${n} गोली`,
    warningsLabel: 'चेतावनी',
    instructionsLabel: 'निर्देश',
    emergencyLabel: 'आपातकाल',
  },
  kn: {
    takeMedicine: 'ತೆಗೆದುಕೊಳ್ಳಿ',
    times: { morning: 'ಬೆಳಿಗ್ಗೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ', night: 'ರಾತ್ರಿ' },
    mealRelation: { BEFORE_FOOD: 'ಊಟಕ್ಕೆ ಮೊದಲು', AFTER_FOOD: 'ಊಟದ ನಂತರ', EMPTY_STOMACH: 'ಖಾಲಿ ಹೊಟ್ಟೆಗೆ', IRRESPECTIVE_OF_FOOD: 'ಊಟದ ಸಂಬಂಧವಿಲ್ಲ', UNKNOWN: '' },
    duration: (d) => `${d} ದಿನಗಳ ಕಾಲ`,
    tablets: (n) => `${n} ಮಾತ್ರೆ`,
    warningsLabel: 'ಎಚ್ಚರಿಕೆಗಳು',
    instructionsLabel: 'ಸೂಚನೆಗಳು',
    emergencyLabel: 'ತುರ್ತು',
  },
  mr: {
    takeMedicine: 'घ्या',
    times: { morning: 'सकाळ', afternoon: 'दुपार', night: 'रात्र' },
    mealRelation: { BEFORE_FOOD: 'जेवणापूर्वी', AFTER_FOOD: 'जेवणानंतर', EMPTY_STOMACH: 'पोट रिकामे असताना', IRRESPECTIVE_OF_FOOD: 'जेवणाशी संबंध नाही', UNKNOWN: '' },
    duration: (d) => `${d} दिवस`,
    tablets: (n) => `${n} गोळी`,
    warningsLabel: 'इशारे',
    instructionsLabel: 'सूचना',
    emergencyLabel: 'आणीबाणी',
  },
  ta: {
    takeMedicine: 'எடுத்துக்கொள்ளுங்கள்',
    times: { morning: 'காலை', afternoon: 'மதியம்', night: 'இரவு' },
    mealRelation: { BEFORE_FOOD: 'சாப்பிடுவதற்கு முன்', AFTER_FOOD: 'சாப்பிட்ட பிறகு', EMPTY_STOMACH: 'வெறும் வயிற்றில்', IRRESPECTIVE_OF_FOOD: 'உணவு பார்க்காமல்', UNKNOWN: '' },
    duration: (d) => `${d} நாட்கள்`,
    tablets: (n) => `${n} மாத்திரை`,
    warningsLabel: 'எச்சரிக்கை',
    instructionsLabel: 'வழிமுறைகள்',
    emergencyLabel: 'அவசரம்',
  },
};

export function getTranslation(lang: SupportedLanguage): MedicationInstruction {
  return T[lang];
}

const SOS_REASON: Record<string, Record<SupportedLanguage, string>> = {
  fever: { en: 'fever', hi: 'बुखार', kn: 'ಜ್ವರ', mr: 'ताप', ta: 'காய்ச்சல்' },
  pain: { en: 'pain', hi: 'दर्द', kn: 'ನೋವು', mr: 'वेदना', ta: 'வலி' },
  headache: { en: 'headache', hi: 'सिरदर्द', kn: 'ತಲೆನೋವು', mr: 'डोकेदुखी', ta: 'தலைவலி' },
  acidity: { en: 'acidity', hi: 'एसिडिटी', kn: 'ಆಮ್ಲಪಿತ್ತ', mr: 'आम्लपित्त', ta: 'அமிலத் தொல்லை' },
  vomiting: { en: 'vomiting', hi: 'उल्टी', kn: 'ವಾಂತಿ', mr: 'उलटी', ta: 'வாந்தி' },
  'as needed': { en: 'needed', hi: 'ज़रूरत', kn: 'ಅಗತ್ಯ', mr: 'गरज', ta: 'தேவை' },
  'fever or body pain': {
    en: 'fever or body pain',
    hi: 'बुखार या बदन दर्द',
    kn: 'ಜ್ವರ ಅಥವಾ ಮೈನೋವು',
    mr: 'ताप किंवा अंगदुखी',
    ta: 'காய்ச்சல் அல்லது உடல் வலி',
  },
};

const SOS_LINE: Record<SupportedLanguage, (reason: string) => string> = {
  en: (reason) => `Take ONLY when ${reason} — not daily`,
  hi: (reason) => `सिर्फ ${reason} होने पर ही लें — रोज़ नहीं`,
  kn: (reason) => `${reason} ಬಂದಾಗ ಮಾತ್ರ ತೆಗೆದುಕೊಳ್ಳಿ — ಪ್ರತಿದಿನ ಬೇಡ`,
  mr: (reason) => `फक्त ${reason} असतानाच घ्या — रोज नाही`,
  ta: (reason) => `${reason} இருந்தால் மட்டும் எடுத்துக்கொள்ளுங்கள் — தினமும் அல்ல`,
};

export function sosInstruction(reason: string | null | undefined, lang: SupportedLanguage): string {
  const key = (reason || 'as needed').toLowerCase();
  const localized = SOS_REASON[key]?.[lang] || reason || (lang === 'en' ? 'needed' : reason || 'needed');
  return SOS_LINE[lang](localized);
}

export function getMedicationInstructionText(med: Medication, lang: SupportedLanguage): string {
  if (med.as_needed) {
    return `${med.drug_name} ${med.strength ?? ''} ${sosInstruction(med.as_needed_reason, lang)}`.replace(/\s+/g, ' ').trim();
  }
  const t = T[lang];
  const times: string[] = [];
  if (med.schedule.morning) times.push(t.times.morning);
  if (med.schedule.afternoon) times.push(t.times.afternoon);
  if (med.schedule.night) times.push(t.times.night);

  const dose = med.dose_per_intake ? t.tablets(med.dose_per_intake) : '';
  const when = times.join(', ');
  const meal = med.meal_relation !== 'UNKNOWN' ? t.mealRelation[med.meal_relation] : '';
  const dur = med.duration_days ? t.duration(med.duration_days) : '';

  return [
    t.takeMedicine,
    med.drug_name,
    med.strength ?? '',
    '—',
    dose,
    when,
    meal ? `(${meal})` : '',
    dur,
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getEmergencyText(lang: SupportedLanguage): string {
  const texts: Record<SupportedLanguage, string> = {
    en: 'If you experience any of the warning signs listed above, contact your doctor immediately or visit the nearest clinic.',
    hi: 'यदि ऊपर सूचीबद्ध कोई भी चेतावनी संकेत दिखे, तो तुरंत अपने डॉक्टर से संपर्क करें या निकटतम क्लिनिक जाएं।',
    kn: 'ಮೇಲೆ ಪಟ್ಟಿ ಮಾಡಲಾದ ಯಾವುದೇ ಎಚ್ಚರಿಕೆ ಚಿಹ್ನೆಗಳು ಕಂಡುಬಂದರೆ, ತಕ್ಷಣ ನಿಮ್ಮ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ.',
    mr: 'वर नमूद केलेली कोणतीही चेतावणी चिन्हे आढळल्यास, ताबडतोब तुमच्या डॉक्टरांशी संपर्क साधा.',
    ta: 'மேலே உள்ள எச்சரிக்கை அறிகுறிகள் தெரிந்தால் உடனே மருத்துவரை அணுகுங்கள்.',
  };
  return texts[lang];
}

export function getPatientHeader(lang: SupportedLanguage): { title: string; subtitle: string } {
  const h: Record<SupportedLanguage, { title: string; subtitle: string }> = {
    en: { title: 'Your Prescription', subtitle: 'Follow these instructions as advised by your doctor' },
    hi: { title: 'आपका नुस्खा', subtitle: 'अपने डॉक्टर की सलाह के अनुसार इन निर्देशों का पालन करें' },
    kn: { title: 'ನಿಮ್ಮ ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್', subtitle: 'ನಿಮ್ಮ ವೈದ್ಯರು ಸೂಚಿಸಿದಂತೆ ಈ ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ' },
    mr: { title: 'तुमचे प्रिस्क्रिप्शन', subtitle: 'तुमच्या डॉक्टरांच्या सल्ल्यानुसार या सूचनांचे पालन करा' },
    ta: { title: 'உங்கள் மருந்து சீட்டு', subtitle: 'மருத்துவர் சொன்னபடி இந்த வழிமுறைகளை பின்பற்றுங்கள்' },
  };
  return h[lang];
}

export function getAllInstructionText(meds: Medication[], lang: SupportedLanguage): string {
  return meds.map((m) => getMedicationInstructionText(m, lang)).join('. ') + '.';
}
