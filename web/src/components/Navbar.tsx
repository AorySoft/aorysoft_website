"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, X } from "lucide-react";
import BrandMark from "@/components/BrandMark";

type NavItem = {
  name: string;
  path: string;
};

const Navbar = ({
  showBlog = false,
  showWork = false,
}: {
  showBlog?: boolean;
  showWork?: boolean;
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);

  const navItems: NavItem[] = [
    { name: "Home", path: "/" },
    { name: "Services", path: "/services" },
    { name: "About", path: "/about" },
    ...(showBlog ? [{ name: "Blog", path: "/blog" }] : []),
    ...(showWork ? [{ name: "Work", path: "/work" }] : []),
    { name: "Careers", path: "/careers" },
    { name: "Contact", path: "/contact" },
  ];

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const panel = menuPanelRef.current;
    const menuButton = menuButtonRef.current;
    const firstLink = panel?.querySelector<HTMLElement>("a, button");
    firstLink?.focus({ preventScroll: true });

    const main = document.getElementById("main-content");
    const footer = document.querySelector("footer");
    main?.setAttribute("inert", "");
    footer?.setAttribute("inert", "");

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMobileMenuOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      // The close (X) toggle is part of the cycle so keyboard users can reach
      // it, not only Escape. It precedes the panel in DOM order.
      const focusable = [
        ...(menuButton ? [menuButton] : []),
        ...panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !focusable.includes(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      main?.removeAttribute("inert");
      footer?.removeAttribute("inert");
      menuButton?.focus({ preventScroll: true });
    };
  }, [isMobileMenuOpen]);

  // Active state is carried by underline + aria-current, not colour alone (WCAG 1.4.1).
  const isActive = (item: NavItem) =>
    item.path === "/" ? pathname === "/" : pathname.startsWith(item.path);

  return (
    <nav
      aria-label="Main"
      data-quake
      className={`fixed top-0 left-0 right-0 z-50 pt-[env(safe-area-inset-top,0px)] transition-colors duration-300 ${
        isMobileMenuOpen
          ? "border-b border-line bg-canvas/90 backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      <div className="shell-wide">
        {/* Logo left, actions right. The links live in the Menu panel at every width. */}
        <div className="flex h-[var(--nav-h)] items-center justify-between gap-4">
          <BrandMark size="sm" />

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/contact"
              className="hidden h-10 items-center rounded-full bg-ink px-5 text-sm font-medium uppercase tracking-[0.02em] text-canvas transition hover:bg-signal sm:inline-flex"
            >
              Let&apos;s talk
            </Link>
            <button
              ref={menuButtonRef}
              type="button"
              className="inline-flex h-10 items-center gap-3 rounded-full border border-ink/70 px-5 text-sm font-medium uppercase tracking-[0.02em] text-ink transition hover:border-signal hover:text-signal"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls={menuId}
              onClick={() => setIsMobileMenuOpen((open) => !open)}
            >
              <span aria-hidden="true">{isMobileMenuOpen ? "Close" : "Menu"}</span>
              {isMobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <span aria-hidden="true" className="flex w-4 flex-col gap-[5px]">
                  <span className="h-px w-full bg-current" />
                  <span className="h-px w-full bg-current" />
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {isMobileMenuOpen ? (
        <div
          id={menuId}
          ref={menuPanelRef}
          className="max-h-[calc(100svh-var(--nav-h))] overflow-y-auto border-t border-line bg-canvas/95 backdrop-blur-md"
        >
          <div className="shell-wide grid gap-8 py-8 md:grid-cols-[1fr_auto] md:items-end md:py-12">
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-current={isActive(item) ? "page" : undefined}
                    className={`group inline-flex items-baseline gap-3 py-1 font-display text-4xl tracking-[-0.02em] transition-colors md:text-6xl ${
                      isActive(item)
                        ? "text-ink underline decoration-signal decoration-1 underline-offset-8"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {item.name}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="h-5 w-5 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/quote"
              onClick={() => setIsMobileMenuOpen(false)}
              className="btn-primary w-full rounded-full md:w-auto"
            >
              Get a Quote
            </Link>
          </div>
        </div>
      ) : null}
    </nav>
  );
};

export default Navbar;
