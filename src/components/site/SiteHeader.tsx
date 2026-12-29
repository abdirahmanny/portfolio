import { ActionLink } from "./ActionLink";
import { Container } from "./Container";

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
] as const;

export type PrimaryRoute = (typeof links)[number]["href"];

export function SiteHeader({ current, motion }: { current: PrimaryRoute; motion: boolean }) {
  return (
    <header>
      <Container className="flex min-h-16 items-center justify-between">
        {motion && <div id="scene-motion-controls" className="flex shrink-0" />}
        <nav aria-label="Main navigation" className="ml-auto flex flex-wrap items-center justify-end gap-1 tablet:gap-4">
          {links.map(({ href, label }) => (
            <ActionLink key={href} href={href} aria-current={current === href ? "page" : undefined}>
              {label}
            </ActionLink>
          ))}
        </nav>
      </Container>
    </header>
  );
}
