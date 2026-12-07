// Where the sign-in page may send a player back to, carrying their session.
// Only this app and the GitHub Pages copy of Arcade Den: any other address could steal the session.
export const ARCADE_PAGES_URL = "https://yusufrq.github.io/game-night-arcade/";

export function safeReturnUrl(raw: string | null, origin: string): string {
  const home = `${origin}/`;
  if (!raw) return home;
  try {
    const url = new URL(raw, origin);
    url.hash = "";
    if (url.origin === origin || url.href.startsWith(ARCADE_PAGES_URL)) return url.href;
  } catch {
    // fall through to home
  }
  return home;
}
