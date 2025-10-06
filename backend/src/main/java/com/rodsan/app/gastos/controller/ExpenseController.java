package com.rodsan.app.gastos.controller;

import com.rodsan.app.gastos.model.Expense;
import com.rodsan.app.gastos.repository.ExpenseRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import jakarta.validation.Valid;
import java.io.IOException;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.net.URI;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;

import com.rodsan.app.gastos.model.User;
import com.rodsan.app.gastos.model.Notification;
import com.rodsan.app.gastos.repository.UserRepository;
import com.rodsan.app.gastos.repository.NotificationRepository;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Controller;


@RestController
@RequestMapping("/api/expenses")
@CrossOrigin(origins = "http://localhost:5173")
public class ExpenseController {

    private static final Logger log = LoggerFactory.getLogger(ExpenseController.class);

    private final ExpenseRepository repo;

    @Autowired
    private final UserRepository userRepo;

    @Autowired
    private final NotificationRepository notifRepo;
    

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    public ExpenseController(ExpenseRepository repo, UserRepository userRepo, NotificationRepository notifRepo) {
        this.repo = repo;
        this.userRepo = userRepo;
        this.notifRepo = notifRepo;
    }

    // Se ejecuta después de inyectar @Value y otros beans
    @PostConstruct
    public void init() {
        try {
            Path path = Paths.get(uploadDir);
            if (!Files.exists(path)) {
                Files.createDirectories(path);
                log.info("Carpeta de uploads creada en: {}", path.toAbsolutePath());
            } else {
                log.info("Carpeta de uploads ya existe en: {}", path.toAbsolutePath());
            }
        } catch (Exception e) {
            log.error("No se pudo crear la carpeta uploads (init): {}", e.getMessage(), e);
        }
    }

    // Helpers para parsear parámetros de forma tolerante
    private Optional<BigDecimal> parseBigDecimalParam(String s) {
        if (s == null || s.isBlank()) return Optional.empty();
        try {
            return Optional.of(new BigDecimal(s));
        } catch (NumberFormatException ex) {
            return Optional.empty();
        }
    }

    private Optional<LocalDate> parseDateParam(String s) {
        if (s == null || s.isBlank()) return Optional.empty();
        try {
            return Optional.of(LocalDate.parse(s));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    @GetMapping
    public List<Expense> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String min,
            @RequestParam(required = false) String max,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false, defaultValue = "date") String sort,
            @RequestParam(required = false, defaultValue = "desc") String direction
    ) {
        Optional<BigDecimal> minOpt = parseBigDecimalParam(min);
        Optional<BigDecimal> maxOpt = parseBigDecimalParam(max);
        Optional<LocalDate> fromOpt = parseDateParam(from);
        Optional<LocalDate> toOpt = parseDateParam(to);

        List<Expense> all = repo.findAllByOrderByDateDesc();

        return all.stream()
                .filter(e -> category == null || category.isBlank() || (e.getCategory() != null && e.getCategory().equalsIgnoreCase(category)))
                .filter(e -> minOpt.isEmpty() || (e.getAmount() != null && e.getAmount().compareTo(minOpt.get()) >= 0))
                .filter(e -> maxOpt.isEmpty() || (e.getAmount() != null && e.getAmount().compareTo(maxOpt.get()) <= 0))
                .filter(e -> {
                    if (fromOpt.isEmpty() && toOpt.isEmpty()) return true;
                    LocalDate d = e.getDate();
                    if (d == null) return false;
                    if (fromOpt.isPresent() && d.isBefore(fromOpt.get())) return false;
                    if (toOpt.isPresent() && d.isAfter(toOpt.get())) return false;
                    return true;
                })
                .sorted((a, b) -> {
                    int cmp = 0;
                    if ("amount".equalsIgnoreCase(sort)) {
                        cmp = a.getAmount().compareTo(b.getAmount());
                    } else { // date
                        cmp = a.getDate().compareTo(b.getDate());
                    }
                    return "desc".equalsIgnoreCase(direction) ? -cmp : cmp;
                })
                .collect(Collectors.toList());
    }


