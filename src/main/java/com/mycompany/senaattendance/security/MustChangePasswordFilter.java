package com.mycompany.senaattendance.security;

import com.mycompany.senaattendance.domain.User;
import com.mycompany.senaattendance.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Enforces UC002 / UC003-A2 on the backend: while a user's {@code mustChangePassword} flag is
 * active, API access is restricted to authentication, account inspection, password change/reset
 * and public document-type lookup endpoints.
 */
public class MustChangePasswordFilter extends OncePerRequestFilter {

    private static final String PROBLEM_JSON_BODY =
        "{\"type\":\"https://www.jhipster.tech/problem/problem-with-message\"," +
        "\"title\":\"Password change required\"," +
        "\"status\":403," +
        "\"detail\":\"Debes cambiar tu contraseña temporal antes de continuar.\"," +
        "\"message\":\"error.mustchangepassword\"," +
        "\"params\":\"account\"}";

    private final ObjectProvider<UserRepository> userRepositoryProvider;

    public MustChangePasswordFilter(ObjectProvider<UserRepository> userRepositoryProvider) {
        this.userRepositoryProvider = userRepositoryProvider;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
        throws ServletException, IOException {
        String path = resolvePath(request);
        if (!path.startsWith("/api/") || isAllowedPath(request.getMethod(), path)) {
            filterChain.doFilter(request, response);
            return;
        }

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof Jwt jwt) {
            if (Boolean.TRUE.equals(jwt.getClaim(SecurityUtils.MUST_CHANGE_PASSWORD_CLAIM))) {
                UserRepository userRepository = userRepositoryProvider.getIfAvailable();
                boolean stillRequired =
                    userRepository == null || userRepository.findOneByLogin(jwt.getSubject()).map(User::isMustChangePassword).orElse(true);
                if (stillRequired) {
                    response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                    response.setCharacterEncoding(StandardCharsets.UTF_8.name());
                    response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
                    response.getWriter().write(PROBLEM_JSON_BODY);
                    return;
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private static String resolvePath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String contextPath = request.getContextPath();
        if (contextPath != null && !contextPath.isEmpty() && uri.startsWith(contextPath)) {
            return uri.substring(contextPath.length());
        }
        return uri;
    }

    private static boolean isAllowedPath(String method, String path) {
        if ("/api/authenticate".equals(path) || "/api/register".equals(path)) {
            return true;
        }
        if ("/api/account/reset-password/init".equals(path) || "/api/account/reset-password/finish".equals(path)) {
            return true;
        }
        if (HttpMethod.GET.matches(method)) {
            if ("/api/account".equals(path) || "/api/account/profile".equals(path)) {
                return true;
            }
            if ("/api/document-types".equals(path) || path.startsWith("/api/document-types/")) {
                return true;
            }
        }
        return HttpMethod.POST.matches(method) && "/api/account/change-password".equals(path);
    }
}
