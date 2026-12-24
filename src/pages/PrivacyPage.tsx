/**
 * Privacy & data — plain-language notice for Atlas.
 * Public route; linked from the account menu, claim/join, and profile.
 */

import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import foresightIconUrl from "../assets/Foresight_RGB_Icon_Black.png?url";
import { FORESIGHT_ORG_URL, MATCHMAKER_URL } from "../constants/foresight";
import {
  atlasPrivacyMailto,
  atlasProfileRemovalMailto,
} from "../utils/checkInAuth";

const PAGE_BG =
  "linear-gradient(180deg, #f7f6f3 0%, #ffffff 42%, #f3f1ec 100%)";

/** Bump when the notice changes in a material way. */
const LAST_UPDATED = "24 December 2026";

const CONTROLLER_ADDRESS =
  "50 California Street, Suite 1500, San Francisco, CA 94111";

interface PrivacyPageProps {
  onNavigateHome: () => void;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-[13px] font-semibold text-neutral-900">{title}</h2>
      <div className="mt-1.5 space-y-2">{children}</div>
    </section>
  );
}

export function PrivacyPage({ onNavigateHome }: PrivacyPageProps) {
  return (
    <div
      className="flex min-h-[100svh] flex-col px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6 sm:min-h-[100dvh] sm:items-center sm:px-5 sm:py-10"
      style={{ background: PAGE_BG }}
    >
      <div className="mx-auto w-full max-w-lg">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-neutral-600 hover:text-[var(--primary)]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back
        </button>

        <div className="mt-6 mb-6 flex items-center gap-3">
          <a
            href={FORESIGHT_ORG_URL}
            target="_blank"
            rel="noreferrer"
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-neutral-200 bg-white shadow-sm"
          >
            <img
              src={foresightIconUrl}
              alt="Foresight Institute"
              className="size-6"
            />
          </a>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
              Atlas
            </p>
            <h1 className="font-heading text-xl font-bold text-[var(--primary)]">
              Privacy &amp; data
            </h1>
          </div>
        </div>

        <div className="space-y-5 rounded-[1.5rem] border border-neutral-200/90 bg-white p-5 text-sm leading-relaxed text-neutral-600 shadow-[0_1px_0_rgba(3,2,19,0.04)] sm:p-7">
          <p>
            The Atlas is a private directory for the Foresight community, run
            by the{" "}
            <a
              href={FORESIGHT_ORG_URL}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-neutral-900 underline underline-offset-2 hover:no-underline"
            >
              Foresight Institute
            </a>
            , a nonprofit. We don’t sell your data or use it for advertising.
          </p>
          <p className="text-xs text-neutral-500">
            Last updated {LAST_UPDATED}. Controller: Foresight Institute,{" "}
            {CONTROLLER_ADDRESS}. Contact:{" "}
            <a
              href={atlasPrivacyMailto()}
              className="font-medium text-neutral-800 underline underline-offset-2 hover:no-underline"
            >
              bradley@foresight.org
            </a>
            .
          </p>

          <Section title="What we store">
            <p>
              Your profile (name, role, location, bio, photo link, contact
              links, and so on), your RSVPs, check-ins, travel windows, and
              private connection bookmarks. Sign-in is a link we email to the
              address on your account. If you set a password, we store only a
              hash. Your account email is never shown to other members.
            </p>
            <p>
              We also keep a dated record of when you chose to show or hide
              your profile, and when you allowed or disconnected an agent.
            </p>
          </Section>

          <Section title="Where it comes from">
            <p>
              You, Foresight’s own records of its programs and events, and{" "}
              <a
                href={MATCHMAKER_URL}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-neutral-900 underline underline-offset-2 hover:no-underline"
              >
                Foresight Matchmaking
              </a>
              . If you have a profile there, we can create a community account
              here from it, using your name, email, affiliation, country,
              focus areas, and what you wrote about yourself. That account
              starts private. It is shown only after you choose to show it.
            </p>
          </Section>

          <Section title="Who can see it">
            <p>
              People signed in on the same atlas you are. Community accounts
              see other community accounts and the Foresight team. Fellows,
              grantees, nodees, and prize winners are on the internal atlas.
              The signed-out globe shows how many people are in a city, not
              names. A private profile has no pin and no directory card.
              Connection bookmarks are only yours. Foresight staff who run the
              atlas can open the records behind it.
            </p>
          </Section>

          <Section title="Agents">
            <p>
              Members can connect their own AI agent. It sees the profiles
              that member can see, so if your profile is shown, another
              member’s agent can read it. It never receives account emails or
              private profiles.
            </p>
            <p>
              What an agent reads is also handled by whoever runs it: the
              member’s own computer, or the company behind the product they
              chose. An agent can prepare a change to its owner’s profile, and
              only the owner can save it. You can disconnect all of your
              agents from your profile at any time. That stops new access. It
              does not erase what an agent has already read.
            </p>
          </Section>

          <Section title="Why we may use it">
            <p>
              We show your profile to other members, and connect an agent,
              with your consent. You can take it back at any time, and that
              does not affect what happened before. We keep accounts, send
              sign-in emails, and protect the site because we have a
              legitimate interest in running a community directory. You can
              object to that. We make no automated decisions about you with
              legal or similar effects.
            </p>
          </Section>

          <Section title="Where it lives">
            <p>
              A private Google Sheet and the Atlas app on Vercel. Sign-in and
              invite emails go through Resend. Vercel counts page views.
              Polls, when we run one, live in Supabase. A city you enter is
              looked up with OpenStreetMap to place it on the map. Your
              browser keeps a local session until you sign out. Foresight is
              in the United States, so your data is handled there as well as
              in other countries where these providers work.
            </p>
          </Section>

          <Section title="How long we keep it">
            <p>
              Until you ask us to delete it, or until it is no longer needed
              for the community. We may keep a short record that a request was
              made and answered.
            </p>
          </Section>

          <Section title="Your choices">
            <p>
              On your profile you can edit or hide it and download a copy of
              your data. You can also email us to see, correct, move, restrict,
              or delete your data, or to object to how we use it. We answer
              within one month. If you are not happy with the answer, you can
              complain to the data protection authority where you live or
              work.
            </p>
          </Section>

          <p className="border-t border-neutral-100 pt-4 text-xs text-neutral-500">
            Questions or deletion:{" "}
            <a
              href={atlasProfileRemovalMailto()}
              className="font-medium text-neutral-800 underline underline-offset-2 hover:no-underline"
            >
              bradley@foresight.org
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
