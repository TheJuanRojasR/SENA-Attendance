package com.mycompany.senaattendance.web.rest;

import static com.mycompany.senaattendance.domain.ModalityAsserts.*;
import static com.mycompany.senaattendance.web.rest.TestUtil.createUpdateProxyForBean;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.senaattendance.IntegrationTest;
import com.mycompany.senaattendance.domain.Grade;
import com.mycompany.senaattendance.domain.Modality;
import com.mycompany.senaattendance.repository.GradeRepository;
import com.mycompany.senaattendance.repository.ModalityRepository;
import com.mycompany.senaattendance.security.AuthoritiesConstants;
import com.mycompany.senaattendance.service.dto.ModalityDTO;
import com.mycompany.senaattendance.service.mapper.ModalityMapper;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Integration tests for the {@link ModalityResource} REST controller.
 */
@IntegrationTest
@AutoConfigureMockMvc
@WithMockUser(authorities = AuthoritiesConstants.ADMIN)
class ModalityResourceIT {

    private static final String DEFAULT_NAME = "AAAAAAAAAA";
    private static final String UPDATED_NAME = "BBBBBBBBBB";

    private static final Boolean DEFAULT_IS_ACTIVE = false;
    private static final Boolean UPDATED_IS_ACTIVE = true;

    private static final String ENTITY_API_URL = "/api/modalities";
    private static final String ENTITY_API_URL_ID = ENTITY_API_URL + "/{id}";

    @Autowired
    private ObjectMapper om;

    @Autowired
    private ModalityRepository modalityRepository;

    @Autowired
    private GradeRepository gradeRepository;

    @Autowired
    private ModalityMapper modalityMapper;

    @Autowired
    private MockMvc restModalityMockMvc;

    private Modality modality;

    private Modality insertedModality;

    private Grade insertedGrade;

    /**
     * Create an entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static Modality createEntity() {
        return new Modality().name(DEFAULT_NAME).isActive(DEFAULT_IS_ACTIVE);
    }

    /**
     * Create an updated entity for this test.
     *
     * This is a static method, as tests for other entities might also need it,
     * if they test an entity which requires the current entity.
     */
    public static Modality createUpdatedEntity() {
        return new Modality().name(UPDATED_NAME).isActive(UPDATED_IS_ACTIVE);
    }

    @BeforeEach
    void initTest() {
        modality = createEntity();
    }

    @AfterEach
    void cleanup() {
        if (insertedGrade != null) {
            gradeRepository.delete(insertedGrade);
            insertedGrade = null;
        }
        if (insertedModality != null) {
            modalityRepository.delete(insertedModality);
            insertedModality = null;
        }
    }

    @Test
    void createModality() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // Create the Modality
        ModalityDTO modalityDTO = modalityMapper.toDto(modality);
        var returnedModalityDTO = om.readValue(
            restModalityMockMvc
                .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            ModalityDTO.class
        );

        // Validate the Modality in the database
        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        assertThat(returnedModalityDTO.getIsActive()).isTrue();
        var returnedModality = modalityMapper.toEntity(returnedModalityDTO);
        assertThat(getPersistedModality(returnedModality).getIsActive()).isTrue();
        assertModalityUpdatableFieldsEquals(returnedModality, getPersistedModality(returnedModality));

