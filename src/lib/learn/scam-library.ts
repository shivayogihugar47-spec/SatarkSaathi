import crypto from "crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { userScores } from "@/db/schema";
import { callOpenRouterJson } from "@/lib/scam/openrouter";
import type { SupportedLanguage } from "@/lib/scam/types";

export interface ScamGuideItem {
  id: string;
  title: string;
  severityLabel: string;
  howItWorks: string;
  tellTaleSigns: string[];
  whatToDo: string[];
  sampleMessage: string;
}

export const EIGHT_INDIAN_SCAMS: ScamGuideItem[] = [
  {
    id: "digital-arrest",
    title: "1. Digital Arrest (CBI / Police / TRAI / Customs)",
    severityLabel: "Critical Risk",
    howItWorks:
      "Scammers spoof courier, TRAI, or police officers, claim your Aadhaar/parcel is tied to narcotics or money laundering, and keep you on a WhatsApp/Skype video call to coerce a 'security deposit' transfer.",
    tellTaleSigns: [
      "Threat of immediate 'digital arrest' or non-bailable warrant over video call",
      "Uniformed caller asking you not to tell family or hang up",
      "Demand to transfer money to an RBI/court 'verification account' or personal UPI",
    ],
    whatToDo: [
      "Disconnect immediately — Indian law enforcement never conducts digital arrests over video calls.",
      "Do not transfer any verification fee or share Aadhaar/bank details.",
      "Report the caller number on Chakshu (sancharsaathi.gov.in) or call 1930.",
    ],
    sampleMessage:
      "URGENT NOTICE FROM MUMBAI CYBER CELL & TRAI: Your Aadhaar is linked to a seized FedEx parcel with narcotics. Stay on WhatsApp video call with CBI Officer Sharma (+91 9820411290) and transfer Rs 45,000 deposit to verify@okicici within 2 hours to avoid arrest.",
  },
  {
    id: "upi-refund",
    title: "2. UPI Refund / Collect Request & QR Trap",
    severityLabel: "High Risk",
    howItWorks:
      "Fraudsters pretending to be buyers on OLX/FB Marketplace or merchant support send a UPI 'Collect Request' or QR code claiming you must enter your UPI PIN to receive money.",
    tellTaleSigns: [
      "Asking you to scan a QR code or approve a request to RECEIVE money",
      "Prompt saying 'Enter UPI PIN to claim cashback or refund'",
      "Urgency to approve before the link expires",
    ],
    whatToDo: [
      "Remember the golden rule: UPI PIN is ONLY required to SEND money, never to receive it.",
      "Decline unfamiliar collect requests inside PhonePe/GPay/Paytm immediately.",
      "Use official in-app customer support for genuine merchant refunds.",
    ],
    sampleMessage:
      "Congratulations! You received Rs 4,999 Paytm Merchant Cashback. Open PhonePe and enter your UPI PIN on the collect request from claim.reward@paytm or visit http://bit.ly/npci-claim-now to receive money.",
  },
  {
    id: "kyc-update",
    title: "3. Bank KYC / PAN Card Expiry Phishing",
    severityLabel: "High Risk",
    howItWorks:
      "SMS or WhatsApp alerts warn that your SBI/HDFC/ICICI/Paytm account will be blocked tonight unless you update PAN or KYC via a lookalike link.",
    tellTaleSigns: [
      "Lookalike domains like sbi-kyc-update.xyz, hdfcbnk-verify.top, or URL shorteners",
      "Threats like 'Account blocked tonight' or 'within 2 hours'",
      "Forms asking for ATM PIN, CVV, NetBanking password, and OTP",
    ],
    whatToDo: [
      "Never click KYC links received over SMS or WhatsApp.",
      "Open your official banking app directly (e.g., YONO, iMobile) or visit a branch to check KYC status.",
      "Never share OTPs or install APK files sent over chat.",
    ],
    sampleMessage:
      "Dear SBI Customer, Your YONO A/c will be blocked tonight due to pending PAN KYC update. Complete verification immediately at https://sbi-kyc-update.xyz/login or call +91 8100239481.",
  },
  {
    id: "fake-courier",
    title: "4. Fake Courier & Customs Clearance",
    severityLabel: "High Risk",
    howItWorks:
      "Messages impersonating India Post, Blue Dart, or FedEx claim a parcel failed delivery or is held at customs and ask for a small Rs 25 redelivery fee to harvest card/UPI credentials.",
    tellTaleSigns: [
      "Non-official tracking domains like indiapost-track.top or bluedart-pay.xyz",
      "Small Rs 10–50 card payment demand used to steal card OTP/limit",
      "No genuine AWB tracking match on the official courier website",
    ],
    whatToDo: [
      "Track parcels only on indiapost.gov.in, bluedart.com, or delhivery.com.",
      "Never enter credit/debit card details on unfamiliar redelivery links.",
      "Verify with the sender before paying any customs or handling fee.",
    ],
    sampleMessage:
      "India Post: Your parcel IN48291048IN could not be delivered due to incomplete address. Update address within 24 hours and pay Rs 25 redelivery fee at https://indiapost-track.top/repay.",
  },
  {
    id: "job-offer",
    title: "5. Part-Time Job / Telegram Task Scam",
    severityLabel: "High Risk",
    howItWorks:
      "Recruiters message on WhatsApp/Telegram offering easy daily income for liking YouTube videos or rating hotels. After paying a small initial amount to build trust, they demand escalating 'prepaid task deposits' that get locked.",
    tellTaleSigns: [
      "Unsolicited WhatsApp/Telegram job offering Rs 3,000–8,000/day for simple clicks",
      "Moving conversation to Telegram groups with fake 'profit screenshots'",
      "Requiring you to deposit/recharge money before withdrawing earned commission",
    ],
    whatToDo: [
      "Never pay money or buy 'merchant tasks' to unlock salary or commissions.",
      "Block and report unsolicited Telegram task groups.",
      "If you already deposited funds, stop paying further and start Golden Hour immediately.",
    ],
    sampleMessage:
      "HR Team: Earn Rs 3,500 daily part-time from home by liking videos and completing merchant rating tasks! Join our Telegram mentor @hr_tasks_india and deposit Rs 1,000 starter task fee to unlock Rs 1,800 instant payout.",
  },
  {
    id: "electricity-bill",
    title: "6. Electricity Bill Disconnection & Remote App",
    severityLabel: "Critical Risk",
    howItWorks:
      "Messages warn your electricity (BESCOM, MSEB, Tata Power, BSES) will be cut off tonight at 9:30 PM unless you call a personal mobile number and install AnyDesk/QuickSupport.",
    tellTaleSigns: [
      "Late-night disconnection threat ('tonight 9:30 PM') from a personal 10-digit mobile number",
      "Instruction to install AnyDesk, TeamViewer, or QuickSupport",
      "Asking to pay Rs 10–20 'verification fee' while screen-sharing is active",
    ],
    whatToDo: [
      "Never install screen-sharing apps for utility or customer support.",
      "Check your real electricity bill status inside official DISCOM apps or Bharat BillPay (BBPS).",
      "Uninstall any remote-access app immediately if installed and call 1930.",
    ],
    sampleMessage:
      "Dear Consumer, your BESCOM electricity power will be disconnected tonight at 9:30 PM because previous month bill update failed. Immediately contact Officer on 9123456780 and install QuickSupport to pay Rs 12 via refundhelp@ybl.",
  },
  {
    id: "loan-app",
    title: "7. Instant Loan App & Extortion",
    severityLabel: "Critical Risk",
    howItWorks:
      "Unlicensed loan apps downloaded via APK/WhatsApp links offer instant 2-minute loans, harvest your phone contacts and gallery, charge exorbitant fees, and blackmail you even after repayment.",
    tellTaleSigns: [
      "Distributed via APK download link instead of Google Play Store / RBI-registered NBFC",
      "Demands access to Contacts, Photos, and Call Logs",
      "7-day repayment cycle with threats to message your contacts",
    ],
    whatToDo: [
      "Verify the lender against RBI's list of registered NBFCs before borrowing.",
      "Never install sideloaded `.apk` loan apps or grant contact/gallery permissions.",
      "If harassed, preserve screenshots and report immediately on cybercrime.gov.in & 1930.",
    ],
    sampleMessage:
      "Instant Cash Loan Rs 50,000 approved in 2 mins! No CIBIL check, zero paperwork. Download app now: https://fastcash-loan.apk.top/app and allow contacts permission for instant disbursal.",
  },
  {
    id: "investment-crypto",
    title: "8. Fake Stock Tips, IPO & Crypto Groups",
    severityLabel: "High Risk",
    howItWorks:
      "WhatsApp/Telegram VIP groups impersonate SEBI-registered analysts or well-known brokers, showing fabricated 300% returns on 'institutional IPO' or crypto trading apps where withdrawals are blocked.",
    tellTaleSigns: [
      "Guaranteed daily returns or 'VIP block deal / institutional quota' promises",
      "Asking you to transfer funds to rotating personal/shell bank accounts or unknown UPI IDs",
      "Fake trading dashboard showing profits until you try to withdraw (then demanding 'tax/fee')",
    ],
    whatToDo: [
      "Verify broker registration on sebi.gov.in and use only official exchange apps.",
      "Never transfer investment money to personal bank accounts or unknown UPI handles.",
      "Ignore WhatsApp VIP stock/crypto groups claiming guaranteed profits.",
    ],
    sampleMessage:
      "SEBI VIP Institutional Block Deal Group: Guaranteed 25% weekly return on pre-IPO shares & USDT arbitrage! Transfer minimum Rs 25,000 to our partner desk acct 998877665544 or trade.vip-sebi.xyz to activate.",
  },
];

