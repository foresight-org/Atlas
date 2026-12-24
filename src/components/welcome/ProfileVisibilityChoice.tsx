/**
 * The question asked of someone whose profile nobody can see yet.
 *
 * Two plain buttons, neither chosen for them. Closing the dialog changes
 * nothing, so silence keeps a profile private.
 */

import { useState } from "react";
import { Button } from "../ui/button";

interface ProfileVisibilityChoiceProps {
  onShow: () => Promise<void>;
  onKeepPrivate: () => void;
}

export function ProfileVisibilityChoice({ onShow, onKeepPrivate }: ProfileVisibilityChoiceProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function show() {
    setSaving(true);
    setError(null);
    try {
      await onShow();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "That choice could not be saved. Try again.");
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="visibility-title" className="mt-6 rounded-2xl border border-teal-900/10 bg-white p-4 sm:p-5">
      <h3 id="visibility-title" className="text-sm font-semibold text-gray-900">
        Your profile is private
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-gray-700">
        Nobody else can see it yet. If you show it, signed-in community members and the Foresight team can
        read it, and so can the agents they connect. Your email is never shown. You can change this on your
        profile at any time.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button type="button" className="min-h-11 flex-1" disabled={saving} onClick={() => void show()}>
          {saving ? "Saving" : "Show my profile"}
        </Button>
        <Button type="button" variant="outline" className="min-h-11 flex-1 bg-white" disabled={saving} onClick={onKeepPrivate}>
          Keep it private
        </Button>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
    </section>
  );
}
