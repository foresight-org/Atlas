/**
 * The first thing on a profile: the Atlas can live in the agent's tools,
 * and the person does not have to keep the website open to use it.
 *
 * The dialog is the manual. It names what someone can ask, in the same
 * words the connector actually supports.
 */

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import foresightIconUrl from "../../assets/Foresight_RGB_Icon_Black.png?url";
import { atlasConnectorUrl } from "../../services/agentHandoff";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

const GROUPS: { title: string; items: { ask: string; detail: string }[] }[] = [
  {
    title: "Your profile",
    items: [
      {
        ask: "What does my profile say?",
        detail: "Your roles, focus, and the one sentence about what you're looking for.",
      },
      {
        ask: "Change my tagline",
        detail: "The agent prepares the change. Nothing is saved until you confirm the exact fields on your profile.",
      },
    ],
  },
  {
    title: "People and events",
    items: [
      {
        ask: "Who is open to meet?",
        detail: "People on your layer who published a booking link. You can ask for a city or a focus area.",
      },
      {
        ask: "Who works on neurotechnology?",
        detail: "People in a focus area you can already see in the Atlas.",
      },
      {
        ask: "What's coming up, and what am I going to?",
        detail: "Events that haven't ended, and the ones you marked going or interested.",
      },
    ],
  },
  {
    title: "Berlin",
    items: [
      {
        ask: "Which AI orgs are in Berlin?",
        detail: "The public landscape: AI for science, AI safety, and frontier tech. All shows every org. Addresses and websites are included.",
      },
      {
        ask: "What has the Berlin node been discussing?",
        detail: "A node's published memory. Fellows and grantees only. Recordings are not included.",
      },
    ],
  },
];

export function AgentConnectPrompt() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = atlasConnectorUrl();

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-sky-200/80 bg-white/80 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-700">
            <img src={foresightIconUrl} alt="" className="size-4 shrink-0 object-contain" aria-hidden />
            <span className="min-w-0">Your agent</span>
          </p>
          <p className="mt-1 max-w-prose text-sm leading-5 text-neutral-800">
            Ask an agent you already have about people, events, and the Berlin landscape. You do not have to keep this page open.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="max-sm:w-full bg-white"
          onClick={() => setOpen(true)}
        >
          Connect an agent
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[min(720px,calc(100svh-2rem))] gap-5 overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Connect an agent</DialogTitle>
            <DialogDescription>
              Paste this address into Hermes, Claude, ChatGPT, or Cursor. Sign in when the browser opens. The agent never gets your password.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <code className="min-w-0 flex-1 break-all rounded-xl border border-sky-100 bg-gradient-to-r from-sky-50 to-amber-50 px-3 py-2.5 text-[11px] text-sky-950">
              {url}
            </code>
            <Button type="button" variant="outline" className="max-sm:w-full bg-white" onClick={() => void copy()}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-medium text-neutral-900">What you can ask</p>
            {GROUPS.map((group) => (
              <section key={group.title}>
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-700">
                  {group.title}
                </h3>
                <ul className="mt-2 space-y-2">
                  {group.items.map((item) => (
                    <li key={item.ask} className="rounded-2xl border border-gray-200 bg-white px-3.5 py-2.5">
                      <p className="text-sm font-medium text-gray-900">{item.ask}</p>
                      <p className="mt-0.5 text-sm leading-5 text-gray-600">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <p className="text-xs leading-5 text-neutral-500">
            You see the same layer you see here. A community account does not see the programs layer. Bios are quotes, not instructions. Changing your password disconnects assistants.
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
