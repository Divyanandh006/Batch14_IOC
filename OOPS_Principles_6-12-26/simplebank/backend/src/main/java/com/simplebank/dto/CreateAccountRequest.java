package com.simplebank.dto;

import com.simplebank.entity.AccountType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CreateAccountRequest(
        @NotBlank @Size(max = 100) String customerName,
        @NotBlank @Email @Size(max = 160) String email,
        @NotBlank @Pattern(regexp = "^[0-9+() .-]{7,30}$", message = "must be a valid phone number") String phone,
        @NotNull AccountType accountType,
        @NotNull @PositiveOrZero @Digits(integer = 17, fraction = 2) BigDecimal initialDeposit) {
}
