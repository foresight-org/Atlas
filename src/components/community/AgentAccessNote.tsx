/**
 * A quiet footer for people who already have an agent.
 *
 * It names no product. Whatever the person uses, the same line works.
 */

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { atlasAgentLine, atlasConnectorUrl } from "../../services/agentHandoff";
import { INDEX_NETWORK_URL } from "../../constants/foresight";
import { buildFullPath } from "../../utils/router";
import { CopyLine } from "./CopyLine";

interface AgentAccessNoteProps {
  className?: string;
}

export function AgentAccessNote({ className }: AgentAccessNoteProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-1 text-left text-xs text-gray-500 transition hover:text-gray-700"
        aria-expanded={open}
      >
        Connect to your favorite agent
        <ChevronDown className={`size-3.5 shrink-0 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open ? (
        <div className="mt-2 space-y-3 rounded-xl border border-gray-200/80 bg-white/80 px-3 py-3 text-xs leading-relaxed text-gray-600">
          <p>
            Paste this line into your agent. You sign in and press Allow in your browser, and the agent never gets
            your password.
          </p>
          <CopyLine text={atlasAgentLine()} label="Copy the line for your agent" />
          <p className="break-words text-[11px] text-gray-500">
            If your agent asks for a server address in its settings, use{" "}
            <span className="select-all break-all text-gray-700">{atlasConnectorUrl()}</span>
          </p>
          <p className="text-[11px] text-gray-500">
            <a className="underline underline-offset-2" href={INDEX_NETWORK_URL} target="_blank" rel="noopener noreferrer">
              Foresight on Index
            </a>
            {" is separate. Introductions there are mutual, and it does not open the fellow network. "}
            <a className="underline underline-offset-2" href={buildFullPath("/llms.txt")}>llms.txt</a>
            {" · "}
            <a className="underline underline-offset-2" href={buildFullPath("/agents/foresight-atlas/SKILL.md")}>Agent skill</a>
          </p>
        </div>
      ) : null}
    </div>
  );
}
