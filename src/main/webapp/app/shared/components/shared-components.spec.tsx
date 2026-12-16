import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { MemoryRouter } from 'react-router';
import { fireEvent, render, screen } from '@testing-library/react';

import { ConfirmModal, EmptyState, FilterToolbar, PageHeader, StatusBadge } from './index';

describe('Shared UI Kit Components (F3)', () => {
  it('renders PageHeader with breadcrumb, title and create link', () => {
    render(
      <MemoryRouter>
        <PageHeader section="PROGRAMAS" title="Gestión de Programas" createTo="/program/new" createLabel="Crear Programa" />
      </MemoryRouter>,
    );

    expect(screen.getByText('PROGRAMAS')).toBeTruthy();
    expect(screen.getByText('Gestión de Programas')).toBeTruthy();
    const createLink = screen.getByRole('link', { name: /Crear Programa/i });
    expect(createLink.getAttribute('href')).toBe('/program/new');
  });

  it('renders StatusBadge variants and FilterToolbar changes', () => {
    const handleSearch = vi.fn();
    render(
      <>
        <StatusBadge variant="active" label="Activo" />
        <FilterToolbar searchValue="SENA" onSearchChange={handleSearch} searchPlaceholder="Buscar ficha..." />
        <EmptyState message="Sin registros" description="Prueba otro filtro" />
      </>,
    );

    expect(screen.getByText('Activo').className).toContain('badge-status active');
    const input = screen.getByPlaceholderText('Buscar ficha...');
    fireEvent.change(input, { target: { value: 'ADSO' } });
    expect(handleSearch).toHaveBeenCalledWith('ADSO');
    expect(screen.getByText('Sin registros')).toBeTruthy();
  });

  it('requires non-empty reason in ConfirmModal when requireReason is true and passes it on confirm', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmModal
        show
        title="Confirmar cancelación"
        message="Esta acción bloquea la ficha."
        confirmLabel="Confirmar"
        requireReason
        reasonLabel="Motivo obligatorio"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    const confirmBtn = screen.getByRole('button', { name: 'Confirmar' }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    const textarea = screen.getByLabelText('Motivo obligatorio');
    fireEvent.change(textarea, { target: { value: 'Fusión de grupo' } });
    expect(confirmBtn.disabled).toBe(false);

    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledWith('Fusión de grupo');
  });

  it('confirms immediately in ConfirmModal without requireReason', () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmModal show title="Desactivar" message="¿Continuar?" confirmLabel="Sí, desactivar" onConfirm={onConfirm} onCancel={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sí, desactivar' }));
    expect(onConfirm).toHaveBeenCalledWith(undefined);
  });
});
