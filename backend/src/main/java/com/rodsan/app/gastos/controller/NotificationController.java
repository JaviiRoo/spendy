package com.rodsan.app.gastos.controller;

import com.rodsan.app.gastos.model.Notification;
import com.rodsan.app.gastos.repository.NotificationRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:5173")
public class NotificationController {
    private final NotificationRepository repo;
    public NotificationController(NotificationRepository repo){ this.repo = repo; }

    @GetMapping("/user/{userId}")
    public List<Notification> forUser(@PathVariable Long userId){
        return repo.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @PostMapping("/{id}/read")
    public ResponseEntity<?> markRead(@PathVariable Long id){
        return repo.findById(id).map(n -> {
            n.setReadFlag(true);
            repo.save(n);
            return ResponseEntity.ok().build();
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/user/{userId}/unreadCount")
    public ResponseEntity<Long> unreadCount(@PathVariable Long userId){
        long c = repo.countByUserIdAndReadFlagFalse(userId);
        return ResponseEntity.ok(c);
    }
}
