import React from 'react';
import ThemeToggle from './ThemeToggle';

export default function AuthLayout({ children, heading, description }) {
  return (
    <main className="auth-screen">
      <header className="auth-topbar">
        <a className="brand-lockup" href="/" aria-label="WishiMart home">
          <span className="brand-mark">W</span>
          <span>WishiMart</span>
        </a>
        <ThemeToggle />
      </header>
      <div className="auth-content">
        <section className="auth-intro">
          <span className="eyebrow">SHOP SMARTER, EVERY DAY</span>
          <h1>{heading}</h1>
          <p>{description}</p>
          <div className="auth-insight-card">
            <div className="auth-insight-topline"><span>Price outlook</span><span className="trend-pill">↓ 12.4%</span></div>
            <div className="auth-insight-price">Good things are worth waiting for.</div>
            <div className="auth-sparkline" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="auth-insight-caption">Track the price. Find your moment.</div>
          </div>
        </section>
        <section className="auth-form-frame">{children}</section>
      </div>
      <footer className="auth-footer">A little patience can make a great deal.</footer>
    </main>
  );
}
