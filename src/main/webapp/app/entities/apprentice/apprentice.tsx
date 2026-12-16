import React, { useEffect, useState } from 'react';
import { Button, Col, Row, Table } from 'react-bootstrap';
import { Translate, getPaginationState } from 'react-jhipster';
import { Link, useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { getEntities as getGrades } from 'app/entities/grade/grade.reducer';
import { hasAnyAuthority } from 'app/shared/auth/private-route';
import { ActionIconGroup, ActionLink, EmptyState, EntityCard, EntityPagination, PageHeader, StatusBadge } from 'app/shared/components';
import { Authority } from 'app/shared/jhipster/constants';
import { StateAcademic } from 'app/shared/model/enumerations/state-academic.model';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './apprentice.reducer';

export const Apprentice = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [documentNumber, setDocumentNumber] = useState('');
  const [name, setName] = useState('');
  const [stateAcademic, setStateAcademic] = useState('');
  const [gradeId, setGradeId] = useState('');

  const isAdmin = useAppSelector(state => hasAnyAuthority(state.authentication.account.authorities, [Authority.ADMIN]));
  const apprenticeList = useAppSelector(state => state.apprentice.entities);
  const grades = useAppSelector(state => state.grade.entities);
  const loading = useAppSelector(state => state.apprentice.loading);
  const totalItems = useAppSelector(state => state.apprentice.totalItems);

  const getAllEntities = () => {
    dispatch(
      getEntities({
        page: paginationState.activePage - 1,
        size: paginationState.itemsPerPage,
        sort: `${paginationState.sort},${paginationState.order}`,
        documentNumber: documentNumber || undefined,
        name: name || undefined,
        stateAcademic: stateAcademic || undefined,
        gradeId: gradeId || undefined,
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
    dispatch(getGrades({}));
  }, []);

  useEffect(() => {
    sortEntities();
  }, [paginationState.activePage, paginationState.order, paginationState.sort, documentNumber, name, stateAcademic, gradeId]);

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

  const resetFilterPage = () => setPaginationState({ ...paginationState, activePage: 1 });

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
        section="APRENDICES"
        title={<Translate contentKey="senaAttendanceApp.apprentice.home.title">Aprendices</Translate>}
        description="Consulte los aprendices matriculados por ficha, su estado académico y gestione nuevas vinculaciones o desvinculaciones."
        headingId="apprentice-heading"
        headingDataCy="ApprenticeHeading"
        createTo={isAdmin ? '/apprentice/new' : undefined}
        createLabel={
          isAdmin ? <Translate contentKey="senaAttendanceApp.apprentice.home.createLabel">Vincular aprendiz</Translate> : undefined
        }
        createDataCy="entityCreateButton"
        actions={
          <Button type="button" className="btn-sena-outline" onClick={handleSyncList} disabled={loading}>
            <FontAwesomeIcon icon="sync" spin={loading} />
            <Translate contentKey="senaAttendanceApp.apprentice.home.refreshListLabel">Actualizar</Translate>
          </Button>
        }
      />

      <EntityCard>
        <Row className="g-3 mb-3">
          <Col md="3">
            <input
              type="search"
              className="form-control"
              name="documentNumber"
              aria-label="Buscar por número de documento"
              placeholder="Buscar por documento..."
              value={documentNumber}
              onChange={e => {
                setDocumentNumber(e.target.value);
                resetFilterPage();
              }}
            />
          </Col>
          <Col md="3">
            <input
              type="search"
              className="form-control"
              name="name"
              aria-label="Buscar por nombre"
              placeholder="Buscar por nombre..."
              value={name}
              onChange={e => {
                setName(e.target.value);
                resetFilterPage();
              }}
            />
          </Col>
          <Col md="3">
            <select
              className="form-select"
              name="stateAcademic"
              aria-label="Filtrar por estado académico"
              value={stateAcademic}
              onChange={e => {
                setStateAcademic(e.target.value);
                resetFilterPage();
              }}
            >
              <option value="">Todos los estados</option>
              {Object.keys(StateAcademic).map(value => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
          </Col>
          <Col md="3">
            <select
              className="form-select"
              name="gradeId"
              aria-label="Filtrar por ficha"
              value={gradeId}
              onChange={e => {
                setGradeId(e.target.value);
                resetFilterPage();
              }}
            >
              <option value="">Todas las fichas</option>
              {grades.map(grade => (
                <option value={grade.id} key={grade.id}>
                  {grade.code}
                </option>
              ))}
            </select>
          </Col>
        </Row>

        <div className="table-responsive">
          {apprenticeList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th>
                    <Translate contentKey="senaAttendanceApp.apprentice.student">Aprendiz</Translate>
                  </th>
                  <th>DOCUMENTO</th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.apprentice.grade">Ficha</Translate>
                  </th>
                  <th className="hand" onClick={sort('stateAcademic')}>
                    <Translate contentKey="senaAttendanceApp.apprentice.stateAcademic">Estado Académico</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('stateAcademic')} />
                  </th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {apprenticeList.map(apprentice => (
                  <tr key={`entity-${apprentice.id}`} data-cy="entityTable">
                    <td className="fw-bold">
                      {apprentice.student ? (
                        <Link to={`/user-profile/${apprentice.student.id}`}>
                          {apprentice.student.firstName} {apprentice.student.firstLastName}
                        </Link>
                      ) : (
                        'Sin datos'
                      )}
                    </td>
                    <td className="tabular-nums">{apprentice.student?.documentNumber ?? '—'}</td>
                    <td>
                      {apprentice.grade ? (
                        <Link to={`/grade/${apprentice.grade.id}`}>
                          <span className="badge-initials tabular-nums">{apprentice.grade.code}</span>
                        </Link>
                      ) : null}
                    </td>
                    <td>
                      <StatusBadge
                        variant={apprentice.stateAcademic === 'MATRICULADO' ? 'active' : 'inactive'}
                        label={<Translate contentKey={`senaAttendanceApp.StateAcademic.${apprentice.stateAcademic}`} />}
                      />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/apprentice/${apprentice.id}`} icon="eye" title="Ver detalle" data-cy="entityDetailsButton" />
                        {isAdmin ? (
                          <ActionLink
                            to={`/apprentice/${apprentice.id}/unlink`}
                            icon="sign-out-alt"
                            variant="delete"
                            title="Desvincular aprendiz"
                            data-cy="entityUnlinkButton"
                          />
                        ) : null}
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && (
              <EmptyState message={<Translate contentKey="senaAttendanceApp.apprentice.home.notFound">No Apprentices found</Translate>} />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(apprenticeList && apprenticeList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default Apprentice;
