import React, { useEffect, useState } from 'react';
import { Table } from 'react-bootstrap';
import { getPaginationState } from 'react-jhipster';
import { useLocation, useNavigate } from 'react-router';

import { faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { useAppDispatch, useAppSelector } from 'app/config/store';
import {
  ActionButton,
  ActionIconGroup,
  ActionLink,
  EmptyState,
  EntityCard,
  EntityPagination,
  FilterToolbar,
  PageHeader,
  StatusBadge,
} from 'app/shared/components';
import { overridePaginationStateWithQueryParams } from 'app/shared/util/entity-utils';
import { ASC, DESC, ITEMS_PER_PAGE, SORT } from 'app/shared/util/pagination.constants';

import { getActiveEntities, getEntities, partialUpdateEntity } from './document-type.reducer';

export const DocumentType = () => {
  const dispatch = useAppDispatch();

  const pageLocation = useLocation();
  const navigate = useNavigate();

  const [paginationState, setPaginationState] = useState(
    overridePaginationStateWithQueryParams(getPaginationState(pageLocation, ITEMS_PER_PAGE, 'id'), pageLocation.search),
  );
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL'); // 'ALL' | 'ACTIVE' | 'INACTIVE'

  const documentTypeList = useAppSelector(state => state.documentType.entities);
  const loading = useAppSelector(state => state.documentType.loading);
  const totalItems = useAppSelector(state => state.documentType.totalItems);

  // GET /api/document-types no admite búsqueda por servidor: el filtro se aplica sobre la
  // página actual, ya cargada y paginada de verdad (page/size/sort van al backend).
  const normalizedSearch = search.trim().toLowerCase();
  const filteredDocumentTypeList = documentTypeList
    ?.filter(
      documentType =>
        !normalizedSearch ||
        documentType.name?.toLowerCase().includes(normalizedSearch) ||
        documentType.initials?.toLowerCase().includes(normalizedSearch),
    )
    .filter(documentType => (stateFilter === 'INACTIVE' ? !documentType.isActive : true));

  const getAllEntities = () => {
    if (stateFilter === 'ACTIVE') {
      dispatch(getActiveEntities());
    } else {
      dispatch(
        getEntities({
          page: paginationState.activePage - 1,
          size: paginationState.itemsPerPage,
          sort: `${paginationState.sort},${paginationState.order}`,
        }),
      );
    }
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
  }, [paginationState.activePage, paginationState.order, paginationState.sort, stateFilter]);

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
        section="TIPOS DE DOCUMENTO"
        title="Gestión de Tipos de Documento"
        description="Administre los tipos de documento válidos para la identificación y registro institucional de usuarios, instructores y aprendices en la plataforma SENA."
        headingId="document-type-heading"
        headingDataCy="DocumentTypeHeading"
        createTo="/document-type/new"
        createLabel="Crear Nuevo Tipo de Documento"
      />

      <EntityCard>
        <FilterToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Buscar por nombre o iniciales de documento..."
          searchAriaLabel="Buscar tipos de documento"
        >
          <span className="filter-toolbar-label">Estado:</span>
          <select
            className="form-select filter-toolbar-select"
            aria-label="Filtrar tipos de documento por estado"
            value={stateFilter}
            onChange={e => setStateFilter(e.target.value)}
          >
            <option value="ALL">Todos los estados</option>
            <option value="ACTIVE">Activos</option>
            <option value="INACTIVE">Inactivos</option>
          </select>
        </FilterToolbar>

        <div className="table-responsive">
          {filteredDocumentTypeList && filteredDocumentTypeList.length > 0 ? (
            <Table className="custom-table" hover>
              <thead>
                <tr>
                  <th onClick={sort('name')} className="hand">
                    NOMBRE DEL DOCUMENTO <FontAwesomeIcon icon={getSortIconByFieldName('name')} className="ms-1" />
                  </th>
                  <th onClick={sort('initials')} className="hand text-center">
                    INICIALES <FontAwesomeIcon icon={getSortIconByFieldName('initials')} className="ms-1" />
                  </th>
                  <th onClick={sort('isActive')} className="hand text-center">
                    ESTADO <FontAwesomeIcon icon={getSortIconByFieldName('isActive')} className="ms-1" />
                  </th>
                  <th className="text-end">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocumentTypeList.map(documentType => (
                  <tr key={`entity-${documentType.id}`} data-cy="entityTable">
                    <td className="fw-bold">{documentType.name}</td>
                    <td className="text-center">
                      <span className="badge-initials">{documentType.initials}</span>
                    </td>
                    <td className="text-center">
                      <StatusBadge
                        variant={documentType.isActive ? 'active' : 'inactive'}
                        label={documentType.isActive ? 'Activo' : 'Inactivo'}
                      />
                    </td>
                    <td>
                      <ActionIconGroup>
                        <ActionLink to={`/document-type/${documentType.id}/edit`} icon="pencil-alt" title="Editar" />
                        <ActionButton
                          icon="power-off"
                          variant="power"
                          title={documentType.isActive ? 'Desactivar' : 'Activar'}
                          onClick={() => dispatch(partialUpdateEntity({ id: documentType.id, isActive: !documentType.isActive }))}
                        />
                        <ActionLink to={`/document-type/${documentType.id}/delete`} icon="trash" variant="delete" title="Eliminar" />
                      </ActionIconGroup>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            !loading && (
              <EmptyState
                message="No se encontraron Tipos de Documento"
                description="Ajusta el criterio de búsqueda o crea un nuevo tipo de documento."
              />
            )
          )}
        </div>

        <EntityPagination
          activePage={paginationState.activePage}
          totalItems={totalItems}
          itemsPerPage={paginationState.itemsPerPage}
          onSelect={handlePagination}
          visible={stateFilter !== 'ACTIVE' && Boolean(filteredDocumentTypeList && filteredDocumentTypeList.length > 0)}
        />
      </EntityCard>
    </div>
  );
};

export default DocumentType;
