/**
 * localizationService.ts
 *
 * Scalable Multilingual Localization & Translation Engine for RakshaNet.
 * Supports 13 Official Indian Languages with Reviewed Emergency Safety Terminology:
 *
 * 1.  English (en)
 * 2.  Hindi (hi) — हिन्दी
 * 3.  Kannada (kn) — ಕನ್ನಡ
 * 4.  Malayalam (ml) — മലയാളം
 * 5.  Tamil (ta) — தமிழ்
 * 6.  Telugu (te) — తెలుగు
 * 7.  Marathi (mr) — मराठी
 * 8.  Bengali (bn) — বাংলা
 * 9.  Gujarati (gu) — ગુજરાતી
 * 10. Punjabi (pa) — ਪੰਜਾਬੀ
 * 11. Urdu (ur) — اردو (RTL)
 * 12. Odia (or) — ଓଡ଼ିଆ
 * 13. Assamese (as) — অসমীয়া
 *
 * NON-NEGOTIABLE ARCHITECTURE:
 * - Does not rely on automatic translation alone for critical emergency instructions.
 * - Human-reviewed safety phrasing for Zero FIR, 112, 1091, First Aid, and SOS actions.
 * - Works 100% offline with zero remote translation API dependency during life-threatening crises.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';
import type { SupportedLanguage, LanguageMetadata } from '../types';

export const LANGUAGE_STORAGE_KEY = '@rakshanet_selected_language';

export const SUPPORTED_LANGUAGES: LanguageMetadata[] = [
  { code: 'en', name: 'English', nativeName: 'English', region: 'India (All-Union)' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', region: 'North / Central' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'Karnataka' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'Kerala' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'Tamil Nadu' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'Andhra Pradesh & Telangana' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'Maharashtra' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'West Bengal & Tripura' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'Gujarat' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'Punjab' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', region: 'All-India / J&K / Telangana', isRTL: true },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', region: 'Odisha' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', region: 'Assam' },
];

/**
 * Reviewed Translations for High-Risk Emergency Terminology across 13 Indian Languages
 */
