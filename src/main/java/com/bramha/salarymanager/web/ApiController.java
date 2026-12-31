package com.bramha.salarymanager.web;

import com.bramha.salarymanager.model.*;
import com.bramha.salarymanager.repo.*;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final ExpenseRepository expenses;
    private final BudgetRepository budgets;
    private final AccountBalanceRepository accounts;

    public ApiController(ExpenseRepository expenses, BudgetRepository budgets, AccountBalanceRepository accounts) {
        this.expenses = expenses;
        this.budgets = budgets;
        this.accounts = accounts;
    }

    private Long uid(HttpSession session) {
        Long id = (Long) session.getAttribute("USER_ID");
        if (id == null)
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Please log in");
        return id;
    }

    @GetMapping("/expenses")
    public List<Expense> list(@RequestParam int year, @RequestParam int month, HttpSession session) {
        Long userId = uid(session);
        YearMonth ym = yearMonth(year, month);
        return expenses.findByUserIdAndDateBetweenOrderByDateAscIdAsc(userId, ym.atDay(1), ym.atEndOfMonth());
    }

    @PostMapping("/expenses")
    public Expense add(@Valid @RequestBody Expense expense, HttpSession session) {
        Long userId = uid(session);
        expense.setUserId(userId);
        if (expense.getPaymentMode() == null || expense.getPaymentMode().isBlank()) {
            expense.setPaymentMode("CASH");
        }
        Expense saved = expenses.save(expense);
        adjustAccount(userId, saved.getPaymentMode(), saved.getAmount().negate());
        return saved;
    }

    @PutMapping("/expenses/{id}")
    public Expense edit(@PathVariable Long id, @Valid @RequestBody Expense updated, HttpSession session) {
        Long userId = uid(session);
        Expense old = expenses.findById(id)
                .filter(e -> userId.equals(e.getUserId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        adjustAccount(userId, old.getPaymentMode(), old.getAmount());

        String newMode = (updated.getPaymentMode() == null || updated.getPaymentMode().isBlank())
                ? "CASH"
                : updated.getPaymentMode();
        old.setDate(updated.getDate());
        old.setCategory(updated.getCategory());
        old.setDescription(updated.getDescription());
        old.setAmount(updated.getAmount());
        old.setPaymentMode(newMode);

        Expense saved = expenses.save(old);
        adjustAccount(userId, saved.getPaymentMode(), saved.getAmount().negate());
        return saved;
    }

    @DeleteMapping("/expenses/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, HttpSession session) {
        Long userId = uid(session);
        Expense old = expenses.findById(id)
                .filter(e -> userId.equals(e.getUserId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));

        adjustAccount(userId, old.getPaymentMode(), old.getAmount());
        expenses.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/budget")
    public Budget budget(@RequestParam int year, @RequestParam int month, HttpSession session) {
        Long userId = uid(session);
        yearMonth(year, month);
        return budgets.findByUserIdAndYearValueAndMonthValue(userId, year, month).orElseGet(() -> {
            Budget b = new Budget();
            b.userId = userId;
            b.yearValue = year;
            b.monthValue = month;
            return b;
        });
    }

    @PutMapping("/budget")
    public Budget update(@RequestParam int year, @RequestParam int month, @RequestBody Budget input,
            HttpSession session) {
        Long userId = uid(session);
        yearMonth(year, month);
        Budget b = budgets.findByUserIdAndYearValueAndMonthValue(userId, year, month).orElseGet(() -> {
            Budget nb = new Budget();
            nb.userId = userId;
            nb.yearValue = year;
            nb.monthValue = month;
            return nb;
        });
        if (input.salary == null || input.rent == null || input.home == null || input.savings == null
                || input.salary.signum() < 0 || input.rent.signum() < 0 || input.home.signum() < 0
                || input.savings.signum() < 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amounts must be nonnegative");
        b.salary = input.salary;
        b.rent = input.rent;
        b.home = input.home;
        b.savings = input.savings;
        return budgets.save(b);
    }

    @GetMapping("/budgets")
    public List<Budget> listBudgets(HttpSession session) {
        Long userId = uid(session);
        return budgets.findByUserId(userId).stream()
                .sorted(Comparator.comparingInt((Budget b) -> b.yearValue)
                        .thenComparingInt(b -> b.monthValue).reversed())
                .toList();
    }

    @DeleteMapping("/budgets/{id}")
    public ResponseEntity<Void> deleteBudget(@PathVariable Long id, HttpSession session) {
        Long userId = uid(session);
        Budget b = budgets.findById(id)
                .filter(item -> userId.equals(item.userId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        budgets.delete(b);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/overall-savings")
    public Map<String, BigDecimal> overallSavings(HttpSession session) {
        Long userId = uid(session);
        BigDecimal netBudget = budgets.findByUserId(userId).stream()
                .map(b -> b.salary.subtract(b.rent).subtract(b.home))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalSpent = expenses.findByUserId(userId).stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return Map.of("overallSavings", netBudget.subtract(totalSpent));
    }

    @GetMapping("/accounts")
    public AccountBalance getAccounts(HttpSession session) {
        Long userId = uid(session);
        return accounts.findByUserId(userId).orElseGet(() -> {
            AccountBalance ab = new AccountBalance();
            ab.userId = userId;
            return accounts.save(ab);
        });
    }

    @PutMapping("/accounts")
    public AccountBalance updateAccounts(@RequestBody AccountBalance input, HttpSession session) {
        Long userId = uid(session);
        AccountBalance a = getAccounts(session);
        if (input.cash == null || input.bob == null || input.sbi == null || input.airtelUpi == null
                || input.cash.signum() < 0 || input.bob.signum() < 0 || input.sbi.signum() < 0
                || input.airtelUpi.signum() < 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amounts must be nonnegative");

        a.cash = input.cash;
        a.bob = input.bob;
        a.sbi = input.sbi;
        a.airtelUpi = input.airtelUpi;
        if (input.bank1Name != null && !input.bank1Name.isBlank())
            a.bank1Name = input.bank1Name.trim();
        if (input.bank2Name != null && !input.bank2Name.isBlank())
            a.bank2Name = input.bank2Name.trim();
        if (input.bank3Name != null && !input.bank3Name.isBlank())
            a.bank3Name = input.bank3Name.trim();
        return accounts.save(a);
    }

    @PostMapping("/accounts/transfer")
    public AccountBalance transfer(@RequestBody Map<String, Object> input, HttpSession session) {
        Long userId = uid(session);
        String from = String.valueOf(input.get("from"));
        String to = String.valueOf(input.get("to"));
        BigDecimal amount;
        try {
            amount = new BigDecimal(String.valueOf(input.get("amount")));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid amount");
        }

        if (from.equals(to))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Source and destination must be different");
        if (amount.signum() <= 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount must be greater than zero");

        adjustAccount(userId, from, amount.negate());
        adjustAccount(userId, to, amount);
        return getAccounts(session);
    }

    private void adjustAccount(Long userId, String mode, BigDecimal delta) {
        if (mode == null || delta == null)
            return;
        AccountBalance a = accounts.findByUserId(userId).orElseGet(() -> {
            AccountBalance ab = new AccountBalance();
            ab.userId = userId;
            return accounts.save(ab);
        });
        switch (mode) {
            case "CASH" -> a.cash = a.cash.add(delta);
            case "BOB" -> a.bob = a.bob.add(delta);
            case "SBI" -> a.sbi = a.sbi.add(delta);
            case "AIRTEL_UPI" -> a.airtelUpi = a.airtelUpi.add(delta);
        }
        accounts.save(a);
    }

    private YearMonth yearMonth(int year, int month) {
        try {
            return YearMonth.of(year, month);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid month");
        }
    }
}
