import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Landmark,
  LockKeyhole,
  MessageSquareText,
  PhoneCall,
  ScanLine,
  Smartphone,
  TriangleAlert,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import {
  FraudNewsDesk,
  FraudNewsDeskSkeleton,
} from "@/components/home/fraud-news-desk";
import { Button } from "@/components/ui/button";
import { getServerSession } from "@/lib/auth-helpers";
import {
  getLatestFraudNews,
  type FraudNewsArticle,
} from "@/lib/fraud-news";

export const dynamic = "force-dynamic";

const INDEPENDENCE_DISCLAIMER =
  "Satark Saathi is an independent project and is not affiliated with or endorsed by the Government of India or any government agency. For official help call 1930 or visit cybercrime.gov.in.";

const SIGNALS = [
  {
    number: "01",
    title: "A sudden suspension threat",
    detail:
      "The SMS creates urgency by warning that your bank account will be blocked unless you act.",
    icon: MessageSquareText,
  },
  {
    number: "02",
    title: "A link to a lookalike bank page",
    detail:
      "The link opens a page impersonating internet banking and asks for login details.",
    icon: ScanLine,
  },
  {
    number: "03",
    title: "Credentials followed by an OTP",
    detail:
      "CERT-In documented attackers collecting credentials and OTPs to make fraudulent transactions.",
    icon: LockKeyhole,
  },
];

const SCAM_BRIEFS = [
  {
    category: "COURIER MESSAGE",
    title: "“Your parcel is held. Pay a small release fee.”",
    detail:
      "Unexpected delivery texts can use a small fee and a fake tracking page to steal card details.",
    action: "Check the tracking number on the courier’s official site, not the message link.",
    icon: MessageSquareText,
  },
  {
    category: "UPI TRAP",
    title: "“Enter your PIN to receive the refund.”",
    detail:
      "A collect request asks you to approve a payment. Scammers frame it as a refund, prize, or incoming transfer.",
    action: "Never enter a UPI PIN to receive money. Read the request before approving.",
    icon: Smartphone,
  },
  {
    category: "BANK IMPERSONATION",
    title: "“Your account will be blocked today.”",
    detail:
      "A threat paired with a link can lead to a lookalike banking page built to steal login or card details.",
    action: "Close the message. Open your bank app yourself or call the number on your card.",
    icon: Landmark,
  },
];

const GOLDEN_HOUR_STEPS = [
  {
    number: "01",
    label: "CONTAIN",
    title: "Contact your bank",
    detail:
      "Use the number in your official bank app or on your card. Ask about blocking access and reporting an unauthorized transaction.",
    icon: Landmark,
  },
  {
    number: "02",
    label: "REPORT",
    title: "Reach the right channel",
    detail:
      "For financial cyber fraud, call 1930 and file at cybercrime.gov.in. Keep the acknowledgement number.",
    icon: PhoneCall,
  },
  {
    number: "03",
    label: "PRESERVE",
    title: "Keep the evidence",
    detail:
      "Save transaction references, screenshots, messages, and call details. Don’t delete the conversation.",
    icon: LockKeyhole,
  },
  {
    number: "04",
    label: "FOLLOW THROUGH",
    title: "Build your recovery case",
    detail:
      "Get a guided checklist, useful scripts, and a print-ready evidence pack based on what happened.",
    icon: Clock3,
  },
];

