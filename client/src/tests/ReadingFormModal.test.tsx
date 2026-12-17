import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReadingFormModal } from '../components/ReadingFormModal';
import { ApiClientError } from '../services/api';
import type { Reading } from '../types/index';

describe('ReadingFormModal', () => {
  it('shows the required validation message when glucose value is empty', async () => {
    const user = userEvent.setup();
    const submitReading = vi.fn();
    const onSuccess = vi.fn();

    render(
      <ReadingFormModal
        isOpen
        mode="create"
        initialDate="2026-10-15"
        initialSlot="MORNING_FASTING"
        onClose={vi.fn()}
        onSuccess={onSuccess}
        submitReading={submitReading}
      />,
    );

    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(submitReading).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('rejects out-of-range and decimal glucose values with the mandatory message', async () => {
    const user = userEvent.setup();
    const submitReading = vi.fn();

    render(
      <ReadingFormModal
        isOpen
        mode="create"
        initialDate="2026-10-15"
        initialSlot="AFTER_BREAKFAST"
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        submitReading={submitReading}
      />,
    );

    const valueInput = screen.getByLabelText(/glucose value/i);
    const submitBtn = screen.getByRole('button', { name: /save reading/i });

    // Below 40
    await user.type(valueInput, '39');
    await user.click(submitBtn);
    expect(
      await screen.findByText('Value must be between 40 and 600 mg/dl.'),
    ).toBeInTheDocument();

    // Above 600
    await user.clear(valueInput);
    await user.type(valueInput, '601');
    await user.click(submitBtn);
    expect(
      await screen.findByText('Value must be between 40 and 600 mg/dl.'),
    ).toBeInTheDocument();

    // Decimal value
    await user.clear(valueInput);
    await user.type(valueInput, '124.5');
    await user.click(submitBtn);
    expect(
      await screen.findByText('Value must be between 40 and 600 mg/dl.'),
    ).toBeInTheDocument();

    expect(submitReading).not.toHaveBeenCalled();
  });

  it('submits valid reading data and invokes onSuccess', async () => {
    const user = userEvent.setup();
    const createdReading: Reading = {
      id: '11111111-1111-4111-8111-111111111111',
      date: '2026-10-15',
      slot: 'AFTER_LUNCH',
      value: 142,
      createdAt: '2026-10-15T08:00:00.000Z',
      updatedAt: '2026-10-15T08:00:00.000Z',
    };

    const submitReading = vi.fn().mockResolvedValue(createdReading);
    const onSuccess = vi.fn();

    render(
      <ReadingFormModal
        isOpen
        mode="create"
        initialDate="2026-10-15"
        initialSlot="MORNING_FASTING"
        onClose={vi.fn()}
        onSuccess={onSuccess}
        submitReading={submitReading}
      />,
    );

    await user.selectOptions(screen.getByLabelText(/time slot/i), 'AFTER_LUNCH');
    await user.type(screen.getByLabelText(/glucose value/i), '142');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    await waitFor(() => {
      expect(submitReading).toHaveBeenCalledWith('create', {
        id: undefined,
        date: '2026-10-15',
        slot: 'AFTER_LUNCH',
        value: 142,
      });
    });

    expect(onSuccess).toHaveBeenCalledWith(createdReading, 'create');
  });

  it('displays backend validation error messages returned by the API', async () => {
    const user = userEvent.setup();
    const submitReading = vi
      .fn()
      .mockRejectedValue(
        new ApiClientError(
          409,
          'DUPLICATE_SLOT',
          'You already have an After lunch reading for this date.',
        ),
      );

    render(
      <ReadingFormModal
        isOpen
        mode="create"
        initialDate="2026-10-15"
        initialSlot="AFTER_LUNCH"
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        submitReading={submitReading}
      />,
    );

    await user.type(screen.getByLabelText(/glucose value/i), '135');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(
      await screen.findByText('You already have an After lunch reading for this date.'),
    ).toBeInTheDocument();
  });
});
