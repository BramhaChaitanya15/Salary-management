package com.bramha.salarymanager.web;

import com.bramha.salarymanager.model.AppUser;
import com.bramha.salarymanager.repo.*;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AppUserRepository users;
    private final BudgetRepository budgets;
    private final ExpenseRepository expenses;
    private final AccountBalanceRepository accounts;

    public AuthController(AppUserRepository users, BudgetRepository budgets,
            ExpenseRepository expenses, AccountBalanceRepository accounts) {
        this.users = users;
        this.budgets = budgets;
        this.expenses = expenses;
        this.accounts = accounts;
    }

    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody Map<String, String> body, HttpSession session) {
        String username = String.valueOf(body.getOrDefault("username", "")).trim().toLowerCase();
        String password = String.valueOf(body.getOrDefault("password", ""));
        String displayName = String.valueOf(body.getOrDefault("displayName", username)).trim();

        if (username.length() < 3 || password.length() < 4) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Username (min 3 chars) and password (min 4 chars) required");
        }
        if (users.findByUsername(username).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already exists");
        }

        AppUser u = new AppUser();
        u.username = username;
        u.passwordHash = hash(password);
        u.displayName = displayName.isEmpty() ? username : displayName;
        users.save(u);

        session.setAttribute("USER_ID", u.id);
        return Map.of("id", u.id, "username", u.username, "displayName", u.displayName);
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body, HttpSession session) {
        String username = String.valueOf(body.getOrDefault("username", "")).trim().toLowerCase();
        String password = String.valueOf(body.getOrDefault("password", ""));

        AppUser u = users.findByUsername(username)
                .filter(user -> user.passwordHash.equals(hash(password)))
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));

        session.setAttribute("USER_ID", u.id);
        return Map.of("id", u.id, "username", u.username, "displayName", u.displayName);
    }

    @PostMapping("/logout")
    public void logout(HttpSession session) {
        session.invalidate();
    }

    @GetMapping("/me")
    public Map<String, Object> me(HttpSession session) {
        Long uid = (Long) session.getAttribute("USER_ID");
        if (uid == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        AppUser u = users.findById(uid).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));

        Map<String, Object> res = new HashMap<>();
        res.put("id", u.id);
        res.put("username", u.username);
        res.put("displayName", u.displayName);
        res.put("avatar", u.avatar != null ? u.avatar : "");
        return res;
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(@RequestBody Map<String, String> body, HttpSession session) {
        Long uid = (Long) session.getAttribute("USER_ID");
        if (uid == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");
        AppUser u = users.findById(uid).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));

        String newDisplay = String.valueOf(body.getOrDefault("displayName", "")).trim();
        String newUser = String.valueOf(body.getOrDefault("username", "")).trim().toLowerCase();
        String newPass = String.valueOf(body.getOrDefault("password", ""));
        String newAvatar = body.get("avatar");

        if (newUser.length() < 3) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username must be at least 3 characters");
        }
        if (!newUser.equals(u.username) && users.findByUsername(newUser).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already taken");
        }

        u.displayName = newDisplay.isEmpty() ? newUser : newDisplay;
        u.username = newUser;
        if (!newPass.isEmpty()) {
            if (newPass.length() < 4) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New password must be at least 4 characters");
            }
            u.passwordHash = hash(newPass);
        }
        if (newAvatar != null) {
            u.avatar = newAvatar;
        }

        users.save(u);
        return me(session);
    }

    @DeleteMapping("/delete-account")
    @Transactional
    public ResponseEntity<Void> deleteAccount(HttpSession session) {
        Long uid = (Long) session.getAttribute("USER_ID");
        if (uid == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not logged in");

        expenses.deleteAll(expenses.findByUserId(uid));
        budgets.deleteAll(budgets.findByUserId(uid));
        accounts.findByUserId(uid).ifPresent(accounts::delete);
        users.deleteById(uid);

        session.invalidate();
        return ResponseEntity.noContent().build();
    }

    private String hash(String raw) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] bytes = md.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
