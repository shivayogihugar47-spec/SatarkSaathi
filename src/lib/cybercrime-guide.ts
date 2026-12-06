import type { SupportedLanguage } from "./scam/types";

export type LocalizedText = Record<SupportedLanguage, string>;

function L(en: string, hi: string, kn: string): LocalizedText {
  return { en, hi, kn };
}

export function pick(text: LocalizedText, language: SupportedLanguage): string {
  return text[language] || text.en;
}

/**
 * A detailed, Indian-citizen-focused walkthrough of filing a complaint on the
 * National Cyber Crime Reporting Portal (cybercrime.gov.in / NCRP).
 *
 * Used by:
 *  - The "File complaint on cybercrime.gov.in" Golden Hour step (rendered as
 *    content blocks).
 *  - High-risk scan results (rendered as a React component).
 *
 * Cautious wording is used throughout — recovery is never promised.
 */
export const CYBERCRIME_PORTAL_URL = "https://cybercrime.gov.in";
export const NCRP_HELPLINE = "1930";

/** Documents/details the victim should gather before starting. */
export const CYBERCRIME_PREPARATION: LocalizedText[] = [
  L(
    "Your mobile number — the portal sends an OTP for citizen login.",
    "आपका मोबाइल नंबर — पोर्टल सिटीजन लॉगिन के लिए OTP भेजता है।",
    "ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ — ಪೋರ್ಟಲ್ ಸಿಟಿಜನ್ ಲಾಗಿನ್ ಗಾಗಿ OTP ಕಳುಹಿಸುತ್ತದೆ."
  ),
  L(
    "Date, time and approximate amount involved in the incident.",
    "घटना की तिथि, समय और लगभग राशि।",
    "ಘಟನೆಯ ದಿನಾಂಕ, ಸಮಯ ಮತ್ತು ಅಂದಾಜು ಮೊತ್ತ."
  ),
  L(
    "Suspect identifiers — UPI ID, bank account + IFSC, phone number, website URL, or social media handle.",
    "संदिग्ध पहचानकर्ता — UPI आईडी, बैंक खाता + IFSC, फ़ोन नंबर, वेबसाइट URL या सोशल मीडिया हैंडल।",
    "ಶಂಕಿತ ಗುರುತುಗಳು — UPI ಐಡಿ, ಬ್ಯಾಂಕ್ ಖಾತೆ + IFSC, ಫೋನ್ ಸಂಖ್ಯೆ, ವೆಬ್‌ಸೈಟ್ URL ಅಥವಾ ಸೋಶಲ್ ಮೀಡಿಯಾ ಹ್ಯಾಂಡಲ್."
  ),
  L(
    "Evidence files — screenshots of the chat/SMS, payment screenshot, bank statement (PDF), call recordings. Keep the originals unedited.",
    "सबूत फ़ाइलें — चैट/SMS के स्क्रीनशॉट, पेमेंट स्क्रीनशॉट, बैंक स्टेटमेंट (PDF), कॉल रिकॉर्डिंग। मूल फ़ाइलें बिना संपादित रखें।",
    "ಸಾಕ್ಷ್ಯ ಫೈಲ್‌ಗಳು — ಚಾಟ್/SMS ನ ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು, ಪಾವತಿ ಸ್ಕ್ರೀನ್‌ಶಾಟ್, ಬ್ಯಾಂಕ್ ಹೇಳಿಕೆ (PDF), ಕರೆ ರೆಕಾರ್ಡಿಂಗ್‌ಗಳು. ಮೂಲ ಫೈಲ್‌ಗಳನ್ನು ಸಂಪಾದಿಸದೆ ಇರಿಸಿ."
  ),
  L(
    "Your state and district — the portal asks where the incident took place.",
    "आपका राज्य और ज़िला — पोर्टल पूछता है कि घटना कहाँ हुई।",
    "ನಿಮ್ಮ ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆ — ಘಟನೆ ಎಲ್ಲಿ ನಡೆದಿತ್ತು ಎಂದು ಪೋರ್ಟಲ್ ಕೇಳುತ್ತದೆ."
  ),
];

