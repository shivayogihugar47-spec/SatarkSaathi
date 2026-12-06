import type { SupportedLanguage } from "./scam/types";

export interface UiCopy {
  navScan: string;
  navDashboard: string;
  navCases: string;
  navLearn: string;
  signIn: string;
  signUp: string;
  signOut: string;
  scanTitle: string;
  scanSubtitle: string;
  tabText: string;
  tabUrl: string;
  tabScreenshot: string;
  textPlaceholder: string;
  urlPlaceholder: string;
  screenshotHint: string;
  tryExamples: string;
  analyzeButton: string;
  analyzingButton: string;
  languageLabel: string;
  verdictSafe: string;
  verdictSuspicious: string;
  verdictScam: string;
  riskScoreLabel: string;
  confidenceLabel: string;
  tacticsTitle: string;
  highlightedTitle: string;
  explanationTitle: string;
  ruleFindingsTitle: string;
  noRuleFindings: string;
  communityReportsTitle: string;
  reportedTimes: (count: number) => string;
  notReportedYet: string;
  checklistTitle: string;
  safeReplyTitle: string;
  copyReply: string;
  copiedReply: string;
  officialHelpTitle: string;
  reportChakshu: string;
  reportCybercrime: string;
  call1930: string;
  goldenHourQuestion: string;
  goldenHourYes: string;
  goldenHourNo: string;
  offerReportIdentifiers: string;
  submitIdentifiersBtn: string;
  identifiersSubmitted: string;
  guidanceDisclaimer: string;
  recentScansTitle: string;
  noRecentScans: string;
}

