package com.bramha.salarymanager.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

@Entity
public class AppUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @NotBlank
    @Column(unique = true)
    public String username;

    @NotBlank
    public String passwordHash;

    public String displayName;

    @Column(columnDefinition = "NVARCHAR(MAX)")
    public String avatar;
}