export const EMERGENCY_TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    emergencySOS: 'EMERGENCY SOS',
    startLoudSOS: 'Start Loud SOS Alarm',
    silentSOS: 'Silent SOS',
    call112: 'Call 112 Emergency',
    callWomenHelpline: 'Call 1091 Women Helpline',
    callPolice: 'Call 100 Police',
    callAmbulance: 'Call 108 Ambulance',
    domesticHelpline181: 'Call 181 Women in Distress',
    cyberHelpline1930: 'Call 1930 Cybercrime Support',
    nalsaLegalAid15100: 'Call 15100 NALSA Legal Aid',
    threatMode: 'I Feel Unsafe (Threat Mode)',
    fakeCall: 'Trigger Fake Pretext Call',
    safeHavens: 'Find Verified Safe Places',
    shareLocation: 'Share Live GPS Coordinates',
    cancelAccidental: 'Cancel (Accidental Tap)',
    dangerDetected: 'Immediate Danger Detected',
    zeroFirNotice: 'Zero FIR: Any police station must register FIR without jurisdictional delay (Sec 154 CrPC / BNSS).',
    pepperSprayFirstAid: 'Pepper Spray: Flush eyes immediately with cold running water for 15+ minutes. Do NOT rub.',
    homeTab: 'Home',
    journeyTab: 'Safe Journey',
    sosTab: 'SOS Center',
    safetyTab: 'Safety Hub',
    profileTab: 'Contacts & Setup',
    highContrastMode: 'High Contrast Mode',
    largeButtons: 'Large Button Targets',
    voiceAnnounce: 'Screen Reader Voice Readout',
    readAloud: 'Read Aloud with Voice',
  },
  hi: {
    emergencySOS: 'आपातकालीन एसओएस',
    startLoudSOS: 'तेज़ सायरन एसओएस शुरू करें',
    silentSOS: 'मौन (साइलेंट) एसओएस',
    call112: '112 आपातकालीन सेवा पर कॉल करें',
    callWomenHelpline: '1091 महिला हेल्पलाइन',
    callPolice: '100 पुलिस को कॉल करें',
    callAmbulance: '108 एम्बुलेंस को कॉल करें',
    domesticHelpline181: '181 घरेलू संकट हेल्पलाइन',
    cyberHelpline1930: '1930 साइबर अपराध हेल्पलाइन',
    nalsaLegalAid15100: '15100 विधिक सहायता (NALSA)',
    threatMode: 'मुझे असुरक्षित महसूस हो रहा है',
    fakeCall: 'नकली इनकमिंग कॉल शुरू करें',
    safeHavens: 'सत्यापित सुरक्षित स्थान खोजें',
    shareLocation: 'लाइव जीपीएस लोकेशन शेयर करें',
    cancelAccidental: 'रद्द करें (गलती से दबा)',
    dangerDetected: 'तत्काल ख़तरे का पता चला',
    zeroFirNotice: 'ज़ीरो एफआईआर: कोई भी पुलिस स्टेशन बिना अधिकार क्षेत्र के बहाने के एफआईआर दर्ज करने के लिए कानूनी रूप से बाध्य है।',
    pepperSprayFirstAid: 'पेपर स्प्रे उपचार: आंखों को 15 मिनट तक ठंडे बहते पानी से धोएं। आंखें बिल्कुल न मलें।',
    homeTab: 'होम',
    journeyTab: 'सुरक्षित यात्रा',
    sosTab: 'एसओएस केंद्र',
    safetyTab: 'सुरक्षा केंद्र',
    profileTab: 'संपर्क व सेटिंग्स',
    highContrastMode: 'उच्च कंट्रास्ट मोड',
    largeButtons: 'बड़े बटन मोड',
    voiceAnnounce: 'स्क्रीन रीडर आवाज़',
    readAloud: 'आवाज़ में पढ़कर सुनाएं',
  },
  kn: {
    emergencySOS: 'ತುರ್ತು ಎಸ್ಒಎಸ್',
    startLoudSOS: 'ದೊಡ್ಡ ಧ್ವನಿಯ ಸೈರನ್ ಎಸ್ಒಎಸ್ ಪ್ರಾರಂಭಿಸಿ',
    silentSOS: 'ಮೌನ (ಸೈಲೆಂಟ್) ಎಸ್ಒಎಸ್',
    call112: '112 ತುರ್ತು ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ',
    callWomenHelpline: '1091 ಮಹಿಳಾ ಸಹಾಯವಾಣಿ',
    callPolice: '100 ಪೋಲಿಸ್ ಸಹಾಯವಾಣಿ',
    callAmbulance: '108 ಅಂಬ್ಯುಲೆನ್ಸ್',
    domesticHelpline181: '181 ಮಹಿಳಾ ಸಂಕಷ್ಟ ಸಹಾಯವಾಣಿ',
    cyberHelpline1930: '1930 ಸೈಬರ್ ಕ್ರೈಮ್ ಸಹಾಯವಾಣಿ',
    nalsaLegalAid15100: '15100 ಕಾನೂನು ನೆರವು (NALSA)',
    threatMode: 'ನನಗೆ ಅಸುರಕ್ಷಿತ ಅನಿಸುತ್ತಿದೆ',
    fakeCall: 'ನಕಲಿ ಕರೆ ಸಕ್ರಿಯಗೊಳಿಸಿ',
    safeHavens: 'ಪರಿಶೀಲಿಸಿದ ಸುರಕ್ಷಿತ ತಾಣಗಳು',
    shareLocation: 'ಲೈವ್ ಜಿಪಿಎಸ್ ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ',
    cancelAccidental: 'ರದ್ದುಮಾಡಿ (ತಪ್ಪಾಗಿ ಒತ್ತಲಾಗಿದೆ)',
    dangerDetected: 'ತಕ್ಷಣದ ಅಪಾಯ ಪತ್ತೆಯಾಗಿದೆ',
    zeroFirNotice: 'ಜೀರೋ ಎಫ್‌ಐಆರ್: ಅಧಿಕಾರ ವ್ಯಾಪ್ತಿ ಪರಿಗಣಿಸದೆ ಯಾವುದೇ ಪೊಲೀಸ್ ಠಾಣೆಯು ದೂರನ್ನು ದಾಖಲಿಸಿಕೊಳ್ಳಬೇಕು.',
    pepperSprayFirstAid: 'ಪೆಪ್ಪರ್ ಸ್ಪ್ರೇ ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ: ಕನಿಷ್ಠ 15 ನಿಮಿಷ ತಣ್ಣನೆಯ ನೀರಿನಿಂದ ತೊಳೆಯಿರಿ. ಕಣ್ಣುಗಳನ್ನು ಉಜ್ಜಬೇಡಿ.',
    homeTab: 'ಮುಖಪುಟ',
    journeyTab: 'ಸುರಕ್ಷಿತ ಪ್ರಯಾಣ',
    sosTab: 'ಎಸ್ಒಎಸ್ ಕೇಂದ್ರ',
    safetyTab: 'ಸುರಕ್ಷತಾ ಕೇಂದ್ರ',
    profileTab: 'ಸಂಪರ್ಕಗಳು',
    highContrastMode: 'ಹೈ ಕಾಂಟ್ರಾಸ್ಟ್ ಮೋಡ್',
    largeButtons: 'ದೊಡ್ಡ ಬಟನ್‌ಗಳು',
    voiceAnnounce: 'ಧ್ವನಿ ಓದುವಿಕೆ',
    readAloud: 'ಧ್ವನಿಯಲ್ಲಿ ಓದಿ',
  },
  ml: {
    emergencySOS: 'അടിയന്തര എസ്ഒഎസ്',
    startLoudSOS: 'ഉച്ചത്തിലുള്ള സൈറൺ ആരംഭിക്കുക',
    silentSOS: 'നിശബ്ദ എസ്ഒഎസ്',
    call112: '112 അടിയന്തര നമ്പറിലേക്ക് വിളിക്കുക',
    callWomenHelpline: '1091 വനിതാ ഹെൽപ്പ്‌ലൈൻ',
    callPolice: '100 പോലീസ് സേവനം',
    callAmbulance: '108 ആംബുലൻസ്',
    domesticHelpline181: '181 വനിതാ സഹായവാണി',
    cyberHelpline1930: '1930 സൈബർ ക്രൈം ഹെൽപ്പ്‌ലൈൻ',
    nalsaLegalAid15100: '15100 സൗജന്യ നിയമസഹായം',
    threatMode: 'അപകട സാധ്യത തോന്നുന്നു',
    fakeCall: 'വ്യാജ കോൾ ആരംഭിക്കുക',
    safeHavens: 'സുരക്ഷിത സ്ഥാനങ്ങൾ കണ്ടെത്തുക',
    shareLocation: 'തത്സമയ ലൊക്കേഷൻ പങ്കിടുക',
    cancelAccidental: 'റദ്ദാക്കുക (അബദ്ധത്തിൽ സംഭവിച്ചത്)',
    dangerDetected: 'ഉടൻ അപകടം സ്ഥിരീകരിച്ചു',
    zeroFirNotice: 'സീറോ എഫ്ഐആർ: ഏത് പോലീസ് സ്റ്റേഷനിലും പരാതി നിഷേധിക്കാൻ പാടില്ല.',
    pepperSprayFirstAid: 'പെപ്പർ സ്പ്രേ പ്രഥമശുശ്രൂഷ: 15 മിനിറ്റ് തണുത്ത വെള്ളത്തിൽ കണ്ണുകൾ കഴുകുക. തിരുമ്മരുത്.',
    homeTab: 'ഹോം',
    journeyTab: 'യാത്രാ സുരക്ഷ',
    sosTab: 'എസ്ഒഎസ്',
    safetyTab: 'സുരക്ഷാ കേന്ദ്രം',
    profileTab: 'കോൺടാക്റ്റുകൾ',
    highContrastMode: 'ഹൈ കോൺട്രാസ്റ്റ്',
    largeButtons: 'വലിയ ബട്ടണുകൾ',
    voiceAnnounce: 'വോയ്‌സ് അനൗൺസ്‌മെന്റ്',
    readAloud: 'ശബ്‌ദത്തിൽ കേൾക്കുക',
  },
  ta: {
    emergencySOS: 'அவசர எஸ்ஓஎஸ்',
    startLoudSOS: 'சத்தமான சைரன் எஸ்ஓஎஸ் தொடங்கவும்',
    silentSOS: 'அமைதியான எஸ்ஓஎஸ்',
    call112: '112 அவசர உதவிக்கு அழைக்கவும்',
    callWomenHelpline: '1091 பெண்கள் உதவி எண்',
    callPolice: '100 காவல்துறை உதவி',
    callAmbulance: '108 ஆம்புலன்ஸ் சேவை',
    domesticHelpline181: '181 பெண்கள் துயர் உதவி எண்',
    cyberHelpline1930: '1930 சைபர் கிரைம் உதவி',
    nalsaLegalAid15100: '15100 சட்ட உதவி மையம்',
    threatMode: 'நான் பாதுகாப்பற்றதாக உணர்கிறேன்',
    fakeCall: 'போலி அழைப்பைத் தொடங்கவும்',
    safeHavens: 'பாதுகாப்பான இடங்களைக் கண்டறியவும்',
    shareLocation: 'நேரலை ஜிபிஎஸ் பகிர்வு',
    cancelAccidental: 'ரத்து செய் (தவறுதலாக அழுத்தப்பட்டது)',
    dangerDetected: 'உடனடி ஆபத்து கண்டறியப்பட்டது',
    zeroFirNotice: 'ஜீரோ எஃப்ஐஆர்: எல்லை வரம்பு இன்றி எந்த காவல் நிலையமும் புகாரைப் பதிவு செய்ய வேண்டும்.',
    pepperSprayFirstAid: 'பெப்பர் ஸ்ப்ரே முதலுதவி: 15 நிமிடங்களுக்கு குளிர்ந்த நீரில் கண்களைக் கழுவவும். தேய்க்க வேண்டாம்.',
    homeTab: 'முகப்பு',
    journeyTab: 'பயணப் பாதுகாப்பு',
    sosTab: 'எஸ்ஓஎஸ் மையம்',
    safetyTab: 'பாதுகாப்பு மையம்',
    profileTab: 'தொடர்புகள்',
    highContrastMode: 'உயர் மாறுபட்ட முறை',
    largeButtons: 'பெரிய பொத்தான்கள்',
    voiceAnnounce: 'குரல் அறிவிப்பு',
    readAloud: 'குரலில் வாசிக்கவும்',
  },
  te: {
    emergencySOS: 'అత్యవసర ఎస్ఓఎస్',
    startLoudSOS: 'లౌడ్ సైరన్ ఎస్ఓఎస్ ప్రారంభించండి',
    silentSOS: 'సైలెంట్ ఎస్ఓఎస్',
    call112: '112 అత్యవసర నంబరుకు కాల్ చేయండి',
    callWomenHelpline: '1091 మహిళా హెల్ప్‌లైన్',
    callPolice: '100 పోలీస్ హెల్ప్‌లైన్',
    callAmbulance: '108 అంబులెన్స్ సర్వీస్',
    domesticHelpline181: '181 మహిళా సహాయ కేంద్రం',
    cyberHelpline1930: '1930 సైబర్ క్రైమ్ హెల్ప్‌లైన్',
    nalsaLegalAid15100: '15100 న్యాయ సహాయం (NALSA)',
    threatMode: 'నేను అభద్రతగా ఉన్నాను',
    fakeCall: 'నకిలీ కాల్ ప్రారంభించండి',
    safeHavens: 'ధృవీకరించబడిన సురక్షిత ప్రదేశాలు',
    shareLocation: 'లైవ్ లొకేషన్ షేర్ చేయండి',
    cancelAccidental: 'రద్దు చేయి (పొరపాటున నొక్కినది)',
    dangerDetected: 'తక్షణ ప్రమాదం గుర్తించబడింది',
    zeroFirNotice: 'జీరో ఎఫ్ఐఆర్: అధికార పరిధితో సంబంధం లేకుండా ఏ పోలీస్ స్టేషన్ అయినా ఫిర్యాదును నమోదు చేయాలి.',
    pepperSprayFirstAid: 'పెప్పర్ స్ప్రే చికిత్స: కళ్లను 15 నిమిషాల పాటు చల్లటి నీటితో కడగాలి. రుద్దవద్దు.',
    homeTab: 'హోమ్',
    journeyTab: 'సురక్షిత ప్రయాణం',
    sosTab: 'ఎస్ఓఎస్ కేంద్రం',
    safetyTab: 'రక్షణ కేంద్రం',
    profileTab: 'పరిచయాలు',
    highContrastMode: 'హై కాంట్రాస్ట్ మోడ్',
    largeButtons: 'పెద్ద బటన్లు',
    voiceAnnounce: 'వాయిస్ చదువుట',
    readAloud: 'వాయిస్‌లో వినండి',
  },
  mr: {
    emergencySOS: 'आपत्कालीन एसओएस',
    startLoudSOS: 'मोठ्या आवाजाचा सायरन सुरू करा',
    silentSOS: 'मूक (सायलेंट) एसओएस',
    call112: '112 आपत्कालीन नंबरवर कॉल करा',
    callWomenHelpline: '1091 महिला हेल्पलाइन',
    callPolice: '100 पोलीस मदत',
    callAmbulance: '108 रुग्णवाहिका',
    domesticHelpline181: '181 महिला सहाय्यता हेल्पलाईन',
    cyberHelpline1930: '1930 सायबर गुन्हे हेल्पलाईन',
    nalsaLegalAid15100: '15100 विधी सहाय्य (NALSA)',
    threatMode: 'मला असुरक्षित वाटत आहे',
    fakeCall: 'बनावट कॉल सुरू करा',
    safeHavens: 'सत्यापित सुरक्षित ठिकाणे शोधा',
    shareLocation: 'लाइव्ह जीपीएस स्थान शेअर करा',
    cancelAccidental: 'रद्द करा (चुकीने दाबले गेले)',
    dangerDetected: 'तातडीचा धोका आढळला',
    zeroFirNotice: 'झिरो एफआयआर: कोणत्याही पोलीस ठाण्यात हद्दीचा विचार न करता गुन्हा नोंदवणे बंधनकारक आहे.',
    pepperSprayFirstAid: 'पेपर स्प्रे प्रथमोपचार: १५ मिनिटे थंड पाण्याने डोळे धुवा. डोळे चोळू नका.',
    homeTab: 'होम',
    journeyTab: 'सुरक्षित प्रवास',
    sosTab: 'एसओएस केंद्र',
    safetyTab: 'सुरक्षा केंद्र',
    profileTab: 'संपर्क',
    highContrastMode: 'उच्च कॉन्ट्रास्ट मोड',
    largeButtons: 'मोठे बटन्स',
    voiceAnnounce: 'व्हॉइस घोषणा',
    readAloud: 'आवाजात ऐका',
  },
  bn: {
    emergencySOS: 'জরুরি এসওএস',
    startLoudSOS: 'উচ্চ সাইরেন এসওএস চালু করুন',
    silentSOS: 'নীরব (সাইলেন্ট) এসওএস',
    call112: '১১২ জরুরি নম্বরে কল করুন',
    callWomenHelpline: '১০৯১ মহিলা হেল্পলাইন',
    callPolice: '১০০ পুলিশ সহায়তা',
    callAmbulance: '১০৮ অ্যাম্বুলেন্স সেবা',
    domesticHelpline181: '১৮১ মহিলা সংকট হেল্পলাইন',
    cyberHelpline1930: '১৯৩০ সাইবার ক্রাইম হেল্পলাইন',
    nalsaLegalAid15100: '১৫১০০ আইনি সহায়তা (NALSA)',
    threatMode: 'আমি অসুরক্ষিত বোধ করছি',
    fakeCall: 'নকল কল শুরু করুন',
    safeHavens: 'যাচাইকৃত নিরাপদ আশ্রয় খুঁজুন',
    shareLocation: 'লাইভ অবস্থান শেয়ার করুন',
    cancelAccidental: 'বাতিল করুন (ভুলবশত স্পর্শ)',
    dangerDetected: 'তাৎক্ষণিক বিপদ চিহ্নিত',
    zeroFirNotice: 'জিরো এফআইআর: এক্তিয়ার নির্বিশেষে যেকোনো থানায় অভিযোগ গ্রহণ করতে পুলিশ বাধ্য।',
    pepperSprayFirstAid: 'পেপার স্প্রে প্রাথমিক চিকিৎসা: ১৫ মিনিট ঠান্ডা পানি দিয়ে চোখ ধুয়ে নিন। ঘষবেন না।',
    homeTab: 'হোম',
    journeyTab: 'নিরাপদ যাত্রা',
    sosTab: 'এসওএস কেন্দ্র',
    safetyTab: 'সুরক্ষা কেন্দ্র',
    profileTab: 'যোগাযোগ',
    highContrastMode: 'হাই কন্ট্রাস্ট মোড',
    largeButtons: 'বড় বোতাম',
    voiceAnnounce: 'ভয়েস ঘোষণা',
    readAloud: 'ভয়েসে শুনুন',
  },
  gu: {
    emergencySOS: 'કટોકટી એસઓએસ',
    startLoudSOS: 'મોટો સાયરન એસઓએસ શરૂ કરો',
    silentSOS: 'શાંત (સાયલન્ટ) એસઓએસ',
    call112: '૧૧૨ કટોકટી સેવા પર કૉલ કરો',
    callWomenHelpline: '૧૦૯૧ મહિલા હેલ્પલાઇન',
    callPolice: '૧૦૦ પોલીસ સેવા',
    callAmbulance: '૧૦૮ એમ્બ્યુલન્સ સેવા',
    domesticHelpline181: '૧૮૧ મહિલા સહાય હેલ્પલાઇન',
    cyberHelpline1930: '૧૯૩૦ સાયબર ક્રાઈમ હેલ્પલાઈન',
    nalsaLegalAid15100: '૧૫૧૦૦ કાનૂની સહાય (NALSA)',
    threatMode: 'મને અસુરક્ષિત લાગે છે',
    fakeCall: 'નકલી કૉલ શરૂ કરો',
    safeHavens: 'ચકાસાયેલ સલામત સ્થળો શોધો',
    shareLocation: 'લાઇવ સ્થાન શેર કરો',
    cancelAccidental: 'રદ કરો (ભૂલથી દબાયેલું)',
    dangerDetected: 'તાત્કાલિક જોખમ જણાયું',
    zeroFirNotice: 'ઝીરો એફઆઈઆર: કોઈપણ પોલીસ સ્ટેશને હકુમત ધ્યાને લીધા વિના ફરિયાદ નોંધવી ફરજિયાત છે.',
    pepperSprayFirstAid: 'પેપર સ્પ્રે પ્રાથમિક સારવાર: આંખોને ૧૫ મિનિટ સુધી ઠંડા પાણીથી ધોવો. ચોળશો નહીં.',
    homeTab: 'હોમ',
    journeyTab: 'સલામત મુસાફરી',
    sosTab: 'એસઓએસ કેન્દ્ર',
    safetyTab: 'સુરક્ષા કેન્દ્ર',
    profileTab: 'સંપર્કો',
    highContrastMode: 'હાઇ કોન્ટ્રાસ્ટ મોડ',
    largeButtons: 'મોટા બટનો',
    voiceAnnounce: 'અવાજ જાહેરાત',
    readAloud: 'અવાજમાં સાંભળો',
  },
  pa: {
    emergencySOS: 'ਐਮਰਜੈਂਸੀ ਐਸਓਐਸ',
    startLoudSOS: 'ਉੱਚਾ ਸਾਇਰਨ ਐਸਓਐਸ ਸ਼ੁਰੂ ਕਰੋ',
    silentSOS: 'ਸ਼ਾਂਤ (ਸਾਈਲੈਂਟ) ਐਸਓਐਸ',
    call112: '112 ਐਮਰਜੈਂਸੀ ਕਾਲ ਕਰੋ',
    callWomenHelpline: '1091 ਮਹਿਲਾ ਹੈਲਪਲਾਈਨ',
    callPolice: '100 ਪੁਲਿਸ ਹੈਲਪਲਾਈਨ',
    callAmbulance: '108 ਐਂਬੂਲੈਂਸ ਸੇਵਾ',
    domesticHelpline181: '181 ਮਹਿਲਾ ਸਹਾਇਤਾ ਹੈਲਪਲਾਈਨ',
    cyberHelpline1930: '1930 ਸਾਈਬਰ ਕ੍ਰਾਈਮ ਹੈਲਪਲਾਈਨ',
    nalsaLegalAid15100: '15100 ਕਾਨੂੰਨੀ ਸਹਾਇਤਾ (NALSA)',
    threatMode: 'ਮੈਨੂੰ ਅਸੁਰੱਖਿਅਤ ਮਹਿਸੂਸ ਹੋ ਰਿਹਾ ਹੈ',
    fakeCall: 'ਫੇਕ ਕਾਲ ਸ਼ੁਰੂ ਕਰੋ',
    safeHavens: 'ਪ੍ਰਮਾਣਿਤ ਸੁਰੱਖਿਅਤ ਥਾਵਾਂ ਲੱਭੋ',
    shareLocation: 'ਲਾਈਵ ਟਿਕਾਣਾ ਸਾਂਝਾ ਕਰੋ',
    cancelAccidental: 'ਰੱਦ ਕਰੋ (ਗ਼ਲਤੀ ਨਾਲ ਦਬਿਆ)',
    dangerDetected: 'ਤੁਰੰਤ ਖ਼ਤਰਾ ਪਛਾਣਿਆ ਗਿਆ',
    zeroFirNotice: 'ਜ਼ੀਰੋ ਐਫਆਈਆਰ: ਕਿਸੇ ਵੀ ਥਾਣੇ ਵੱਲੋਂ ਬਿਨਾਂ ਅਧਿਕਾਰ ਖੇਤਰ ਦੇ ਬਹਾਨੇ ਐਫਆਈਆਰ ਦਰਜ ਕਰਨਾ ਕਾਨੂੰਨੀ ਤੌਰ ਤੇ ਲਾਜ਼ਮੀ ਹੈ।',
    pepperSprayFirstAid: 'ਪੈਪਰ ਸਪਰੇਅ ਇਲਾਜ: ਅੱਖਾਂ ਨੂੰ 15 ਮਿੰਟ ਤੱਕ ਠੰਡੇ ਪਾਣੀ ਨਾਲ ਧੋਵੋ। ਅੱਖਾਂ ਨਾ ਮਲੋ।',
    homeTab: 'ਘਰ',
    journeyTab: 'ਸੁਰੱਖਿਅਤ ਸਫ਼ਰ',
    sosTab: 'ਐਸਓਐਸ ਕੇਂਦਰ',
    safetyTab: 'ਸੁਰੱਖਿਆ ਕੇਂਦਰ',
    profileTab: 'ਸੰਪਰਕ',
    highContrastMode: 'ਹਾਈ ਕੰਟ੍ਰਾਸਟ ਮੋਡ',
    largeButtons: 'ਵੱਡੇ ਬਟਨ',
    voiceAnnounce: 'ਅਵਾਜ਼ ਐਲਾਨ',
    readAloud: 'ਅਵਾਜ਼ ਵਿੱਚ ਸੁਣੋ',
  },
  ur: {
    emergencySOS: 'ہنگامی ایس او ایس',
    startLoudSOS: 'بلند سائرن الرٹ شروع کریں',
    silentSOS: 'خاموش ایس او ایس',
    call112: '112 ہنگامی ہیلپ لائن پر کال کریں',
    callWomenHelpline: '1091 خواتین ہیلپ لائن',
    callPolice: '100 پولیس سروس',
    callAmbulance: '108 ایمبولینس سروس',
    domesticHelpline181: '181 گھریلو تشدد ہیلپ لائن',
    cyberHelpline1930: '1930 سائبر کرائم ہیلپ لائن',
    nalsaLegalAid15100: '15100 قانونی امداد (NALSA)',
    threatMode: 'مجھے خطرہ محسوس ہو رہا ہے',
    fakeCall: 'جعلی کال شروع کریں',
    safeHavens: 'تصدیق شدہ محفوظ مقامات تلاش کریں',
    shareLocation: 'براہ راست لوکیشن شیئر کریں',
    cancelAccidental: 'منسوخ کریں (غلطی سے کلک ہوا)',
    dangerDetected: 'فوری خطرے کی نشاندہی',
    zeroFirNotice: 'زیرو ایف آئی آر: کسی بھی تھانے میں دائرہ اختیار کی قید کے بغیر ایف آئی آر درج کرانا قانونی حق ہے۔',
    pepperSprayFirstAid: 'پیپر اسپرے ابتدائی طبی امداد: آنکھوں کو 15 منٹ تک ٹھنڈے بہتے پانی سے دھوئیں، بالکل نہ ملیں۔',
    homeTab: 'ہوم',
    journeyTab: 'محفوظ سفر',
    sosTab: 'ایس او ایس سینٹر',
    safetyTab: 'سیفٹی حب',
    profileTab: 'رابطے اور ترتیبات',
    highContrastMode: 'ہائی کنٹراسٹ موڈ',
    largeButtons: 'بڑے بٹن',
    voiceAnnounce: 'صوتی اعلان',
    readAloud: 'آواز میں سنیں',
  },
  or: {
    emergencySOS: 'ଜରୁରୀକାଳୀନ ଏସଓଏସ',
    startLoudSOS: 'ଉଚ୍ଚ ସାଇରନ ଏସଓଏସ ଆରମ୍ଭ କରନ୍ତୁ',
    silentSOS: 'ନୀରବ ଏସଓଏସ',
    call112: '୧୧୨ ଜରୁରୀକାଳୀନ କଲ୍',
    callWomenHelpline: '୧୦୯୧ ମହିଳା ହେଲ୍ପଲାଇନ୍',
    callPolice: '୧୦୦ ପୋଲିସ ସେବା',
    callAmbulance: '୧୦୮ ଆମ୍ବୁଲାନ୍ସ ସେବା',
    domesticHelpline181: '୧୮୧ ମହିଳା ସହାୟତା ହେଲ୍ପଲାଇନ୍',
    cyberHelpline1930: '୧୯୩୦ ସାଇବର ଅପରାଧ ହେଲ୍ପଲାଇନ୍',
    nalsaLegalAid15100: '୧୫୧୦୦ ଆଇନଗତ ସହାୟତା (NALSA)',
    threatMode: 'ମୁଁ ଅସୁରକ୍ଷିତ ଅନୁଭବ କରୁଛି',
    fakeCall: 'ନକଲି କଲ୍ ଆରମ୍ଭ କରନ୍ତୁ',
    safeHavens: 'ଯାଞ୍ଚ ହୋଇଥିବା ନିରାପଦ ସ୍ଥାନ ଖୋଜନ୍ତୁ',
    shareLocation: 'ଲାଇଭ୍ ଜିପିଏସ୍ ଅବସ୍ଥାନ ସେୟାର କରନ୍ତୁ',
    cancelAccidental: 'ବାତିଲ୍ କରନ୍ତୁ (ଭୁଲରେ ଦବାଇ ଦିଆଯାଇଛି)',
    dangerDetected: 'ତୁରନ୍ତ ବିପଦ ଚିହ୍ନଟ ହୋଇଛି',
    zeroFirNotice: 'ଜିରୋ ଏଫଆଇଆର: କୌଣସି ପୋଲିସ୍ ଷ୍ଟେସନରେ କ୍ଷେତ୍ରାଧିକାର ବିନା ଏଫଆଇଆର ଦାଖଲ କରିବା ବାଧ୍ୟତାମୂଳକ।',
    pepperSprayFirstAid: 'ପେପର ସ୍ପ୍ରେ ପ୍ରାଥମିକ ଚିକିତ୍ସା: ୧୫ ମିନିଟ୍ ଧରି ଥଣ୍ଡା ପାଣିରେ ଆଖି ଧୁଅନ୍ତୁ। ଆଖି ମଳନ୍ତୁ ନାହିଁ।',
    homeTab: 'ମୂଳପୃଷ୍ଠା',
    journeyTab: 'ନିରାପଦ ଯାତ୍ରା',
    sosTab: 'ଏସଓଏସ କେନ୍ଦ୍ର',
    safetyTab: 'ସୁରକ୍ଷା କେନ୍ଦ୍ର',
    profileTab: 'ଯୋଗାଯୋଗ',
    highContrastMode: 'ଉଚ୍ଚ କଣ୍ଟ୍ରାଷ୍ଟ ମୋଡ୍',
    largeButtons: 'ବଡ଼ ବଟନ୍',
    voiceAnnounce: 'ଭଏସ୍ ଘୋଷଣା',
    readAloud: 'ଭଏସରେ ଶୁଣନ୍ତୁ',
  },
  as: {
    emergencySOS: 'জৰুৰীকালীন এছঅ’এছ',
    startLoudSOS: 'উচ্চ চাইৰেন এছঅ’এছ আৰম্ভ কৰক',
    silentSOS: 'নীৰৱ এছঅ’এছ',
    call112: '১১২ জৰুৰীকালীন সেৱা',
    callWomenHelpline: '১০৯১ মহিলা হেল্পলাইন',
    callPolice: '১০০ আৰক্ষী সেৱা',
    callAmbulance: '১০৮ এম্বুলেন্স সেৱা',
    domesticHelpline181: '১৮১ মহিলা সাহায্য হেল্পলাইন',
    cyberHelpline1930: '১৯৩০ চাইবাৰ অপৰাধ হেল্পলাইন',
    nalsaLegalAid15100: '১৫১০০ আইনী সাহায্য (NALSA)',
    threatMode: 'মই অসুৰক্ষিত অনুভৱ কৰিছো',
    fakeCall: 'নকল কল আৰম্ভ কৰক',
    safeHavens: 'পৰীক্ষিত সুৰক্ষিত স্থান বিচাৰক',
    shareLocation: 'লাইভ অৱস্থান শ্বেয়াৰ কৰক',
    cancelAccidental: 'বাতিল কৰক (ভুলবশতঃ স্পৰ্শ)',
    dangerDetected: 'তাৎক্ষণিক বিপদ ধৰা পৰিছে',
    zeroFirNotice: 'জিৰ’ এফআইআৰ: কোনো আৰক্ষী থানাই এলেকাক লৈ এফআইআৰ নাকচ কৰিব নোৱাৰে।',
    pepperSprayFirstAid: 'পিপাৰ স্প্ৰে’ প্ৰাথমিক চিকিৎসা: কমেও ১৫ মিনিট ঠাণ্ডা পানীৰে চকু ধুব লাগে। চকু নুঘঁহিব।',
    homeTab: 'গৃহপৃষ্ঠা',
    journeyTab: 'সুৰক্ষিত যাত্ৰা',
    sosTab: 'এছঅ’এছ কেন্দ্ৰ',
    safetyTab: 'সুৰক্ষা কেন্দ্ৰ',
    profileTab: 'যোগাযোগ',
    highContrastMode: 'উচ্চ কনট্ৰাষ্ট ম’ড',
    largeButtons: 'ডাঙৰ বুটাম',
    voiceAnnounce: 'কণ্ঠ ঘোষণা',
    readAloud: 'কণ্ঠত শুনক',
  },
};

