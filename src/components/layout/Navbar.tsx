import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ChevronRight, User, Sparkles } from 'lucide-react'
import { NAV_LINKS } from '../../lib/constants'
import { useAuth } from '../../context/AuthContext'

export default function Navbar() {
  const [openForPath, setOpenForPath] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const { user } = useAuth()

  const isOpen = openForPath === location.pathname

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const toggleMenu = () => {
    setOpenForPath((prev) => (prev === location.pathname ? null : location.pathname))
  }

  const closeMenu = () => setOpenForPath(null)

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      aria-label="Primary navigation"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#030712]/88 backdrop-blur-2xl shadow-2xl shadow-black/60 border-b border-[#38BDF8]/15'
          : 'bg-gradient-to-b from-[#030712]/85 via-[#030712]/45 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Official Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <img
              src="/images/travelmind-logo.png"
              alt="TRAVELMIND AI official travel logo"
              className="h-12 md:h-13 w-auto object-contain transition-transform duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]"
            />
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-lg md:text-xl font-black tracking-wider text-white font-display">
                  TRAVELMIND
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#2563EB]/25 border border-[#38BDF8]/40 text-[10px] font-extrabold tracking-widest text-[#38BDF8]">
                  AI
                </span>
              </div>
              <span className="text-[10px] text-[#94A3B8] font-mono tracking-wider uppercase hidden sm:inline">
                Global Travel Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Pill */}
          <div className="hidden lg:flex items-center gap-1 p-1.5 rounded-2xl bg-[#07111F]/70 border border-white/10 backdrop-blur-xl shadow-lg shadow-black/25">
            {NAV_LINKS.map((link) => {
              const isInternalRoute = link.href.startsWith('/') && !link.href.includes('#')
              const isActive = location.pathname === link.href

              if (isInternalRoute) {
                return (
                  <Link
                    key={link.label}
                    to={link.href}
                    className={`relative px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 ${
                      isActive
                        ? 'text-[#38BDF8] bg-[#2563EB]/18 border border-[#38BDF8]/30 shadow-[0_0_16px_rgba(56,189,248,0.16)]'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    {link.label}
                    {isActive && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1 rounded-full bg-[#38BDF8]" />
                    )}
                  </Link>
                )
              }

              return (
                <a
                  key={link.label}
                  href={link.href}
                  className="px-4 py-2 rounded-xl text-xs font-semibold tracking-wide text-[#94A3B8] hover:text-white hover:bg-white/[0.06] border border-transparent transition-all duration-200"
                >
                  {link.label}
                </a>
              )
            })}
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <Link to="/analyze" className="btn-primary group px-5 py-2.5 text-xs tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Analyze Video</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            {user ? (
              <Link to="/dashboard" className="btn-secondary px-4 py-2.5 text-xs">
                <User className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Dashboard</span>
              </Link>
            ) : (
              <Link to="/login" className="btn-secondary px-4 py-2.5 text-xs">
                Sign In
              </Link>
            )}
          </div>

          {/* Mobile / Tablet Menu Button */}
          <button
            type="button"
            onClick={toggleMenu}
            className="lg:hidden p-2.5 rounded-xl bg-[#07111F]/80 border border-white/10 text-white hover:border-[#38BDF8]/40 transition-colors cursor-pointer"
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="lg:hidden overflow-hidden bg-[#030712]/96 border-t border-[#38BDF8]/15 backdrop-blur-2xl shadow-2xl"
          >
            <div className="px-5 py-5 space-y-1.5">
              {NAV_LINKS.map((link) => {
                const isInternalRoute = link.href.startsWith('/') && !link.href.includes('#')
                const isActive = location.pathname === link.href

                if (isInternalRoute) {
                  return (
                    <Link
                      key={link.label}
                      to={link.href}
                      onClick={closeMenu}
                      className={`block px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#2563EB]/20 text-[#38BDF8] border border-[#38BDF8]/30'
                          : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      {link.label}
                    </Link>
                  )
                }

                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={closeMenu}
                    className="block px-4 py-3 rounded-xl text-sm font-semibold text-[#94A3B8] hover:text-white hover:bg-white/[0.06] transition-colors"
                  >
                    {link.label}
                  </a>
                )
              })}

              <div className="pt-3 mt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  to="/analyze"
                  onClick={closeMenu}
                  className="btn-primary w-full py-3 text-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze Travel Video</span>
                </Link>

                <Link
                  to={user ? '/dashboard' : '/login'}
                  onClick={closeMenu}
                  className="btn-secondary w-full py-3 text-sm"
                >
                  <User className="w-4 h-4 text-[#38BDF8]" />
                  <span>{user ? 'Dashboard' : 'Sign In'}</span>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}
