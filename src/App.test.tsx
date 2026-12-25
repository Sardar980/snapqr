import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { HISTORY_STORAGE_KEY, THEME_STORAGE_KEY } from './utils/storage';

describe('SnapQR Studio Integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('generates live QR codes across all 5 content types', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Default URL QR renders live SVG
    expect(screen.getByTestId('live-qr-preview').querySelector('svg')).toBeInTheDocument();
    expect(screen.getByTestId('encoded-payload')).toHaveTextContent(
      'https://github.com/Sardar980/snapqr'
    );

    // Switch to Wi-Fi and fill credentials
    await user.click(screen.getByRole('tab', { name: /wi-fi/i }));
    await user.type(screen.getByLabelText(/network name/i), 'Studio5G');
    await user.type(screen.getByLabelText(/network password/i), 'SecretPass99');
    expect(screen.getByTestId('encoded-payload')).toHaveTextContent(
      'WIFI:T:WPA;S:Studio5G;P:SecretPass99;;'
    );

    // Switch to Email
    await user.click(screen.getByRole('tab', { name: /email/i }));
    await user.type(screen.getByLabelText(/recipient email/i), 'team@snapqr.app');
    await user.type(screen.getByLabelText(/subject/i), 'Hello');
    expect(screen.getByTestId('encoded-payload')).toHaveTextContent(
      'mailto:team@snapqr.app?subject=Hello'
    );

    // Switch to Phone
    await user.click(screen.getByRole('tab', { name: /phone/i }));
    await user.type(screen.getByLabelText(/phone number/i), '+92 300 1234567');
    expect(screen.getByTestId('encoded-payload')).toHaveTextContent('tel:+923001234567');

    // Switch to Text
    await user.click(screen.getByRole('tab', { name: /text/i }));
    await user.type(screen.getByLabelText(/plain text/i), 'SnapQR rocks');
    expect(screen.getByTestId('encoded-payload')).toHaveTextContent('SnapQR rocks');
  });

  it('saves, searches, renames, regenerates, deletes, and persists history across remount', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Apply a center logo preset (auto-bumps ECC to H) and save URL QR
    await user.click(screen.getByRole('tab', { name: /center logo/i }));
    await user.click(screen.getByRole('button', { name: /^link$/i }));
    await user.type(screen.getByLabelText(/label \/ filename/i), 'GitHub Repo QR');
    await user.click(screen.getByRole('button', { name: /save to history/i }));

    // Save a second Wi-Fi QR
    await user.click(screen.getByRole('tab', { name: /wi-fi/i }));
    await user.type(screen.getByLabelText(/network name/i), 'CafeGuest');
    await user.type(screen.getByLabelText(/network password/i), 'coffee2026');
    await user.clear(screen.getByLabelText(/label \/ filename/i));
    await user.type(screen.getByLabelText(/label \/ filename/i), 'Cafe Wi-Fi');
    await user.click(screen.getByRole('button', { name: /save new/i }));

    const historyList = screen.getByTestId('history-list');
    expect(within(historyList).getAllByRole('article')).toHaveLength(2);

    // Search filters history
    const searchBox = screen.getByLabelText(/search saved qr codes/i);
    await user.type(searchBox, 'Cafe');
    expect(within(screen.getByTestId('history-list')).getAllByRole('article')).toHaveLength(1);
    await user.clear(searchBox);

    // Inline rename
    await user.click(screen.getByRole('button', { name: /rename cafe wi-fi/i }));
    const renameInput = screen.getByLabelText(/rename qr code/i);
    await user.clear(renameInput);
    await user.type(renameInput, 'Studio Guest Wi-Fi{Enter}');
    expect(screen.getByText('Studio Guest Wi-Fi')).toBeInTheDocument();

    // Regenerate GitHub Repo QR back into Studio
    const githubCard = screen.getByText('GitHub Repo QR').closest('article')!;
    await user.click(within(githubCard).getByRole('button', { name: /regenerate/i }));
    expect(screen.getByTestId('encoded-payload')).toHaveTextContent(
      'https://github.com/Sardar980/snapqr'
    );

    // Simulate full browser refresh via unmount + remount
    unmount();
    expect(localStorage.getItem(HISTORY_STORAGE_KEY)).toContain('Studio Guest Wi-Fi');

    render(<App />);
    expect(screen.getByText('Studio Guest Wi-Fi')).toBeInTheDocument();
    expect(screen.getByText('GitHub Repo QR')).toBeInTheDocument();

    // Delete item and undo
    await user.click(screen.getByRole('button', { name: /delete studio guest wi-fi/i }));
    expect(screen.queryByText('Studio Guest Wi-Fi')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /undo/i }));
    expect(screen.getByText('Studio Guest Wi-Fi')).toBeInTheDocument();
  });

  it('toggles dark/light mode and persists preference', async () => {
    const user = userEvent.setup();
    render(<App />);

    const toggleBtn = screen.getByRole('button', { name: /switch to dark mode/i });
    await user.click(toggleBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });
});
