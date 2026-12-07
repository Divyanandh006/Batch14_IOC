package com.simplebank.dto;

import com.simplebank.entity.BankTransaction;
import com.simplebank.entity.TransactionType;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
        Long id,
        String accountNumber,
        String customerName,
        TransactionType transactionType,
        BigDecimal amount,
        LocalDateTime transactionDate) {
    public static TransactionResponse from(BankTransaction transaction) {
        return new TransactionResponse(transaction.getId(), transaction.getAccount().getAccountNumber(),
                transaction.getAccount().getCustomerName(), transaction.getTransactionType(),
                transaction.getAmount(), transaction.getTransactionDate());
    }
}
