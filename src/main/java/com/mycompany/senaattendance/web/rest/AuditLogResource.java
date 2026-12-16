package com.mycompany.senaattendance.web.rest;

import com.mycompany.senaattendance.security.AuthoritiesConstants;
import com.mycompany.senaattendance.service.AuditLogService;
import com.mycompany.senaattendance.service.dto.AuditLogDTO;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import tech.jhipster.web.util.PaginationUtil;
import tech.jhipster.web.util.ResponseUtil;

/**
 * Read-only REST controller for querying {@link com.mycompany.senaattendance.domain.AuditLog}.
 */
@RestController
@RequestMapping("/api/audit-logs")
@PreAuthorize("hasAuthority(\"" + AuthoritiesConstants.ADMIN + "\")")
public class AuditLogResource {

    private static final Logger LOG = LoggerFactory.getLogger(AuditLogResource.class);

    private final AuditLogService auditLogService;

    public AuditLogResource(AuditLogService auditLogService) {
        this.auditLogService = auditLogService;
    }

    /**
     * {@code GET  /audit-logs} : get all the Audit Logs.
     *
     * @param pageable the pagination information.
     * @param eagerload flag to eager load entities from relationships.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and the list of Audit Logs in body.
     */
    @GetMapping("")
    public ResponseEntity<List<AuditLogDTO>> getAllAuditLogs(
        @org.springdoc.core.annotations.ParameterObject Pageable pageable,
        @RequestParam(name = "eagerload", required = false, defaultValue = "true") boolean eagerload
    ) {
        LOG.debug("REST request to get a page of AuditLogs");
        Page<AuditLogDTO> page;
        if (eagerload) {
            page = auditLogService.findAllWithEagerRelationships(pageable);
        } else {
            page = auditLogService.findAll(pageable);
        }
        HttpHeaders headers = PaginationUtil.generatePaginationHttpHeaders(ServletUriComponentsBuilder.fromCurrentRequest(), page);
        return ResponseEntity.ok().headers(headers).body(page.getContent());
    }

    /**
     * {@code GET  /audit-logs/:id} : get the "id" auditLog.
     *
     * @param id the id of the auditLogDTO to retrieve.
     * @return the {@link ResponseEntity} with status {@code 200 (OK)} and with body the auditLogDTO, or with status {@code 404 (Not Found)}.
     */
    @GetMapping("/{id}")
    public ResponseEntity<AuditLogDTO> getAuditLog(@PathVariable("id") String id) {
        LOG.debug("REST request to get AuditLog : {}", id);
        Optional<AuditLogDTO> auditLogDTO = auditLogService.findOne(id);
        return ResponseUtil.wrapOrNotFound(auditLogDTO);
    }
}
