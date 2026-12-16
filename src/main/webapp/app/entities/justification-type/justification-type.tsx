import React, { useEffect, useState } from 'react';
import { Table } from 'react-bootstrap';
import { Translate, getSortState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import { ActionIconGroup, ActionLink, EmptyState, EntityCard, FilterToolbar, PageHeader, StatusBadge } from 'app/shared/components';
import { overrideSortStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC } from 'app/shared/util/pagination.constants';

import { getActiveEntities, getEntities } from './justification-type.reducer';

export const JustificationType = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [sortState, setSortState] = useState(overrideSortStateWithQueryParams(getSortState(pageLocation, 'id'), pageLocation.search));
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

  const justificationTypeList = useAppSelector(state => state.justificationType.entities);
  const loading = useAppSelector(state => state.justificationType.loading);

  const filteredJustificationTypeList = justificationTypeList
    ?.filter(justificationType => justificationType.name?.toLowerCase().includes(search.trim().toLowerCase()))
    .filter(justificationType => (stateFilter === 'INACTIVE' ? justificationType.status === 'INACTIVO' : true));

  const getAllEntities = () => {
    if (stateFilter === 'ACTIVE') {
      dispatch(getActiveEntities());
    } else {
      dispatch(getEntities({ sort: `${sortState.sort},${sortState.order}` }));
    }
  };

  const sortEntities = () => {
    getAllEntities();
    const endURL = `?sort=${sortState.sort},${sortState.order}`;
    if (pageLocation.search !== endURL) {
      navigate(`${pageLocation.pathname}${endURL}`);
    }
  };

  useEffect(() => {
    sortEntities();
  }, [sortState.order, sortState.sort, stateFilter]);

  const sort = p => () => {
    setSortState({
      ...sortState,
      order: sortState.order === ASC ? DESC : ASC,
      sort: p,
    });
  };

  const getSortIconByFieldName = (fieldName: string) => {
    const sortFieldName = sortState.sort;
    const { order } = sortState;
    if (sortFieldName !== fieldName) {
      return faSort;
    }
    return order === ASC ? faSortUp : faSortDown;
  };

  return (
    <div>
      <PageHeader
        section="TIPOS DE JUSTIFICACIÓN"
        title="Gestión de Tipos de Justificación"
        description="Administre las categorías y motivos válidos para la justificación de inasistencias en los procesos de formación."
        headingId="justification-type-heading"
        headingDataCy="JustificationTypeHeading"
        createTo="/justification-type/new"
        createLabel="Crear Nuevo Tipo"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por nombre..."
          searchAriaLabel="Buscar tipos de justificación"
        >
          <span className="filter-toolbar-label">Estado:</span>
          <select
            className="form-select filter-toolbar-select"
            aria-label="Filtrar tipos de justificación por estado"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
          >
            <option value="ALL">Todos</option>
            <option value="ACTIVE">Activos</option>
            <option value="INACTIVE">Inactivos</option>
          </select>
        </FilterToolbar>

        <div className="table-responsive">
          {filteredJustificationTypeList?.length > 0 ? (
            <Table className="custom-table" hover responsive>
              <thead>
                <tr>
                  <th className="hand" onClick={sort('name')}>
                    NOMBRE <FontAwesomeIcon icon={getSortIconByFieldName('name')} />
                  </th>
                  <th className="hand" onClick={sort('limitPerTrimester')}>
                    LÍMITE TRIMESTRAL <FontAwesomeIcon icon={getSortIconByFieldName('limitPerTrimester')} />
                  </th>
                  <th className="hand" onClick={sort('status')}>
                    ESTADO <FontAwesomeIcon icon={getSortIconByFieldName('status')} />
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filteredJustificationTypeList.map(justificationType => (
                  <tr key={`entity-${justificationType.id}`} data-cy="entityTable">
                    <td className="fw-bold">{justificationType.name}</td>
                    <td className="tabular-nums">{justificationType.limitPerTrimester}</td>
                    <td>
                      <StatusBadge
                        variant={justificationType.status === 'ACTIVO' ? 'active' : 'inactive'}
                        label={justificationType.status === 'ACTIVO' ? 'Activo' : 'Inactivo'}
                      />
                    </td>
                    <td className="text-end">
                      <ActionIconGroup>
                        <ActionLink to={`/justification-type/${justificationType.id}/edit`} icon="pencil-alt" title="Editar" />
                        <ActionLink
                          to={`/justification-type/${justificationType.id}/delete`}
                          icon="trash"
                          variant="delete"
                          title="Eliminar"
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
                message={<Translate contentKey="senaAttendanceApp.justificationType.home.notFound">No Justification Types found</Translate>}
              />
            )
          )}
        </div>
      </EntityCard>
    </div>
  );
};

export default JustificationType;