export const UI_COPY: Record<SupportedLanguage, UiCopy> = {
  en: {
    navScan: "Scan & Check",
    navDashboard: "Dashboard",
    navCases: "Golden Hour",
    navLearn: "Learn",
    signIn: "Sign in",
    signUp: "Create account",
    signOut: "Sign out",
    scanTitle: "Satark Saathi — Scam Check",
    scanSubtitle:
      "Check suspicious SMS, WhatsApp messages, links, or screenshots before you pay, reply, or click.",
    tabText: "Paste Message",
    tabUrl: "Check URL",
    tabScreenshot: "Screenshots",
    textPlaceholder:
      "Paste the SMS, WhatsApp message, email, or call transcript here...",
    urlPlaceholder: "https://example-link.xyz/verify",
    screenshotHint:
      "Upload up to 3 screenshots (PNG, JPG, WebP, max 4 MB each). Images are analyzed in-memory and never stored.",
    tryExamples: "Try a realistic Indian example",
    analyzeButton: "Scan for Scam Signals",
    analyzingButton: "Analyzing signals & checking community reports...",
    languageLabel: "Explanation & UI Language",
    verdictSafe: "Likely Safe",
    verdictSuspicious: "Suspicious — Verify Carefully",
    verdictScam: "High Scam Risk",
    riskScoreLabel: "Risk Score",
    confidenceLabel: "AI Confidence",
    tacticsTitle: "Manipulation Tactics Detected",
    highlightedTitle: "Message with Red-Flag Phrases Highlighted",
    explanationTitle: "Why Satark Saathi Flagged This",
    ruleFindingsTitle: "Deterministic URL & Pattern Rules",
    noRuleFindings: "No technical URL spoofing or urgency rules triggered.",
    communityReportsTitle: "Extracted Identifiers & Community Reports",
    reportedTimes: (count) =>
      `Reported ${count} ${count === 1 ? "time" : "times"} by Satark Saathi users`,
    notReportedYet: "No prior community reports yet",
    checklistTitle: "What to do right now",
    safeReplyTitle: "Copyable Safe Reply (optional)",
    copyReply: "Copy reply",
    copiedReply: "Copied",
    officialHelpTitle: "Report to Official Indian Channels",
    reportChakshu: "Report on Chakshu (Sanchar Saathi)",
    reportCybercrime: "File on Cybercrime.gov.in",
    call1930: "Call Helpline 1930",
    goldenHourQuestion: "Did you already pay money or share an OTP / UPI PIN?",
    goldenHourYes: "Yes, start Golden Hour",
    goldenHourNo: "No, I didn't pay or share anything",
    offerReportIdentifiers:
      "Help protect other Indians: choose which scam identifiers from this scan to add to Satark Saathi's shared warning list.",
    submitIdentifiersBtn: "Add Selected to Shared Warning List",
    identifiersSubmitted: "Added to Satark Saathi's shared warning list. Thank you!",
    guidanceDisclaimer:
      "Guidance only, not a guarantee. Always verify directly via your bank's official app or helpline printed on your card.",
    recentScansTitle: "Your Recent Scans",
    noRecentScans: "No scans yet. Run your first check above.",
  },
  hi: {
    navScan: "स्कैन और जांच",
    navDashboard: "डैशबोर्ड",
    navCases: "गोल्डन आवर",
    navLearn: "सीखें",
    signIn: "साइन इन",
    signUp: "खाता बनाएं",
    signOut: "साइन आउट",
    scanTitle: "Satark Saathi — एआई स्कैम जांच",
    scanSubtitle:
      "पैसे भेजने, जवाब देने या लिंक खोलने से पहले संदिग्ध SMS, WhatsApp संदेश, लिंक या स्क्रीनशॉट की जांच करें।",
    tabText: "संदेश पेस्ट करें",
    tabUrl: "लिंक जांचें",
    tabScreenshot: "स्क्रीनशॉट",
    textPlaceholder:
      "यहां SMS, WhatsApp संदेश, ईमेल या कॉल की जानकारी पेस्ट करें...",
    urlPlaceholder: "https://example-link.xyz/verify",
    screenshotHint:
      "अधिकतम 3 स्क्रीनशॉट अपलोड करें (PNG, JPG, WebP, प्रत्येक अधिकतम 4 MB)। छवियाँ स्टोर नहीं की जाती हैं।",
    tryExamples: "भारतीय उदाहरण आज़माएँ",
    analyzeButton: "स्कैम संकेतों की जांच करें",
    analyzingButton: "सिग्नल और कम्युनिटी रिपोर्ट की जांच हो रही है...",
    languageLabel: "भाषा (UI और AI विवरण)",
    verdictSafe: "संभवतः सुरक्षित",
    verdictSuspicious: "संदिग्ध — सावधानी से जांचें",
    verdictScam: "उच्च स्कैम जोखिम",
    riskScoreLabel: "जोखिम स्कोर",
    confidenceLabel: "AI विश्वास",
    tacticsTitle: "पहचानी गई चालें",
    highlightedTitle: "खतरनाक वाक्यांशों के साथ मूल संदेश",
    explanationTitle: "Satark Saathi का विश्लेषण",
    ruleFindingsTitle: "URL और पैटर्न नियम जांच",
    noRuleFindings: "कोई तकनीकी URL स्पूफिंग या दबाव नियम ट्रिगर नहीं हुआ।",
    communityReportsTitle: "निकाले गए पहचानकर्ता और कम्युनिटी रिपोर्ट",
    reportedTimes: (count) => `Satark Saathi उपयोगकर्ताओं द्वारा ${count} बार रिपोर्ट किया गया`,
    notReportedYet: "अभी तक कोई पूर्व रिपोर्ट नहीं",
    checklistTitle: "अभी क्या करें",
    safeReplyTitle: "सुरक्षित उत्तर (कॉपी करें)",
    copyReply: "उत्तर कॉपी करें",
    copiedReply: "कॉपी हो गया",
    officialHelpTitle: "आधिकारिक भारतीय पोर्टल पर रिपोर्ट करें",
    reportChakshu: "चक्षु (Sanchar Saathi) पर रिपोर्ट",
    reportCybercrime: "Cybercrime.gov.in पर शिकायत",
    call1930: "हेल्पलाइन 1930 पर कॉल करें",
    goldenHourQuestion: "क्या आपने पहले ही पैसे भेज दिए हैं या OTP / UPI PIN साझा किया है?",
    goldenHourYes: "हाँ, गोल्डन आवर शुरू करें",
    goldenHourNo: "नहीं, मैंने कुछ साझा नहीं किया",
    offerReportIdentifiers:
      "दूसरों की मदद करें: साझा चेतावनी सूची में जोड़ने के लिए संदिग्ध आईडी चुनें।",
    submitIdentifiersBtn: "चयनित आईडी चेतावनी सूची में जोड़ें",
    identifiersSubmitted: "Satark Saathi की साझा चेतावनी सूची में जोड़ा गया। धन्यवाद!",
    guidanceDisclaimer:
      "यह केवल मार्गदर्शन है, गारंटी नहीं। हमेशा अपने बैंक के आधिकारिक ऐप या हेल्पलाइन से पुष्टि करें।",
    recentScansTitle: "आपकी हालिया जांच",
    noRecentScans: "अभी तक कोई स्कैन नहीं। ऊपर पहली जांच चलाएं।",
  },
  kn: {
    navScan: "ಸ್ಕ್ಯಾನ್ ಮತ್ತು ಪರಿಶೀಲನೆ",
    navDashboard: "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    navCases: "ಗೋಲ್ಡನ್ ಅವರ್",
    navLearn: "ಕಲಿಯಿರಿ",
    signIn: "ಸೈನ್ ಇನ್",
    signUp: "ಖಾತೆ ತೆರೆಯಿರಿ",
    signOut: "ಸೈನ್ ಔಟ್",
    scanTitle: "Satark Saathi — AI ಸ್ಕ್ಯಾಮ್ ಪರಿಶೀಲನೆ",
    scanSubtitle:
      "ಹಣ ಪಾವತಿಸುವ, ಉತ್ತರಿಸುವ ಅಥವಾ ಲಿಂಕ್ ಕ್ಲಿಕ್ ಮಾಡುವ ಮೊದಲು ಅನುಮಾನಾಸ್ಪದ SMS, WhatsApp ಸಂದೇಶ, ಲಿಂಕ್ ಅಥವಾ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಪರಿಶೀಲಿಸಿ.",
    tabText: "ಸಂದೇಶ ಅಂಟಿಸಿ",
    tabUrl: "URL ಪರಿಶೀಲಿಸಿ",
    tabScreenshot: "ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು",
    textPlaceholder: "SMS, WhatsApp ಸಂದೇಶ ಅಥವಾ ಕರೆ ವಿವರವನ್ನು ಇಲ್ಲಿ ಅಂಟಿಸಿ...",
    urlPlaceholder: "https://example-link.xyz/verify",
    screenshotHint:
      "ಗರಿಷ್ಠ 3 ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ (PNG, JPG, WebP, ತಲಾ 4 MB ಒಳಗೆ). ಚಿತ್ರಗಳನ್ನು ಉಳಿಸಲಾಗುವುದಿಲ್ಲ.",
    tryExamples: "ಭಾರತೀಯ ಉದಾಹರಣೆಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ",
    analyzeButton: "ಸ್ಕ್ಯಾಮ್ ಸೂಚನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ",
    analyzingButton: "ಸೂಚನೆಗಳು ಮತ್ತು ಸಮುದಾಯ ವರದಿಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
    languageLabel: "ಭಾಷೆ (UI ಮತ್ತು AI ವಿವರಣೆ)",
    verdictSafe: "ಬಹುಶಃ ಸುರಕ್ಷಿತ",
    verdictSuspicious: "ಅನುಮಾನಾಸ್ಪದ — ಎಚ್ಚರಿಕೆಯಿಂದ ಪರಿಶೀಲಿಸಿ",
    verdictScam: "ಹೆಚ್ಚಿನ ವಂಚನೆ ಅಪಾಯ",
    riskScoreLabel: "ಅಪಾಯದ ಅಂಕ",
    confidenceLabel: "AI ವಿಶ್ವಾಸ",
    tacticsTitle: "ಪತ್ತೆಯಾದ ವಂಚನೆ ತಂತ್ರಗಳು",
    highlightedTitle: "ಎಚ್ಚರಿಕೆ ಪದಗಳೊಂದಿಗೆ ಮೂಲ ಸಂದೇಶ",
    explanationTitle: "Satark Saathi ವಿಶ್ಲೇಷಣೆ",
    ruleFindingsTitle: "ತಾಂತ್ರಿಕ URL ಮತ್ತು ನಿಯಮ ಪರಿಶೀಲನೆ",
    noRuleFindings: "ಯಾವುದೇ ತಾಂತ್ರಿಕ URL ವಂಚನೆ ಅಥವಾ ಒತ್ತಡ ನಿಯಮ ಪತ್ತೆಯಾಗಿಲ್ಲ.",
    communityReportsTitle: "ಗುರುತಿಸಿದ ಐಡಿಗಳು ಮತ್ತು ಸಮುದಾಯ ವರದಿಗಳು",
    reportedTimes: (count) => `Satark Saathi ಬಳಕೆದಾರರಿಂದ ${count} ಬಾರಿ ವರದಿಯಾಗಿದೆ`,
    notReportedYet: "ಇನ್ನೂ ಯಾವುದೇ ಸಮುದಾಯ ವರದಿ ಇಲ್ಲ",
    checklistTitle: "ಈಗಲೇ ಏನು ಮಾಡಬೇಕು",
    safeReplyTitle: "ಸುರಕ್ಷಿತ ಉತ್ತರ (ಕಾಪಿ ಮಾಡಿ)",
    copyReply: "ಉತ್ತರ ಕಾಪಿ ಮಾಡಿ",
    copiedReply: "ಕಾಪಿ ಮಾಡಲಾಗಿದೆ",
    officialHelpTitle: "ಅಧಿಕೃತ ಭಾರತೀಯ ವೇದಿಕೆಗಳಲ್ಲಿ ವರದಿ ಮಾಡಿ",
    reportChakshu: "ಚಕ್ಷು (Sanchar Saathi) ನಲ್ಲಿ ವರದಿ",
    reportCybercrime: "Cybercrime.gov.in ನಲ್ಲಿ ದೂರು",
    call1930: "ಸಹಾಯವಾಣಿ 1930 ಗೆ ಕರೆ ಮಾಡಿ",
    goldenHourQuestion: "ನೀವು ಈಗಾಗಲೇ ಹಣ ಪಾವತಿಸಿದ್ದೀರಾ ಅಥವಾ OTP / UPI PIN ಹಂಚಿಕೊಂಡಿದ್ದೀರಾ?",
    goldenHourYes: "ಹೌದು, ಗೋಲ್ಡನ್ ಅವರ್ ಪ್ರಾರಂಭಿಸಿ",
    goldenHourNo: "ಇಲ್ಲ, ನಾನು ಏನೂ ಹಂಚಿಕೊಂಡಿಲ್ಲ",
    offerReportIdentifiers:
      "ಇತರರನ್ನು ರಕ್ಷಿಸಲು ಸಹಾಯ ಮಾಡಿ: Satark Saathi ಹಂಚಿದ ಎಚ್ಚರಿಕೆ ಪಟ್ಟಿಗೆ ಸೇರಿಸಲು ಐಡಿಗಳನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.",
    submitIdentifiersBtn: "ಆಯ್ಕೆ ಮಾಡಿದ ಐಡಿಗಳನ್ನು ಸೇರಿಸಿ",
    identifiersSubmitted: "Satark Saathi ಎಚ್ಚರಿಕೆ ಪಟ್ಟಿಗೆ ಸೇರಿಸಲಾಗಿದೆ. ಧನ್ಯವಾದಗಳು!",
    guidanceDisclaimer:
      "ಇದು ಮಾರ್ಗದರ್ಶನ ಮಾತ್ರ, ಖಾತರಿಯಲ್ಲ. ಯಾವಾಗಲೂ ನಿಮ್ಮ ಬ್ಯಾಂಕಿನ ಅಧಿಕೃತ ಆ್ಯಪ್ ಅಥವಾ ಸಹಾಯವಾಣಿಯಿಂದ ಪರಿಶೀಲಿಸಿ.",
    recentScansTitle: "ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಸ್ಕ್ಯಾನ್‌ಗಳು",
    noRecentScans: "ಇನ್ನೂ ಯಾವುದೇ ಸ್ಕ್ಯಾನ್ ಇಲ್ಲ. ಮೇಲೆ ಮೊದಲ ಪರಿಶೀಲನೆ ಮಾಡಿ.",
  },
};
