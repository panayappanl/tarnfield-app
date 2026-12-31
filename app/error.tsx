"use client";

// Shown when a page cannot load, for example when the database cannot be reached.

import { Button } from "./ui/button";

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="max-w-xl rounded-lg border border-red-200 bg-red-50 p-5 text-red-900">
      <h1 className="font-medium">This page could not be loaded</h1>
      <p className="mt-1">The database may be busy or offline. Nothing was changed.</p>
      <Button className="mt-4" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
