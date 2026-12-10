import Link from "next/link";
import { Container } from "@/components/PageIntro";

export default function NotFound() {
  return (
    <Container className="py-16">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-muted">Sorry, we couldn&apos;t find that page.</p>
      <Link href="/" className="mt-6 inline-block font-semibold text-leaf hover:underline">Back to the home page →</Link>
    </Container>
  );
}