// -------------------------
// Spot the Scam Quiz Logic
// -------------------------
const quizLlmSchema = z.object({
  message: z.string().min(20).max(600),
  is_scam: z.boolean(),
  scam_type: z.string(),
  explanation: z.string().min(15).max(600),
  signals: z.array(z.string().min(5).max(180)).min(2).max(4),
  safer_action: z.string().min(10).max(400),
});

export type QuizLlmOutput = z.infer<typeof quizLlmSchema>;

const QUIZ_JSON_SCHEMA = {
  name: "satark_saathi_spot_the_scam_drill",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      message: { type: "string" },
      is_scam: { type: "boolean" },
      scam_type: { type: "string" },
      explanation: { type: "string" },
      signals: {
        type: "array",
        minItems: 2,
        maxItems: 4,
        items: { type: "string" },
      },
      safer_action: { type: "string" },
    },
    required: [
      "message",
      "is_scam",
      "scam_type",
      "explanation",
      "signals",
      "safer_action",
    ],
  },
} as const;

const FALLBACK_DRILLS: Array<QuizLlmOutput & { lang: SupportedLanguage }> = [
  {
    lang: "en",
    message:
      "HDFC Bank: Rs. 1,499.00 spent on Credit Card xx8812 at ZOMATO on 06-12-26. Not you? Call 18002586161 or SMS BLOCK to 5676712.",
    is_scam: false,
    scam_type: "Legitimate Bank Alert",
    explanation:
      "This is a standard transaction alert with an official HDFC helpline (18002586161), no suspicious URL, no OTP request, and no payment demand.",
    signals: [
      "It reports a transaction rather than asking you to make one.",
      "It does not ask for an OTP, PIN, password, or payment.",
      "Verify the phone number independently before calling it.",
    ],
    safer_action:
      "If you do not recognize the transaction, open your bank app or call the number printed on your card. Never share an OTP or PIN.",
  },
  {
    lang: "en",
    message:
      "Dear Customer, your SBI YONO KYC has expired today. Click https://sbi-pan-verify.xyz within 1 hour to avoid permanent account freeze.",
    is_scam: true,
    scam_type: "KYC Update Phishing",
    explanation:
      "Scam! Uses a lookalike '.xyz' domain ('sbi-pan-verify.xyz') and a 1-hour freeze threat. Official SBI domains are sbi.co.in / onlinesbi.sbi.",
    signals: [
      "The unfamiliar .xyz domain imitates a bank service.",
      "A one-hour deadline pressures you to act without checking.",
      "The message threatens an account freeze to get you to tap.",
    ],
    safer_action:
      "Do not open the link or enter credentials. Check KYC only in the bank's official app or by contacting the bank through a trusted channel.",
  },
  {
    lang: "en",
    message:
      "Amazon.in: Your order #403-9918273 is out for delivery today. Share delivery OTP 7391 ONLY with the delivery partner at your doorstep.",
    is_scam: false,
    scam_type: "Legitimate Delivery Update",
    explanation:
      "Legitimate Amazon delivery alert. It does not ask for extra money, does not contain any suspicious link, and correctly limits OTP sharing to the doorstep.",
    signals: [
      "It gives a delivery update without demanding a fee.",
      "It limits OTP use to an in-person handoff at your doorstep.",
      "It does not ask you to open a payment or verification link.",
    ],
    safer_action:
      "Share a delivery OTP only with the delivery partner in person when the parcel is physically at your door. Never share it over a call or chat.",
  },
  {
    lang: "en",
    message:
      "NPCI Diwali Reward: You won Rs 3,200! Approve the PhonePe collect request from reward.claim@ybl and enter your UPI PIN to credit instantly.",
    is_scam: true,
    scam_type: "UPI Refund / Collect Trap",
    explanation:
      "Scam! Entering your UPI PIN on a collect request deducts money from your account—you never enter a PIN to receive funds.",
    signals: [
      "A collect request is asking you to approve a payment.",
      "It falsely says a UPI PIN is needed to receive money.",
      "A reward and instant-credit promise create pressure to approve.",
    ],
    safer_action:
      "Decline the collect request. Never enter a UPI PIN to receive money; verify offers in the official app.",
  },
  {
    lang: "hi",
    message:
      "प्रिय ग्राहक, आपका बिजली कनेक्शन आज रात 9:30 बजे काट दिया जाएगा। बिल अपडेट करने के लिए अभी 9811223344 पर कॉल करें और QuickSupport ऐप डाउनलोड करें।",
    is_scam: true,
    scam_type: "Electricity Bill Scam",
    explanation:
      "यह स्कैम है! बिजली विभाग रात में कनेक्शन काटने की धमकी देकर किसी निजी मोबाइल नंबर पर कॉल करने या QuickSupport जैसा स्क्रीन-शेयरिंग ऐप डाउनलोड करने को नहीं कहता।",
    signals: [
      "आज रात बिजली काटने की धमकी देकर जल्दबाज़ी कराई जा रही है।",
      "संदेश निजी मोबाइल नंबर पर कॉल करने को कहता है।",
      "QuickSupport ऐप स्क्रीन तक पहुँच दे सकता है।",
    ],
    safer_action:
      "नंबर पर कॉल न करें और ऐप इंस्टॉल न करें। अपने बिजली प्रदाता के आधिकारिक ऐप या बिल पर दिए नंबर से जाँच करें।",
  },
  {
    lang: "hi",
    message:
      "SBI Alert: आपके खाते A/c **4521 से UPI द्वारा ₹320.00 SWIGGY को भुगतान किया गया। यदि आपने नहीं किया तो 1800112211 पर कॉल करें।",
    is_scam: false,
    scam_type: "Legitimate Bank Alert",
    explanation:
      "यह एक सामान्य बैंक डेबिट अलर्ट है। इसमें कोई संदिग्ध लिंक, OTP मांग या पैसे भेजने का दबाव नहीं है, और आधिकारिक टोल-फ्री नंबर दिया गया है।",
    signals: [
      "यह खाते से हुए भुगतान की सूचना देता है, भुगतान माँगता नहीं।",
      "इसमें कोई लिंक या OTP साझा करने का अनुरोध नहीं है।",
      "किसी संदेह पर बैंक ऐप या कार्ड पर दिए नंबर से पुष्टि करें।",
    ],
    safer_action:
      "यदि यह भुगतान आपका नहीं है, तो बैंक के आधिकारिक ऐप या कार्ड पर दिए नंबर से तुरंत संपर्क करें। OTP या PIN किसी से साझा न करें।",
  },
  {
    lang: "kn",
    message:
      "ನಿಮ್ಮ India Post ಪಾರ್ಸೆಲ್ ವಿಳಾಸ ಅಪೂರ್ಣವಾಗಿದೆ. 24 ಗಂಟೆಯೊಳಗೆ ₹25 ಪಾವತಿಸಿ ವಿಳಾಸ ನವೀಕರಿಸಿ: https://indiapost-repay.top",
    is_scam: true,
    scam_type: "Fake Courier Scam",
    explanation:
      "ಇದು ವಂಚನೆ! ನಕಲಿ '.top' ಡೊಮೇನ್ ಬಳಸಲಾಗಿದೆ. India Post ಅಧಿಕೃತ ವೆಬ್‌ಸೈಟ್ indiapost.gov.in ಮಾತ್ರ.",
    signals: [
      "ಅಪರಿಚಿತ .top ಡೊಮೇನ್ ಅಧಿಕೃತ India Post ವಿಳಾಸವಲ್ಲ.",
      "ಪಾರ್ಸೆಲ್ ಪಡೆಯಲು ತಕ್ಷಣ ಹಣ ಪಾವತಿಸಬೇಕೆಂದು ಒತ್ತಡ ಹಾಕುತ್ತದೆ.",
      "ಸಂದೇಶದಲ್ಲಿನ ಲಿಂಕ್ ಮೂಲಕ ವಿಳಾಸ ಅಥವಾ ಪಾವತಿ ವಿವರ ಕೇಳುತ್ತದೆ.",
    ],
    safer_action:
      "ಲಿಂಕ್ ತೆರೆಯಬೇಡಿ ಅಥವಾ ಹಣ ಪಾವತಿಸಬೇಡಿ. indiapost.gov.in ಅನ್ನು ನೀವೇ ತೆರೆಯಿರಿ ಅಥವಾ ಅಧಿಕೃತ ರಸೀದಿಯಲ್ಲಿರುವ ಮಾಹಿತಿಯಿಂದ ಪರಿಶೀಲಿಸಿ.",
  },
  {
    lang: "kn",
    message:
      "ICICI Bank: ನಿಮ್ಮ ಕಾರ್ಡ್ xx3104 ನಲ್ಲಿ Amazon ನಲ್ಲಿ ₹899 ವಹಿವಾಟಿಗೆ OTP 641209 ಆಗಿದೆ. ಇದನ್ನು ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
    is_scam: false,
    scam_type: "Legitimate Bank OTP",
    explanation:
      "ಇದು ಸುರಕ್ಷಿತವಾದ ಬ್ಯಾಂಕ್ OTP ಸಂದೇಶ. ಯಾವುದೇ ಅನುಮಾನಾಸ್ಪದ ಲಿಂಕ್ ಇಲ್ಲ ಮತ್ತು OTP ಹಂಚಿಕೊಳ್ಳಬೇಡಿ ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ತಿಳಿಸಿದೆ.",
    signals: [
      "ಇದು ವಹಿವಾಟಿನ OTP ಎಂದು ಸ್ಪಷ್ಟವಾಗಿ ಹೇಳುತ್ತದೆ.",
      "OTP ಅನ್ನು ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬಾರದೆಂದು ಎಚ್ಚರಿಸುತ್ತದೆ.",
      "ಅಪರಿಚಿತ ಲಿಂಕ್ ಅಥವಾ ಹಣ ಪಾವತಿಸುವ ಬೇಡಿಕೆ ಇಲ್ಲ.",
    ],
    safer_action:
      "ನೀವೇ ಈ ವಹಿವಾಟನ್ನು ಆರಂಭಿಸಿದ್ದರೆ ಮಾತ್ರ ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್‌ನಲ್ಲಿ OTP ಬಳಸಿ. ಯಾರೊಂದಿಗೂ OTP ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.",
  },
];

function getQuizSigningSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "BETTER_AUTH_SECRET must be configured to sign quiz tokens."
    );
  }
  return secret;
}

export interface SignedQuizPayload {
  isScam: boolean;
  scamType: string;
  explanation: string;
  signals?: string[];
  saferAction?: string;
  exp: number;
}

export function signQuizPayload(payload: SignedQuizPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getQuizSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyQuizToken(token: string): SignedQuizPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getQuizSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (
    sigBuf.length !== expBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SignedQuizPayload;
    if (typeof parsed.isScam !== "boolean" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function generateSpotTheScamDrill(
  language: SupportedLanguage
): Promise<{
  message: string;
  token: string;
  usedFallback: boolean;
}> {
  const wantScam = Math.random() < 0.55;
  const langName =
    language === "hi"
      ? "Hindi (Devanagari script)"
      : language === "kn"
        ? "Kannada (ಕನ್ನಡ script)"
        : "English";

  const systemPrompt = [
    "You generate realistic short SMS or WhatsApp messages for an Indian digital literacy quiz ('Spot the Scam').",
    `Target language: ${langName} for 'message', 'explanation', 'signals', and 'safer_action'.`,
    wantScam
      ? "Generate a SCAM message (is_scam: true) depicting a realistic Indian scam (digital arrest, UPI collect trap, fake KYC link, electricity disconnection, fake courier, job task, loan APK, or crypto tip)."
      : "Generate a LEGITIMATE message (is_scam: false) such as an authentic Indian bank OTP saying 'Do NOT share OTP', a genuine UPI debit alert with an official 1800 helpline, or an authentic Amazon/Flipkart delivery update.",
    "Keep message concise (1-3 sentences, under 320 chars) and realistic for India.",
    "Also provide 2-4 short signals that point to the verdict. Refer to details actually present in the message; for legitimate examples, explain what makes it less suspicious while still encouraging independent verification.",
    "Provide one concrete safer_action for the learner. Never ask the user to share an OTP, UPI PIN, password, CVV, or install remote-access software. If money is already lost, advise contacting the bank and calling India's 1930 helpline.",
  ].join("\n");

  const llmRes = await callOpenRouterJson({
    systemPrompt,
    userContent: [
      {
        type: "text",
        text: `Create one ${wantScam ? "SCAM" : "LEGITIMATE"} Indian SMS/WhatsApp drill in ${langName}.`,
      },
    ],
    jsonSchema: QUIZ_JSON_SCHEMA as unknown as {
      name: string;
      strict: boolean;
      schema: Record<string, unknown>;
    },
    zodSchema: quizLlmSchema,
    temperature: 0.7,
    maxTokens: 900,
    retries: 1,
  });

  if (llmRes.ok && llmRes.data.is_scam === wantScam) {
    const token = signQuizPayload({
      isScam: llmRes.data.is_scam,
      scamType: llmRes.data.scam_type,
      explanation: llmRes.data.explanation,
      signals: llmRes.data.signals,
      saferAction: llmRes.data.safer_action,
      exp: Date.now() + 1000 * 60 * 30,
    });
    return {
      message: llmRes.data.message,
      token,
      usedFallback: false,
    };
  }

  const pool = FALLBACK_DRILLS.filter((d) => d.lang === language);
  const candidates = pool.length > 0 ? pool : FALLBACK_DRILLS;
  const pick = candidates[Math.floor(Math.random() * candidates.length)]!;

  const token = signQuizPayload({
    isScam: pick.is_scam,
    scamType: pick.scam_type,
    explanation: pick.explanation,
    signals: pick.signals,
    saferAction: pick.safer_action,
    exp: Date.now() + 1000 * 60 * 30,
  });

  return {
    message: pick.message,
    token,
    usedFallback: true,
  };
}

export async function getUserScore(userId: string) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(userScores)
    .where(eq(userScores.userId, userId))
    .limit(1);

  return (
    row ?? {
      userId,
      score: 0,
      streak: 0,
      bestStreak: 0,
      attempts: 0,
      correctCount: 0,
    }
  );
}

export async function recordQuizAttempt(userId: string, correct: boolean) {
  const db = getDb();
  const current = await getUserScore(userId);
  const nextStreak = correct ? current.streak + 1 : 0;
  const nextBestStreak = Math.max(current.bestStreak, nextStreak);
  const nextScore = current.score + (correct ? 10 + Math.min(20, current.streak * 2) : 0);
  const nextAttempts = current.attempts + 1;
  const nextCorrectCount = current.correctCount + (correct ? 1 : 0);

  const [saved] = await db
    .insert(userScores)
    .values({
      userId,
      score: nextScore,
      streak: nextStreak,
      bestStreak: nextBestStreak,
      attempts: nextAttempts,
      correctCount: nextCorrectCount,
    })
    .onConflictDoUpdate({
      target: userScores.userId,
      set: {
        score: nextScore,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        attempts: nextAttempts,
        correctCount: nextCorrectCount,
        updatedAt: new Date(),
      },
    })
    .returning();

  return saved;
}
