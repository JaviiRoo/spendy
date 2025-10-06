package com.rodsan.app.gastos.dto;

import com.rodsan.app.gastos.model.User;
import com.rodsan.app.gastos.model.Expense;
import com.rodsan.app.gastos.model.Notification;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public class DashboardDTO {

    private User user;
    private BigDecimal totalExpenses;
    private Map<String, BigDecimal> expensesByCategory;
    private List<Expense> latestExpenses;
    private List<Notification> notifications; // opcional

    // getters y setters
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public BigDecimal getTotalExpenses() { return totalExpenses; }
    public void setTotalExpenses(BigDecimal totalExpenses) { this.totalExpenses = totalExpenses; }

    public Map<String, BigDecimal> getExpensesByCategory() { return expensesByCategory; }
    public void setExpensesByCategory(Map<String, BigDecimal> expensesByCategory) { this.expensesByCategory = expensesByCategory; }

    public List<Expense> getLatestExpenses() { return latestExpenses; }
    public void setLatestExpenses(List<Expense> latestExpenses) { this.latestExpenses = latestExpenses; }

    public List<Notification> getNotifications() { return notifications; }
    public void setNotifications(List<Notification> notifications) { this.notifications = notifications; }
}
