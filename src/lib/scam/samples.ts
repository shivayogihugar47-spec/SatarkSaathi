export interface ScamSample {
  id: string;
  label: string;
  badge: string;
  inputType: "text" | "url";
  isExpectedSafe: boolean;
  text: string;
  url?: string;
}

export const SCAM_SAMPLES: ScamSample[] = [
  {
    id: "digital-arrest",
    label: "Digital Arrest (CBI/FedEx)",
    badge: "Scam",
    inputType: "text",
    isExpectedSafe: false,
    text: "URGENT NOTICE FROM MUMBAI CYBER CELL & TRAI: Your Aadhaar has been linked to a FedEx parcel containing illegal narcotics seized by Customs. A non-bailable arrest warrant has been issued under money laundering charges. Stay on WhatsApp video call with CBI Officer Sharma (+91 9820411290) and transfer Rs 45,000 security deposit to verify@okicici within 2 hours to avoid digital arrest.",
  },
  {
    id: "sbi-kyc",
    label: "SBI KYC Lookalike SMS",
    badge: "Scam",
    inputType: "text",
    isExpectedSafe: false,
    text: "Dear SBI Customer, Your YONO A/c will be blocked tonight due to pending PAN KYC update. Complete verification immediately at https://sbi-kyc-update.xyz/login or call +91 8100239481. Do not ignore.",
  },
  {
    id: "electricity-bill",
    label: "Electricity Disconnection",
    badge: "Scam",
    inputType: "text",
    isExpectedSafe: false,
    text: "Dear Consumer, your BESCOM electricity power will be disconnected tonight at 9:30 PM because previous month bill update failed. Immediately contact Electricity Officer on 9123456780 and install QuickSupport to pay Rs 12 verification fee via refundhelp@ybl.",
  },
  {
    id: "upi-refund",
    label: "UPI Cashback / Refund",
    badge: "Scam",
    inputType: "text",
    isExpectedSafe: false,
    text: "Congratulations! You have received Rs 4,999 Paytm Cashback from NPCI Merchant Reward. Open PhonePe and enter your UPI PIN on the collect request from claim.reward@paytm or click http://bit.ly/npci-claim-now to receive money.",
  },
  {
    id: "fake-courier",
    label: "India Post Fake Delivery",
    badge: "Scam",
    inputType: "text",
    isExpectedSafe: false,
    text: "India Post: Your parcel IN48291048IN could not be delivered due to incomplete address. Update your address within 24 hours and pay Rs 25 redelivery fee at https://indiapost-track.top/repay before package is returned.",
  },
  {
    id: "legit-bank-otp",
    label: "Genuine HDFC Bank OTP",
    badge: "Safe",
    inputType: "text",
    isExpectedSafe: true,
    text: "HDFC Bank: 482910 is your OTP for a transaction of INR 1,249.00 at Amazon India on your Card ending 4321. Valid for 5 mins. Do NOT share this OTP with anyone, including bank staff. If not you, call 18002586161 or visit https://www.hdfcbank.com.",
  },
];
