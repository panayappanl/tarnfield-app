// A short guide for people who try the demo for the first time. It can be folded away.

export function DemoGuide() {
  return (
    <details open className="mt-6 max-w-3xl rounded-lg border border-slate-200 bg-white p-5">
      <summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
        How to try this demo
      </summary>
      <p className="mt-2 text-slate-600">
        Change the person with &quot;View as&quot; at the top. If Delmar is already done, load fresh samples first.
      </p>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5">
        <li>As Meera, open the Delmar Print Works request.</li>
        <li>Click &quot;Prepare with AI&quot;. The AI finds that three details are missing.</li>
        <li>Read the drafted email and click &quot;Send&quot;. No real email is sent.</li>
        <li>Click &quot;Show broker&apos;s reply (demo)&quot;. The AI reads the papers again.</li>
        <li>Change to Priya, choose Quote, Decline or Refer, and give a reason.</li>
        <li>Change to Anita and click &quot;See full history&quot;.</li>
      </ol>
    </details>
  );
}
