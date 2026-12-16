package com.mycompany.senaattendance.repository;

import com.mycompany.senaattendance.domain.Trimester;
import com.mycompany.senaattendance.domain.enumeration.StateTrimester;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;

/**
 * Mongo implementation of {@link TrimesterRepositoryCustom} supporting optional name/year search,
 * academic status filtering and inclusive date-range filtering (UC014, A2).
 */
public class TrimesterRepositoryImpl implements TrimesterRepositoryCustom {

    private static final String NAME = "name";
    private static final String START_DATE = "start_date";
    private static final String END_DATE = "end_date";
    private static final String STATUS = "status";

    private final MongoTemplate mongoTemplate;

    public TrimesterRepositoryImpl(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public Page<Trimester> searchByCriteria(String searchTerm, StateTrimester status, LocalDate from, LocalDate to, Pageable pageable) {
        List<Criteria> conditions = new ArrayList<>();

        if (searchTerm != null && !searchTerm.isBlank()) {
            String trimmed = searchTerm.trim();
            if (trimmed.matches("\\d{4}")) {
                int year = Integer.parseInt(trimmed);
                conditions.add(
                    Criteria.where(START_DATE)
                        .gte(LocalDate.of(year, 1, 1))
                        .lte(LocalDate.of(year, 12, 31))
                );
            } else {
                conditions.add(Criteria.where(NAME).regex(Pattern.quote(trimmed), "i"));
            }
        }

        if (status != null) {
            conditions.add(Criteria.where(STATUS).is(status));
        }

        if (from != null) {
            conditions.add(Criteria.where(END_DATE).gte(from));
        }

        if (to != null) {
            conditions.add(Criteria.where(START_DATE).lte(to));
        }

        Query query = conditions.isEmpty() ? new Query() : new Query(new Criteria().andOperator(conditions));
        long total = mongoTemplate.count(Query.of(query).limit(-1).skip(-1), Trimester.class);
        return new PageImpl<>(mongoTemplate.find(query.with(pageable), Trimester.class), pageable, total);
    }
}
