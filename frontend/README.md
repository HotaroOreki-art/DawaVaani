# DawaVaani — Multilingual Prescription & Patient Guidance Platform
## Interactive Product Prototype · All Three Stages · Synthetic Data

> Converts doctors' spoken prescriptions into structured, clinician-verified, multilingual patient instructions for Indian healthcare settings.

---

## 1. Product Vision & Architecture

In Indian healthcare settings, doctors frequently explain prescriptions verbally using Hinglish, Kannada, Marathi, Tamil, and Bengali. Patients often face challenges remembering multi-drug schedules, dietary timings, and critical warning signs.

**DawaVaani** bridges this gap:
```
Doctor Speaks (Voice / Dictation)
  └──> Transcribed & Extracted into Draft Prescription
         └──> Stage 01: Voice Capture Studio (/capture)
                └──> Stage 02: Doctor Review & Verification (/review)
                       └──> Doctor Explicit Sign-off (Demo Verified)
                              └──> Stage 03: Multilingual Patient Delivery (/deliver)
                                     ├──> Visual Dosing Cards (Sunrise / Sun / Moon / Plate)
                                     ├──> Vernacular Audio Player (Web Speech API)
                                     ├──> Patient Mobile Route (/patient/:token)
                                     ├──> Printable Clinic Handouts (A4 Print Styles)
                                     ├──> WhatsApp Preview Modal
                                     └──> FHIR R4 Bundle JSON Preview
```

### Core Clinical Principle
**No unverified AI-generated medical information ever reaches a patient.** Every prescription remains a strictly controlled draft until a clinician explicitly verifies and approves it. In this prototype, simulated approval is clearly marked as `DEMO VERIFIED — LOCAL PREVIEW ONLY`.

---

## 2. Complete Prototype Features

### A. Overview Dashboard (`/`)
- **Key Metric Cards**: Live tracking of sample consultations, drafts in review, demo-verified cases, and generated patient guides.
- **Quick Action Bar**: Direct entry points to Start Consultation, Open Sample Prescription, Preview Patient Guide, or View Recent Demo Cases.
- **Recent Consultations**: Filterable records with statuses (`DRAFT`, `IN REVIEW`, `DEMO VERIFIED`), direct links to their active stage, and timestamp tracking.
- **Workflow Guide**: Visual orientation of the 3-stage clinical pipeline.

### B. Stage 01 — Voice Capture (`/capture`)
- **Honest Microphone Studio**: Uses the browser's Web Speech API (`webkitSpeechRecognition` / `SpeechRecognition`) with real-time listening states (`READY`, `LISTENING`, `PROCESSING`, `MIC UNAVAILABLE`) and concentric pulse animations.
- **Simulate Sample Extraction**: Immediate one-click fallback for browsers without speech recognition.
- **Demo Scenario Selector**:
  - **Hinglish Consultation** (`हिन्दी`): Antibiotic course with antacid cover and rash warnings.
  - **Kannada Consultation** (`ಕನ್ನಡ`): Diabetes and hypertension maintenance therapy.
  - **Marathi Consultation** (`मराठी`): Hypertension management and lifestyle guidance.
- **Recognized Transcript Editor**: In-place editing, word count, synthetic status badges, and reset capability.

### C. Stage 02 — Doctor Review (`/review`)
- **Split-Screen Verification Workspace**:
  - **Left**: Medication card editor.
  - **Right**: Real-time safety validation checks, clinical red flags, and doctor approval panel.
- **Interactive Medication Cards**:
  - Medicine name, strength, and pharmaceutical form selector (`Tablet`, `Capsule`, `Syrup`, `Drops`, `Inhaler`, etc.).
  - Quantity per intake stepper and duration in days stepper.
  - Daily schedule toggles (**Morning / Subah**, **Afternoon / Dopahar**, **Night / Raat**) with intuitive icons.
  - Meal relation selector (`AFTER_FOOD`, `BEFORE_FOOD`, `ANYTIME`, `UNKNOWN`).
  - Add medicine and delete medicine affordances.
- **Live Safety Checks & Red Flags**:
  - Flags missing names, missing strengths, empty schedules, and unspecified meal timings.
  - Interactive clinical red flags list with custom alert addition/removal.
- **Demo Approval Action**:
  - Validates required fields, generates a frontend demo hash, applies the timestamp, and unlocks Stage 03.

