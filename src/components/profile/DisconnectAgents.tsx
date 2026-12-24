/**
 * The way back out. One press ends every agent connection this member made,
 * and asks once first, because each agent then has to be allowed again.
 */

import { useState } from "react";
import { disconnectAgents } from "../../services/agentHandoff";
import { Button } from "../ui/button";

type Step = "idle" | "confirm" | "working" | "done";

export function DisconnectAgents({ token }: { token: string }) {
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);

  async function disconnect() {
    setStep("working");
    setError(null);
    try {
      await disconnectAgents(token);
      setStep("done");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Your agents could not be disconnected. Try again.");
      setStep("confirm");
    }
  }

  if (step === "done") {
    return (
      <p role="status" className="text-sm leading-5 text-gray-700">
        Your agents are disconnected. It can take a minute to reach all of them.
      </p>
    );
  }

  if (step === "idle") {
    return (
      <Button type="button" variant="outline" className="min-h-11 bg-white max-sm:w-full" onClick={() => setStep("confirm")}>
        Disconnect all agents
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm leading-5 text-gray-700">
        Every agent you connected will lose access. You can connect one again whenever you like.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" className="min-h-11" disabled={step === "working"} onClick={() => void disconnect()}>
          {step === "working" ? "Disconnecting" : "Disconnect"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 bg-white"
          disabled={step === "working"}
          onClick={() => setStep("idle")}
        >
          Keep them connected
        </Button>
      </div>
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
