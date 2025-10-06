package com.rodsan.app.gastos.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.rodsan.app.gastos.model.Expense;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {
List<Expense> findAllByOrderByDateDesc();

Page<Expense> findAll(Pageable pageable);
}