/** Numbered steps for filing on cybercrime.gov.in. */
export const CYBERCRIME_FILING_STEPS: Array<{
  title: LocalizedText;
  detail: LocalizedText;
}> = [
  {
    title: L(
      "Open cybercrime.gov.in and click “File a Complaint”",
      "cybercrime.gov.in खोलें और “File a Complaint” पर क्लिक करें",
      "cybercrime.gov.in ತೆರೆಯಿರಿ ಮತ್ತು “File a Complaint” ಕ್ಲಿಕ್ ಮಾಡಿ"
    ),
    detail: L(
      "Read and accept the disclaimer on the portal. This is the official National Cyber Crime Reporting Portal (NCRP) of the Government of India.",
      "पोर्टल पर दी गई अस्वीकृति (disclaimer) पढ़ें और स्वीकार करें। यह भारत सरकार का आधिकारिक राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल (NCRP) है।",
      "ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನೀಡಿರುವ ನಿರಾಕರಣೆ (disclaimer) ಓದಿ ಮತ್ತು ಒಪ್ಪಿಕೊಳ್ಳಿ. ಇದು ಭಾರತ ಸರ್ಕಾರದ ಅಧಿಕೃತ ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಅಪರಾಧ ವರದಿ ಪೋರ್ಟಲ್ (NCRP)."
    ),
  },
  {
    title: L(
      "Register / log in as a Citizen with mobile OTP",
      "मोबाइल OTP से सिटीजन के रूप में रजिस्टर / लॉगिन करें",
      "ಮೊಬೈಲ್ OTP ನೊಂದಿಗೆ ಸಿಟಿಜನ್ ಆಗಿ ರಿಜಿಸ್ಟರ್ / ಲಾಗಿನ್ ಮಾಡಿ"
    ),
    detail: L(
      "Use your own mobile number. Enter the OTP received via SMS to verify and proceed. You may need to set a password on first registration.",
      "अपना मोबाइल नंबर उपयोग करें। SMS से मिले OTP को दर्ज करके सत्यापित करें और आगे बढ़ें। पहली बार रजिस्टर करते समय पासवर्ड सेट करना पड़ सकता है।",
      "ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ಬಳಸಿ. SMS ಮೂಲಕ ಬಂದ OTP ಅನ್ನು ನಮೂದಿಸಿ ದೃಢೀಕರಿಸಿ ಮತ್ತು ಮುಂದುವರಿಸಿ. ಮೊದಲ ಬಾರಿ ರಿಜಿಸ್ಟರ್ ಮಾಡುವಾಗ ಪಾಸ್‌ವರ್ಡ್ ಸೆಟ್ ಮಾಡಬೇಕಾಗಬಹುದು."
    ),
  },
  {
    title: L(
      "Choose the correct complaint category",
      "सही शिकायत श्रेणी चुनें",
      "ಸರಿಯಾದ ದೂರು ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ"
    ),
    detail: L(
      "Pick “Financial Fraud” if money was taken via UPI, bank transfer, card, or fake KYC. Pick “Other Cyber Crime” for OTP/PIN sharing, fake apps, account hacking, threats, or sextortion.",
      "अगर UPI, बैंक ट्रांसफर, कार्ड या नकली KYC से पैसे लिए गए हों तो “Financial Fraud” चुनें। OTP/PIN शेयर करना, नकली ऐप, अकाउंट हैकिंग, धमकी या सेक्स्टॉर्शन के लिए “Other Cyber Crime” चुनें।",
      "UPI, ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ, ಕಾರ್ಡ್ ಅಥವಾ ನಕಲಿ KYC ಮೂಲಕ ಹಣ ತೆಗೆದುಕೊಂಡಿದ್ದರೆ “Financial Fraud” ಆಯ್ಕೆಮಾಡಿ. OTP/PIN ಹಂಚಿಕೊಳ್ಳುವಿಕೆ, ನಕಲಿ ಆ್ಯಪ್‌ಗಳು, ಖಾತೆ ಹ್ಯಾಕಿಂಗ್, ಬೆದರಿಕೆ ಅಥವಾ ಸೆಕ್ಸ್ಟಾರ್ಷನ್‌ಗಾಗಿ “Other Cyber Crime” ಆಯ್ಕೆಮಾಡಿ."
    ),
  },
  {
    title: L(
      "Fill in “Victim Information”",
      "“Victim Information” भरें",
      "“Victim Information” ಭರ್ತಿ ಮಾಡಿ"
    ),
    detail: L(
      "Enter your name, mobile number, email, state and district. These details help authorities route your complaint to the correct cyber cell.",
      "अपना नाम, मोबाइल नंबर, ईमेल, राज्य और ज़िला दर्ज करें। ये विवरण अधिकारियों को आपकी शिकायत सही साइबर सेल तक भेजने में मदद करते हैं।",
      "ನಿಮ್ಮ ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ, ಇಮೇಲ್, ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆ ನಮೂದಿಸಿ. ಈ ವಿವರಗಳು ಅಧಿಕಾರಿಗಳಿಗೆ ನಿಮ್ಮ ದೂರನ್ನು ಸರಿಯಾದ ಸೈಬರ್ ಸೆಲ್‌ಗೆ ಕಳುಹಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತವೆ."
    ),
  },
  {
    title: L(
      "Fill in “Incident Information”",
      "“Incident Information” भरें",
      "“Incident Information” ಭರ್ತಿ ಮಾಡಿ"
    ),
    detail: L(
      "Enter the date & time of the incident, the state where it happened, the category and sub-category (closest match). Paste the Satark Saathi incident description in the description box. Enter the amount lost in INR (enter 0 if no money was lost but you still want to report).",
      "घटना की तिथि और समय, राज्य, श्रेणी और उप-श्रेणी (निकटतम मैच) दर्ज करें। विवरण बॉक्स में सतारक साथी का घटना विवरण पेस्ट करें। खोई हुई राशि INR में दर्ज करें (अगर कोई पैसा नहीं गया हो लेकिन फिर भी रिपोर्ट करना चाहते हों तो 0 दर्ज करें)।",
      "ಘಟನೆಯ ದಿನಾಂಕ ಮತ್ತು ಸಮಯ, ರಾಜ್ಯ, ವರ್ಗ ಮತ್ತು ಉಪ-ವರ್ಗ (ನಿಕಟತೆಯ ಹೊಂದಾಣಿಕೆ) ನಮೂದಿಸಿ. ವಿವರಣೆ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಸತಾರ್ಕ ಸಾಥಿ ಘಟನೆಯ ವಿವರಣೆಯನ್ನು ಪೇಸ್ಟ್ ಮಾಡಿ. ಕಳೆದುಹೋದ ಮೊತ್ತವನ್ನು INR ನಲ್ಲಿ ನಮೂದಿಸಿ (ಹಣ ಕಳೆದುಕೊಳ್ಳದಿದ್ದರೂ ಸಹ ವರದಿ ಮಾಡಲು ಬಯಸಿದರೆ 0 ನಮೂದಿಸಿ)."
    ),
  },
  {
    title: L(
      "Fill in “Suspect Information”",
      "“Suspect Information” भरें",
      "“Suspect Information” ಭರ್ತಿ ಮಾಡಿ"
    ),
    detail: L(
      "Enter whatever you know — suspect name, phone, email, bank account number + IFSC, UPI ID, website URL, or social media handle. Leave unknown fields blank; even partial details help.",
      "जो कुछ भी आप जानते हैं वह दर्ज करें — संदिग्ध का नाम, फ़ोन, ईमेल, बैंक खाता नंबर + IFSC, UPI आईडी, वेबसाइट URL या सोशल मीडिया हैंडल। अज्ञात फ़ील्ड खाली छोड़ दें; आंशिक विवरण भी मदद करते हैं।",
      "ನೀವು ತಿಳಿದಿರುವುದನ್ನೆಲ್ಲಾ ನಮೂದಿಸಿ — ಶಂಕಿತನ ಹೆಸರು, ಫೋನ್, ಇಮೇಲ್, ಬ್ಯಾಂಕ್ ಖಾತೆ ಸಂಖ್ಯೆ + IFSC, UPI ಐಡಿ, ವೆಬ್‌ಸೈಟ್ URL ಅಥವಾ ಸೋಶಲ್ ಮೀಡಿಯಾ ಹ್ಯಾಂಡಲ್. ಅಜ್ಞಾತ ಫೀಲ್ಡ್‌ಗಳನ್ನು ಖಾಲಿ ಬಿಡಿ; ಭಾಗಶಃ ವಿವರಗಳೂ ಸಹ ಸಹಾಯ ಮಾಡುತ್ತವೆ."
    ),
  },
  {
    title: L(
      "Upload evidence files",
      "सबूत फ़ाइलें अपलोड करें",
      "ಸಾಕ್ಷ್ಯ ಫೈಲ್‌ಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ"
    ),
    detail: L(
      "Upload clear, unedited screenshots of the chat/SMS, payment confirmation, and a bank statement (PDF) if money was transferred. Keep file sizes within the portal's limit.",
      "चैट/SMS के स्पष्ट, बिना संपादित स्क्रीनशॉट, पेमेंट कन्फर्मेशन और (अगर पैसे ट्रांसफर हुए हों तो) बैंक स्टेटमेंट (PDF) अपलोड करें। फ़ाइल का आकार पोर्टल की सीमा के भीतर रखें।",
      "ಚಾಟ್/SMS ನ ಸ್ಪಷ್ಟ, ಸಂಪಾದಿಸದ ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು, ಪಾವತಿ ದೃಢೀಕರಣ ಮತ್ತು (ಹಣ ವರ್ಗಾವಣೆಯಾಗಿದ್ದರೆ) ಬ್ಯಾಂಕ್ ಹೇಳಿಕೆ (PDF) ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ಫೈಲ್ ಗಾತ್ರವನ್ನು ಪೋರ್ಟಲ್‌ನ ಮಿತಿಯೊಳಗೆ ಇರಿಸಿ."
    ),
  },
  {
    title: L(
      "Review and Submit",
      "समीक्षा करें और सबमिट करें",
      "ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸಲ್ಲಿಸಿ"
    ),
    detail: L(
      "Double-check every field — once submitted you may not be able to edit it. Click Submit. Save the Acknowledgment Number shown on screen and received by SMS/email — you need it to track your complaint.",
      "हर फ़ील्ड की दोबारा जाँच करें — एक बार सबमिट करने के बाद शायद आप इसे संपादित न कर सकें। सबमिट पर क्लिक करें। स्क्रीन पर दिखा और SMS/ईमेल से मिला आक्नॉलेजमेंट नंबर सेव करें — शिकायत ट्रैक करने के लिए इसकी ज़रूरत होगी।",
      "ಪ್ರತಿಯೊಂದು ಫೀಲ್ಡ್ ಅನ್ನು ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ — ಒಮ್ಮೆ ಸಲ್ಲಿಸಿದ ನಂತರ ನೀವು ಅದನ್ನು ಸಂಪಾದಿಸಲು ಸಾಧ್ಯವಾಗದಿರಬಹುದು. ಸಲ್ಲಿಸಿ ಕ್ಲಿಕ್ ಮಾಡಿ. ಪರದೆಯ ಮೇಲೆ ಕಾಣಿಸುವ ಮತ್ತು SMS/ಇಮೇಲ್ ಮೂಲಕ ಬಂದ ಒಪ್ಪಿಕೊಳ್ಳುವಿಕೆ ಸಂಖ್ಯೆಯನ್ನು ಉಳಿಸಿ — ನಿಮ್ಮ ದೂರನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಅದು ಅಗತ್ಯ."
    ),
  },
];

