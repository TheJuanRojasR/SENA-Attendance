import React, { useEffect, useMemo, useState } from 'react';
import { Col, Row, Table } from 'react-bootstrap';
import { TextFormat, getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { APP_LOCAL_DATE_FORMAT } from 'app/config/constants';
import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getEntities as getClassSections, getMine as getMyClassSections } from 'app/entities/class-section/class-section.reducer';
import { getEntities as getGrades } from 'app/entities/grade/grade.reducer';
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

import { getPending } from './justification-details.reducer';

const getDecisionBadgeVariant = (state?: string | null): StatusBadgeVariant => {
  switch (state) {
    case 'ACEPTADA':
      return 'active';
    case 'RECHAZADA':
      return 'danger';
    case 'PENDIENTE':
      return 'pending';
    default:
      return 'inactive';
  }
};

// UC010, flujo básico: bandeja de partes pendientes de las materias del instructor (o de todas,
// si es Admin). Sin filtro de estado se listan solo las PENDIENTE; con otro estado (A1) se
// consulta el histórico de decisiones.
export const JustificationDetails = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id', 'desc'), pageLocation.search),
  );
  const [stateFilter, setStateFilter] = useState('');
  const [gradeId, setGradeId] = useState('');
  const [classSectionId, setClassSectionId] = useState('');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');

  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [Authority.ADMIN]));
  const classSections = useAppSelector(state => (isAdmin ? state.classSection.entities : state.classSection.mine));
  const adminGrades = useAppSelector(state => state.grade.entities);

  const justificationDetailsList = useAppSelector(state => state.justificationDetails.entities);
  const loading = useAppSelector(state => state.justificationDetails.loading);
  const totalItems = useAppSelector(state => state.justificationDetails.totalItems);

  useEffect(() => {
    if (isAdmin) {
      dispatch(getClassSections({ size: 200 }));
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
    classSections.forEach(cs => {
      if (cs.grade?.id && !seen.has(cs.grade.id)) {
        seen.set(cs.grade.id, cs.grade.code ?? cs.grade.id);
      }
    });
    return Array.from(seen.entries())
      .map(([id, code]) => ({ id, code }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [isAdmin, adminGrades, classSections]);

  const getAllEntities = () => {
    dispatch(
      getPending({
        page: paginationState.activePage - 1,
        size: paginationState.itemsPerPage,
        sort: `${paginationState.sort},${paginationState.order}`,
        stateJustification: stateFilter || undefined,
        gradeId: gradeId || undefined,
        classSectionId: classSectionId || undefined,
        createdFrom: createdFrom || undefined,
        createdTo: createdTo || undefined,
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
  }, [
    paginationState.activePage,
    paginationState.order,
    paginationState.sort,
    stateFilter,
    gradeId,
    classSectionId,
    createdFrom,
    createdTo,
  ]);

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
        section="JUSTIFICACIONES"
        title="Revisión de justificaciones"
        description="Revisa y decide las partes de las justificaciones de las materias que dictas."
        headingId="justification-details-heading"
        headingDataCy="JustificationDetailsHeading"
      />

      <EntityCard>
        <Row className="g-3 mb-3">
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
              <option value="">Pendientes</option>
              <option value="ACEPTADA">Aprobadas</option>
              <option value="RECHAZADA">Rechazadas</option>
              <option value="CANCELADA">Canceladas</option>
            </select>
          </Col>
          <Col md="2">
            <label htmlFor="grade-filter" className="form-label filter-toolbar-label">
              Ficha
            </label>
            <select
              id="grade-filter"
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
          <Col md="3">
            <label htmlFor="class-section-filter" className="form-label filter-toolbar-label">
              Materia
            </label>
            <select
              id="class-section-filter"
              className="form-select"
              value={classSectionId}
              onChange={e => {
                setClassSectionId(e.target.value);
                resetFilterPage();
              }}
            >
              <option value="">Todas</option>
              {classSections.map(cs => (
                <option value={cs.id} key={cs.id}>
                  {cs.subjectName}
                </option>
              ))}
            </select>
          </Col>
          <Col md="2">
            <label htmlFor="created-from" className="form-label filter-toolbar-label">
              Desde
            </label>
            <input
              id="created-from"
              type="date"
              className="form-control"
              value={createdFrom}
              onChange={e => {
                setCreatedFrom(e.target.value);
                resetFilterPage();
              }}
            />
          </Col>
          <Col md="3">
            <label htmlFor="created-to" className="form-label filter-toolbar-label">
              Hasta
            </label>
            <input
              id="created-to"
              type="date"
              className="form-control"
              value={createdTo}
              onChange={e => {
                setCreatedTo(e.target.value);
                resetFilterPage();
              }}
            />
          </Col>
        </Row>

        <div className="table-responsive">
          {justificationDetailsList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('id')}>
                    SOLICITUD <FontAwesomeIcon icon={getSortIconByFieldName('id')} />
                  </th>
                  <th>APRENDIZ</th>
                  <th>FICHA / MATERIA</th>
                  <th>PERÍODO</th>
                  <th>TIPO</th>
                  <th>PLAZO</th>
                  <th>ESTADO</th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {justificationDetailsList.map(detail => (
                  <tr key={`entity-${detail.id}`} data-cy="entityTable">
                    <td className="tabular-nums">
                      {detail.requestDate ? <TextFormat type="date" value={detail.requestDate} format={APP_LOCAL_DATE_FORMAT} /> : null}
                    </td>
                    <td className="tabular-nums fw-bold">{detail.justification?.student?.documentNumber}</td>
                    <td>
                      <div className="fw-bold">{detail.classSection?.subjectName}</div>
                      {detail.classSection?.grade?.code ? (
                        <span className="badge-initials tabular-nums">Ficha {detail.classSection.grade.code}</span>
                      ) : null}
                    </td>
                    <td className="tabular-nums">
                      {detail.justification?.startDate ? (
                        <TextFormat type="date" value={detail.justification.startDate} format={APP_LOCAL_DATE_FORMAT} />
                      ) : null}
                      {' – '}
                      {detail.justification?.endDate ? (
                        <TextFormat type="date" value={detail.justification.endDate} format={APP_LOCAL_DATE_FORMAT} />
                      ) : null}
                    </td>
                    <td>{detail.justification?.justificationType?.name}</td>
                    <td>
                      <div className="d-flex flex-wrap gap-1">
                        {detail.justification?.onTime === undefined ? null : (
                          <StatusBadge
                            variant={detail.justification.onTime ? 'active' : 'danger'}
                            label={detail.justification.onTime ? 'En tiempo' : 'Fuera de tiempo'}
                          />
                        )}
                        {detail.responseOverdue ? <StatusBadge variant="danger" label="Plazo vencido" /> : null}
                      </div>
                    </td>
                    <td>
                      <StatusBadge variant={getDecisionBadgeVariant(detail.stateJustification)} label={detail.stateJustification} />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink
                          to={`/justification-details/${detail.id}`}
                          icon="eye"
                          title="Revisar parte"
                          data-cy="entityDetailsButton"
                        />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && <EmptyState message="No hay partes de justificación que coincidan con los filtros." />
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(justificationDetailsList && justificationDetailsList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default JustificationDetails;
