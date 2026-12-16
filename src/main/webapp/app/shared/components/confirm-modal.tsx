import React, { useState } from 'react';
import { Button, Form, Modal } from 'react-bootstrap';

export interface IConfirmModalProps {
  show: boolean;
  title: React.ReactNode;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: 'danger' | 'primary';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  onConfirm: (reason?: string) => void;
  onCancel: () => void;
}

export const ConfirmModal = ({
  show,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  confirmVariant = 'primary',
  requireReason = false,
  reasonLabel = 'Motivo',
  reasonPlaceholder = 'Escriba el motivo...',
  onConfirm,
  onCancel,
}: IConfirmModalProps) => {
  const [reason, setReason] = useState('');

  const trimmedReason = reason.trim();
  const isConfirmDisabled = requireReason && trimmedReason.length === 0;

  const handleClose = () => {
    setReason('');
    onCancel();
  };

  const handleConfirm = () => {
    const value = trimmedReason || undefined;
    setReason('');
    onConfirm(value);
  };

  return (
    <Modal show={show} onHide={handleClose} onExited={() => setReason('')} centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-5 fw-bold">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="mb-0">{message}</div>
        {requireReason && (
          <Form.Group className="mt-3" controlId="confirmModalReason">
            <Form.Label className="fw-semibold">{reasonLabel}</Form.Label>
            <Form.Control as="textarea" rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder={reasonPlaceholder} />
          </Form.Group>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button type="button" variant="outline-secondary" onClick={handleClose}>
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={confirmVariant}
          className={confirmVariant === 'primary' ? 'btn-sena-primary' : undefined}
          disabled={isConfirmDisabled}
          onClick={handleConfirm}
        >
          {confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ConfirmModal;
