import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Store, PlusCircle, Compass, Sun, Moon, Menu, X, Users, Brain } from 'lucide-react';

export default function Navbar({ isLightTheme, onToggleTheme }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/confidence-stores', label: 'My Confidence Stores', icon: Compass },
    { path: '/add-store', label: 'Add Store', icon: PlusCircle },
    { path: '/add-visit', label: 'Log Visit', icon: Compass },
    { path: '/ai-assistant', label: 'AI Assistant', icon: Brain },
  ];

  return (
    <nav className="glass-header" style={{
      padding: '0.75rem 1.5rem',
      position: 'sticky',
      top: 0,
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      boxSizing: 'border-box'
    }}>
      {/* Brand Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{
          background: 'var(--gradient-primary)',
          color: 'var(--text-inverse)',
          padding: '0.5rem',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 10px rgba(99, 102, 241, 0.3)'
        }}>
          <Users size={20} />
        </div>
        <span style={{
          fontWeight: 800,
          fontSize: '1.25rem',
          letterSpacing: '-0.02em',
          background: 'var(--gradient-primary)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          ApexCRM
        </span>
      </div>

      {/* Desktop Navigation Links */}
      <div className="desktop-menu" style={{
        display: 'flex',
        alignItems: 'center',
        gap: '1.5rem',
      }}>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              padding: '0.5rem 0.75rem',
              borderRadius: '8px',
              color: isActive ? 'rgb(var(--primary))' : 'var(--text-muted)',
              backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
              transition: 'all 0.2s ease',
            })}
          >
            <item.icon size={16} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </div>

      {/* Action Area (Theme Switcher + Profile Card) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Theme Switcher Button */}
        <button
          onClick={onToggleTheme}
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            borderRadius: '10px',
            padding: '0.5rem',
            cursor: 'pointer',
            color: 'var(--text-main)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s ease'
          }}
          title={isLightTheme ? "Switch to Dark Mode" : "Switch to Light Mode"}
        >
          {isLightTheme ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {/* Profile Card */}
        <div className="profile-badge" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          borderLeft: '1px solid var(--border)',
          paddingLeft: '1rem'
        }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: 'rgb(var(--primary))',
            color: 'var(--text-inverse)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.875rem',
            backgroundImage: 'var(--gradient-primary)',
          }}>
            AY
          </div>
          <div className="profile-text" style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-main)' }}>Anurag Yadav</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>CRM Admin</span>
          </div>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          className="mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--text-main)',
            cursor: 'pointer',
            display: 'none', // Managed by responsive CSS override in media query
            padding: '0.25rem'
          }}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* CSS stylesheet override logic for responsive Navbar */}
      <style>{`
        @media (max-width: 768px) {
          .desktop-menu, .profile-text {
            display: none !important;
          }
          .mobile-menu-btn {
            display: block !important;
          }
        }
      `}</style>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: 'var(--bg-sidebar)',
          borderBottom: '1px solid var(--border)',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          boxShadow: 'var(--shadow-lg)',
          zIndex: 99
        }}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.95rem',
                fontWeight: 600,
                padding: '0.75rem 1rem',
                borderRadius: '10px',
                color: isActive ? 'rgb(var(--primary))' : 'var(--text-muted)',
                backgroundColor: isActive ? 'var(--primary-light)' : 'transparent',
                transition: 'all 0.2s ease',
              })}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      )}
    </nav>
  );
}
