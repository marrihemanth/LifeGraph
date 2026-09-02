package com.lifegraph.controller;

import com.lifegraph.model.Role;
import com.lifegraph.model.User;
import com.lifegraph.repository.UserRepository;
import com.lifegraph.security.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/**
 * AuthController — public authentication endpoints.
 *
 * <p>Both {@code /login} and {@code /register} are explicitly permitted in
 * {@link com.lifegraph.config.SecurityConfig} and require no JWT.
 *
 * <p>On success, every response includes a signed JWT under the {@code "token"}
 * key. The frontend should store this in {@code localStorage} and attach it as
 * {@code Authorization: Bearer <token>} to all subsequent API requests.
 */
@RestController
@RequestMapping("/api/auth")
// Note: @CrossOrigin removed — CORS is now centralised in SecurityConfig.corsConfigurationSource()
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService      jwtService;

    public AuthController(UserRepository userRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService) {
        this.userRepository  = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService      = jwtService;
    }

    // ── POST /api/auth/login ─────────────────────────────────────────────────

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String email    = credentials.get("email");
        String password = credentials.get("password");

        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Email and password are required"));
        }

        Optional<User> userOpt = userRepository.findByEmail(email.trim().toLowerCase());

        if (userOpt.isEmpty()) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        User user = userOpt.get();

        // ── BCrypt comparison (timing-safe) ───────────────────────────────────
        if (!passwordEncoder.matches(password, user.getPassword())) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        // ── Issue JWT ─────────────────────────────────────────────────────────
        String token = jwtService.generateToken(user);

        Map<String, Object> response = new HashMap<>();
        response.put("token",      token);
        response.put("id",         user.getId());
        response.put("email",      user.getEmail());
        response.put("name",       user.getName());
        response.put("role",       user.getRole().name());
        response.put("hospitalId", user.getHospitalId());

        return ResponseEntity.ok(response);
    }

    // ── POST /api/auth/register ──────────────────────────────────────────────

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String email    = body.get("email");
        String password = body.get("password");
        String name     = body.get("name");
        String roleStr  = body.get("role");

        // ── Validate required fields ───────────────────────────────────────────
        if (email == null || email.isBlank()
                || password == null || password.isBlank()
                || name == null || name.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "name, email, and password are required"));
        }

        if (password.length() < 6) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Password must be at least 6 characters"));
        }

        // ── Duplicate check ────────────────────────────────────────────────────
        if (userRepository.findByEmail(email.trim().toLowerCase()).isPresent()) {
            return ResponseEntity.status(409)
                    .body(Map.of("error", "An account with this email already exists"));
        }

        // ── Parse role — default to HOSPITAL_STAFF ─────────────────────────────
        Role role;
        try {
            role = (roleStr != null && !roleStr.isBlank())
                    ? Role.valueOf(roleStr.toUpperCase())
                    : Role.HOSPITAL_STAFF;
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Invalid role. Must be HOSPITAL_STAFF or DRIVER"));
        }

        // ── Hash password with BCrypt before persisting ────────────────────────
        String hashedPassword = passwordEncoder.encode(password);

        User user  = new User(email.trim().toLowerCase(), hashedPassword, name.trim(), role, null);
        User saved = userRepository.save(user);

        // ── Issue JWT for immediate login after registration ───────────────────
        String token = jwtService.generateToken(saved);

        Map<String, Object> response = new HashMap<>();
        response.put("token",      token);
        response.put("id",         saved.getId());
        response.put("email",      saved.getEmail());
        response.put("name",       saved.getName());
        response.put("role",       saved.getRole().name());
        response.put("hospitalId", saved.getHospitalId());

        return ResponseEntity.status(201).body(response);
    }
}
