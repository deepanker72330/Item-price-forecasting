import React from 'react';
import { Button } from 'antd';
import { Link, useHistory } from 'react-router-dom';
import { LogoutOutlined, HeartOutlined, PlusOutlined, LineChartOutlined } from '@ant-design/icons';
import ThemeToggle from './ThemeToggle';

export default function AppShell({ active, title, subtitle, onAddProduct, children }) {
  const history = useHistory();

  const logout = () => {
    localStorage.removeItem('jwt');
    history.replace('/login');
  };

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link to="/" className="brand-lockup" aria-label="WishiMart home">
          <span className="brand-mark">W</span>
          <span>WishiMart</span>
        </Link>
        <div className="sidebar-section-label">YOUR SPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <Link to="/" className={active === 'wishlist' ? 'active' : ''}>
            <HeartOutlined /> <span>My wishlist</span>
          </Link>
          {active === 'prediction' && (
            <div className="active sidebar-current-link" aria-current="page">
              <LineChartOutlined /> <span>Price forecast</span>
            </div>
          )}
          <button type="button" onClick={onAddProduct} className="sidebar-add-link">
            <PlusOutlined /> <span>Add a product</span>
          </button>
        </nav>
        <div className="sidebar-note">
          <div className="sidebar-note-icon">✦</div>
          <strong>Good deals take time.</strong>
          <span>We’ll help you spot the right moment to buy.</span>
        </div>
        <button type="button" className="sidebar-logout" onClick={logout}>
          <LogoutOutlined /> <span>Sign out</span>
        </button>
      </aside>
      <main className="app-main">
        <header className="app-topbar">
          <div className="app-heading">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="app-topbar-actions">
            <ThemeToggle />
            {onAddProduct && (
              <Button className="primary-action" type="primary" icon={<PlusOutlined />} onClick={onAddProduct}>
                Add product
              </Button>
            )}
          </div>
        </header>
        <div className="app-content">{children}</div>
      </main>
    </div>
  );
}
