"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/session";
import { signInUrl } from "@/lib/website";
import { Loading } from "@/components/ui";

/**
 * Agents sign in on the main website, the same page as everyone else. It
 * sends them back here already signed in. Old bookmarks of this page still
 * work: signed-out visitors are passed on to the website.
 */
export default function Login() {
  const { ready, session } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    if (session) router.replace("/");
    else window.location.replace(signInUrl());
  }, [ready, session, router]);
  return <Loading />;
}
