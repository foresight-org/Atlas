/**
 * Something to copy, with the button that copies it.
 *
 * The text stays selectable, because a browser may refuse the clipboard and
 * the person should still be able to take it.
 */

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "../ui/button";

interface CopyLineProps {
  text: string;
  /** Names the button for screen readers, such as "Copy the line". */
  label: string;
}

export function CopyLine({ text, label }: CopyLineProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <p className="min-w-0 flex-1 select-all break-words rounded-xl border border-sky-100 bg-gradient-to-r from-sky-50 to-amber-50 px-3 py-2.5 text-left text-xs leading-5 text-sky-950">
        {text}
      </p>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 bg-white max-sm:w-full"
        aria-label={copied ? "Copied" : label}
        onClick={() => void copy()}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
