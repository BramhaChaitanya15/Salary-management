package com.bramha.salarymanager.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = { "userId", "yearValue", "monthValue" }))
public class Budget {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    public Long userId;
    public int yearValue;
    public int monthValue;

    @Column(precision = 12, scale = 2)
    public BigDecimal salary = new BigDecimal("39100"), rent = new BigDecimal("10000"), home = new BigDecimal("12000"),
            savings = new BigDecimal("7000");
}
