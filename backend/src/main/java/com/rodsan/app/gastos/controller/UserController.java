package com.rodsan.app.gastos.controller;

import com.rodsan.app.gastos.model.User;
import com.rodsan.app.gastos.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.net.URI;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {

    private static final Logger log = LoggerFactory.getLogger(UserController.class);

    private final UserRepository repo;

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    public UserController(UserRepository repo) {
        this.repo = repo;
    }

    @PostConstruct
    public void init() {
        try {
            Path p = Paths.get(uploadDir);
            if (!Files.exists(p)) {
                Files.createDirectories(p);
                log.info("Carpeta uploads creada: {}", p.toAbsolutePath());
            }
        } catch (Exception ex) {
            log.error("No se pudo crear carpeta uploads: {}", ex.getMessage(), ex);
        }
    }

    /* ---------------- basic CRUD ---------------- */

    @GetMapping
    public List<User> list() {
        return repo.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<User> getOne(@PathVariable Long id) {
        return repo.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<User> create(@RequestBody User u) {
        User saved = repo.save(u);
        return ResponseEntity.created(URI.create("/api/users/" + saved.getId())).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<User> update(@PathVariable Long id, @RequestBody User u) {
        return repo.findById(id).map(existing -> {
            existing.setName(u.getName());
            existing.setEmail(u.getEmail());
            existing.setMonthlyBudget(u.getMonthlyBudget());
            if (u.getAvatarFilename() != null) existing.setAvatarFilename(u.getAvatarFilename());
            repo.save(existing);
            return ResponseEntity.ok(existing);
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        return repo.findById(id).map(user -> {
            if (user.getAvatarFilename() != null) {
                try {
                    Files.deleteIfExists(Paths.get(uploadDir).resolve(user.getAvatarFilename()));
                } catch (Exception ex) {
                    log.warn("No se pudo borrar avatar al eliminar usuario {}: {}", id, ex.getMessage());
                }
            }
            repo.deleteById(id);
            return ResponseEntity.noContent().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    /* ---------------- upload via multipart/form-data ---------------- */
    // POST /api/users/{id}/avatar  (FormData key 'file')
    @PostMapping(value = "/{id}/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadAvatarMultipart(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        return repo.findById(id).map(user -> {
            if (file == null || file.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Archivo vacío"));
            }
            String contentType = Optional.ofNullable(file.getContentType()).orElse("");
            if (!contentType.startsWith("image/")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Solo se permiten imágenes"));
            }
            String original = Paths.get(Optional.ofNullable(file.getOriginalFilename()).orElse("file")).getFileName().toString();
            String ext = "";
            int i = original.lastIndexOf('.');
            if (i > 0) ext = original.substring(i);
            String fname = System.currentTimeMillis() + "_" + UUID.randomUUID().toString() + ext;
            try {
                Path target = Paths.get(uploadDir).resolve(fname);
                Files.createDirectories(target.getParent());
                Files.write(target, file.getBytes(), StandardOpenOption.CREATE_NEW);

                // borrar anterior avatar si existía
                if (user.getAvatarFilename() != null) {
                    try { Files.deleteIfExists(Paths.get(uploadDir).resolve(user.getAvatarFilename())); } catch (Exception ex) { /* ignorar */ }
                }

                user.setAvatarFilename(fname);
                repo.save(user);

                log.info("Avatar (multipart) subido para user {} -> {}", id, fname);
                return ResponseEntity.ok(Map.of("avatarFilename", fname));
            } catch (IOException e) {
                log.error("Error guardando avatar", e);
                return ResponseEntity.status(500).body(Map.of("error", "No se pudo guardar archivo"));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    /* ---------------- upload via base64 JSON (alternative, avoids multipart/CORS issues) ---------------- */
    // POST /api/users/{id}/avatarBase64  { data: "data:image/png;base64,AAA...", filename: "orig.png" }
    @PostMapping(value = "/{id}/avatarBase64", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> uploadAvatarBase64(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return repo.findById(id).map(user -> {
            String data = body.get("data");
            String filename = body.get("filename");
            if (data == null || data.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "No hay datos base64"));
            }
            try {
                String base64Part = data.contains(",") ? data.substring(data.indexOf(',') + 1) : data;
                byte[] bytes = Base64.getDecoder().decode(base64Part);

                String ext = "";
                if (filename != null && filename.contains(".")) {
                    ext = filename.substring(filename.lastIndexOf('.'));
                } else if (data.startsWith("data:image/")) {
                    String t = data.substring(5, data.indexOf(';')); // "image/png"
                    if (t.contains("/")) ext = "." + t.substring(t.indexOf('/') + 1);
                }

                String fname = System.currentTimeMillis() + "_" + UUID.randomUUID().toString() + ext;
                Path target = Paths.get(uploadDir).resolve(fname);
                Files.createDirectories(target.getParent());
                Files.write(target, bytes, StandardOpenOption.CREATE_NEW);

                // borrar anterior si existía
                if (user.getAvatarFilename() != null) {
                    try { Files.deleteIfExists(Paths.get(uploadDir).resolve(user.getAvatarFilename())); } catch (Exception ex) { /* ignorar */ }
                }

                user.setAvatarFilename(fname);
                repo.save(user);

                log.info("Avatar (base64) subido para user {} -> {}", id, fname);
                return ResponseEntity.ok(Map.of("avatarFilename", fname));
            } catch (IllegalArgumentException iae) {
                return ResponseEntity.badRequest().body(Map.of("error", "Base64 inválido"));
            } catch (Exception ex) {
                log.error("Error guardando avatar base64", ex);
                return ResponseEntity.status(500).body(Map.of("error", "Error guardando avatar"));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/avatar")
public ResponseEntity<Resource> getAvatar(@PathVariable Long id) {
    Optional<User> userOpt = repo.findById(id);
    if (userOpt.isEmpty()) {
        return ResponseEntity.notFound().build();
    }

    User user = userOpt.get();
    String fname = user.getAvatarFilename();
    if (fname == null || fname.isBlank()) {
        return ResponseEntity.notFound().build();
    }

    try {
        Path file = Paths.get(uploadDir).resolve(fname);
        Resource res = new UrlResource(file.toUri());
        if (!res.exists() || !res.isReadable()) {
            return ResponseEntity.notFound().build();
        }
        String contentType = Files.probeContentType(file);
        MediaType mt = contentType != null
                ? MediaType.parseMediaType(contentType)
                : MediaType.APPLICATION_OCTET_STREAM;
        return ResponseEntity.ok()
                .contentType(mt)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + fname + "\"")
                .body(res);
    } catch (Exception ex) {
        log.error("Error sirviendo avatar user {}: {}", id, ex.getMessage(), ex);
        return ResponseEntity.status(500).build();
    }
}
}