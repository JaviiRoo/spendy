package com.rodsan.app.gastos.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.persistence.Column;
import java.util.List;
import java.util.Collections;
import java.util.Arrays;
import java.util.stream.Collectors;



@Entity
public class Expense {
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)
private Long id;

@NotBlank (message = "La descripción es obligatoria.")
@Size(min = 3, max = 100, message = "La descripción debe tener entre 3 y 100 caracteres.")
private String description;


@NotNull (message = "El importe es obligatorio.")
@DecimalMin(value = "0.01", inclusive = true, message = "el importe debe ser mayor que 0")
@Digits(integer = 12, fraction = 2, message = "Formato de importe inválido")
private BigDecimal amount;


@NotNull (message = "La fecha es obligatoria.")
private LocalDate date;

@Size(max = 50, message = "La categoría excede la longitud máxima")
private String category;

// Nombre del archivo subido (si existe)
private String receiptFilename;

@Size(max = 255, message = "Tags demasiado largos")
@Column(length = 255)
private String tags; // almacena "comida, factura, enero..."

// getters y setters
public Long getId(){return id;}
public void setId(Long id){this.id=id;}


public String getDescription(){return description;}
public void setDescription(String d){this.description=d;}


public BigDecimal getAmount(){return amount;}
public void setAmount(BigDecimal a){this.amount=a;}


public LocalDate getDate(){return date;}
public void setDate(LocalDate d){this.date=d;}

public String getCategory(){return category;}
public void setCategory(String c){this.category=c;}

public String getReceiptFilename() { return receiptFilename; }
public void setReceiptFilename(String receiptFilename) { this.receiptFilename = receiptFilename; }

public String getTags() { return tags; }
public void setTags(String tags) { this.tags = tags;}

// Helper para usar en backend si queremos List<String>
public List<String> getTagsList() {
    if (tags == null || tags.trim().isEmpty()) return Collections.emptyList();
    return Arrays.stream(tags.split(","))
        .map(String::trim)
        .filter(s -> !s.isEmpty())
        .collect(Collectors.toList());
}

public void setTagsList(List<String> tagsList) {
    if (tagsList == null || tagsList.isEmpty()) this.tags = null;
    else this.tags = tagsList.stream().map(String::trim).filter(s -> !s.isEmpty()).collect(Collectors.joining(","));
}

@Column(name = "user_id")
private Long userId;

public Long getUserId(){ return userId; }
public void setUserId(Long userId){ this.userId = userId; }


}