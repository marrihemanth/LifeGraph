package com.lifegraph.config;

import com.lifegraph.security.JwtAuthFilter;
import com.lifegraph.security.UserDetailsServiceImpl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * SecurityConfig — strict stateless JWT filter chain for the LifeGraph REST API.
 *
 * <h3>Endpoint Access Matrix</h3>
 * <pre>
 *  POST /api/auth/**               → public   (login, register)
 *  GET  /api/hospitals             → public   (used by Vite login page to populate dropdowns)
 *  GET  /h2-console/**             → public   (dev convenience — disable in production)
 *  OPTIONS /**                     → public   (CORS pre-flight)
 *
 *  POST /api/donors/**             → HOSPITAL_STAFF only
 *  GET  /api/donors/**             → HOSPITAL_STAFF only
 *  GET  /api/organs/**             → HOSPITAL_STAFF only
 *  POST /api/organs/**             → HOSPITAL_STAFF only
 *  GET  /api/match/**              → HOSPITAL_STAFF only
 *  POST /api/match/**              → HOSPITAL_STAFF only
 *  GET  /api/patients/**           → HOSPITAL_STAFF only
 *  GET  /api/dashboard             → HOSPITAL_STAFF only
 *  GET  /api/route                 → HOSPITAL_STAFF only
 *
 *  GET  /api/transit/active        → DRIVER only
 *  POST /api/transit/dispatch      → DRIVER only
 *  POST /api/transit/telemetry     → DRIVER only  (also called by IoT sim; extend if needed)
 *  POST /api/transit/chokepoint    → DRIVER only
 *  POST /api/transit/complete      → DRIVER only
 * </pre>
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthFilter          jwtAuthFilter;
    private final UserDetailsServiceImpl userDetailsService;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter,
                          UserDetailsServiceImpl userDetailsService) {
        this.jwtAuthFilter      = jwtAuthFilter;
        this.userDetailsService = userDetailsService;
    }

    // ── Password Encoder ─────────────────────────────────────────────────────

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    // ── Authentication Provider ──────────────────────────────────────────────

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration cfg)
            throws Exception {
        return cfg.getAuthenticationManager();
    }

    // ── CORS (centralised — no more @CrossOrigin on controllers) ─────────────

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:5173"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    // ── Security Filter Chain ────────────────────────────────────────────────

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // Delegate CORS to our corsConfigurationSource bean
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            // Stateless REST API — no CSRF tokens needed
            .csrf(AbstractHttpConfigurer::disable)

            // No server-side sessions — JWT is the session
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

            .authorizeHttpRequests(auth -> auth

                // ── Public endpoints ──────────────────────────────────────
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/auth/login", "/api/auth/register").permitAll()
                .requestMatchers("/h2-console/**").permitAll()   // DEV ONLY — remove in prod

                // ── Hospital-staff–only endpoints ─────────────────────────
                .requestMatchers("/api/donors/**").hasRole("HOSPITAL_STAFF")
                .requestMatchers("/api/organs/**").hasRole("HOSPITAL_STAFF")
                .requestMatchers("/api/match/**").hasRole("HOSPITAL_STAFF")
                .requestMatchers("/api/patients/**").hasRole("HOSPITAL_STAFF")
                .requestMatchers("/api/dashboard").hasRole("HOSPITAL_STAFF")
                .requestMatchers("/api/route").hasRole("HOSPITAL_STAFF")
                .requestMatchers("/api/hospitals").hasRole("HOSPITAL_STAFF")

                // ── Driver-only endpoints ─────────────────────────────────
                .requestMatchers("/api/transit/**").hasRole("DRIVER")

                // ── Catch-all: require authentication ─────────────────────
                .anyRequest().authenticated()
            )

            // Register our JWT filter before the default username/password filter
            .authenticationProvider(authenticationProvider())
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)

            // Allow H2 console frames (dev only)
            .headers(headers -> headers.frameOptions(fo -> fo.sameOrigin()));

        return http.build();
    }
}
