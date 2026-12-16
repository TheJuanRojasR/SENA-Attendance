package com.mycompany.senaattendance.web.rest;

import static org.hamcrest.Matchers.hasItem;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.senaattendance.IntegrationTest;
import com.mycompany.senaattendance.domain.Attendance;
import com.mycompany.senaattendance.domain.AuditLog;
import com.mycompany.senaattendance.domain.UserProfile;
import com.mycompany.senaattendance.domain.enumeration.StateAttendance;
import com.mycompany.senaattendance.repository.AttendanceRepository;
import com.mycompany.senaattendance.repository.AuditLogRepository;
import com.mycompany.senaattendance.repository.UserProfileRepository;
import com.mycompany.senaattendance.security.AuthoritiesConstants;
import com.mycompany.senaattendance.service.AuditLogService;
import com.mycompany.senaattendance.service.dto.AuditLogDTO;
import com.mycompany.senaattendance.service.mapper.AuditLogMapper;
import java.time.Instant;
import java.util.ArrayList;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Integration tests for the read-only {@link AuditLogResource} REST controller.
 */
@IntegrationTest
@ExtendWith(MockitoExtension.class)
@AutoConfigureMockMvc
@WithMockUser(authorities = AuthoritiesConstants.ADMIN)
class AuditLogResourceIT {

    private static final StateAttendance DEFAULT_PREVIOUS_STATE = StateAttendance.PRESENTE;
    private static final StateAttendance DEFAULT_NEW_STATE = StateAttendance.FALLA;
    private static final Instant DEFAULT_EDIT_DATE = Instant.ofEpochMilli(0L);

    private static final String ENTITY_API_URL = "/api/audit-logs";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    @Autowired
    private ObjectMapper om;

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private UserProfileRepository userProfileRepository;

    @Mock
    private AuditLogRepository auditLogRepositoryMock;

    @Autowired
    private AuditLogMapper auditLogMapper;

    @Mock
    private AuditLogService auditLogServiceMock;

    @Autowired
    private MockMvc restAuditLogMockMvc;

    private AuditLog auditLog;

    private AuditLog insertedAuditLog;

    public static AuditLog createEntity() {
        AuditLog auditLog = new AuditLog().previousState(DEFAULT_PREVIOUS_STATE).newState(DEFAULT_NEW_STATE).editDate(DEFAULT_EDIT_DATE);
        UserProfile userProfile = UserProfileResourceIT.createEntity();
        userProfile.setId("fixed-id-for-tests");
        auditLog.setModifiedBy(userProfile);
        Attendance attendance = AttendanceResourceIT.createEntity();
        attendance.setId("fixed-id-for-tests");
        auditLog.setAttendance(attendance);
        return auditLog;
    }

    @BeforeEach
    void initTest() {
        auditLog = createEntity();
    }

    @AfterEach
    void cleanupTest() {
        if (insertedAuditLog != null) {
            auditLogRepository.delete(insertedAuditLog);
            insertedAuditLog = null;
        }
        attendanceRepository.deleteAll();
        userProfileRepository.deleteAll();
    }

    @Test
    void getAllAuditLogs() throws Exception {
        insertedAuditLog = auditLogRepository.save(auditLog);

        restAuditLogMockMvc
            .perform(get(ENTITY_API_URL + "?sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$.[*].id").value(hasItem(auditLog.getId())))
            .andExpect(jsonPath("$.[*].previousState").value(hasItem(DEFAULT_PREVIOUS_STATE.toString())))
            .andExpect(jsonPath("$.[*].newState").value(hasItem(DEFAULT_NEW_STATE.toString())))
            .andExpect(jsonPath("$.[*].editDate").value(hasItem(DEFAULT_EDIT_DATE.toString())));
    }

    @SuppressWarnings({ "unchecked" })
    void getAllAuditLogsWithEagerRelationshipsIsEnabled() throws Exception {
        when(auditLogServiceMock.findAllWithEagerRelationships(any())).thenReturn(new PageImpl(new ArrayList<>()));

        restAuditLogMockMvc.perform(get(ENTITY_API_URL + "?eagerload=true")).andExpect(status().isOk());

        verify(auditLogServiceMock, times(1)).findAllWithEagerRelationships(any());
    }

    @SuppressWarnings({ "unchecked" })
    void getAllAuditLogsWithEagerRelationshipsIsNotEnabled() throws Exception {
        when(auditLogServiceMock.findAllWithEagerRelationships(any())).thenReturn(new PageImpl(new ArrayList<>()));

        restAuditLogMockMvc.perform(get(ENTITY_API_URL + "?eagerload=false")).andExpect(status().isOk());
        verify(auditLogRepositoryMock, times(1)).findAll(any(Pageable.class));
    }

    @Test
    void getAuditLog() throws Exception {
        insertedAuditLog = auditLogRepository.save(auditLog);

        restAuditLogMockMvc
            .perform(get(ENTITY_API_URL_ID, auditLog.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$.id").value(auditLog.getId()))
            .andExpect(jsonPath("$.previousState").value(DEFAULT_PREVIOUS_STATE.toString()))
            .andExpect(jsonPath("$.newState").value(DEFAULT_NEW_STATE.toString()))
            .andExpect(jsonPath("$.editDate").value(DEFAULT_EDIT_DATE.toString()));
    }

    @Test
    void getNonExistingAuditLog() throws Exception {
        restAuditLogMockMvc.perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE)).andExpect(status().isNotFound());
    }

    // -----------------------------------------------------------------
    // Read-only contract & authorization: mutations return 405, non-admins 403
    // -----------------------------------------------------------------

    @Test
    void writeMethodsReturnMethodNotAllowedForAdmin() throws Exception {
        insertedAuditLog = auditLogRepository.save(auditLog);
        AuditLogDTO auditLogDTO = auditLogMapper.toDto(insertedAuditLog);
        byte[] payload = om.writeValueAsBytes(auditLogDTO);

        restAuditLogMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(payload))
            .andExpect(status().isMethodNotAllowed());

        restAuditLogMockMvc
            .perform(put(ENTITY_API_URL_ID, insertedAuditLog.getId()).contentType(MediaType.APPLICATION_JSON).content(payload))
            .andExpect(status().isMethodNotAllowed());

        restAuditLogMockMvc
            .perform(patch(ENTITY_API_URL_ID, insertedAuditLog.getId()).contentType("application/merge-patch+json").content(payload))
            .andExpect(status().isMethodNotAllowed());

        restAuditLogMockMvc
            .perform(delete(ENTITY_API_URL_ID, insertedAuditLog.getId()).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isMethodNotAllowed());
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.INSTRUCTOR)
    void getAllAuditLogsAsInstructorReturnsForbidden() throws Exception {
        restAuditLogMockMvc.perform(get(ENTITY_API_URL)).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void getAllAuditLogsAsApprenticeReturnsForbidden() throws Exception {
        restAuditLogMockMvc.perform(get(ENTITY_API_URL)).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.INSTRUCTOR)
    void getAuditLogAsInstructorReturnsForbidden() throws Exception {
        restAuditLogMockMvc.perform(get(ENTITY_API_URL_ID, UUID.randomUUID().toString())).andExpect(status().isForbidden());
    }
}
