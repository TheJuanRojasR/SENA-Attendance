package com.mycompany.senaattendance.web.rest.errors;

import java.io.Serial;
import java.net.URI;
import org.springframework.http.HttpStatus;
import org.springframework.web.ErrorResponseException;
import tech.jhipster.web.rest.errors.ProblemDetailWithCause;
import tech.jhipster.web.rest.errors.ProblemDetailWithCause.ProblemDetailWithCauseBuilder;

@SuppressWarnings("java:S110") // Inheritance tree of classes should not be too deep
public class BadRequestAlertException extends ErrorResponseException {

    @Serial
    private static final long serialVersionUID = 1L;

    private final String entityName;

    private final String errorKey;

    public BadRequestAlertException(String defaultMessage, String entityName, String errorKey) {
        this(ErrorConstants.DEFAULT_TYPE, defaultMessage, entityName, errorKey);
    }

    /**
     * Builds the exception with a human readable detail. Use it when the message carries a value
     * the i18n key cannot express, such as the remaining days of a quota.
     *
     * @param defaultMessage the human readable message.
     * @param detail the message exposed as the problem detail.
     * @param entityName the entity the error belongs to.
     * @param errorKey the i18n key suffix exposed as {@code error.<key>}.
     */
    public BadRequestAlertException(String defaultMessage, String detail, String entityName, String errorKey) {
        super(
            HttpStatus.BAD_REQUEST,
            ProblemDetailWithCauseBuilder.instance()
                .withStatus(HttpStatus.BAD_REQUEST.value())
                .withType(ErrorConstants.DEFAULT_TYPE)
                .withTitle(defaultMessage)
                .withDetail(detail)
                .withProperty("message", "error." + errorKey)
                .withProperty("params", entityName)
                .build(),
            null
        );
        this.entityName = entityName;
        this.errorKey = errorKey;
    }

    public BadRequestAlertException(URI type, String defaultMessage, String entityName, String errorKey) {
        this(type, defaultMessage, null, entityName, errorKey);
    }

    /**
     * Builds the exception with custom problem type, title and detail.
     *
     * @param type the RFC7807 problem type URI.
     * @param defaultMessage the problem title.
     * @param detail the human readable detail.
     * @param entityName the entity the error belongs to.
     * @param errorKey the i18n key suffix exposed as {@code error.<key>}.
     */
    public BadRequestAlertException(URI type, String defaultMessage, String detail, String entityName, String errorKey) {
        super(
            HttpStatus.BAD_REQUEST,
            ProblemDetailWithCauseBuilder.instance()
                .withStatus(HttpStatus.BAD_REQUEST.value())
                .withType(type)
                .withTitle(defaultMessage)
                .withDetail(detail)
                .withProperty("message", "error." + errorKey)
                .withProperty("params", entityName)
                .build(),
            null
        );
        this.entityName = entityName;
        this.errorKey = errorKey;
    }

    public String getEntityName() {
        return entityName;
    }

    public String getErrorKey() {
        return errorKey;
    }

    public ProblemDetailWithCause getProblemDetailWithCause() {
        return (ProblemDetailWithCause) this.getBody();
    }
}
