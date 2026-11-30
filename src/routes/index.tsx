import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Arcade Den – Games & Minigames" },
    { name: "description", content: "Play Dead Lot, Hollow, Flappy Bird, Dino Dash, Breakout, and more free games at Arcade Den." },
    { property: "og:title", content: "Arcade Den – Games & Minigames" },
    { property: "og:description", content: "Survival games and quick minigames in one arcade." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  return (
    <iframe title="Arcade Den" src="/arcade-den/index.html" className="block h-dvh w-full border-0" />
  );
}
