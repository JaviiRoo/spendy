package com.rodsan.app.gastos.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

@Entity
@Table(name = "app_user")
public class User {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false)
    private String name;

    @Email
    private String email;

    /**
     * Presupuesto mensual global (opcional). Si es null => sin presupuesto.
     */
    @Column(precision = 14, scale = 2)
    private BigDecimal monthlyBudget;

    // nombre de fichero del avatar guardado en disco (uploads/)
    @Column(length = 255)
    private String avatarFilename;

    // getters & setters
    public Long getId(){ return id; }
    public void setId(Long id){ this.id = id; }

    public String getName(){ return name; }
    public void setName(String name){ this.name = name; }

    public String getEmail(){ return email; }
    public void setEmail(String email){ this.email = email; }

    public String getAvatarFilename(){ return avatarFilename; }
    public void setAvatarFilename(String avatarFilename){ this.avatarFilename = avatarFilename; }

    public BigDecimal getMonthlyBudget(){ return monthlyBudget; }
    public void setMonthlyBudget(BigDecimal monthlyBudget){ this.monthlyBudget = monthlyBudget; }
}