    @GetMapping("/{id}")
    public ResponseEntity<Expense> getOne(@PathVariable Long id) {
        return repo.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody Expense e) {
    Expense saved = repo.save(e);

     // generar notificación si aplica
    try {
        if (saved.getUserId() != null) {
            userRepo.findById(saved.getUserId()).ifPresent(user -> {
                if (user.getMonthlyBudget() != null) {
                    // calcular total gastos del mismo mes para este user
                    java.time.LocalDate d = saved.getDate();
                    if (d != null) {
                        java.time.LocalDate monthStart = d.withDayOfMonth(1);
                        java.time.LocalDate monthEnd = monthStart.plusMonths(1).minusDays(1);
                        List<Expense> userExpenses = repo.findAll().stream()
                                .filter(x -> saved.getUserId().equals(x.getUserId()))
                                .filter(x -> x.getDate()!=null && !x.getDate().isBefore(monthStart) && !x.getDate().isAfter(monthEnd))
                                .collect(Collectors.toList());
                        java.math.BigDecimal total = userExpenses.stream()
                                .map(x -> x.getAmount() == null ? java.math.BigDecimal.ZERO : x.getAmount())
                                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);

                        if (total.compareTo(user.getMonthlyBudget()) > 0) {
                            Notification n = new Notification();
                            n.setUserId(user.getId());
                            n.setMessage("Has superado tu presupuesto mensual (" + user.getMonthlyBudget() + "). Total mes: " + total);
                            notifRepo.save(n);
                        }
                    }
                }
            });
        }
    } catch (Exception ex) {
        // no bloquear creación si la notificación falla
        ex.printStackTrace();
    }

