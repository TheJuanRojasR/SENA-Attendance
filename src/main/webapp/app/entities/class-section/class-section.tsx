import React, { useEffect, useState } from 'react';
import { Button, Table } from 'react-bootstrap';
import { Translate, getPaginationState } from 'react-jhipster';
import { Link, useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { ActionIconGroup, ActionLink, EmptyState, EntityCard, EntityPagination, PageHeader, StatusBadge } from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getEntities } from './class-section.reducer';

export const ClassSection = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );

  const classSectionList = useAppSelector(state => state.classSection.entities);
  const loading = useAppSelector(state => state.classSection.loading);
  const totalItems = useAppSelector(state => state.classSection.totalItems);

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
        section="MATERIAS"
        title={<Translate contentKey="senaAttendanceApp.classSection.home.title">Materias y Competencias</Translate>}
        description="Administre las materias asociadas a cada ficha e instructor responsable."
        headingId="class-section-heading"
        headingDataCy="ClassSectionHeading"
        createTo="/class-section/new"
        createLabel={<Translate contentKey="senaAttendanceApp.classSection.home.createLabel">Crear nueva Materia</Translate>}
        createDataCy="entityCreateButton"
        actions={
          <Button type="button" className="btn-sena-outline" onClick={handleSyncList} disabled={loading}>
            <FontAwesomeIcon icon="sync" spin={loading} />
            <Translate contentKey="senaAttendanceApp.classSection.home.refreshListLabel">Actualizar</Translate>
          </Button>
        }
      />

      <EntityCard>
        <div className="table-responsive">
          {classSectionList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('subjectName')}>
                    <Translate contentKey="senaAttendanceApp.classSection.subjectName">Materia</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('subjectName')} />
                  </th>
                  <th className="hand" onClick={sort('isActive')}>
                    <Translate contentKey="senaAttendanceApp.classSection.isActive">Estado</Translate>{' '}
                    <FontAwesomeIcon icon={getSortIconByFieldName('isActive')} />
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.classSection.instructor">Instructor</Translate>
                  </th>
                  <th>
                    <Translate contentKey="senaAttendanceApp.classSection.grade">Ficha</Translate>
                  </th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {classSectionList.map(classSection => (
                  <tr key={`entity-${classSection.id}`} data-cy="entityTable">
                    <td className="fw-bold">{classSection.subjectName}</td>
                    <td>
                      <StatusBadge
                        variant={classSection.isActive ? 'active' : 'inactive'}
                        label={classSection.isActive ? 'Activa' : 'Inactiva'}
                      />
                    </td>
                    <td>
                      {classSection.instructor ? (
                        <Link to={`/user-profile/${classSection.instructor.id}`}>
                          {classSection.instructor.firstName
                            ? `${classSection.instructor.firstName} ${classSection.instructor.firstLastName ?? ''}`.trim()
                            : classSection.instructor.documentNumber}
                        </Link>
                      ) : null}
                    </td>
                    <td>
                      {classSection.grade ? (
                        <Link to={`/grade/${classSection.grade.id}`}>
                          <span className="badge-initials tabular-nums">{classSection.grade.code}</span>
                        </Link>
                      ) : null}
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/class-section/${classSection.id}`} icon="eye" title="Ver" data-cy="entityDetailsButton" />
                        <ActionLink
                          to={`/class-section/${classSection.id}/edit?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                          icon="pencil-alt"
                          title="Editar"
                          data-cy="entityEditButton"
                        />
                        <ActionLink
                          to={`/class-section/${classSection.id}/delete?page=${paginationState.activePage}&sort=${paginationState.sort},${paginationState.order}`}
                          icon="trash"
                          variant="delete"
                          title="Eliminar"
                          data-cy="entityDeleteButton"
                        />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && (
              <EmptyState
                message={<Translate contentKey="senaAttendanceApp.classSection.home.notFound">No Class Sections found</Translate>}
              />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={Boolean(classSectionList && classSectionList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default ClassSection;
