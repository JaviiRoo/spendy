package com.rodsan.app.gastos.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.rodsan.app.gastos.model.Expense;
import com.rodsan.app.gastos.repository.ExpenseRepository;

import java.math.BigDecimal;
import java.time.LocalDate;

@Configuration
public class DataLoader {
@Bean
CommandLineRunner init(ExpenseRepository repo){
return args -> {
repo.save(create("Alquiler","Housing",new BigDecimal("450.00"),LocalDate.now().minusDays(3)));
repo.save(create("Café","Comida",new BigDecimal("1.90"),LocalDate.now().minusDays(1)));
repo.save(create("Compra supermercado","Comida",new BigDecimal("30.25"),LocalDate.now().minusDays(7)));
};
}
private Expense create(String desc, String cat, BigDecimal amount, LocalDate date){
Expense e = new Expense();
e.setDescription(desc); e.setCategory(cat); e.setAmount(amount); e.setDate(date);
return e;
}
}