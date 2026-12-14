// Отметка «я на сайте»: её раз в минуту присылает components/heartbeat.tsx.
// Записываем только время, без адресов страниц.
import { cookies } from "next/headers";
import { SESSION_COOKIE, readSession } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";

export async function POST() {
  const session = readSession((await cookies()).get(SESSION_COOKIE)?.value);
  const supabase = getSupabase();
  if (session && supabase) {
    const { error } = await supabase
      .from("profiles")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", session.userId)
      .eq("session_version", session.version);
    if (error) console.error("ping failed", error.code);
  }
  return new Response(null, { status: 204 });
}
