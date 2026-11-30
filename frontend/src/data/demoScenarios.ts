import type { DemoScenario } from '../types/prescription';

/**
 * SYNTHETIC DEMO DATA — NOT FOR CLINICAL USE
 * All drug names, dosages, and instructions are fictional placeholders
 * designed exclusively for UI demonstration purposes.
 */
export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'hinglish-consultation',
    title: 'Hinglish Consultation',
    subtitle: 'Hindi + English',
    language: 'Hindi + English',
    languageSymbol: 'हिन्दी',
    shortDescription: 'Antibiotic course with antacid cover and warning signs.',
    syntheticTranscript:
      '[SYNTHETIC DEMO DATA] "Sample Capsule Amoxiclav 625mg, subah aur raat khane ke baad ek-ek capsule lena hai, paanch din tak. Saath mein Sample Tablet Pantoprazole 40mg, subah khaali pet ek tablet. Course poora karna zaroori hai. Agar skin par rashes, saans lene mein dikkat, ya tez chakkar aaye toh turant clinic mein dikhayein."',
    medications: [
      {
        id: 'med_hin_1',
        drug_name: 'Sample Amoxiclav',
        strength: '625mg',
        form: 'Capsule',
        dose_per_intake: 1,
        schedule: { morning: true, afternoon: false, night: true },
        meal_relation: 'AFTER_FOOD',
        duration_days: 5,
        warnings: ['Complete the full course', 'Watch for skin rashes'],
      },
      {
        id: 'med_hin_2',
        drug_name: 'Sample Pantoprazole',
        strength: '40mg',
        form: 'Tablet',
        dose_per_intake: 1,
        schedule: { morning: true, afternoon: false, night: false },
        meal_relation: 'BEFORE_FOOD',
        duration_days: 5,
        warnings: ['Take on empty stomach'],
      },
    ],
    warnings: ['Complete antibiotic course', 'Monitor for allergic reactions'],
    red_flags: ['Difficulty breathing', 'Severe skin rash', 'Severe dizziness'],
    status: 'SYNTHETIC DEMO DATA',
  },
  {
    id: 'kannada-consultation',
    title: 'Kannada Consultation',
    subtitle: 'Kannada + English',
    language: 'Kannada + English',
    languageSymbol: 'ಕನ್ನಡ',
    shortDescription: 'Diabetes and blood-pressure management with two daily medicines.',
    syntheticTranscript:
      '[SYNTHETIC DEMO DATA] "Sample Tablet Metformin 500mg, ಬೆಳಿಗ್ಗೆ ಮತ್ತು ರಾತ್ರಿ ಊಟದ ನಂತರ ಒಂದೊಂದು ಮಾತ್ರೆ ತೆಗೆದುಕೊಳ್ಳಿ. Sample Tablet Amlodipine 5mg, ಬೆಳಿಗ್ಗೆ ಒಂದು ಮಾತ್ರೆ. ನಿಯಮಿತವಾಗಿ BP ಮತ್ತು sugar check ಮಾಡಿಸಿಕೊಳ್ಳಿ. ಕಾಲು ಊತ ಅಥವಾ ತೀವ್ರ ತಲೆನೋವು ಬಂದರೆ ತಕ್ಷಣ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ."',
    medications: [
      {
        id: 'med_kan_1',
        drug_name: 'Sample Metformin',
        strength: '500mg',
        form: 'Tablet',
        dose_per_intake: 1,
        schedule: { morning: true, afternoon: false, night: true },
        meal_relation: 'AFTER_FOOD',
        duration_days: 30,
        warnings: ['Monitor blood sugar regularly'],
      },
      {
        id: 'med_kan_2',
        drug_name: 'Sample Amlodipine',
        strength: '5mg',
        form: 'Tablet',
        dose_per_intake: 1,
        schedule: { morning: true, afternoon: false, night: false },
        meal_relation: 'IRRESPECTIVE_OF_FOOD',
        duration_days: 30,
        warnings: ['Monitor for ankle swelling'],
      },
    ],
    warnings: ['Regular BP and sugar monitoring required'],
    red_flags: ['Ankle swelling', 'Severe headache', 'Hypoglycemia symptoms'],
    status: 'SYNTHETIC DEMO DATA',
  },
  {
    id: 'marathi-consultation',
    title: 'Marathi Consultation',
    subtitle: 'Marathi',
    language: 'Marathi',
    languageSymbol: 'मराठी',
    shortDescription: 'Hypertension management with lifestyle guidance.',
    syntheticTranscript:
      '[SYNTHETIC DEMO DATA] "Sample Tablet Telmisartan 40mg, सकाळी न्याहारीनंतर एक गोळी दररोज. Sample Tablet Hydrochlorothiazide 12.5mg, सकाळी एक गोळी. मीठ कमी खा आणि रोज सकाळी थोडा वेळ चाला. चक्कर येत असल्यास किंवा डोके जड वाटल्यास लगेच डॉक्टरांना भेटा."',
    medications: [
      {
        id: 'med_mar_1',
        drug_name: 'Sample Telmisartan',
        strength: '40mg',
        form: 'Tablet',
        dose_per_intake: 1,
        schedule: { morning: true, afternoon: false, night: false },
        meal_relation: 'AFTER_FOOD',
        duration_days: 30,
        warnings: ['Reduce salt intake', 'Walk daily'],
      },
      {
        id: 'med_mar_2',
        drug_name: 'Sample Hydrochlorothiazide',
        strength: '12.5mg',
        form: 'Tablet',
        dose_per_intake: 1,
        schedule: { morning: true, afternoon: false, night: false },
        meal_relation: 'IRRESPECTIVE_OF_FOOD',
        duration_days: 30,
        warnings: ['Stay hydrated', 'Monitor potassium levels'],
      },
    ],
    warnings: ['Reduce dietary salt', 'Maintain regular exercise'],
    red_flags: ['Persistent dizziness', 'Heaviness in head', 'Chest pain'],
    status: 'SYNTHETIC DEMO DATA',
  },
];
