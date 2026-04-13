import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, ChevronDown, LogOut, User, Search } from 'lucide-react';

const pageTitles = {
  '/': 'Dashboard',
  '/inventory': 'Inventory',
  '/purchases': 'Purchases',
  '/suppliers': 'Suppliers',
  '/supplier-payments': 'Supplier Payments',
  '/sales': 'Sales',
  '/customers': 'Customers',
  '/expenses': 'Expenses',
  '/reports': 'Reports',
  '/backup': 'Backup & Restore',
  '/settings': 'Settings',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const pageTitle = pageTitles[location.pathname] || 'Page';

  useEffect(() => {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const initials = user?.full_name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'U';

  return (
    <header style={{
      position: 'fixed', top: 0, left: 'var(--sidebar-width)', right: 0,
      height: 'var(--navbar-height)', background: 'var(--card)',
      borderBottom: '1px solid var(--border)', zIndex: 100,
      display: 'flex', alignItems: 'center', padding: '0 24px', gap: 16,
      boxShadow: '0 1px 0 var(--border)'
    }}>
      {/* Title */}
      <div style={{ flex: 1 }}>
        <h1 style={{ fontSize: 17, fontWeight: 800, color: 'var(--text)' }}>{pageTitle}</h1>
      </div>

      {/* User dropdown */}
      <div ref={dropdownRef} style={{ position: 'relative' }}>
        <button
          onClick={() => setDropdownOpen(v => !v)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '6px 10px 6px 6px', borderRadius: 10,
            border: '1px solid var(--border)', background: 'transparent',
            cursor: 'pointer', transition: 'all 0.18s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'var(--bg)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: 'linear-gradient(135deg, #2563EB, #7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'white', fontSize: 12, fontWeight: 700
          }}>
            {initials}
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
              {user?.full_name || 'User'}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
              {user?.role || 'admin'}
            </div>
          </div>
          <ChevronDown size={14} color="var(--text-muted)" style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.18s ease' }} />
        </button>

        {dropdownOpen && (
          <div style={{
            position: 'absolute', top: '110%', right: 0, minWidth: 180,
            background: 'var(--card)', border: '1px solid var(--border)',
            borderRadius: 12, boxShadow: 'var(--shadow-lg)',
            overflow: 'hidden', animation: 'slideUp 0.15s ease', zIndex: 1000
          }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{user?.full_name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>@{user?.username}</div>
            </div>
            <button
              onClick={() => { logout(); setDropdownOpen(false); }}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                padding: '10px 16px', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 13, color: 'var(--danger)', fontFamily: 'inherit', fontWeight: 500,
                transition: 'background 0.15s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--danger-light)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}