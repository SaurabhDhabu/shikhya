"use client";
import type { ReactNode } from "react";
import { OFFLINE_AI_MESSAGE, useOnline } from "@/lib/online";

type Props = { children: ReactNode | ((online: boolean) => ReactNode); message?: string };

/**
 * Wrap AI-only controls. Offline, every nested button/input is disabled (native
 * <fieldset disabled>) and the offline message is shown under them.
 *   <OnlineOnly><button onClick={ask}>Ask</button></OnlineOnly>
 *   <OnlineOnly>{(online) => <button disabled={!online || loading}>Explain</button>}</OnlineOnly>
 */
export function OnlineOnly({ children, message = OFFLINE_AI_MESSAGE }: Props) {
  const online = useOnline();
  const content = typeof children === "function" ? children(online) : children;
  return (
    <>
      <fieldset disabled={!online} className="contents min-w-0 border-0 p-0 m-0">
        {content}
      </fieldset>
      {!online && (
        <p role="status" className="mt-2 text-sm text-amber-900">
          {message}
        </p>
      )}
    </>
  );
}

export default OnlineOnly;
