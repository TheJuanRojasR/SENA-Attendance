import React, { useEffect, useState } from 'react';
import { Button, Table } from 'react-bootstrap';
import { TextFormat, Translate, getPaginationState } from 'react-jhipster';
import { Link, useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { APP_DATE_FORMAT } from 'app/config/constants';
import { useAppDispatch, useAppSelector } from 'app/config/store';
import {
  ActionIconGroup,
  ActionLink,
  EmptyState,
  EntityCard,
  EntityPagination,
  PageHeader,
  StatusBadge,
  type StatusBadgeVariant,
} from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './audit-log.reducer';

const getAttendanceStateVariant = (state?: string): StatusBadgeVariant => {
  if (state === 'FALLA') {
    return 'danger';
  }
  if (state === 'JUSTIFICADA') {
    return 'info';
  }
  return 'active';
};

export const AuditLog = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );

  const auditLogList = useAppSelector(state => state.auditLog.entities);
  const loading = useAppSelector(state => state.auditLog.loading);
  const totalItems = useAppSelector(state => state.auditLog.totalItems);

  const getAllEntities = () => {
    dispatch(
      getEntities({
        page: paginationState.activePage - 1,
        size: paginationState.itemsPerPage,
        sort: `${paginationState.sort},${paginationState.order}`,
      }),
    );
  };

  const sortEntities = () => {
    getAllEntities();
    const endURL = `?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`;
    if (pageLocation.search !== endURL) {
      navigate(`${pageLocation.pathname}${endURL}`);
    }
  };

  useEffect(() => {
    sortEntities();
  }, [paginationState.activePage, paginationState.order, paginationState.sort]);

  useEffect(() => {
    const params = new URLSearchParams(pageLocation.search);
    const page = params.get('page');
    const sort = params.get(SORT);
    if (page && sort) {
      const sortSplit = sort.split(',');
      setPaginationState({
        ...paginationState,
        activePage: +page,
        sort: sortSplit[0],
        order: sortSplit[1],
      });
    }
  }, [pageLocation.search]);

  const sort = p => () => {
    setPaginationState({
      ...paginationState,
      order: paginationState.order === ASC ? DESC : ASC,
      sort: p,
    });
  };

  const handlePagination = currentPage =>
    setPaginationState({
      ...paginationState,
      activePage: currentPage,
    });

  const handleSyncList = () => {
    sortEntities();
  };

  const getSortIconByFieldName = (fieldName: string) => {
    const sortFieldName = paginationState.sort;
    const { order } = paginationState;
    if (sortFieldName !== fieldName) {
      return faSort;
    }
    return order === ASC ? faSortUp : faSortDown;
  };

  return (
    <div>
      <PageHeader
        section="AUDITORÍA"
        headingId="audit-log-heading"
        headingDataCy="AuditLogHeading"
        title={<Translate contentKey="senaAttendanceApp.auditLog.home.title">Audit Logs</Translate>}
        description="Historial de cambios realizados sobre los registros de asistencia institucional."
        actions={
          <Button variant="outline-secondary" className="btn-sena-secondary" onClick={handleSyncList} disabled={loading}>
            <FontAwesomeIcon icon="sync" spin={loading} className="me-2" />
            <Translate contentKey="senaAttendanceApp.auditLog.home.refreshListLabel">Refresh List</Translate>
          </Button>
        }
      />

      <EntityCard>
        {auditLogList?.length > 0 ? (
          <>
            <Table responsive className="custom-table">
              <thead>
                <tr>
                  <th className="hand" onClick={sort('previousState')}>
                    <Translate contentKey="senaAttendanceApp.auditLog.previousState">Previous State</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('previousState')} />
                  </th>
                  <th className="hand" onClick={sort('newState')}>
                    <Translate contentKey="senaAttendanceApp.auditLog.newState">New State</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('newState')} />
                  </th>
                  <th className="hand" onClick={sort('editDate')}>
                    <Translate contentKey="senaAttendanceApp.auditLog.editDate">Edit Date</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('editDate')} />
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.auditLog.modifiedBy">Modified By</Translate>
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.auditLog.attendance">Attendance</Translate>
                  </th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {auditLogList.map(auditLog => (
                  <tr key={`entity-${auditLog.id}`} data-cy="entityTable">
                    <td>
                      {auditLog.previousState ? (
                        <StatusBadge
                          variant={getAttendanceStateVariant(auditLog.previousState)}
                          label={<Translate contentKey={`senaAttendanceApp.StateAttendance.${auditLog.previousState}`} />}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {auditLog.newState ? (
                        <StatusBadge
                          variant={getAttendanceStateVariant(auditLog.newState)}
                          label={<Translate contentKey={`senaAttendanceApp.StateAttendance.${auditLog.newState}`} />}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="tabular-nums">
                      {auditLog.editDate ? <TextFormat type="date" value={auditLog.editDate} format={APP_DATE_FORMAT} /> : '—'}
                    </td>
                    <td className="tabular-nums">
                      {auditLog.modifiedBy ? (
                        <Link to={`/user-profile/${auditLog.modifiedBy.id}`}>{auditLog.modifiedBy.documentNumber}</Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="tabular-nums">
                      {auditLog.attendance ? <Link to={`/attendance/${auditLog.attendance.id}`}>{auditLog.attendance.date}</Link> : '—'}
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/audit-log/${auditLog.id}`} icon="eye" title="Ver detalle" data-cy="entityDetailsButton" />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <EntityPagination
              activePage={paginationState.activePage}
              totalItems={totalItems}
              itemsPerPage={paginationState.itemsPerPage}
              onSelect={handlePagination}
              visible={auditLogList.length > 0}
            />
          </>
        ) : !loading ? (
          <EmptyState
            icon="clipboard-list"
            message="No hay registros de auditoría"
            description="Aún no se han registrado modificaciones de asistencia."
          />
        ) : null}
      </EntityCard>
    </div>
  );
};

export default AuditLog;
