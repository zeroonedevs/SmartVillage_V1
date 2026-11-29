'use client';
import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Link as Scroll } from 'react-scroll';
import { FaBars, FaChevronDown } from 'react-icons/fa6';
import { IoClose } from 'react-icons/io5';
import './Navigation.css';

const ABOUT_LINKS = [
  { href: '/mission', label: 'Vision & Mission' },
  { href: '/objectives', label: 'Objectives' },
  { href: '/organogram', label: 'Organogram' },
  { href: '/staff', label: 'Staff' },
  { href: '/villages', label: 'Villages' },
];

const SECTION_LINKS = [
  { to: 'home-seven', label: 'Our Work' },
  { to: 'home-eight', label: 'Annual Report' },
  { to: 'home-five', label: 'Parameters' },
];

const PAGE_LINKS = [
  { href: '/activities', label: 'Activities' },
  { href: '/awards', label: 'Awards' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/news', label: 'News' },
  { href: '/GOP', label: 'GOP' },
];

const scrollProps = { spy: true, smooth: true, offset: -90, duration: 500, href: '#' };

const Navigation = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 100);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);

  // Escape closes menus; lock page scroll while the mobile menu is open
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setAboutOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  return (
    <>
      {/* Desktop navigation: slides in once the hero header has scrolled away */}
      <nav
        className={`navigation ${isScrolled ? 'scrolled' : ''}`}
        aria-label="Main"
        aria-hidden={!isScrolled}
        inert={!isScrolled ? true : undefined}
      >
        <div className="nav-container">
          <div className="nav-links-container">
            <Link href="/" className="nav-title-scrolled">
              Smart Village <span>Revolution</span>
            </Link>

            <ul className="nav-links">
              <li
                className={`dropdown ${aboutOpen ? 'open' : ''}`}
                onMouseEnter={() => setAboutOpen(true)}
                onMouseLeave={() => setAboutOpen(false)}
              >
                <button
                  type="button"
                  className="nav-link nav-dropdown-toggle"
                  aria-expanded={aboutOpen}
                  aria-haspopup="true"
                  onClick={() => setAboutOpen(o => !o)}
                >
                  About <FaChevronDown aria-hidden="true" className="nav-caret" />
                </button>
                <div className="dropdown-content" role="menu">
                  {ABOUT_LINKS.map(l => (
                    <Link
                      key={l.href}
                      href={l.href}
                      role="menuitem"
                      onClick={() => setAboutOpen(false)}
                    >
                      {l.label}
                    </Link>
                  ))}
                </div>
              </li>

              {SECTION_LINKS.map(l => (
                <li key={l.to}>
                  <Scroll className="nav-link" activeClass="active" to={l.to} {...scrollProps}>
                    {l.label}
                  </Scroll>
                </li>
              ))}

              {PAGE_LINKS.map(l => (
                <li key={l.href}>
                  <Link className="nav-link" href={l.href}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </nav>

      {/* Mobile navigation */}
      <nav className="mobile-nav" aria-label="Mobile">
        <div className="mobile-nav-header">
          <Link href="/" className="mobile-nav-title" onClick={closeMobileMenu}>
            Smart Village <span>Revolution</span>
          </Link>
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen(o => !o)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {isMobileMenuOpen ? <IoClose /> : <FaBars />}
          </button>
        </div>

        <div id="mobile-menu" className={`mobile-menu ${isMobileMenuOpen ? 'open' : ''}`}>
          <div className="mobile-menu-content">
            <div className="mobile-menu-section">
              <h3>About</h3>
              {ABOUT_LINKS.map(l => (
                <Link key={l.href} href={l.href} onClick={closeMobileMenu}>
                  {l.label}
                </Link>
              ))}
            </div>

            {SECTION_LINKS.map(l => (
              <Scroll key={l.to} to={l.to} {...scrollProps} onClick={closeMobileMenu}>
                {l.label}
              </Scroll>
            ))}

            {PAGE_LINKS.map(l => (
              <Link key={l.href} href={l.href} onClick={closeMobileMenu}>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navigation;
