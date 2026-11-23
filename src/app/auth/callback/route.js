import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles the redirect back from OAuth providers (Google/Apple) and email
// confirmation links. Exchanges the code / verifies the token, which sets the
// session cookies, then sends the user on to their destination.
export async function GET(request) {
  const { searchParams, origin: requestOrigin } = new URL(request.url);
  // On Netlify, request.url carries the per-deploy host (<id>--site.netlify.app),
  // not the site's domain where the session cookies were just set. Redirect to
  // the configured site URL so the user lands signed in.
  const origin = process.env.NEXT_PUBLIC_SITE_URL || requestOrigin;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next") ?? "/account";

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }

  return NextResponse.redirect(`${origin}/login?error=Could not sign you in. Please try again.`);
}
