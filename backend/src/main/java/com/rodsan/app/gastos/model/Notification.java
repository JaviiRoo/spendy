package com.rodsan.app.gastos.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId; // propietario

    private String message;

    private boolean readFlag = false;

    private LocalDateTime createdAt = LocalDateTime.now();

    // getters & setters
    public Long getId(){return id;}
    public void setId(Long id){this.id = id;}
    public Long getUserId(){return userId;}
    public void setUserId(Long userId){this.userId = userId;}
    public String getMessage(){return message;}
    public void setMessage(String message){this.message = message;}
    public boolean isReadFlag(){return readFlag;}
    public void setReadFlag(boolean readFlag){this.readFlag = readFlag;}
    public LocalDateTime getCreatedAt(){return createdAt;}
    public void setCreatedAt(LocalDateTime createdAt){this.createdAt = createdAt;}
}