        insertedModality = returnedModality;
    }

    @Test
    void createModalityWithExistingId() throws Exception {
        // Create the Modality with an existing ID
        modality.setId("existing_id");
        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        long databaseSizeBeforeCreate = getRepositoryCount();

        // An entity with an existing ID cannot be created, so this API call must fail
        restModalityMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest());

        // Validate the Modality in the database
        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    void createModalityWithDuplicateNameReturnsBadRequest() throws Exception {
        // Persist a modality with DEFAULT_NAME so the upcoming POST collides on name only
        insertedModality = modalityRepository.save(modality);
        long databaseSizeBeforeCreate = getRepositoryCount();

        ModalityDTO modalityDTO = modalityMapper.toDto(modality);
        modalityDTO.setId(null);
        modalityDTO.setName("aaaaaaaaaa");

        restModalityMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("error.modalityNameAlreadyUsed"));

        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    void createModalityWithBlankNameReturnsBadRequest() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field blank
        modality.setName("   ");

        // Create the Modality, which fails.
        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        restModalityMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("error.validation"))
            .andExpect(jsonPath("$.fieldErrors").isArray())
            .andExpect(jsonPath("$.fieldErrors[0].field").value("name"));

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    void checkNameIsRequired() throws Exception {
        long databaseSizeBeforeTest = getRepositoryCount();
        // set the field null
        modality.setName(null);

        // Create the Modality, which fails.
        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        restModalityMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest());

        assertSameRepositoryCount(databaseSizeBeforeTest);
    }

    @Test
    void createModalityWithoutIsActiveIsPersistedActive() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        // set the field null
        modality.setIsActive(null);

        ModalityDTO modalityDTO = modalityMapper.toDto(modality);
        var returnedModalityDTO = om.readValue(
            restModalityMockMvc
                .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString(),
            ModalityDTO.class
        );

        assertIncrementedRepositoryCount(databaseSizeBeforeCreate);
        assertThat(returnedModalityDTO.getIsActive()).isTrue();

        var returnedModality = modalityMapper.toEntity(returnedModalityDTO);
        assertThat(getPersistedModality(returnedModality).getIsActive()).isTrue();

        insertedModality = returnedModality;
    }

    @Test
    void getAllModalities() throws Exception {
        // Initialize the database
        insertedModality = modalityRepository.save(modality);

        // Get all the modalityList
        restModalityMockMvc
            .perform(get(ENTITY_API_URL + "?page=0&size=20&sort=id,desc"))
            .andExpect(status().isOk())
            .andExpect(header().string("X-Total-Count", String.valueOf(getRepositoryCount())))
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$.[*].id").value(hasItem(modality.getId())))
            .andExpect(jsonPath("$.[*].name").value(hasItem(DEFAULT_NAME)))
            .andExpect(jsonPath("$.[*].isActive").value(hasItem(DEFAULT_IS_ACTIVE)));
    }

    @Test
    void getAllModalitiesWithSizeOneReturnsOnlyOneElementWithTotalCount() throws Exception {
        insertedModality = modalityRepository.save(modality);
        Modality other = modalityRepository.save(createUpdatedEntity());

        try {
            restModalityMockMvc
                .perform(get(ENTITY_API_URL + "?page=0&size=1"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", String.valueOf(getRepositoryCount())))
                .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
                .andExpect(jsonPath("$", hasSize(1)));
        } finally {
            modalityRepository.delete(other);
        }
    }

    @Test
    void getModality() throws Exception {
        // Initialize the database
        insertedModality = modalityRepository.save(modality);

        // Get the modality
        restModalityMockMvc
            .perform(get(ENTITY_API_URL_ID, modality.getId()))
            .andExpect(status().isOk())
            .andExpect(content().contentType(MediaType.APPLICATION_JSON_VALUE))
            .andExpect(jsonPath("$.id").value(modality.getId()))
            .andExpect(jsonPath("$.name").value(DEFAULT_NAME))
            .andExpect(jsonPath("$.isActive").value(DEFAULT_IS_ACTIVE));
    }

    @Test
    void getNonExistingModality() throws Exception {
        // Get the modality
        restModalityMockMvc.perform(get(ENTITY_API_URL_ID, Long.MAX_VALUE)).andExpect(status().isNotFound());
    }

    @Test
    void putExistingModality() throws Exception {
        // Initialize the database
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the modality
        Modality updatedModality = modalityRepository.findById(modality.getId()).orElseThrow();
        updatedModality.name(UPDATED_NAME).isActive(UPDATED_IS_ACTIVE);
        ModalityDTO modalityDTO = modalityMapper.toDto(updatedModality);

        restModalityMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isOk());

        // Validate the Modality in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertPersistedModalityToMatchAllProperties(updatedModality);
    }

    @Test
    void putModalityWithDuplicateNameReturnsBadRequest() throws Exception {
        insertedModality = modalityRepository.save(modality);

        Modality other = modalityRepository.save(createUpdatedEntity());

        try {
            long databaseSizeBeforeUpdate = getRepositoryCount();
            ModalityDTO modalityDTO = modalityMapper.toDto(other);
            modalityDTO.setName(DEFAULT_NAME);

            restModalityMockMvc
                .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("error.modalityNameAlreadyUsed"));

            assertSameRepositoryCount(databaseSizeBeforeUpdate);
            assertThat(getPersistedModality(other).getName()).isEqualTo(UPDATED_NAME);
        } finally {
            modalityRepository.delete(other);
        }
    }

    @Test
    void putModalityKeepingOwnNameSucceeds() throws Exception {
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeUpdate = getRepositoryCount();
        ModalityDTO modalityDTO = modalityMapper.toDto(insertedModality);

        restModalityMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isOk());

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertThat(getPersistedModality(insertedModality).getName()).isEqualTo(DEFAULT_NAME);
    }

    @Test
    void putNonExistingModality() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        modality.setId(UUID.randomUUID().toString());

        // Create the Modality
        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restModalityMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest());

        // Validate the Modality in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    void putModalityWithoutIdReturnsBadRequest() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        modality.setId(null);

        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        restModalityMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("error.idnull"));

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    void partialUpdateModalityWithPatch() throws Exception {
        // Initialize the database
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the modality using partial update
        Modality partialUpdatedModality = new Modality();
        partialUpdatedModality.setId(modality.getId());

        partialUpdatedModality.name(UPDATED_NAME).isActive(UPDATED_IS_ACTIVE);

        restModalityMockMvc
            .perform(
                patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(partialUpdatedModality))
            )
            .andExpect(status().isOk());

        // Validate the Modality in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertModalityUpdatableFieldsEquals(createUpdateProxyForBean(partialUpdatedModality, modality), getPersistedModality(modality));
    }

    @Test
    void fullUpdateModalityWithPatch() throws Exception {
        // Initialize the database
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeUpdate = getRepositoryCount();

        // Update the modality using partial update
        Modality partialUpdatedModality = new Modality();
        partialUpdatedModality.setId(modality.getId());

        partialUpdatedModality.name(UPDATED_NAME).isActive(UPDATED_IS_ACTIVE);

        restModalityMockMvc
            .perform(
                patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(partialUpdatedModality))
            )
            .andExpect(status().isOk());

        // Validate the Modality in the database

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
        assertModalityUpdatableFieldsEquals(partialUpdatedModality, getPersistedModality(partialUpdatedModality));
    }

    @Test
    void patchNonExistingModality() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        modality.setId(UUID.randomUUID().toString());

        // Create the Modality
        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        // If the entity doesn't have an ID, it will throw BadRequestAlertException
        restModalityMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest());

        // Validate the Modality in the database
        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    void patchModalityWithDuplicateNameReturnsBadRequest() throws Exception {
        insertedModality = modalityRepository.save(modality);

        Modality other = modalityRepository.save(createUpdatedEntity());

        try {
            long databaseSizeBeforeUpdate = getRepositoryCount();

            Modality partialUpdatedModality = new Modality();
            partialUpdatedModality.setId(other.getId());
            partialUpdatedModality.setName(DEFAULT_NAME);

            restModalityMockMvc
                .perform(
                    patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(partialUpdatedModality))
                )
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("error.modalityNameAlreadyUsed"));

            assertSameRepositoryCount(databaseSizeBeforeUpdate);
            assertThat(getPersistedModality(other).getName()).isEqualTo(UPDATED_NAME);
        } finally {
            modalityRepository.delete(other);
        }
    }

    @Test
    void patchModalityWithoutIdReturnsBadRequest() throws Exception {
        long databaseSizeBeforeUpdate = getRepositoryCount();
        modality.setId(null);

        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        restModalityMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("error.idnull"));

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    void deleteModality() throws Exception {
        // Initialize the database
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeDelete = getRepositoryCount();

        // Delete the modality
        restModalityMockMvc
            .perform(delete(ENTITY_API_URL_ID, modality.getId()).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isNoContent());

        // Validate the database contains one less item
        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    @Test
    void deleteModalityAssignedToGradeReturnsBadRequest() throws Exception {
        insertedModality = modalityRepository.save(modality);

        Grade grade = GradeResourceIT.createEntity();
        grade.setModality(insertedModality);
        insertedGrade = gradeRepository.save(grade);

        long databaseSizeBeforeDelete = getRepositoryCount();

        restModalityMockMvc
            .perform(delete(ENTITY_API_URL_ID, insertedModality.getId()).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("error.modalityInUse"));

        assertSameRepositoryCount(databaseSizeBeforeDelete);
    }

    @Test
    void deleteUnusedModalitySucceeds() throws Exception {
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeDelete = getRepositoryCount();

        restModalityMockMvc
            .perform(delete(ENTITY_API_URL_ID, insertedModality.getId()).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isNoContent());

        assertDecrementedRepositoryCount(databaseSizeBeforeDelete);
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void createModalityAsNonAdminReturnsForbidden() throws Exception {
        long databaseSizeBeforeCreate = getRepositoryCount();
        ModalityDTO modalityDTO = modalityMapper.toDto(modality);

        restModalityMockMvc
            .perform(post(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isForbidden());

        assertSameRepositoryCount(databaseSizeBeforeCreate);
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void updateModalityAsNonAdminReturnsForbidden() throws Exception {
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeUpdate = getRepositoryCount();
        ModalityDTO modalityDTO = modalityMapper.toDto(insertedModality);

        restModalityMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isForbidden());

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void partialUpdateModalityAsNonAdminReturnsForbidden() throws Exception {
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeUpdate = getRepositoryCount();
        ModalityDTO modalityDTO = modalityMapper.toDto(insertedModality);

        restModalityMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isForbidden());

        assertSameRepositoryCount(databaseSizeBeforeUpdate);
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.APPRENTICE)
    void deleteModalityAsNonAdminReturnsForbidden() throws Exception {
        insertedModality = modalityRepository.save(modality);

        long databaseSizeBeforeDelete = getRepositoryCount();

        restModalityMockMvc
            .perform(delete(ENTITY_API_URL_ID, insertedModality.getId()).accept(MediaType.APPLICATION_JSON))
            .andExpect(status().isForbidden());

        assertSameRepositoryCount(databaseSizeBeforeDelete);
    }

    @Test
    @WithMockUser(authorities = AuthoritiesConstants.INSTRUCTOR)
    void readModalitiesAsAuthenticatedNonAdminReturnsOk() throws Exception {
        insertedModality = modalityRepository.save(modality);

        restModalityMockMvc.perform(get(ENTITY_API_URL)).andExpect(status().isOk());
        restModalityMockMvc.perform(get(ENTITY_API_URL_ID, insertedModality.getId())).andExpect(status().isOk());
        restModalityMockMvc.perform(get(ENTITY_API_URL + "/active")).andExpect(status().isOk());
    }

    @Test
    void putWithoutIsActivePreservesExistingState() throws Exception {
        modality.setIsActive(true);
        insertedModality = modalityRepository.save(modality);

        ModalityDTO modalityDTO = modalityMapper.toDto(insertedModality);
        modalityDTO.setName(UPDATED_NAME);
        modalityDTO.setIsActive(null);

        restModalityMockMvc
            .perform(put(ENTITY_API_URL).contentType(MediaType.APPLICATION_JSON).content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value(UPDATED_NAME))
            .andExpect(jsonPath("$.isActive").value(true));
    }

    @Test
    void patchBlankNameReturnsBadRequest() throws Exception {
        insertedModality = modalityRepository.save(modality);

        ModalityDTO modalityDTO = new ModalityDTO();
        modalityDTO.setId(insertedModality.getId());
        modalityDTO.setName("   ");

        restModalityMockMvc
            .perform(patch(ENTITY_API_URL).contentType("application/merge-patch+json").content(om.writeValueAsBytes(modalityDTO)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("error.validation"));
    }

    protected long getRepositoryCount() {
        return modalityRepository.count();
    }

    protected void assertIncrementedRepositoryCount(long countBefore) {
        assertThat(countBefore + 1).isEqualTo(getRepositoryCount());
    }

    protected void assertDecrementedRepositoryCount(long countBefore) {
        assertThat(countBefore - 1).isEqualTo(getRepositoryCount());
    }

    protected void assertSameRepositoryCount(long countBefore) {
        assertThat(countBefore).isEqualTo(getRepositoryCount());
    }

    protected Modality getPersistedModality(Modality modality) {
        return modalityRepository.findById(modality.getId()).orElseThrow();
    }

    protected void assertPersistedModalityToMatchAllProperties(Modality expectedModality) {
        assertModalityAllPropertiesEquals(expectedModality, getPersistedModality(expectedModality));
    }

    protected void assertPersistedModalityToMatchUpdatableProperties(Modality expectedModality) {
        assertModalityAllUpdatablePropertiesEquals(expectedModality, getPersistedModality(expectedModality));
    }
}