export class LocalizationService {
  private static instance: LocalizationService;
  private currentLanguage: SupportedLanguage = 'en';
  private listeners: Array<(lang: SupportedLanguage) => void> = [];

  private constructor() {
    this.init();
  }

  public static getInstance(): LocalizationService {
    if (!LocalizationService.instance) {
      LocalizationService.instance = new LocalizationService();
    }
    return LocalizationService.instance;
  }

  private async init() {
    try {
      const savedLang = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (savedLang && SUPPORTED_LANGUAGES.some(l => l.code === savedLang)) {
        this.currentLanguage = savedLang as SupportedLanguage;
      }
    } catch (e) {
      console.warn('Failed to load saved language, defaulting to en', e);
    }
  }

  public getCurrentLanguage(): SupportedLanguage {
    return this.currentLanguage;
  }

  public async setLanguage(lang: SupportedLanguage): Promise<void> {
    if (this.currentLanguage === lang) return;
    this.currentLanguage = lang;
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch (e) {
      console.warn('Failed to persist language', e);
    }

    const meta = this.getLanguageMetadata(lang);
    if (meta.isRTL !== I18nManager.isRTL) {
      try {
        I18nManager.allowRTL(!!meta.isRTL);
        I18nManager.forceRTL(!!meta.isRTL);
      } catch (err) {
        // Safe fallback in Expo
      }
    }

    this.notifyListeners(lang);
  }

