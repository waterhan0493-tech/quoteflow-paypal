import { useEffect, type ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";

const LINK = "font-semibold text-brand hover:underline";

export function PrivacyPage() {
  useEffect(() => {
    document.title = "Privacy · QuoteFlow";
  }, []);

  return (
    <div className="min-h-screen bg-white text-ink">
      <main className="max-w-[640px] mx-auto px-5 py-8 space-y-7 text-[15px] leading-relaxed">
        <a href="/" aria-label="QuoteFlow home">
          <BrandMark />
        </a>
        <div className="space-y-2">
          <h1 className="text-3xl font-black tracking-tight">Privacy</h1>
          <p className="text-muted">
            QuoteFlow is a hackathon demo. Payments use the PayPal sandbox, so no real money moves. Please use a made-up
            name and email address. Last updated December 14, 2026.
          </p>
        </div>

        <Section title="What the AI reads">
          <p>
            The quote box and the booking chat send your words, and the business's service options, to the Gemini API from
            Google. QuoteFlow uses its free tier. Google may use that text and the answers to improve its products, and
            human reviewers may read them. Do not type personal, sensitive, or confidential information there. See the{" "}
            <a className={LINK} href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
              Gemini API terms
            </a>
            .
          </p>
          <p>
            The AI is off for visitors in the European Economic Area, Switzerland, and the United Kingdom. The booking form
            works without it.
          </p>
        </Section>

        <Section title="What a booking stores">
          <p>
            A booking stores the name, email address, and signature you enter, the job and its price, the visit time, and the
            PayPal order details, which include the email address of the PayPal account that pays. The business owner sees the
            booking. The demo dashboard is shared, so anyone who opens the demo account can see demo bookings.
          </p>
          <p>An owner account stores the email address and the business details of the owner.</p>
        </Section>

        <Section title="Who handles the data">
          <p>
            Supabase stores bookings and accounts. Render hosts the app. PayPal handles payments. Google Fonts and Unsplash
            serve fonts and pictures to your browser. The server keeps your IP address in memory for a short time to limit
            repeated requests. QuoteFlow has no ads and no analytics, and it does not sell data.
          </p>
        </Section>

        <Section title="Delete your data">
          <p>
            Open an issue on{" "}
            <a
              className={LINK}
              href="https://github.com/waterhan0493-tech/quoteflow-paypal/issues"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>{" "}
            with the PayPal order number of the booking. Issues are public, so leave your name and email address out.
          </p>
        </Section>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}
