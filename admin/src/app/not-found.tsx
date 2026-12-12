import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-3 p-6 pt-20">
      <h1 className="text-xl font-bold">Page not found</h1>
      <Link href="/jobs/" className="font-semibold text-pine">Go to jobs</Link>
    </main>
  );
}