export default async function HomePage() {
  const newsPromise: Promise<FraudNewsArticle[]> = getLatestFraudNews();
  const session = await getServerSession();
  const user = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      }
    : null;

  return (
    <div className="min-h-screen bg-white text-[#14243a]">
      <Navbar user={user} />

      <main>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <header className="border-t-[5px] border-[#0f4c81]">
            <div className="flex flex-col gap-4 border-b-4 border-double border-slate-800 py-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#d71920]">
                  India edition · public interest journalism
                </p>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="font-serif text-4xl font-black leading-none tracking-[-0.06em] text-[#102942] sm:text-6xl">
                    SATARK SAATHI
                  </span>
                  <span className="font-serif text-sm italic text-slate-500 sm:text-base">
                    The Digital Safety Gazette
                  </span>
                </div>
              </div>
              <div className="flex items-end justify-between gap-5 font-mono text-[10px] uppercase tracking-[0.13em] text-slate-500 lg:justify-end lg:text-right">
                <span>Cyber fraud desk</span>
                <span className="text-[#d71920]">Special report · 01</span>
              </div>
            </div>

            <div className="grid gap-8 border-b border-slate-300 py-8 sm:py-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-10 lg:py-12">
              <article className="flex flex-col justify-center">
                <div className="mb-5 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#0f4c81]">
                  <span className="bg-[#d71920] px-2 py-1 text-white">
                    Lead story
                  </span>
                  Bank-KYC phishing · CERT-In case study
                </div>

                <h1 className="max-w-[38rem] text-[2.75rem] font-black italic leading-[0.96] tracking-[-0.06em] text-[#12253c] sm:text-6xl lg:text-[4.6rem]">
                  Before you tap,
                  <span className="block text-[#0f4c81]">check the link.</span>
                </h1>
                <p className="mt-5 max-w-[38rem] font-serif text-lg leading-7 text-slate-700 sm:text-xl sm:leading-8">
                  A historical CERT-In advisory documented fake KYC texts
                  leading to lookalike bank pages that stole login credentials
                  and OTPs. Satark Saathi checks suspicious messages, links, and
                  screenshots for warning signs before you act.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <Button size="lg" className="h-12 rounded-md px-5" asChild>
                    <Link href={user ? "/scan" : "/sign-up"}>
                      <ScanLine className="h-[18px] w-[18px]" />
                      {user ? "Check a message" : "Check a suspicious message"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="destructive"
                    className="h-12 rounded-md px-5"
                    asChild
                  >
                    <a href="tel:1930">
                      <PhoneCall className="h-4 w-4" />
                      Already paid? Call 1930
                    </a>
                  </Button>
                </div>
                <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-wide text-slate-500">
                  <span>Text</span>
                  <span className="text-[#d71920]">/</span>
                  <span>Links</span>
                  <span className="text-[#d71920]">/</span>
                  <span>Screenshots</span>
                  <span className="ml-1 normal-case tracking-normal">
                    English · हिन्दी · ಕನ್ನಡ
                  </span>
                </div>
              </article>

              <figure className="self-center">
                <div className="mb-3 flex items-center justify-between border-y border-slate-300 py-2 font-mono text-[9px] font-bold uppercase tracking-[0.13em] text-[#0f4c81] sm:text-[10px]">
                  <span className="flex items-center gap-2">
                    <MessageSquareText className="h-4 w-4 text-[#d71920]" />
                    Phishing case file
                  </span>
                  <span>10 Aug 2021 · CERT-In</span>
                </div>
                <div className="overflow-hidden border border-slate-300 bg-[#eee9df] shadow-[8px_8px_0_0_#dce4ed] sm:shadow-[14px_14px_0_0_#dce4ed]">
                  <Image
                    src="/SMS%20Phishing%20Warning%20Newspaper.png"
                    alt="Illustrative newspaper front page warning about a fake bank-KYC phishing text"
                    width={1672}
                    height={941}
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    preload
                    className="h-auto w-full"
                  />
                </div>
                <figcaption className="mt-4 flex flex-col gap-2 border-l-2 border-[#d71920] pl-3 text-[10px] leading-4 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    Illustrative artwork, not an actual newspaper or victim
                    message.
                  </span>
                  <a
                    href="https://www.cert-in.org.in/s2cMainServlet?pageid=PUBADV01&CACODE=CICA-2021-2948"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-bold text-[#0f4c81] hover:underline"
                  >
                    Read the CERT-In advisory
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </figcaption>
              </figure>
            </div>

            <div className="flex flex-col gap-2 border-b-4 border-double border-slate-800 py-3 font-mono text-[10px] uppercase tracking-[0.13em] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Satark Saathi investigation desk
                <span className="mx-2 text-[#d71920]">/</span>
                Digital safety, built for India
              </span>
              <span>Read the signs. Verify independently. Report quickly.</span>
            </div>
          </header>
        </div>

        <Suspense fallback={<FraudNewsDeskSkeleton />}>
          <FraudNewsDesk articlesPromise={newsPromise} />
        </Suspense>

        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-14">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.17em] text-[#d71920]">
                Inside the report · 01
              </p>
              <h2 className="mt-3 font-serif text-3xl font-bold leading-tight tracking-[-0.035em] text-[#12253c] sm:text-4xl">
                A familiar warning. A link built to steal.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
                CERT-In described a campaign where an SMS threatened bank
                account suspension, then sent customers to a phishing page
                impersonating an internet banking portal.
              </p>
              <a
                href="https://www.cert-in.org.in/s2cMainServlet?pageid=PUBADV01&CACODE=CICA-2021-2948"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0f4c81] hover:underline"
              >
                Source: CERT-In · 10 August 2021
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="grid divide-y divide-slate-300 border-y border-slate-300 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {SIGNALS.map((signal) => {
                const Icon = signal.icon;
                return (
                  <article
                    key={signal.number}
                    className="py-5 sm:px-5 sm:py-4 first:sm:pl-0 last:sm:pr-0"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-3xl font-bold text-[#d71920]">
                        {signal.number}
                      </span>
                      <Icon className="h-5 w-5 text-[#0f4c81]" />
                    </div>
                    <h3 className="mt-4 font-serif text-lg font-bold text-[#12253c]">
                      {signal.title}
                    </h3>
                    <p className="mt-2 text-xs leading-5 text-slate-600">
                      {signal.detail}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-slate-300 bg-[#f4f6f9]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="flex flex-col gap-4 border-b-2 border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.17em] text-[#0f4c81]">
                  The fraud desk · other scripts
                </p>
                <h2 className="mt-2 font-serif text-3xl font-bold tracking-[-0.035em] text-[#12253c] sm:text-4xl">
                  Different stories. Same pressure.
                </h2>
              </div>
              <Link
                href="/learn"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f4c81] hover:underline"
              >
                Read the scam guide
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {SCAM_BRIEFS.map((brief, index) => {
                const Icon = brief.icon;
                return (
                  <article
                    key={brief.category}
                    className="border-b border-slate-300 py-6 last:border-b-0 sm:odd:pr-4 sm:even:pl-4 lg:border-b-0 lg:border-r lg:px-6 lg:first:pl-0 lg:last:border-r-0 lg:last:pr-0"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] font-bold tracking-[0.16em] text-[#d71920]">
                        {brief.category}
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        0{index + 2}
                      </span>
                    </div>
                    <Icon className="mt-4 h-5 w-5 text-[#0f4c81]" />
                    <h3 className="mt-3 font-serif text-xl font-bold leading-snug text-[#12253c]">
                      {brief.title}
                    </h3>
                    <p className="mt-3 text-xs leading-5 text-slate-600">
                      {brief.detail}
                    </p>
                    <div className="mt-4 border-l-2 border-[#d71920] pl-3 text-xs font-semibold leading-5 text-slate-700">
                      {brief.action}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="border-y border-slate-300 bg-[#f4f6f9]">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="grid gap-6 border-b-2 border-slate-800 pb-6 lg:grid-cols-[1fr_0.72fr] lg:items-end lg:gap-12">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.17em] text-[#d71920]">
                  How Satark Saathi works · a field guide
                </p>
                <h2 className="mt-3 max-w-3xl font-serif text-3xl font-bold leading-tight tracking-[-0.04em] text-[#12253c] sm:text-4xl lg:text-5xl">
                  A scam wants a quick reaction.
                  <span className="block text-[#0f4c81]">
                    Take a clearer next step.
                  </span>
                </h2>
              </div>
              <p className="text-sm leading-6 text-slate-600">
                Fraud messages impersonate banks, delivery services, and public
                agencies. They use urgency and familiar-looking links to make
                people act before they can verify. Satark Saathi helps surface
                the clues and gives you practical actions to consider, without
                treating an AI verdict as proof.
              </p>
            </div>

            <div className="grid border-b border-slate-300 bg-white md:grid-cols-[1fr_auto_1fr_auto_1fr]">
              <article className="p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0f4c81]">
                    01 / You bring it
                  </p>
                  <MessageSquareText className="h-4 w-4 text-[#0f4c81]" />
                </div>
                <h3 className="mt-5 font-serif text-xl font-bold text-[#12253c]">
                  The pressure is part of the trick
                </h3>
                <div className="mt-3 border-l-2 border-[#d71920] bg-[#f8f9fb] px-4 py-3">
                  <p className="mb-1 font-mono text-[8px] font-bold uppercase tracking-[0.12em] text-[#b4232b]">
                    Based on CERT-In sample · link removed
                  </p>
                  <p className="font-serif text-sm leading-6 text-slate-700">
                    “Your bank account will be suspended!{" "}
                    <mark className="bg-[#ffe2e2] text-[#a51720]">
                      Complete Re-KYC here
                    </mark>
                    .”
                  </p>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-600">
                  A threat and a short deadline can push anyone to tap first
                  and verify later. That moment of pressure is where a pause
                  can help.
                </p>
              </article>

              <div className="hidden items-center px-1 text-[#d71920] md:flex">
                <ArrowRight className="h-5 w-5" />
              </div>

              <article className="border-t border-slate-300 p-5 sm:p-6 md:border-l md:border-t-0">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0f4c81]">
                    02 / Satark Saathi checks
                  </p>
                  <ScanLine className="h-4 w-4 text-[#0f4c81]" />
                </div>
                <h3 className="mt-5 font-serif text-xl font-bold text-[#12253c]">
                  We connect the warning signs
                </h3>
                <ul className="mt-3 space-y-2.5 text-xs leading-5 text-slate-700">
                  <li className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d71920]" />
                    Pressure tactics, unusual payment or OTP requests
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d71920]" />
                    Suspicious links, lookalike domains, and shortened URLs
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d71920]" />
                    Reported identifiers and clues in the message or screenshot
                  </li>
                </ul>
                <p className="mt-3 text-xs leading-5 text-slate-600">
                  Rule checks, community reports, and AI explanations work
                  together to show what triggered concern, not just a score.
                </p>
              </article>

              <div className="hidden items-center px-1 text-[#d71920] md:flex">
                <ArrowRight className="h-5 w-5" />
              </div>

              <article className="border-t border-slate-300 p-5 sm:p-6 md:border-l md:border-t-0">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0f4c81]">
                    03 / You decide
                  </p>
                  <TriangleAlert className="h-4 w-4 text-[#d71920]" />
                </div>
                <h3 className="mt-5 font-serif text-xl font-bold text-[#12253c]">
                  Choose what to do next
                </h3>
                <div className="mt-3 border border-[#efcaca] bg-[#fff8f8] p-3">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-wide text-[#b4232b]">
                    Example safer action
                  </p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-slate-800">
                    Don&apos;t open the SMS link. Check KYC in your bank&apos;s
                    official app or call a number you trust.
                  </p>
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-600">
                  If you already clicked, shared details, or paid, the next
                  steps change: contact your bank, call 1930, and start the
                  Golden Hour recovery guide.
                </p>
              </article>
            </div>

            <div className="grid gap-5 border-b border-slate-300 py-7 lg:grid-cols-[0.72fr_1.28fr] lg:gap-10">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[#d71920]">
                  Use it effectively · four steps
                </p>
                <h3 className="mt-2 max-w-sm font-serif text-2xl font-bold leading-tight text-[#12253c]">
                  Make the scan useful. Keep control of your information.
                </h3>
                <p className="mt-3 max-w-sm text-xs leading-5 text-slate-600">
                  Satark Saathi is a second look, not a substitute for your
                  bank or an official reporting channel.
                </p>
              </div>

              <ol className="grid gap-0 sm:grid-cols-2">
                <li className="border-t border-slate-300 py-4 sm:pr-5">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-[#0f4c81]">
                    01 / PAUSE
                  </p>
                  <h4 className="mt-1 text-sm font-bold text-[#12253c]">
                    Don&apos;t tap to find out
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Leave the suspicious link unopened. Open your bank,
                    courier, or government service independently.
                  </p>
                </li>
                <li className="border-t border-slate-300 py-4 sm:border-l sm:pl-5">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-[#0f4c81]">
                    02 / CHECK
                  </p>
                  <h4 className="mt-1 text-sm font-bold text-[#12253c]">
                    Share enough context
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Paste the full message, check its exact link, or upload a
                    screenshot. Never include an OTP, UPI PIN, password, or
                    card security code.
                  </p>
                </li>
                <li className="border-t border-slate-300 py-4 sm:pr-5">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-[#0f4c81]">
                    03 / UNDERSTAND
                  </p>
                  <h4 className="mt-1 text-sm font-bold text-[#12253c]">
                    Read the reasons, not just the label
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Review the specific warning signs and suggested actions.
                    Verify important claims in an official app or website you
                    reach yourself.
                  </p>
                </li>
                <li className="border-t border-slate-300 py-4 sm:border-l sm:pl-5">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-[#d71920]">
                    04 / RESPOND
                  </p>
                  <h4 className="mt-1 text-sm font-bold text-[#12253c]">
                    Act quickly if you already engaged
                  </h4>
                  <p className="mt-1 text-xs leading-5 text-slate-600">
                    Contact your bank or service provider immediately. If
                    money was lost or a transfer was attempted, call 1930.
                    Save evidence and follow the Golden Hour steps; recovery
                    is not guaranteed.
                  </p>
                </li>
              </ol>
            </div>

            <div className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-xs leading-5 text-slate-600">
                <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f4c81]" />
                Screenshots are processed for analysis and not stored by Satark
                Saathi. AI guidance can be wrong; verify important decisions
                independently.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <Link
                  href={user ? "/scan" : "/sign-up"}
                  className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-[#0f4c81] hover:underline"
                >
                  {user ? "Try a scan" : "Check a message"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/cases/new"
                  className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-[#d71920] hover:underline"
                >
                  Already acted? Start recovery
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="golden-hour-title"
          className="bg-[#102942] text-white"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="grid overflow-hidden border border-white/20 lg:grid-cols-[0.88fr_1.12fr]">
              <div className="flex flex-col justify-between border-b border-white/20 bg-[#0f4c81]/25 p-6 sm:p-9 lg:border-b-0 lg:border-r">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff9292]">
                    Satark Saathi signature feature
                  </p>
                  <h2
                    id="golden-hour-title"
                    className="mt-5 font-serif text-5xl font-black italic leading-[0.9] tracking-[-0.06em] sm:text-7xl"
                  >
                    THE
                    <span className="block text-[#ff9292]">GOLDEN</span>
                    HOUR
                  </h2>
                  <p className="mt-5 max-w-md text-sm leading-6 text-slate-200">
                    Already sent money, shared an OTP, or installed a
                    suspicious app? Move from panic to a clear, guided response
                    built around what happened.
                  </p>
                </div>

                <div className="mt-8 border-t border-white/20 pt-5">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-slate-300">
                    National cyber fraud helpline
                  </p>
                  <a
                    href="tel:1930"
                    className="mt-1 inline-flex items-center gap-3 text-[#ff9292] hover:text-white focus-visible:text-white"
                  >
                    <span className="font-mono text-6xl font-black leading-none tracking-[-0.06em] sm:text-7xl">
                      1930
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                      <PhoneCall className="h-4 w-4" />
                      Call now
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </a>
                  <Button
                    size="lg"
                    variant="destructive"
                    className="mt-5 h-12 w-full justify-between rounded-md px-5 sm:w-auto"
                    asChild
                  >
                    <Link href="/cases/new">
                      <span className="inline-flex items-center gap-2">
                        <Clock3 className="h-4 w-4" />
                        Open the recovery guide
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="bg-[#f7f8fa] p-5 text-[#12253c] sm:p-8">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#0f4c81]">
                  A field guide for the next steps
                </p>
                <ol className="mt-3 divide-y divide-slate-300 border-y border-slate-300">
                  {GOLDEN_HOUR_STEPS.map((step) => {
                    const Icon = step.icon;
                    return (
                      <li
                        key={step.number}
                        className="grid gap-3 py-4 sm:grid-cols-[auto_1fr] sm:gap-4"
                      >
                        <div className="flex items-center gap-3 sm:block">
                          <span className="font-mono text-2xl font-black text-[#d71920]">
                            {step.number}
                          </span>
                          <Icon
                            aria-hidden="true"
                            className="h-4 w-4 text-[#0f4c81] sm:mt-2"
                          />
                        </div>
                        <div>
                          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#d71920]">
                            {step.label}
                          </p>
                          <h3 className="mt-1 font-serif text-lg font-bold">
                            {step.title}
                          </h3>
                          <p className="mt-1 text-xs leading-5 text-slate-600">
                            {step.detail}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-4 text-[10px] leading-4 text-slate-500">
                  Fast reporting can help the response, but timing does not
                  guarantee that funds can be recovered. Official channels make
                  the final decisions.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Link href="/" aria-label="Satark Saathi home" className="inline-block">
              <Image
                src="/logo.png"
                alt="Satark Saathi logo"
                width={1536}
                height={1024}
                sizes="(max-width: 640px) 160px, 176px"
                className="h-auto w-40 sm:w-44"
              />
            </Link>
            <p className="mt-1">Pehle satark, phir surakshit.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/learn" className="hover:text-[#0f4c81]">
              Scam guide
            </Link>
            <a
              href="https://cybercrime.gov.in/Webform/Advisory.aspx"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#0f4c81]"
            >
              Official I4C advisories
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0f4c81]"
            >
              National Cyber Crime Portal
            </a>
          </div>
          <div className="sm:text-right">
            <p className="font-semibold text-slate-700">
              Guidance only. Not a legal or financial guarantee.
            </p>
            <p className="mt-1">National cyber fraud helpline: 1930</p>
          </div>
        </div>
        <p className="mx-auto max-w-7xl border-t border-slate-200 px-4 py-4 text-[11px] leading-5 text-slate-500 sm:px-6">
          {INDEPENDENCE_DISCLAIMER}
        </p>
      </footer>
    </div>
  );
}
