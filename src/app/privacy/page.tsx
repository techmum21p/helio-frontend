import Link from "next/link";
import { Logo } from "@/components/icons";

const STORED = [
  {
    label: "EMAIL",
    body: "If you sign in with your email, we store that address so you can log in and so we can count your messages.",
  },
  {
    label: "GUEST IP",
    body: "If you use Helio as a guest, we store your IP address. We collect it only to apply abuse limits.",
  },
  {
    label: "MESSAGES",
    body: "We count how many chat messages you have sent, for your usage limit.",
  },
  {
    label: "VISITOR ID",
    body: "A random anonymous ID is kept in your browser, with no IP address attached. We use it for a daily visit count.",
  },
  {
    label: "CHATS",
    body: "Your chat conversations are stored under your account, so your history follows you when you sign in.",
  },
];

const contact = process.env.NEXT_PUBLIC_PRIVACY_CONTACT;

export default function PrivacyPage() {
  return (
    <div className="min-h-screen" style={{ color: "var(--color-text)" }}>
      <div className="mx-auto flex max-w-[720px] flex-col gap-12 px-6 py-16">
        <section>
          <div className="flex items-center gap-3">
            <Logo width={30} height={30} />
            <p className="m-0 text-[30px] font-medium tracking-[0.06em]">HELIO</p>
          </div>
          <p
            className="mt-1.5 text-[11px] tracking-[0.2em] uppercase"
            style={{ color: "var(--color-accent)" }}
          >
            Privacy notice
          </p>
        </section>

        <section>
          <h2 className="m-0 mb-5 text-lg font-medium">What we store</h2>
          <div className="flex flex-col gap-4.5">
            {STORED.map((s) => (
              <div key={s.label} className="flex gap-3.5">
                <span
                  className="w-[100px] flex-none pt-0.5 text-[11px] tracking-[0.12em]"
                  style={{ color: "var(--color-accent-deep)" }}
                >
                  {s.label}
                </span>
                <p className="m-0 text-sm leading-[1.6] text-neutral-700">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">Why</h2>
          <p className="m-0 text-sm leading-[1.7] text-neutral-700">
            To limit abuse of the chat and to understand how Helio is used.
          </p>
        </section>

        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">How long we keep it</h2>
          <ul
            className="m-0 flex list-disc flex-col gap-2 rounded-[4px] border px-4 py-3.5 pl-8 text-sm leading-[1.7]"
            style={{ borderColor: "var(--color-hairline)", color: "var(--color-text)" }}
          >
            <li>
              Guest IP addresses, visit records and chat conversations are
              deleted after 90 days.
            </li>
            <li>
              Email addresses and message counts are kept until you ask us to
              delete them.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">Who handles it</h2>
          <p className="m-0 text-sm leading-[1.7] text-neutral-700">
            Sign-in is provided by Supabase, and sign-in emails are sent
            through Resend. They process this data on our behalf.
          </p>
        </section>

        <section>
          <h2 className="m-0 mb-4 text-lg font-medium">Your rights</h2>
          <div className="flex flex-col gap-3 text-sm leading-[1.7] text-neutral-700">
            <p className="m-0">
              Helio is operated under the Philippines&rsquo; Data Privacy Act
              of 2012 (RA 10173). You may ask to access or delete the data we
              hold about you.
            </p>
            {contact ? <p className="m-0">Contact: {contact}</p> : null}
          </div>
        </section>

        <div className="h-px" style={{ background: "var(--color-hairline)" }} />

        <Link
          href="/"
          className="text-xs text-neutral-600 underline underline-offset-4"
        >
          ← Back to the atlas
        </Link>
      </div>
    </div>
  );
}
