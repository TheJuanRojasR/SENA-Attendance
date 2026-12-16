import React, { useEffect, useMemo, useState } from 'react';
import { Col, Row, Table } from 'react-bootstrap';
import { TextFormat, getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { APP_DATE_FORMAT } from 'app/config/constants';
import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getMine as getMyClassSections } from 'app/entities/class-section/class-section.reducer';
import { getEntities as getGrades } from 'app/entities/grade/grade.reducer';
import { getEntities as getTrimesters } from 'app/entities/trimester/trimester.reducer';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import {
  ActionIconGroup,
  ActionLink,
  EmptyState,
  EntityCard,
  EntityPagination,
  PageHeader,
  StatusBadge,
  StatusBadgeVariant,
} from 'app/shared/components';
import { Authority } from 'app/shared/jhipster/constants';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './alert.reducer';

const stateBadgeVariant: Record<string, StatusBadgeVariant> = {
  NO_LEIDA: 'warning',
  LEIDA: 'info',
  ATENDIDA: 'active',
  RESUELTA_AUTOMATICAMENTE: 'inactive',
};

const stateLabel: Record<string, string> = {
  NO_LEIDA: 'No leída',
  LEIDA: 'Leída',
  ATENDIDA: 'Atendida',
  RESUELTA_AUTOMATICAMENTE: 'Resuelta automáticamente',
};

