package com.rodsan.app.gastos.controller;

import com.rodsan.app.gastos.model.Expense;
import java.nio.charset.StandardCharsets;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.rodsan.app.gastos.repository.ExpenseRepository;
import java.net.URI;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

@RestController
@RequestMapping("/api")
public class ImportController {
    // Imports al top del fichero (si no existen)

    @Autowired
    private ExpenseRepository repo;


// Método a añadir (dentro de ExpenseController)
@PostMapping("/import")
public ResponseEntity<Map<String,Object>> importCsv(@RequestParam("file") MultipartFile file) {
    Map<String,Object> result = new HashMap<>();
    List<String> errors = new ArrayList<>();
    int created = 0;
    int skipped = 0;

    if (file == null || file.isEmpty()) {
        result.put("error", "Fichero vacío");
        return ResponseEntity.badRequest().body(result);
    }

    try (BufferedReader br = new BufferedReader(new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
        String header = br.readLine();
        if (header == null) {
            result.put("error", "CSV vacío");
            return ResponseEntity.badRequest().body(result);
        }
        // aceptar cabeceras flexibles (lowercase, trim)
        String[] cols = Arrays.stream(header.split(",")).map(String::trim).map(String::toLowerCase).toArray(String[]::new);

        // índices por nombre (buscar columnas)
        Map<String,Integer> idx = new HashMap<>();
        for (int i = 0; i < cols.length; i++) idx.put(cols[i], i);

        String line;
        int row = 1;
        while ((line = br.readLine()) != null) {
            row++;
            if (line.trim().isEmpty()) continue;
            String[] parts = line.split(",", -1); // permite campos vacíos
            try {
                String description = idx.containsKey("description") ? parts[idx.get("description")].trim() : "";
                String amountStr = idx.containsKey("amount") ? parts[idx.get("amount")].trim() : "0";
                String dateStr = idx.containsKey("date") ? parts[idx.get("date")].trim() : "";
                String category = idx.containsKey("category") ? parts[idx.get("category")].trim() : "";
                String tags = idx.containsKey("tags") ? parts[idx.get("tags")].trim() : "";

                if(description.isEmpty() || amountStr.isEmpty() || dateStr.isEmpty()){
                    skipped++;
                    continue;
                }

                BigDecimal amount;
                try {
                    amount = new BigDecimal(amountStr);
                } catch (NumberFormatException ex) {
                    errors.add("Fila " + row + ": importe inválido '" + amountStr + "'");
                    continue;
                }

                LocalDate date;
                try {
                    date = LocalDate.parse(dateStr);
                } catch (Exception ex) {
                    errors.add("Fila " + row + ": fecha inválida '" + dateStr + "' (esperado YYYY-MM-DD)");
                    continue;
                }

                Expense e = new Expense();
                e.setDescription(description);
                e.setAmount(amount);
                e.setDate(date);
                e.setCategory(category.isEmpty() ? null : category);
                e.setTags(tags.isEmpty() ? null : tags);
                repo.save(e);
                created++;
            } catch (Exception ex) {
                errors.add("Fila " + row + ": error procesando - " + ex.getMessage());
            }
        }
    } catch (Exception ex) {
        result.put("error", "Error leyendo fichero: " + ex.getMessage());
        return ResponseEntity.status(500).body(result);
    }

    result.put("created", created);
    result.put("skipped", skipped);
    result.put("errors", errors);
    return ResponseEntity.ok(result);
    }
}