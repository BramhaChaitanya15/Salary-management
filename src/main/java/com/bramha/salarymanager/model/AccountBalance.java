package com.bramha.salarymanager.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
public class AccountBalance {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(unique = true)
    public Long userId;

    public String bank1Name = "Bank 1 (BOB)";
    public String bank2Name = "Bank 2 (SBI)";
    public String bank3Name = "Bank 3 (Airtel UPI)";

    @Column(precision = 12, scale = 2)
    public BigDecimal cash = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    public BigDecimal bob = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    public BigDecimal sbi = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    public BigDecimal airtelUpi = BigDecimal.ZERO;
}
