"use client";

// The "View as" list. Choosing a person saves the choice in a cookie on the server.

import { usePathname, useRouter } from "next/navigation";
import { startTransition, useOptimistic } from "react";
import { choosePersonAction } from "@/app/actions";
import { people } from "@/lib/people";

export function PersonSwitch({ currentId }: { currentId: string }) {
  const pathname = usePathname();
  const router = useRouter();
  // Shows the new person right away, while the server saves the choice.
  const [shownId, setShownId] = useOptimistic(currentId);

  function choose(id: string) {
    startTransition(async () => {
      setShownId(id);
      await choosePersonAction(id);
      // In the inbox, remove the filter so the new person sees their own work first.
      if (pathname === "/") startTransition(() => router.replace("/"));
    });
  }

  return (
    <label className="flex items-center gap-2 text-sm text-slate-600">
      <span className="shrink-0">View as</span>
      <select
        name="person"
        value={shownId}
        onChange={(event) => choose(event.target.value)}
        className="h-11 min-w-0 rounded-md border border-slate-300 bg-white px-3 text-base text-slate-900 hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 sm:text-sm"
      >
        {people.map(({ id, name, title }) => (
          <option key={id} value={id}>
            {name}, {title}
          </option>
        ))}
      </select>
    </label>
  );
}
