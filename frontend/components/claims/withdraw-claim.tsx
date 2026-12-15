"use client";

import { Undo2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { useWithdrawClaim } from "@/hooks/use-claims";
import { errorMessage } from "@/lib/api";
import type { ClaimDetail } from "@/lib/claims/types";

const MAX_REASON = 1000;

/**
 * The customer can withdraw a claim any time before the decision. It asks first, because
 * it can't be undone; the claim is kept (status Withdrawn) so its history stays visible.
 */
export function WithdrawClaim({ claim }: { claim: ClaimDetail }) {
  const withdraw = useWithdrawClaim(claim.id);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");

  function close() {
    if (withdraw.isPending) return;
    setOpen(false);
    withdraw.reset();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (withdraw.isPending) return;
    withdraw.mutate(reason.trim() || undefined, { onSuccess: () => setOpen(false) });
  }

  return (
    <Card aria-labelledby="withdraw-title">
      <CardTitle id="withdraw-title">Changed your mind?</CardTitle>
      <p className="mb-4 text-muted">
        You can withdraw this claim at any time until we make a decision.
      </p>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Undo2 className="size-5" aria-hidden="true" />
        Withdraw my claim
      </Button>

      <Modal open={open} title="Withdraw this claim?" onClose={close}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <p>
            We won&apos;t review it, and you can&apos;t undo this. You can still report a new
            incident at any time.
          </p>
          <FormField htmlFor="withdraw-reason" label="Why are you withdrawing it? (optional)">
            <Textarea
              id="withdraw-reason"
              rows={3}
              maxLength={MAX_REASON}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </FormField>

          {withdraw.isError && <Alert tone="danger">{errorMessage(withdraw.error)}</Alert>}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={close} disabled={withdraw.isPending}>
              Keep my claim
            </Button>
            <Button type="submit" variant="danger" disabled={withdraw.isPending}>
              {withdraw.isPending ? "Withdrawing…" : "Withdraw claim"}
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}
