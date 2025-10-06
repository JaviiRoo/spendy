package com.rodsan.app.gastos.controller;

import com.rodsan.app.gastos.dto.DashboardDTO;
import com.rodsan.app.gastos.model.Expense;
import com.rodsan.app.gastos.model.User;
import com.rodsan.app.gastos.model.Notification;
import com.rodsan.app.gastos.repository.ExpenseRepository;
import com.rodsan.app.gastos.repository.UserRepository;
import com.rodsan.app.gastos.repository.NotificationRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    @Autowired
    private UserRepository userRepo;

    @Autowired
    private ExpenseRepository expenseRepo;

    @Autowired
    private NotificationRepository notificationRepo;

    @GetMapping("/{userId}")
    public DashboardDTO getDashboard(@PathVariable Long userId) {

        DashboardDTO dto = new DashboardDTO();

        // Usuario
        User user = userRepo.findById(userId).orElse(null);
        dto.setUser(user);

        // Gastos totales y por categoría
        List<Expense> expenses = expenseRepo.findAll().stream()
                .filter(e -> e.getUserId().equals(userId))
                .collect(Collectors.toList());

        BigDecimal total = expenses.stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        dto.setTotalExpenses(total);

        Map<String, BigDecimal> byCategory = expenses.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getCategory() != null ? e.getCategory() : "Sin categoría",
                        Collectors.reducing(BigDecimal.ZERO, Expense::getAmount, BigDecimal::add)
                ));

        dto.setExpensesByCategory(byCategory);

        // Últimos 5 gastos
        List<Expense> latest = expenses.stream()
                .sorted(Comparator.comparing(Expense::getDate).reversed())
                .limit(5)
                .collect(Collectors.toList());

        dto.setLatestExpenses(latest);

        // Notificaciones
        List<Notification> notifications = notificationRepo.findAll().stream()
                .filter(n -> n.getUserId().equals(userId))
                .collect(Collectors.toList());

        dto.setNotifications(notifications);

        return dto;
    }
}
