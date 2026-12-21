import { supabase } from "./supabase";

/** Shrinks a phone photo to at most 1600px on the long side (saves mobile data). */
export async function shrinkImage(file: File, max = 1600): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/heic") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b || file), "image/jpeg", 0.82));
  } catch {
    return file;
  }
}

/** Uploads a file to a private bucket and returns its storage path. */
export async function uploadFile(bucket: "agent-files" | "job-photos", folder: string, name: string, file: File): Promise<string> {
  const isPdf = file.type === "application/pdf";
  const body = isPdf ? file : await shrinkImage(file);
  const ext = isPdf ? "pdf" : body.type === "image/jpeg" ? "jpg" : (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `${folder}/${name}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, {
    contentType: isPdf ? "application/pdf" : body.type || file.type, upsert: false,
  });
  if (error) throw error;
  return path;
}

/** A short-lived link to show a private file. */
export async function fileUrl(bucket: "agent-files" | "job-photos", path: string | null): Promise<string | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
  return data?.signedUrl || null;
}

/**
 * The phone's location, or null if the agent says no or it takes too long.
 * The browser's own timeout only starts once the agent answers the "share
 * your location?" prompt, so we also stop waiting after 15 seconds overall:
 * an unanswered prompt must never leave a button spinning.
 */
export function getLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    const giveUp = window.setTimeout(() => resolve(null), 15000);
    navigator.geolocation.getCurrentPosition(
      (p) => { window.clearTimeout(giveUp); resolve({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { window.clearTimeout(giveUp); resolve(null); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  });
}
