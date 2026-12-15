import { Fragment } from "react";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/auth/demo-accounts";

/** Lists the demo accounts. Clicking one fills in the sign-in form. */
export function DemoAccountsHint({ onSelect }: { onSelect: (username: string) => void }) {
  return (
    <div className="mt-3 border-t border-dashed border-line pt-4 text-xs text-muted">
      <span className="rounded-[6px] border border-line px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase">
        Demo environment
      </span>

      <p className="mt-2 leading-[1.9]">
        <span className="mr-1.5">Sign in as</span>
        {DEMO_ACCOUNTS.map((account, index) => (
          <Fragment key={account.username}>
            {index > 0 && <span className="mx-1.5">·</span>}
            <button
              type="button"
              title={account.label}
              onClick={() => onSelect(account.username)}
              className="cursor-pointer font-mono text-text underline decoration-line-strong underline-offset-3 hover:text-primary hover:decoration-current"
            >
              {account.username}
            </button>
            <span className="ml-1">({account.label.toLowerCase()})</span>
          </Fragment>
        ))}
        <br />
        Password for all: <code className="font-mono text-text">{DEMO_PASSWORD}</code>
      </p>
    </div>
  );
}
