import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from '../components/ThemeToggle';
import { ThemeProvider } from '../context/ThemeContext';

describe('ThemeToggle & ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('switches between light, dark, and system themes and toggles the dark root class cleanly', async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeToggle variant="segmented" />
      </ThemeProvider>,
    );

    const darkButton = screen.getByRole('button', { name: /dark/i });
    const lightButton = screen.getByRole('button', { name: /light/i });
    const systemButton = screen.getByRole('button', { name: /system/i });

    await user.click(darkButton);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('sweety-theme')).toBe('dark');
    expect(darkButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(lightButton);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('sweety-theme')).toBe('light');
    expect(lightButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(systemButton);
    expect(window.localStorage.getItem('sweety-theme')).toBe('system');
    expect(systemButton).toHaveAttribute('aria-pressed', 'true');
  });
});