  public t(key: string, fallbackText?: string): string {
    const langDict = EMERGENCY_TRANSLATIONS[this.currentLanguage];
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    // Fallback to English
    const enDict = EMERGENCY_TRANSLATIONS.en;
    if (enDict && enDict[key]) {
      return enDict[key];
    }
    return fallbackText || key;
  }

  public getLanguageMetadata(lang?: SupportedLanguage): LanguageMetadata {
    const target = lang || this.currentLanguage;
    return SUPPORTED_LANGUAGES.find(l => l.code === target) || SUPPORTED_LANGUAGES[0];
  }

  public getAllSupportedLanguages(): LanguageMetadata[] {
    return SUPPORTED_LANGUAGES;
  }

  public getAllLanguages(): LanguageMetadata[] {
    return SUPPORTED_LANGUAGES;
  }

  public isRTL(lang?: SupportedLanguage): boolean {
    const meta = this.getLanguageMetadata(lang);
    return !!meta.isRTL;
  }

  public addListener(cb: (lang: SupportedLanguage) => void): () => void {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb);
    };
  }

  private notifyListeners(lang: SupportedLanguage) {
    this.listeners.forEach(cb => {
      try {
        cb(lang);
      } catch (e) {
        console.error('Error notifying language listener', e);
      }
    });
  }
}

export const localizationService = LocalizationService.getInstance();