### D. Stage 03 — Patient Delivery Studio (`/deliver`)
- **Unrestricted Inspection**: Can be viewed at any time; displays a prominent `PREVIEW ONLY — NOT YET CLINICIAN APPROVED` banner until Stage 02 sign-off.
- **Visual Dosing Card**: Printable table-style schedule featuring sunrise (morning), sun (afternoon), moon (night), and utensils (meal relation) icons.
- **Vernacular Language Switcher**: Switch between **English**, **Hindi (`हिन्दी`)**, **Kannada (`ಕನ್ನಡ`)**, and **Marathi (`मराठी`)** with instant text updates.
- **Vernacular Audio Player**: Browser Speech Synthesis (`speechSynthesis`) with play, pause, resume, progress bar, line highlighting, and speed controls (`0.8x`, `1.0x`, `1.2x`).
- **Patient QR Code**: Dynamically generates QR codes linking directly to `/patient/:token`.
- **Distribution Modals**:
  - **Print Preview**: Clean modal showing the A4 handout format.
  - **WhatsApp Preview**: Modal illustrating a patient-facing WhatsApp message (clearly labeled as simulated).
  - **FHIR R4 Preview**: Illustrative JSON export following Ayushman Bharat Digital Mission (ABDM) prescription profiles.

### E. Patient Mobile View (`/patient/:token`)
- Mobile-first, high-contrast, distraction-free interface tested for mobile screens (390px).
- Large primary **Listen / सुनें / ಕೇಳಿ** button with playback progress.
- Easy language switcher across Indian scripts.
- Visual morning/afternoon/night schedule cards with vernacular meal guidance.
- Emergency guidance card advising when to return to the clinic.

### F. Global Navigation & Tools
- **Global Search (`⌘K`)**: Instant search across consultations, languages, and demo scenarios.
- **Demo History (`/history`)**: Audit list of all consultation records in the active session.
- **Patient Guides (`/guides`)**: Quick library of all generated dosing cards.
- **Settings (`/settings`)**: Session configuration and full demo reset.

---

## 3. Tech Stack

- **React 19**
- **TypeScript 5.7**
- **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router v7** (`react-router-dom`)
- **qrcode.react** (SVG QR generator)
- **Lucide React** (feather-weight medical and workflow icons)
- **Google Fonts**: Inter, Noto Sans Devanagari, Noto Sans Kannada, Noto Sans Tamil, Noto Sans Bengali

---

## 4. Getting Started

### Prerequisites
- Node.js >= 18
- npm >= 9

### Installation
```bash
cd "frontend"
npm install
```

### Development Server (with hot reloading)
```bash
npm run dev -- --host
```
- Local URL: [http://localhost:5173/](http://localhost:5173/)

### Production Build & Type Check
```bash
npm run build
```

### Local Production Preview
```bash
npm run preview -- --host
```
- Local URL: [http://localhost:4173/](http://localhost:4173/)

---

## 5. Repository Structure

```
frontend/
├── public/
│   └── favicon.svg              # Brand icon
├── src/
│   ├── app/
│   │   ├── App.tsx              # Root application component
│   │   └── AppRouter.tsx        # React Router routes and provider setup
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppHeader.tsx    # Header with ⌘K search, mode & profile
│   │   │   ├── AppShell.tsx     # Shell with responsive sidebar
│   │   │   ├── Sidebar.tsx      # Left navigation sidebar
│   │   │   └── WorkflowStepper.tsx # 3-stage progression stepper
│   │   └── shared/
│   │       ├── Modal.tsx        # Accessible dialog wrapper
│   │       ├── SectionHeader.tsx # Header typography
│   │       └── StatusBadge.tsx  # Semantic clinical status pill
│   ├── data/
│   │   ├── demoScenarios.ts     # Multilingual synthetic consultations
│   │   └── demoTranslations.ts  # Curated regional text & translations
│   ├── features/
│   │   ├── overview/            # Dashboard, summary cards & recent cases
│   │   ├── capture/             # Voice capture studio, mic & transcript
│   │   ├── review/              # Medication editor, schedule & approvals
│   │   ├── delivery/            # Dosing card, TTS player, QR & print
│   │   ├── patient/             # Standalone patient mobile view (/patient/:token)
│   │   ├── guides/              # Patient guides gallery
│   │   ├── history/             # Session history log
│   │   └── settings/            # Workspace settings & demo reset
│   ├── hooks/
│   │   ├── useDemoStore.tsx     # Centralized synthetic state management
│   │   ├── useVernacularTTS.ts  # Web Speech API speech synthesis hook
│   │   └── useVoiceCapture.ts   # Web Speech API voice recognition hook
│   ├── services/
│   │   ├── apiClient.ts         # Future FastAPI backend integration client
│   │   ├── mockPrescriptionService.ts # Local mock service implementation
│   │   └── prescriptionService.ts # Service interface contract
│   ├── styles/
│   │   ├── print.css            # Print styles for patient dosing card
│   │   └── tokens.css           # Design tokens, palette & Indian font stack
│   ├── types/
│   │   └── prescription.ts      # TypeScript interfaces and contracts
│   ├── index.css                # Tailwind v4 import & keyframe animations
│   └── main.tsx                 # Application entry point
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 6. Future FastAPI Backend Integration

When the backend developer connects the Python/FastAPI service:
- Configure `VITE_API_BASE_URL` in `.env`.
- Replace `mockPrescriptionService` calls with `apiClient` in the service layer.
- All UI components are decoupled and communicate through `prescriptionService.ts`.
