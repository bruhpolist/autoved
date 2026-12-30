"use client";

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

function TelegramIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
    </svg>
  )
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      {open ? (
        <>
          <line x1="3" y1="3" x2="19" y2="19" />
          <line x1="19" y1="3" x2="3" y2="19" />
        </>
      ) : (
        <>
          <line x1="3" y1="7" x2="19" y2="7" />
          <line x1="3" y1="11" x2="19" y2="11" />
          <line x1="3" y1="15" x2="19" y2="15" />
        </>
      )}
    </svg>
  )
}

export default function Header({telegramUrl}:{telegramUrl:string}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen])

  const navLinkClass = (href: string) => {
    const isActive = href === '/#about' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
    return (
    `text-sm font-medium transition-colors duration-150 ${isActive ? 'text-navy' : 'text-ink hover:text-navy'}`
    )
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
        scrolled ? 'bg-sand/95 backdrop-blur-sm shadow-[0_1px_0_0_#DDD9CF]' : 'bg-sand border-b border-slate'
      }`}
    >
      <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-3 flex-shrink-0 group">
          <div className="w-7 h-7 bg-navy flex items-center justify-center flex-shrink-0">
            <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
              <path d="M1 8.5L3.5 3h7L13 8.5H1z" stroke="#F4F1EB" strokeWidth="1" fill="none" strokeLinejoin="round"/>
              <circle cx="4" cy="8.5" r="1" fill="#F4F1EB"/>
              <circle cx="10" cy="8.5" r="1" fill="#F4F1EB"/>
            </svg>
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-extrabold text-ink text-[15px] tracking-tight group-hover:text-navy transition-colors">AutoVed</span>
            <span className="text-[9px] font-semibold text-stone uppercase tracking-[0.2em]">Минск</span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-7">
          <Link href="/cars" className={navLinkClass('/cars')}>
            Авто в наличии
          </Link>
          <Link href="/import" className={navLinkClass('/import')}>
            Пригон авто
          </Link>
          <Link href="/select" className={navLinkClass('/select')}>
            Подобрать авто
          </Link>
          <Link href="/sell" className={navLinkClass('/sell')}>
            Продать авто
          </Link>
          <Link href="/#about" className={navLinkClass('/#about')}>
            О нас
          </Link>
        </nav>

        <div className="hidden lg:flex items-center gap-4">
          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-sm font-medium text-stone hover:text-navy transition-colors duration-150"
          >
            <TelegramIcon />
            Telegram
          </a>
          <Link
            href="/select"
            className="bg-navy text-sand px-4 py-2.5 text-sm font-semibold hover:bg-navy-dark transition-colors duration-150 flex-shrink-0"
          >
            Подобрать автомобиль
          </Link>
        </div>

        <button
          className="lg:hidden text-ink p-1 -mr-1"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Меню"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
        >
          <MenuIcon open={mobileOpen} />
        </button>
      </div>

      {mobileOpen && (
        <div id="mobile-navigation" className="lg:hidden bg-sand border-t border-slate">
          <nav className="max-w-[1320px] mx-auto px-5 py-5 flex flex-col gap-1">
            {[
              { href: '/cars', label: 'Авто в наличии' },
              { href: '/import', label: 'Пригон авто' },
              { href: '/select', label: 'Подобрать авто' },
              { href: '/sell', label: 'Продать авто' },
            ].map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="py-3 text-base font-medium text-ink hover:text-navy border-b border-slate/60 last:border-0 transition-colors"
              >
                {label}
              </Link>
            ))}
            <div className="pt-4 flex flex-col gap-3">
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm font-medium text-stone"
              >
                <TelegramIcon />
                Написать в Telegram
              </a>
              <Link
                href="/select"
                onClick={() => setMobileOpen(false)}
                className="bg-navy text-sand px-4 py-3 text-sm font-semibold text-center"
              >
                Подобрать автомобиль
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