/** What to do after filing. */
export const CYBERCRIME_AFTER_FILING: LocalizedText[] = [
  L(
    "Track your complaint under “Track Your Complaint” using the acknowledgment number and mobile OTP.",
    "“Track Your Complaint” के अंतर्गत आक्नॉलेजमेंट नंबर और मोबाइल OTP से अपनी शिकायत ट्रैक करें।",
    "“Track Your Complaint” ಅಡಿಯಲ್ಲಿ ಒಪ್ಪಿಕೊಳ್ಳುವಿಕೆ ಸಂಖ್ಯೆ ಮತ್ತು ಮೊಬೈಲ್ OTP ಬಳಸಿ ನಿಮ್ಮ ದೂರನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ."
  ),
  L(
    "If you lost money, also call 1930 (National Cybercrime Helpline) and report the transaction — banks may attempt to freeze/lien the beneficiary account within the golden hour.",
    "अगर पैसे गए हों तो 1930 (राष्ट्रीय साइबरक्राइम हेल्पलाइन) पर भी कॉल करें और लेन-देन की रिपोर्ट करें — बैंक गोल्डन आवर के भीतर लाभार्थी खाते पर फ्रीज/लीन लगाने का प्रयास कर सकते हैं।",
    "ಹಣ ಕಳೆದುಕೊಂಡಿದ್ದರೆ 1930 (ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್‌ಕ್ರೈಮ್ ಹೆಲ್ಪ್‌ಲೈನ್) ಗೆ ಕರೆ ಮಾಡಿ ಮತ್ತು ವಹಿವಾಟನ್ನು ವರದಿ ಮಾಡಿ — ಬ್ಯಾಂಕ್‌ಗಳು ಗೋಲ್ಡನ್ ಅವರ್‌ನೊಳಗೆ ಫಲಾನುಭವಿ ಖಾತೆಗೆ ಫ್ರೀಜ್/ಲೀನ್ ಹಾಕುವ ಪ್ರಯತ್ನ ಮಾಡಬಹುದು."
  ),
  L(
    "Keep the original evidence and do not delete the messages, screenshots, or call logs.",
    "मूल सबूत सुरक्षित रखें और संदेश, स्क्रीनशॉट या कॉल लॉग न हटाएं।",
    "ಮೂಲ ಸಾಕ್ಷ್ಯಗಳನ್ನು ಉಳಿಸಿಕೊಳ್ಳಿ ಮತ್ತು ಸಂದೇಶಗಳು, ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು ಅಥವಾ ಕರೆ ಲಾಗ್‌ಗಳನ್ನು ಅಳಿಸಬೇಡಿ."
  ),
  L(
    "Response and resolution times vary; filing a complaint does not guarantee recovery of funds or account access.",
    "प्रतिक्रिया और समाधान का समय भिन्न हो सकता है; शिकायत दर्ज करने से धन या खाते की पहुँच वापस मिलने की गारंटी नहीं है।",
    "ಪ್ರತಿಕ್ರಿಯೆ ಮತ್ತು ಪರಿಹಾರದ ಸಮಯ ಬದಲಾಗಬಹುದು; ದೂರು ದಾಖಲಿಸುವುದರಿಂದ ಹಣ ಅಥವಾ ಖಾತೆ ಪ್ರವೇಶ ಮರಳಿ ಸಿಗುವ ಖಾತರಿ ಇಲ್ಲ."
  ),
];

export const CYBERCRIME_ACKNOWLEDGMENT_NOTE = L(
  "Save the acknowledgment number — it is your official reference for tracking the complaint.",
  "आक्नॉलेजमेंट नंबर सेव करें — यह शिकायत ट्रैक करने का आपका आधिकारिक संदर्भ है।",
  "ಒಪ್ಪಿಕೊಳ್ಳುವಿಕೆ ಸಂಖ್ಯೆಯನ್ನು ಉಳಿಸಿ — ಅದು ದೂರನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ನಿಮ್ಮ ಅಧಿಕೃತ ಉಲ್ಲೇಖವಾಗಿದೆ."
);
