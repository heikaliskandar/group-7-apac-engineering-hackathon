"use client";

import { CircleHelp, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { fieldDescribedBy, FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { useReplyToClaim } from "@/hooks/use-claims";
import { errorMessage } from "@/lib/api";
import { openInfoRequest } from "@/lib/claims/info-requests";
import type { ClaimDetail } from "@/lib/claims/types";

const MAX_ANSWER = 5000;

/** The customer answers the officer's question. Sends the claim back for review. */
export function ReplyForm({ claim }: { claim: ClaimDetail }) {
  const reply = useReplyToClaim(claim.id);
  const [answer, setAnswer] = useState("");
  const [touched, setTouched] = useState(false);
  const request = openInfoRequest(claim);
  const error = touched && !answer.trim() ? "Please write your answer before sending." : undefined;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (!answer.trim() || reply.isPending) return;
    reply.mutate(answer.trim());
  }

  return (
    <Card aria-labelledby="reply-title" className="ring-2 ring-warning/50">
      <CardTitle id="reply-title">We need more information</CardTitle>
      <form onSubmit={submit} noValidate className="flex max-w-180 flex-col gap-5">
        {request && (
          <p className="flex gap-2.5 rounded-control bg-surface-2 px-4 py-3">
            <CircleHelp className="mt-1 size-5 flex-none text-heading" aria-hidden="true" />
            <span>
              <strong className="block text-heading">{request.askedBy.name} asked:</strong>
              <span className="wrap-anywhere">{request.question}</span>
            </span>
          </p>
        )}

        <FormField
          htmlFor="reply-answer"
          label="Your answer"
          required
          hint="Answer in your own words. If they asked for a document, tell us when you can send it."
          error={error}
        >
          <Textarea
            id="reply-answer"
            aria-required="true"
            rows={5}
            maxLength={MAX_ANSWER}
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={Boolean(error)}
            aria-describedby={fieldDescribedBy("reply-answer", { hint: true, error })}
          />
        </FormField>

        {reply.isError && <Alert tone="danger">{errorMessage(reply.error)}</Alert>}

        <div>
          <Button type="submit" size="lg" disabled={reply.isPending} className="w-full sm:w-auto">
            <Send className="size-5" aria-hidden="true" />
            {reply.isPending ? "Sending…" : "Send my answer"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
