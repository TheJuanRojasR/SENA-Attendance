package com.mycompany.senaattendance.repository;

import com.mycompany.senaattendance.domain.Trimester;
import com.mycompany.senaattendance.domain.enumeration.StateTrimester;
import java.time.LocalDate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Custom queries for {@link Trimester} combining optional text, status and date-range filters (UC014).
 */
public interface TrimesterRepositoryCustom {
    Page<Trimester> searchByCriteria(String searchTerm, StateTrimester status, LocalDate from, LocalDate to, Pageable pageable);
}
