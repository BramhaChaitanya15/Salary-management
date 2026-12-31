package com.bramha.salarymanager.repo;

import com.bramha.salarymanager.model.Budget;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

public interface BudgetRepository extends JpaRepository<Budget, Long> {
    Optional<Budget> findByUserIdAndYearValueAndMonthValue(Long userId, int yearValue, int monthValue);

    List<Budget> findByUserId(Long userId);
}
