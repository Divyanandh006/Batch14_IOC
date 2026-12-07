package com.simplebank.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Digits;
import java.math.BigDecimal;

public record MoneyRequest(
        @NotBlank String accountNumber,
        @NotNull @DecimalMin(value = "0.01", message = "must be greater than zero") @Digits(integer = 17, fraction = 2) BigDecimal amount) {
}
