package com.lifegraph.controller;

import com.lifegraph.model.User;
import com.lifegraph.model.Role;
import com.lifegraph.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String email = credentials.get("email");
        String password = credentials.get("password");

        if (email == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email and password are required"));
        }

        Optional<User> userOpt = userRepository.findByEmail(email);

        if (userOpt.isPresent() && userOpt.get().getPassword().equals(password)) {
            User user = userOpt.get();
            // Create a safe DTO-like response (don't send password back)
            Map<String, Object> response = new HashMap<>();
            response.put("id", user.getId());
            response.put("email", user.getEmail());
            response.put("name", user.getName());
            response.put("role", user.getRole().name());
            response.put("hospitalId", user.getHospitalId());

            return ResponseEntity.ok(response);
        }

        return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String email    = body.get("email");
        String password = body.get("password");
        String name     = body.get("name");
        String roleStr  = body.get("role");

        // Validate required fields
        if (email == null || email.isBlank() ||
            password == null || password.isBlank() ||
            name == null || name.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "name, email, and password are required"));
        }

        if (password.length() < 6) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Password must be at least 6 characters"));
        }

        // Duplicate check — return 409 Conflict
        if (userRepository.findByEmail(email).isPresent()) {
            return ResponseEntity.status(409)
                    .body(Map.of("error", "An account with this email already exists"));
        }

        // Parse role — default to HOSPITAL_STAFF
        Role role;
        try {
            role = (roleStr != null && !roleStr.isBlank())
                    ? Role.valueOf(roleStr.toUpperCase())
                    : Role.HOSPITAL_STAFF;
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Invalid role. Must be HOSPITAL_STAFF or DRIVER"));
        }

        User user = new User(email, password, name, role, null);
        User saved = userRepository.save(user);

        Map<String, Object> response = new HashMap<>();
        response.put("id", saved.getId());
        response.put("email", saved.getEmail());
        response.put("name", saved.getName());
        response.put("role", saved.getRole().name());
        response.put("hospitalId", saved.getHospitalId());

        // HTTP 201 Created
        return ResponseEntity.status(201).body(response);
    }
}
