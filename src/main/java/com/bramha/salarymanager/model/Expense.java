package com.bramha.salarymanager.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
public class Expense {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    @NotNull
    private LocalDate date;
    @NotBlank
    private String category;
    @NotBlank
    private String description;
    @NotNull
    @DecimalMin("0.01")
    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    private String paymentMode = "CASH";

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long x) {
        userId = x;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate x) {
        date = x;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String x) {
        category = x;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String x) {
        description = x;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal x) {
        amount = x;
    }

    public String getPaymentMode() {
        return paymentMode;
    }

    public void setPaymentMode(String x) {
        paymentMode = x;
    }
}