// UC013, flujo A1: bandeja de alertas de inasistencia, acotada por rol en el backend (el
// instructor ve las CONSECUTIVAS de sus materias y las ACUMULADAS de sus fichas; el Admin ve
// todas). El sistema genera y resuelve las alertas; aquí solo se consultan y atienden.
export const Alert = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'generatedAt'), pageLocation.search),
  );
  const [typeFilter, setTypeFilter] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [trimesterId, setTrimesterId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [Authority.ADMIN]));
  const adminGrades = useAppSelector(state => state.grade.entities);
  const myClassSections = useAppSelector(state => state.classSection.mine);
  const trimesters = useAppSelector(state => state.trimester.entities);

  const alertList = useAppSelector(state => state.alert.entities);
  const loading = useAppSelector(state => state.alert.loading);
  const totalItems = useAppSelector(state => state.alert.totalItems);

  useEffect(() => {
    dispatch(getTrimesters({ size: 100 }));
    if (isAdmin) {
      dispatch(getGrades({ size: 200 }));
    } else {
      dispatch(getMyClassSections());
    }
  }, [isAdmin]);

  const gradeOptions = useMemo(() => {
    if (isAdmin) {
      return adminGrades
        .filter(g => g.id)
        .map(g => ({ id: g.id!, code: g.code ?? g.id! }))
        .sort((a, b) => a.code.localeCompare(b.code));
    }
    const seen = new Map<string, string>();
    myClassSections.forEach(cs => {
      if (cs.grade?.id && !seen.has(cs.grade.id)) {
        seen.set(cs.grade.id, cs.grade.code ?? cs.grade.id);
      }
    });
    return Array.from(seen.entries())
      .map(([id, code]) => ({ id, code }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [isAdmin, adminGrades, myClassSections]);

  const getAllEntities = () => {
    dispatch(
      getEntities({
        page: paginationState.activePage - 1,
        size: paginationState.itemsPerPage,
        sort: `${paginationState.sort},${paginationState.order}`,
        type: typeFilter || undefined,
        state: stateFilter || undefined,
        gradeId: gradeId || undefined,
        trimesterId: trimesterId || undefined,
        from: from ? `${from}T00:00:00Z` : undefined,
        to: to ? `${to}T23:59:59Z` : undefined,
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
  }, [paginationState.activePage, paginationState.order, paginationState.sort, typeFilter, stateFilter, gradeId, trimesterId, from, to]);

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

  const resetFilterPage = () => setPaginationState(prev => ({ ...prev, activePage: 1 }));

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
        section="ALERTAS"
        title="Alertas de inasistencia"
        description="Fallas consecutivas por materia y fallas acumuladas por ficha que superaron el umbral configurado."
        headingId="alert-heading"
        headingDataCy="AlertHeading"
      />

      <EntityCard>
        <Row className="g-3 mb-3">
          <Col md="2">
            <label htmlFor="type-filter" className="form-label filter-toolbar-label">
              Tipo
            </label>
            <select
              id="type-filter"
              className="form-select"
              value={typeFilter}
              onChange={e => {
                setTypeFilter(e.target.value);
                resetFilterPage();
              }}
            >
              <option value="">Todos</option>
              <option value="CONSECUTIVAS">Consecutivas</option>
              <option value="ACUMULADAS">Acumuladas</option>
            </select>
          </Col>
          <Col md="2">
            <label htmlFor="state-filter" className="form-label filter-toolbar-label">
              Estado
            </label>
            <select
              id="state-filter"
              className="form-select"
              value={stateFilter}
              onChange={e => {
                setStateFilter(e.target.value);
                resetFilterPage();
              }}
            >
              <option value="">Todos</option>
              <option value="NO_LEIDA">No leída</option>
              <option value="LEIDA">Leída</option>
              <option value="ATENDIDA">Atendida</option>
              <option value="RESUELTA_AUTOMATICAMENTE">Resuelta automáticamente</option>
            </select>
          </Col>
          <Col md="2">
            <label htmlFor="alert-grade-filter" className="form-label filter-toolbar-label">
              Ficha
            </label>
            <select
              id="alert-grade-filter"
              className="form-select"
              value={gradeId}
              onChange={e => {
                setGradeId(e.target.value);
                resetFilterPage();
              }}
            >
              <option value="">Todas</option>
              {gradeOptions.map(g => (
                <option value={g.id} key={g.id}>
                  {g.code}
                </option>
              ))}
            </select>
          </Col>
          <Col md="2">
            <label htmlFor="alert-trimester-filter" className="form-label filter-toolbar-label">
              Trimestre
            </label>
            <select
              id="alert-trimester-filter"
              className="form-select"
              value={trimesterId}
              onChange={e => {
                setTrimesterId(e.target.value);
                resetFilterPage();
              }}
            >
              <option value="">Todos</option>
              {trimesters.map(t => (
                <option value={t.id} key={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Col>
          <Col md="2">
            <label htmlFor="from-filter" className="form-label filter-toolbar-label">
              Desde
            </label>
            <input
              id="from-filter"
              type="date"
              className="form-control"
              value={from}
              onChange={e => {
                setFrom(e.target.value);
                resetFilterPage();
              }}
            />
          </Col>
          <Col md="2">
            <label htmlFor="to-filter" className="form-label filter-toolbar-label">
              Hasta
            </label>
            <input
              id="to-filter"
              type="date"
              className="form-control"
              value={to}
              onChange={e => {
                setTo(e.target.value);
                resetFilterPage();
              }}
            />
          </Col>
        </Row>

        <div className="table-responsive">
          {alertList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('generatedAt')}>
                    GENERADA <FontAwesomeIcon icon={getSortIconByFieldName('generatedAt')} />
                  </th>
                  <th>APRENDIZ</th>
                  <th>TIPO</th>
                  <th>MATERIA / FICHA</th>
                  <th>CONTEO</th>
                  <th>ESTADO</th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {alertList.map(alerta => (
                  <tr key={`entity-${alerta.id}`} data-cy="entityTable">
                    <td className="tabular-nums">
                      {alerta.generatedAt ? <TextFormat type="date" value={alerta.generatedAt} format={APP_DATE_FORMAT} /> : null}
                    </td>
                    <td className="fw-bold">
                      {alerta.student?.firstName} {alerta.student?.firstLastName}{' '}
                      <span className="text-muted fw-normal tabular-nums">({alerta.student?.documentNumber})</span>
                    </td>
                    <td>{alerta.type === 'CONSECUTIVAS' ? 'Consecutivas' : 'Acumuladas'}</td>
                    <td>{alerta.type === 'CONSECUTIVAS' ? alerta.classSection?.subjectName : `Ficha ${alerta.grade?.code ?? ''}`}</td>
                    <td className="tabular-nums">
                      {alerta.absenceCount} / {alerta.threshold}
                    </td>
                    <td>
                      <StatusBadge
                        variant={stateBadgeVariant[alerta.state ?? ''] ?? 'inactive'}
                        label={stateLabel[alerta.state ?? ''] ?? alerta.state}
                      />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/alert/${alerta.id}`} icon="eye" title="Revisar alerta" data-cy="entityDetailsButton" />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && <EmptyState message="No hay alertas que coincidan con estos filtros." />
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(alertList && alertList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default Alert;
