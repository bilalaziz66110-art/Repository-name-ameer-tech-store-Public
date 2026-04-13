import { NavLink, useLocation } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import {
  LayoutDashboard, Package, ShoppingCart, Truck, CreditCard,
  BarChart2, Users, Receipt, FileText, HardDrive, Settings,
  Smartphone
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/inventory', label: 'Inventory', icon: Package },
  { to: '/purchases', label: 'Purchases', icon: ShoppingCart },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/supplier-payments', label: 'Supplier Payments', icon: CreditCard },
  { to: '/sales', label: 'Sales', icon: BarChart2 },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/backup', label: 'Backup & Restore', icon: HardDrive },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const { settings } = useSettings();

  return (
    <aside style={{
      position: 'fixed', top: 0, left: 0, bottom: 0,
      width: 'var(--sidebar-width)', background: 'var(--sidebar-bg)',
      display: 'flex', flexDirection: 'column', zIndex: 200,
      borderRight: '1px solid rgba(255,255,255,0.05)'
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px 20px 16px',
        borderBottom: '1px solid rgba(255,255,255,0.07)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, #2563EB, #7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0
          }}>
            <Smartphone size={18} color="white" />
          </div>
          <div>
            <div style={{ color: 'white', fontWeight: 800, fontSize: 13, lineHeight: 1.2 }}>
              {settings.shop_name || 'Ameer Tech'}
            </div>
            <div style={{ color: '#64748B', fontSize: 10, fontWeight: 500 }}>
              Management System
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 10px', overflowY: 'auto' }}>
        <div style={{ marginBottom: 4 }}>
          <div style={{ padding: '6px 10px 4px', fontSize: 10, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Main Menu
          </div>
        </div>
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 10px', borderRadius: 9, marginBottom: 2,
              textDecoration: 'none', transition: 'all 0.18s ease',
              color: isActive ? 'white' : 'var(--sidebar-text)',
              background: isActive ? 'var(--sidebar-active)' : 'transparent',
              fontWeight: isActive ? 600 : 500,
              fontSize: 13.5,
              boxShadow: isActive ? '0 4px 12px rgba(37,99,235,0.3)' : 'none',
            })}
            onMouseEnter={e => {
              if (!e.currentTarget.classList.contains('active')) {
                e.currentTarget.style.background = 'var(--sidebar-hover)';
                e.currentTarget.style.color = 'white';
              }
            }}
            onMouseLeave={e => {
              const isActive = window.location.pathname === to || (to !== '/' && window.location.pathname.startsWith(to));
              if (!isActive) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = 'var(--sidebar-text)';
              }
            }}
          >
            <Icon size={16} strokeWidth={2} style={{ flexShrink: 0 }} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid rgba(255,255,255,0.07)',
        color: '#475569', fontSize: 11
      }}>
        <div>v1.0.0 · {settings.currency_code}</div>
      </div>
    </aside>
  );
}