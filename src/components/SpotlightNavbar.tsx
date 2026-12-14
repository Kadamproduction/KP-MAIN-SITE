'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Calendar, Zap, Home, Image, Users, Mail, LogIn, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { appLoginUrl } from '@/lib/siteLinks';

interface NavItem {
  label: string;
  href: string;
  icon: any;
}

const navItems: NavItem[] = [
  { label: 'HOME', href: '/', icon: Home },
  { label: 'SERVICES', href: '/services', icon: Zap },
  { label: 'GALLERY', href: '/gallery', icon: Image },
  { label: 'ABOUT US', href: '/about', icon: Users },
  { label: 'CONTACT US', href: '/contact', icon: Mail },
];

export default function SpotlightNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { siteSettings } = useAuth();
  const whatsappUrl = `https://wa.me/91${siteSettings.phone_1}`;
  const navbarRef = useRef<HTMLDivElement>(null);
  
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileLoginOpen, setMobileLoginOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const loginWrapRef = useRef<HTMLDivElement>(null);
  const loginButtonRef = useRef<HTMLButtonElement>(null);
  const loginMenuRef = useRef<HTMLDivElement>(null);
  const focusFirstRef = useRef(false);

  // Close both Login menus on Escape, outside click, or a route change.
  useEffect(() => {
    setLoginOpen(false);
    setMobileLoginOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!loginOpen) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!loginWrapRef.current?.contains(event.target as Node)) setLoginOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLoginOpen(false);
        loginButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [loginOpen]);

  useEffect(() => {
    if (loginOpen && focusFirstRef.current) {
      focusFirstRef.current = false;
      loginMenuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    }
  }, [loginOpen]);

  function onLoginButtonKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      focusFirstRef.current = true;
      setLoginOpen(true);
    }
  }

  function onLoginMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(loginMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(current + 1) % items.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(current - 1 + items.length) % items.length].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setLoginOpen(false);
      loginButtonRef.current?.focus();
    }
  }

  return (
    <>
      <div 
        ref={navbarRef}
        className="fixed top-0 left-0 right-0 h-16 md:h-20 bg-transparent border-none z-50 px-[var(--gutter)] flex items-center justify-center transition-all duration-300"
      >
        {/* Center Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-4 lg:gap-8 xl:gap-12 relative z-50">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link 
                key={item.label}
                href={item.href}
                className="relative inline-flex min-h-11 items-center px-3 text-xs font-medium tracking-[0.1em] uppercase text-zinc-400 hover:text-white transition-all cursor-pointer group"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                <span className="relative z-10">{item.label}</span>
                {/* Glow underline animation */}
                {isActive ? (
                  <motion.div 
                    layoutId="activeNavLine"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 to-pink-500"
                  />
                ) : (
                  <div className="absolute bottom-0 left-1/2 right-1/2 h-[2px] bg-purple-500/50 group-hover:left-0 group-hover:right-0 transition-all duration-300" />
                )}
              </Link>
            );
          })}

          {/* Login: two choices, Staff and Admin, each opening the app on its tab. */}
          <div ref={loginWrapRef} className="relative">
            <button
              ref={loginButtonRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={loginOpen}
              aria-controls="kp-login-menu"
              onClick={() => setLoginOpen((open) => !open)}
              onKeyDown={onLoginButtonKeyDown}
              className={`relative inline-flex min-h-11 items-center gap-1 px-3 text-xs font-medium tracking-[0.1em] uppercase transition-all cursor-pointer ${
                loginOpen ? 'text-white' : 'text-zinc-400 hover:text-white'
              }`}
              style={{ fontFamily: 'Space Grotesk, sans-serif' }}
            >
              <span>Login</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${loginOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {loginOpen && (
                <motion.div
                  ref={loginMenuRef}
                  id="kp-login-menu"
                  role="menu"
                  aria-label="Login"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  onKeyDown={onLoginMenuKeyDown}
                  className="absolute left-1/2 top-full z-[60] mt-2 w-44 -translate-x-1/2 rounded-2xl border border-white/10 bg-[#0a0a0b]/98 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl"
                >
                  <Link
                    role="menuitem"
                    href={appLoginUrl('staff')}
                    onClick={() => setLoginOpen(false)}
                    className="flex min-h-11 items-center rounded-xl px-3 text-xs font-semibold uppercase tracking-[0.08em] text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white focus-visible:outline-none"
                  >
                    Staff
                  </Link>
                  <Link
                    role="menuitem"
                    href={appLoginUrl('admin')}
                    onClick={() => setLoginOpen(false)}
                    className="flex min-h-11 items-center rounded-xl px-3 text-xs font-semibold uppercase tracking-[0.08em] text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white focus-visible:outline-none"
                  >
                    Admin
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Mobile Hamburger menu */}
        <button 
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden flex h-11 w-11 items-center justify-center rounded-xl bg-white/3 border border-white/5 text-zinc-400 hover:text-white cursor-pointer absolute right-[var(--gutter)] z-50"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div 
            initial={{ opacity: 0, x: '100%' }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed inset-0 bg-[#000000]/98 backdrop-blur-3xl z-40 md:hidden flex flex-col overflow-y-auto px-8 py-20"
          >
            {/* Brand Logo inside mobile menu (Top Left) */}
            <div className="absolute top-5 left-5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center overflow-hidden bg-black flex-shrink-0">
                <img 
                  src="/logo.png" 
                  alt="Kadam Production Logo" 
                  className="w-[90%] h-[90%] object-contain translate-y-[1px]"
                />
              </div>
              <span 
                className="text-xs font-black tracking-widest text-white uppercase"
                style={{ fontFamily: 'Space Grotesk, sans-serif' }}
              >
                KADAM PRODUCTION
              </span>
            </div>

            <div className="my-auto space-y-8 flex flex-col">
              {navItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.08 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-4 text-2xl font-black tracking-widest uppercase cursor-pointer ${
                        isActive ? 'text-white' : 'text-zinc-500 hover:text-white'
                      }`}
                      style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                    >
                      <Icon className={`w-6 h-6 ${isActive ? 'text-purple-500' : 'text-zinc-600'}`} />
                      {item.label}
                    </Link>
                  </motion.div>
                );
              })}

              {/* Login on mobile: one clean item that opens the two choices. */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: navItems.length * 0.08 }}
              >
                <button
                  type="button"
                  aria-expanded={mobileLoginOpen}
                  aria-controls="kp-mobile-login"
                  onClick={() => setMobileLoginOpen((open) => !open)}
                  className={`flex w-full min-h-11 items-center justify-between text-2xl font-black tracking-widest uppercase cursor-pointer transition-colors ${
                    mobileLoginOpen ? 'text-white' : 'text-zinc-500 hover:text-white'
                  }`}
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                >
                  <span className="flex items-center gap-4">
                    <LogIn className={`w-6 h-6 ${mobileLoginOpen ? 'text-white' : 'text-zinc-600'}`} aria-hidden="true" />
                    Login
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 transition-transform duration-200 ${mobileLoginOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {mobileLoginOpen && (
                  <div id="kp-mobile-login" className="mt-3 space-y-1 pl-10">
                    <Link
                      href={appLoginUrl('staff')}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-11 items-center text-sm font-bold uppercase tracking-[0.2em] text-zinc-400 hover:text-white transition-colors"
                    >
                      Staff
                    </Link>
                    <Link
                      href={appLoginUrl('admin')}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-11 items-center text-sm font-bold uppercase tracking-[0.2em] text-zinc-400 hover:text-white transition-colors"
                    >
                      Admin
                    </Link>
                  </div>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (navItems.length + 1) * 0.08 }}
                className="pt-6 border-t border-white/5"
              >
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-4 bg-[#9E1C9E] hover:bg-[#831683] text-white rounded-2xl text-md font-bold tracking-widest uppercase cursor-pointer active:scale-98 transition-all flex items-center justify-center"
                  style={{ fontFamily: 'Space Grotesk, sans-serif' }}
                >
                  BOOK NOW
                </a>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
