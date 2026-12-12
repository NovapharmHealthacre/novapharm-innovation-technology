import type { ReactNode } from "react";

export function Reveal({
  children,
  className = "",
  as = "div",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li";
}) {
  const Element = as;
  return <Element className={className} data-reveal="" style={{ animationDelay: `${delay}s` }}>{children}</Element>;
}
