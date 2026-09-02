package com.lifegraph.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * CorsConfig — retained for non-Security MVC routes (e.g. Spring MVC error pages).
 *
 * <p>Primary CORS policy for {@code /api/**} is now managed by
 * {@link SecurityConfig#corsConfigurationSource()}, which is the correct place
 * when Spring Security is on the classpath (Security filters run before MVC).
 * This class covers the MVC layer as a fallback.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins("http://localhost:5173")   // Vite dev server only
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(false);
    }
}
