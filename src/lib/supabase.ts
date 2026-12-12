"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { site } from "@/config/site";

/**
 * The browser's connection to the database. Created on first use, so pages
 * that never talk to the database don't load it.
 */
let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    client = createClient(site.supabaseUrl, site.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
    });
  }
  return client;
}
