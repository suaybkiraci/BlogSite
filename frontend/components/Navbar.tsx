"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useMemo, useState } from "react";
import { Menu, X, LogOut, UserCircle, MessageCircle, Shield, PenSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ThemeToggle from "./ThemeToggle";

const navLinks = [
  { href: "/#projects", label: "projects" },
  { href: "/blog", label: "blog" },
  { href: "/contact", label: "contact" },
];

export function Logo() {
  return (
    <Link
      href="/"
      className="flex min-h-11 items-center font-mono text-lg font-bold text-foreground"
      aria-label="suayb.com home"
    >
      <span className="text-primary glow-text">~/</span>suayb
      <span aria-hidden className="ml-1 inline-block h-[18px] w-[9px] bg-primary glow-box" />
    </Link>
  );
}

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const { logout, token, user, initialized } = useAuthStore();
  const isAuthed = Boolean(token || user);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const profileImage = useMemo(() => {
    if (!user?.profile_image) return null;
    if (user.profile_image.startsWith("http")) return user.profile_image;
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    const normalized = base.endsWith("/") ? base.slice(0, -1) : base;
    return `${normalized}${user.profile_image.startsWith("/") ? "" : "/"}${user.profile_image}`;
  }, [user?.profile_image]);

  const initials = (user?.username || "U").slice(0, 2).toUpperCase();

  const isActive = (href: string) =>
    !href.startsWith("/#") && (pathname === href || pathname.startsWith(`${href}/`));

  const menuItem = "flex items-center gap-2 rounded-md px-3 py-2.5 transition hover:bg-muted hover:text-foreground";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-1 font-mono text-sm md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`px-3 py-3 transition hover:text-foreground ${
                isActive(link.href) ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {!initialized ? (
            // Session not restored yet: keep the space without flashing "log in" for signed-in users
            <div aria-hidden className="hidden h-11 w-[170px] sm:block" />
          ) : !isAuthed ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="flex min-h-11 items-center rounded-lg border border-border px-3.5 font-mono text-sm text-foreground transition hover:border-primary/60"
              >
                log in
              </Link>
              <Link
                href="/register"
                className="flex min-h-11 items-center rounded-lg bg-primary px-4 font-mono text-sm font-bold text-primary-foreground glow-box transition hover:opacity-90"
              >
                sign up
              </Link>
            </div>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border py-1 pl-1 pr-3 text-left transition hover:border-primary/60"
                aria-expanded={profileMenuOpen}
                aria-label="Account menu"
              >
                <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-md bg-muted font-mono text-xs font-bold text-primary">
                  {profileImage ? (
                    <Image src={profileImage} alt="" fill sizes="36px" className="object-cover" unoptimized />
                  ) : (
                    initials
                  )}
                </span>
                <span className="hidden flex-col leading-tight sm:flex">
                  <span className="text-sm font-semibold text-foreground">{user?.username}</span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {user?.role === "admin" ? "admin" : "member"}
                  </span>
                </span>
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="absolute right-0 mt-2 w-60 rounded-lg border border-border bg-popover p-2 text-sm text-muted-foreground shadow-xl"
                  >
                    <div className="border-b border-border px-3 pb-3 pt-1">
                      <p className="font-semibold text-foreground">{user?.username}</p>
                      <p className="truncate font-mono text-xs">{user?.email}</p>
                    </div>
                    <div className="mt-2 flex flex-col gap-0.5" onClick={() => setProfileMenuOpen(false)}>
                      <Link href="/blog/new" className={menuItem}>
                        <PenSquare size={16} /> Write a post
                      </Link>
                      <Link href="/chat" className={menuItem}>
                        <MessageCircle size={16} /> AI chat
                      </Link>
                      {user?.role === "admin" && (
                        <>
                          <Link href="/admin" className={menuItem}>
                            <Shield size={16} /> Admin
                          </Link>
                          <Link href="/messages" className={menuItem}>
                            <MessageCircle size={16} /> Messages
                          </Link>
                        </>
                      )}
                      <Link href="/profile" className={menuItem}>
                        <UserCircle size={16} /> Profile
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2 rounded-md px-3 py-2.5 text-destructive transition hover:bg-destructive/10"
                      >
                        <LogOut size={16} /> Log out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-border text-foreground md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="border-t border-border px-4 pb-4 pt-2 font-mono text-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`block py-3 ${isActive(link.href) ? "text-primary" : "text-muted-foreground"}`}
            >
              {link.label}
            </Link>
          ))}
          {initialized && !isAuthed && (
            <div className="mt-3 flex gap-2 sm:hidden">
              <Link href="/login" className="btn-outline flex-1">
                log in
              </Link>
              <Link href="/register" className="btn-primary flex-1">
                sign up
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
