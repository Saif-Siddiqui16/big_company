import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export type PublicNavKey = 'home' | 'about' | 'services' | 'news' | 'projects' | 'partners' | 'contact';

export const PUBLIC_NAV_ITEMS: { key: PublicNavKey; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'about', label: 'About' },
  { key: 'services', label: 'Services' },
  { key: 'news', label: 'News' },
  { key: 'projects', label: 'Projects' },
  { key: 'partners', label: 'Partners' },
  { key: 'contact', label: 'Contact' },
];

interface PublicHeaderProps {
  activeSection?: PublicNavKey | null;
}

export const PublicHeader: React.FC<PublicHeaderProps> = ({ activeSection = null }) => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const getDashboardPath = () => {
    const dashboards: Record<string, string> = {
      consumer: '/consumer/shop',
      employee: '/employee/dashboard',
      retailer: '/retailer/dashboard',
      wholesaler: '/wholesaler/dashboard',
      admin: '/admin/dashboard',
    };
    return (user?.role && dashboards[user.role]) || '/login';
  };

  const handleSignInClick = () => {
    if (isAuthenticated && user) {
      navigate(getDashboardPath());
    } else {
      navigate('/login');
    }
  };

  const handleNavClick = (key: PublicNavKey) => {
    if (location.pathname === '/') {
      const target = document.getElementById(key);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        window.history.replaceState(null, '', `#${key}`);
        return;
      }
    }
    navigate(`/#${key}`);
  };

  return (
    <>
      {/* SVG filter to remove black background from logo */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
        <filter id="remove-black-bg-public">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    2 2 2 0 -0.05"
          />
        </filter>
      </svg>

      <header
        className={`py-3 sm:py-4 px-4 sm:px-8 lg:px-12 sticky top-0 z-50 transition-colors duration-300 ${
          isScrolled
            ? 'bg-gradient-to-b from-slate-950/90 via-slate-950/65 to-transparent'
            : 'bg-transparent'
        }`}
      >
        <div className="w-full">
          {/* Top Row: Left Logo, Desktop Centered Nav, Right Sign In */}
          <div className="flex items-center justify-between gap-4">
            <a
              href="/#home"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('home');
              }}
              aria-label="BIG Innovation Group Home"
              className="h-16 overflow-hidden flex items-center justify-start shrink-0 cursor-pointer bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-lg"
            >
              <img
                src="/logo-big-black.png"
                alt="BIG Logo"
                className="h-24 sm:h-28 w-auto object-contain -ml-2"
                style={{
                  filter: 'url(#remove-black-bg-public) brightness(1.2) contrast(1.2)',
                }}
              />
            </a>

            {/* Desktop single horizontal row (switches to wrapped layout below lg before labels overlap) */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center justify-center gap-5 xl:gap-8"
            >
              {PUBLIC_NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.key;
                return (
                  <a
                    key={item.key}
                    href={`/#${item.key}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(item.key);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`whitespace-nowrap text-sm font-medium transition-colors px-1.5 py-1 rounded bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                      isActive
                        ? 'text-white font-semibold border-b-2 border-blue-400'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleSignInClick}
              className="bg-white/10 hover:bg-white/20 text-white px-5 py-2 rounded-lg text-sm font-semibold backdrop-blur-sm border border-white/20 transition-all shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              Sign In
            </button>
          </div>

          {/* Mobile & Tablet centered wrapped menu (all 7 links visible, no hamburger) */}
          <nav
            aria-label="Mobile navigation"
            className="flex lg:hidden flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-3 pb-1"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.key;
              return (
                <a
                  key={item.key}
                  href={`/#${item.key}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.key);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`whitespace-nowrap text-sm font-medium transition-colors px-2 py-1 rounded bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                    isActive
                      ? 'text-white font-semibold border-b-2 border-blue-400'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        </div>
      </header>
    </>
  );
};

export default PublicHeader;
