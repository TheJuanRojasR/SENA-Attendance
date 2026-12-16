import React, { useEffect, useState } from 'react';
import { Button, Modal, Table } from 'react-bootstrap';
import { translate } from 'react-jhipster';
import { toast } from 'react-toastify';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getActiveEntities as getActiveDocumentTypes } from 'app/entities/document-type/document-type.reducer';
import { EmptyState, StatusBadge } from 'app/shared/components';
import { IApprentice } from 'app/shared/model/apprentice.model';

import { enrollApprentice, getEntities, unlinkApprentice } from '../apprentice/apprentice.reducer';

interface GradeApprenticesTabProps {
  gradeId: string;
  canManage: boolean;
}

const UNLINK_REASONS = ['RETIRO_VOLUNTARIO', 'APLAZADO', 'CANCELADO'] as const;

export const GradeApprenticesTab = ({ gradeId, canManage }: GradeApprenticesTabProps) => {
  const dispatch = useAppDispatch();

  const [documentTypeId, setDocumentTypeId] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [unlinkTarget, setUnlinkTarget] = useState<IApprentice | null>(null);
  const [unlinkReason, setUnlinkReason] = useState<(typeof UNLINK_REASONS)[number]>('RETIRO_VOLUNTARIO');

  const apprentices = useAppSelector(state => state.apprentice.entities);
  const documentTypes = useAppSelector(state => state.documentType.entities);
  const loadingList = useAppSelector(state => state.apprentice.loading);
  const updating = useAppSelector(state => state.apprentice.updating);

  const loadApprentices = () => dispatch(getEntities({ page: 0, size: 1000, sort: 'id,asc', gradeId }));

  useEffect(() => {
    loadApprentices();
    dispatch(getActiveDocumentTypes());
  }, [gradeId]);

  const gradeApprentices = (apprentices ?? []).filter(apprentice => apprentice.grade?.id === gradeId);

  const handleEnroll = async event => {
    event.preventDefault();
    const resultAction = await dispatch(enrollApprentice({ documentTypeId, documentNumber, gradeId }));
    if (enrollApprentice.fulfilled.match(resultAction)) {
      toast.success('Aprendiz vinculado a la ficha.');
      setDocumentNumber('');
      loadApprentices();
    }
  };

  const confirmUnlink = async () => {
    if (!unlinkTarget) {
      return;
    }
    const resultAction = await dispatch(unlinkApprentice({ id: unlinkTarget.id!, reason: unlinkReason }));
    if (unlinkApprentice.fulfilled.match(resultAction)) {
      const historyKept = resultAction.payload.status === 200;
      toast.success(
        historyKept
          ? translate('senaAttendanceApp.apprentice.unlink.successKept')
          : translate('senaAttendanceApp.apprentice.unlink.success'),
      );
      setUnlinkTarget(null);
      setUnlinkReason('RETIRO_VOLUNTARIO');
      loadApprentices();
    }
  };

  return (
    <div>
      {canManage ? (
        <form
          className="d-flex flex-column flex-md-row justify-content-end align-items-stretch align-items-md-center gap-2 mb-3"
          onSubmit={handleEnroll}
        >
          <select
            className="form-select filter-toolbar-select"
            aria-label="Tipo de documento del aprendiz"
            value={documentTypeId}
            onChange={e => setDocumentTypeId(e.target.value)}
            required
          >
            <option value="">Tipo de documento...</option>
            {documentTypes?.map(dt => (
              <option value={dt.id} key={dt.id}>
                {dt.initials} — {dt.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            className="form-control filter-toolbar-select"
            aria-label="Número de documento del aprendiz"
            placeholder="Número de documento..."
            value={documentNumber}
            onChange={e => setDocumentNumber(e.target.value)}
            required
          />
          <Button variant="primary" className="btn-sena-primary" type="submit" disabled={updating || !documentTypeId || !documentNumber}>
            <FontAwesomeIcon icon="plus" />
            Vincular Aprendiz
          </Button>
        </form>
      ) : (
        <div className="alert alert-warning">
          Esta ficha no admite vincular ni desvincular aprendices en su estado actual; solo puede consultar los ya matriculados.
        </div>
      )}

      <div className="table-responsive">
        {gradeApprentices.length > 0 ? (
          <Table className="custom-table" hover responsive>
            <thead>
              <tr>
                <th>APRENDIZ</th>
                <th>DOCUMENTO</th>
                <th>ESTADO</th>
                <th className="text-end">ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {gradeApprentices.map(apprentice => (
                <tr key={`apprentice-${apprentice.id}`} data-cy="entityTable">
                  <td className="fw-bold">
                    {apprentice.student ? `${apprentice.student.firstName} ${apprentice.student.firstLastName}` : 'Sin datos'}
                  </td>
                  <td className="tabular-nums">{apprentice.student?.documentNumber ?? '—'}</td>
                  <td>
                    <StatusBadge
                      variant={apprentice.stateAcademic === 'MATRICULADO' ? 'active' : 'inactive'}
                      label={translate(`senaAttendanceApp.StateAcademic.${apprentice.stateAcademic}`)}
                    />
                  </td>
                  <td className="text-end">
                    <Button variant="outline-danger" size="sm" disabled={!canManage} onClick={() => setUnlinkTarget(apprentice)}>
                      <FontAwesomeIcon icon="sign-out-alt" className="me-1" />
                      Desvincular
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          !loadingList && <EmptyState message="Esta ficha aún no tiene aprendices vinculados." />
        )}
      </div>

      <Modal show={Boolean(unlinkTarget)} onHide={() => setUnlinkTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fs-5 fw-bold">Desvincular aprendiz</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            ¿Seguro que quieres desvincular a{' '}
            {unlinkTarget?.student ? `${unlinkTarget.student.firstName} ${unlinkTarget.student.firstLastName}` : 'este aprendiz'} de esta
            ficha?
          </p>
          <label htmlFor="grade-apprentice-unlink-reason" className="form-label fw-semibold">
            Motivo de desvinculación
          </label>
          <select
            id="grade-apprentice-unlink-reason"
            className="form-select"
            value={unlinkReason}
            onChange={e => setUnlinkReason(e.target.value as (typeof UNLINK_REASONS)[number])}
          >
            {UNLINK_REASONS.map(value => (
              <option value={value} key={value}>
                {translate(`senaAttendanceApp.StateAcademic.${value}`)}
              </option>
            ))}
          </select>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setUnlinkTarget(null)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={confirmUnlink} disabled={updating}>
            <FontAwesomeIcon icon="sign-out-alt" className="me-1" />
            Desvincular
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default GradeApprenticesTab;