    return ResponseEntity.created(URI.create("/api/expenses/" + saved.getId())).body(saved);
    }


    @PostMapping("/import")
    public ResponseEntity<Map<String, Object>> importCsv(@RequestParam("file") MultipartFile file) {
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

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @Valid @RequestBody Expense e) {
        return repo.findById(id).map(existing -> {
            existing.setDescription(e.getDescription());
            existing.setAmount(e.getAmount());
            existing.setDate(e.getDate());
            existing.setCategory(e.getCategory());
            existing.setTags(e.getTags());
            repo.save(existing);
            return ResponseEntity.ok(existing);
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (repo.existsById(id)) {
            repo.findById(id).ifPresent(exp -> {
                if (exp.getReceiptFilename() != null) {
                    try { Files.deleteIfExists(Paths.get(uploadDir).resolve(exp.getReceiptFilename())); } catch (Exception ex) { /* ignorar */ }
                }
            });
            repo.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping(value = "/export", produces = "text/csv")
    public ResponseEntity<String> exportCsv(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String min,
            @RequestParam(required = false) String max,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false, defaultValue = "date") String sort,
            @RequestParam(required = false, defaultValue = "desc") String direction
    ) {
        try {
            List<Expense> list = list(category, min, max, from, to, sort, direction);

            StringBuilder sb = new StringBuilder();
            sb.append("id,description,amount,date,category,receiptFilename\n");
            for (Expense e : list) {
                sb.append(safeCsv(String.valueOf(e.getId()))).append(",");
                sb.append(safeCsv(e.getDescription())).append(",");
                sb.append(e.getAmount() != null ? e.getAmount().toString() : "").append(",");
                sb.append(e.getDate() != null ? e.getDate().toString() : "").append(",");
                sb.append(safeCsv(e.getCategory())).append(",");
                sb.append(safeCsv(e.getReceiptFilename())).append("\n");
            }

            HttpHeaders headers = new HttpHeaders();
            headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"expenses.csv\"");
            headers.set(HttpHeaders.CONTENT_TYPE, "text/csv; charset=UTF-8");
            return ResponseEntity.ok().headers(headers).body(sb.toString());
        } catch (Exception ex) {
            log.error("Error generando CSV", ex);
            return ResponseEntity.status(500).body("Error generando CSV: " + ex.getMessage());
        }
    }

    private String safeCsv(String s) {
        if (s == null) return "";
        String out = s.replace("\"", "\"\"");
        if (out.contains(",") || out.contains("\"") || out.contains("\n")) {
            return "\"" + out + "\"";
        }
        return out;
    }

    @PostMapping("/{id}/receipt")
    public ResponseEntity<?> uploadReceipt(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        log.info("Llamada a uploadReceipt para expense id={}, fileName={}, contentType={}", id, file != null ? file.getOriginalFilename() : "null", file != null ? file.getContentType() : "null");
        return repo.findById(id).map(exp -> {
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Archivo vacío"));
            }
            String contentType = file.getContentType() != null ? file.getContentType() : "";
            if (!contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Solo se permiten imágenes"));
            }
            String original = Paths.get(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename()).getFileName().toString();
            String ext = "";
            int i = original.lastIndexOf('.');
            if (i > 0) ext = original.substring(i);
            String fname = System.currentTimeMillis() + "_" + UUID.randomUUID().toString() + ext;
            try {
                Path target = Paths.get(uploadDir).resolve(fname);
                Files.createDirectories(target.getParent());
                Files.write(target, file.getBytes(), StandardOpenOption.CREATE_NEW);
                if (exp.getReceiptFilename() != null) {
                    try { Files.deleteIfExists(Paths.get(uploadDir).resolve(exp.getReceiptFilename())); } catch (Exception ex) { /* ignore */ }
                }
                exp.setReceiptFilename(fname);
                repo.save(exp);
                log.info("Recibo subido exitosamente para expense id={}, filename={}", id, fname);
                return ResponseEntity.ok(Map.of("receiptFilename", fname));
            } catch (IOException e) {
                log.error("Error escribiendo archivo", e);
                return ResponseEntity.status(500).body(Map.of("error", "No se pudo guardar archivo"));
            }
        }).orElseGet(() -> {
            log.warn("Expense no encontrado para id={}", id);
            return ResponseEntity.notFound().build();
        });
    }

    @GetMapping("/page")
        public ResponseEntity<Map<String,Object>> page(
        @RequestParam(required = false) String page,
        @RequestParam(required = false) String size,
        @RequestParam(required = false, defaultValue = "date") String sort,
        @RequestParam(required = false, defaultValue = "desc") String direction,
        @RequestParam(required = false) String tag,
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String min,
        @RequestParam(required = false) String max,
        @RequestParam(required = false) String from,
        @RequestParam(required = false) String to
        ) {
    try {
        // parse page & size de forma tolerante
        int pageNum = 0;
        int pageSize = 10;
        try { pageNum = page != null ? Integer.parseInt(page) : 0; } catch (Exception ex) { pageNum = 0; }
        try { pageSize = size != null ? Integer.parseInt(size) : 10; } catch (Exception ex) { pageSize = 10; }
        if (pageNum < 0) pageNum = 0;
        if (pageSize <= 0) pageSize = 10;

        // obtener todos (ordenados por fecha desc como base)
        List<Expense> all = repo.findAllByOrderByDateDesc();

        // aplicar filtros
        Optional<BigDecimal> minOpt = parseBigDecimalParam(min);
        Optional<BigDecimal> maxOpt = parseBigDecimalParam(max);
        Optional<LocalDate> fromOpt = parseDateParam(from);
        Optional<LocalDate> toOpt = parseDateParam(to);

        List<Expense> filtered = all.stream()
                .filter(e -> category == null || category.isBlank() || (e.getCategory() != null && e.getCategory().equalsIgnoreCase(category)))
                .filter(e -> {
                    if (tag == null || tag.isBlank()) return true;
                    List<String> tags = e.getTagsList(); // helper en Expense
                    return tags.stream().anyMatch(t -> t.equalsIgnoreCase(tag));
                })
                .filter(e -> minOpt.isEmpty() || (e.getAmount() != null && e.getAmount().compareTo(minOpt.get()) >= 0))
                .filter(e -> maxOpt.isEmpty() || (e.getAmount() != null && e.getAmount().compareTo(maxOpt.get()) <= 0))
                .filter(e -> {
                    if (fromOpt.isEmpty() && toOpt.isEmpty()) return true;
                    LocalDate d = e.getDate();
                    if (d == null) return false;
                    if (fromOpt.isPresent() && d.isBefore(fromOpt.get())) return false;
                    if (toOpt.isPresent() && d.isAfter(toOpt.get())) return false;
                    return true;
                })
                .collect(Collectors.toList());

        // ordenar según sort & direction
        Comparator<Expense> comparator;
        if ("amount".equalsIgnoreCase(sort)) {
            comparator = Comparator.comparing(e -> e.getAmount() != null ? e.getAmount() : BigDecimal.ZERO);
        } else { // date por defecto
            comparator = Comparator.comparing(e -> e.getDate() != null ? e.getDate() : LocalDate.MIN);
        }
        if ("desc".equalsIgnoreCase(direction)) comparator = comparator.reversed();
        filtered.sort(comparator);

        // paginar manualmente
        int totalElements = filtered.size();
        int totalPages = (int) Math.ceil((double) totalElements / pageSize);
        int fromIndex = pageNum * pageSize;
        int toIndex = Math.min(fromIndex + pageSize, totalElements);
        List<Expense> content = new ArrayList<>();
        if (fromIndex < totalElements) {
            content = filtered.subList(fromIndex, toIndex);
        } // si fromIndex >= totalElements devolvemos lista vacía

        // normalizar amounts a número si hace falta (no obligatorio aquí)
        // preparar respuesta
        Map<String, Object> resp = new HashMap<>();
        resp.put("content", content);
        resp.put("page", pageNum);
        resp.put("size", pageSize);
        resp.put("totalPages", totalPages);
        resp.put("totalElements", totalElements);

        return ResponseEntity.ok(resp);
    } catch (Exception ex) {
        log.error("Error en /api/expenses/page", ex);
        Map<String, Object> err = new HashMap<>();
        err.put("error", "Error procesando la petición: " + ex.getMessage());
        return ResponseEntity.status(500).body(err);
    }
}}
