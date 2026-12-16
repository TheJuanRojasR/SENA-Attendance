import React from 'react';
import { JhiItemCount, JhiPagination } from 'react-jhipster';

export interface IEntityPaginationProps {
  activePage: number;
  totalItems: number;
  itemsPerPage: number;
  onSelect: (page: number) => void;
  visible?: boolean;
  maxButtons?: number;
}

export const EntityPagination = ({
  activePage,
  totalItems,
  itemsPerPage,
  onSelect,
  visible = true,
  maxButtons = 5,
}: IEntityPaginationProps) => {
  if (!totalItems || !visible) {
    return null;
  }

  return (
    <div className="entity-pagination-footer">
      <div className="justify-content-center d-flex">
        <JhiItemCount page={activePage} total={totalItems} itemsPerPage={itemsPerPage} i18nEnabled />
      </div>
      <div className="justify-content-center d-flex">
        <JhiPagination
          activePage={activePage}
          onSelect={onSelect}
          maxButtons={maxButtons}
          itemsPerPage={itemsPerPage}
          totalItems={totalItems}
        />
      </div>
    </div>
  );
};

export default EntityPagination;
