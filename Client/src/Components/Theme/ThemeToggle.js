import React from 'react';
import { useTheme } from './ThemeContext';

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <fieldset className="theme-toggle" aria-label="Color theme">
      <legend className="sr-only">Choose a color theme</legend>
      <label className={theme === 'light' ? 'selected' : ''}>
        <input
          type="radio"
          name="color-theme"
          value="light"
          checked={theme === 'light'}
          onChange={() => setTheme('light')}
        />
        <span aria-hidden="true">☼</span> Light
      </label>
      <label className={theme === 'dark' ? 'selected' : ''}>
        <input
          type="radio"
          name="color-theme"
          value="dark"
          checked={theme === 'dark'}
          onChange={() => setTheme('dark')}
        />
        <span aria-hidden="true">☾</span> Dark
      </label>
    </fieldset>
  );
}
