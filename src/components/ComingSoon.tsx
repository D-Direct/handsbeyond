/**
 * "Coming soon" for tasks that aren't running yet (status coming_soon in the
 * admin Tasks tab). Requests are still taken; the team gets back to the person.
 */
export function SoonBadge({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-block rounded-full border border-clay bg-white px-3 py-1 text-xs font-semibold text-ink ${className}`}>
      Coming soon
    </span>
  );
}

export function SoonNote({ className = "" }: { className?: string }) {
  return (
    <p className={`rounded-xl bg-mint px-3 py-2 text-sm font-semibold text-forest ${className}`}>
      This task is coming soon. Drop us a message and we&apos;ll get back to you.
    </p>
  );
}
