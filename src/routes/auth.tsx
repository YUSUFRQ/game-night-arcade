import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { safeReturnUrl } from "@/lib/auth-return";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in – Arcade Den" },
      { name: "description", content: "Sign in to Arcade Den to keep your game progress and wait less on ads." },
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

const G_ICON = (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
  </svg>
);

// Set to true once the Google app registration (client id etc.) is configured for this
// project's Google provider; the button renders only then.
const GOOGLE_ENABLED = false;

function AuthPage() {
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  function switchMode() {
    setError("");
    setMode((m) => (m === "signin" ? "signup" : "signin"));
  }

  async function emailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    sessionStorage.setItem(PENDING_KEY, "1");
    const result =
      mode === "signup"
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
    if (result.error || !(await handOff())) {
      sessionStorage.removeItem(PENDING_KEY);
      setBusy(false);
      setError(
        result.error
          ? mode === "signup"
            ? "Couldn't create the account: " + result.error.message
            : "That email and password don't match an account."
          : "Sign-in didn't finish. Please try again.",
      );
    }
  }

  async function googleSignIn() {
    setError("");
    setBusy(true);
    sessionStorage.setItem(PENDING_KEY, "1");
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth`, queryParams: { prompt: "select_account" } },
    });
    if (err) {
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
          {mode === "signup"
            ? "Create an account to keep your game progress on every device and wait 5 seconds on ads instead of 10."
            : "Sign in to keep your game progress on every device and wait 5 seconds on ads instead of 10."}
        </p>
        <form onSubmit={emailSubmit} className="mt-6 flex flex-col gap-3 text-left">
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-lg border border-[#2e2950] bg-[#211d3d] px-3 text-sm text-[#ecebff] outline-none focus:border-[#20e3b2]"
          />
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-11 rounded-lg border border-[#2e2950] bg-[#211d3d] px-3 text-sm text-[#ecebff] outline-none focus:border-[#20e3b2]"
          />
          <button
            type="submit"
            disabled={busy}
            className="h-11 rounded-full bg-[#20e3b2] font-bold text-[#06231b] disabled:opacity-60"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
          </button>
        </form>
        {GOOGLE_ENABLED && (
          <>
            <p className="mt-4 text-xs text-[#9995c2]">or</p>
            <button
              type="button"
              onClick={googleSignIn}
              disabled={busy}
              className="mx-auto mt-2 flex h-10 items-center gap-[10px] rounded-full border border-[#747775] bg-white px-3 text-sm font-medium text-[#1f1f1f] disabled:opacity-60"
            >
              {G_ICON}
              {busy ? "Signing in…" : "Sign in with Google"}
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-[#ff8f8a]">
            {error}
          </p>
        )}
        <button type="button" onClick={switchMode} className="mt-6 text-sm text-[#9995c2] underline">
          {mode === "signup" ? "I already have an account" : "Create a new account"}
        </button>
        <button type="button" onClick={back} className="mt-3 block w-full text-sm text-[#9995c2] underline">
          Back to the games
        </button>
      </div>
    </main>
  );
}
