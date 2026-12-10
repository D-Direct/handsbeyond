export const steps = [
  ["Ask", "Pick a task, say who or where, when, and add notes. You see the price before you commit."],
  ["Match", "We assign a vetted local agent and send you their profile: photo, rating, languages and screening."],
  ["Do", "The agent arrives, shows an ID code at the door, follows a checklist and takes proof photos."],
  ["Close", "You get a photo report. Confirm, rate and tip. The agent is paid only after the job is done."],
];

export function HowItWorksSteps() {
  return (
    <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map(([t, d], i) => (
        <li key={t} className="rounded-2xl border border-line bg-paper p-5">
          <span className="inline-flex size-7 items-center justify-center rounded-full bg-clay text-sm font-bold text-white">{i + 1}</span>
          <h3 className="mt-3 text-lg font-semibold">{t}</h3>
          <p className="mt-1.5 text-sm leading-6 text-muted">{d}</p>
        </li>
      ))}
    </ol>
  );
}
