"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Brand } from "@/components/brand";
import { ArrowUpRight, Close, Menu } from "@/components/icons";
import { navigation, site } from "@/data/site";

export function SiteHeader() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const menuOpen = openPath === pathname;
  const toggle = useRef<HTMLButtonElement>(null);
  const darkHeroAtTop = pathname === "/" || /^\/insights\/[^/]+\/?$/.test(pathname);

  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia("(min-width: 1001px)");
    const close = () => setOpenPath(null);
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        toggle.current?.focus({ preventScroll: true });
      }
    };
    const background = document.querySelectorAll<HTMLElement>("body > main, body > footer, .skip-link");
    for (const element of background) element.inert = true;
    document.documentElement.classList.add("menu-open");
    desktop.addEventListener("change", close);
    document.addEventListener("keydown", dismiss);
    return () => {
      for (const element of background) element.inert = false;
      document.documentElement.classList.remove("menu-open");
      desktop.removeEventListener("change", close);
      document.removeEventListener("keydown", dismiss);
    };
  }, [menuOpen]);

  const links = navigation.map(({ href, label }) => (
    <Link key={href} href={href as Route} tabIndex={0}
      aria-current={pathname.replace(/\/$/, "") === href ? "page" : undefined}
      onClick={() => setOpenPath(null)}>
      {label}
    </Link>
  ));

  return (
    <header className={`site-header${darkHeroAtTop ? " has-dark-hero" : ""}`}>
      <div className="site-header__inner shell">
        <Brand onNavigate={() => setOpenPath(null)} />
        <nav className="site-header__nav" aria-label="Primary navigation">{links}</nav>
        <Link className="header-cta" href="/contact">Start a conversation <ArrowUpRight /></Link>
        <button ref={toggle} className="menu-toggle" type="button" aria-expanded={menuOpen}
          aria-controls="mobile-menu" aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setOpenPath(menuOpen ? null : pathname)}>
          {menuOpen ? <Close /> : <Menu />}
        </button>
      </div>
      <div id="mobile-menu" className="mobile-menu" inert={!menuOpen}>
        <div className="mobile-menu__inner shell">
          <nav aria-label="Mobile navigation">{links}</nav>
          <Link className="mobile-menu__cta" tabIndex={0} href="/contact" onClick={() => setOpenPath(null)}>
            Start a conversation <ArrowUpRight />
          </Link>
          <div className="mobile-menu__meta">
            <span>Vadodara · India</span>
            <a tabIndex={0} href={`mailto:${site.email}`}>{site.email}</a>
          </div>
        </div>
      </div>
    </header>
  );
}
