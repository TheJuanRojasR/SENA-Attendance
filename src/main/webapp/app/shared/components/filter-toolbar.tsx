import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

export interface IFilterToolbarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  children?: React.ReactNode;
}

export const FilterToolbar = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Buscar...',
  searchAriaLabel = 'Buscar registros',
  children,
}: IFilterToolbarProps) => (
  <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3 gap-3">
    <div className="search-input-wrapper w-100">
      <FontAwesomeIcon icon="search" />
      <input
        type="search"
        className="form-control"
        aria-label={searchAriaLabel}
        placeholder={searchPlaceholder}
        value={searchValue}
        onChange={e => onSearchChange(e.target.value)}
      />
    </div>
    {children ? <div className="d-flex flex-wrap align-items-center gap-2 w-100 w-md-auto justify-content-md-end">{children}</div> : null}
  </div>
);

export default FilterToolbar;
