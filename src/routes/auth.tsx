import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { safeReturnUrl } from "@/lib/auth-return";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in – Arcade Den" },
      { name: "description", content: "Sign in to Arcade Den with Google to keep your game progress and wait less on ads." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const RETURN_KEY = "arcade-auth-return";
const PENDING_KEY = "arcade-auth-pending";

// Hands the fresh session to the games page, which keeps its own copy (it also runs on GitHub Pages).
async function handOff() {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) return false;
  const target = safeReturnUrl(sessionStorage.getItem(RETURN_KEY), window.location.origin);
  sessionStorage.removeItem(PENDING_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  const hash = new URLSearchParams({ ad_at: session.access_token, ad_rt: session.refresh_token });
  window.location.replace(`${target}#${hash.toString()}`);
  return true;
}

function AuthPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("return");
    if (wanted) sessionStorage.setItem(RETURN_KEY, wanted);
    if (!sessionStorage.getItem(PENDING_KEY)) return;
    setBusy(true);
    void handOff();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") void handOff();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn() {
    setError("");
    setBusy(true);
    sessionStorage.setItem(PENDING_KEY, "1");
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/auth`,
      extraParams: { prompt: "select_account" },
    });
    if (result.redirected) return;
    if (result.error || !(await handOff())) {
      sessionStorage.removeItem(PENDING_KEY);
      setBusy(false);
      setError("Sign-in didn't finish. Please try again.");
    }
  }

  function back() {
    window.location.href = safeReturnUrl(sessionStorage.getItem(RETURN_KEY), window.location.origin);
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[#0d0b1a] p-6 text-[#ecebff]">
      <div className="w-full max-w-sm rounded-2xl border border-[#2e2950] bg-[#17142b] p-8 text-center">
        <h1 className="text-2xl font-bold">
          Arcade<span className="text-[#20e3b2]">Den</span>
        </h1>
        <p className="mt-3 text-sm text-[#9995c2]">
          Sign in to keep your game progress on every device and wait 15 seconds on ads instead of 30.
        </p>
        <button
          type="button"
          onClick={signIn}
          disabled={busy}
          className="mx-auto mt-6 flex h-10 items-center gap-[10px] rounded-full border border-[#747775] bg-white px-3 text-sm font-medium text-[#1f1f1f] disabled:opacity-60"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          {busy ? "Signing in…" : "Sign in with Google"}
        </button>
        {error && <p role="alert" className="mt-4 text-sm text-[#ff8f8a]">{error}</p>}
        <button type="button" onClick={back} className="mt-6 text-sm text-[#9995c2] underline">
          Back to the games
        </button>
      </div>
    </main>
  );
}
