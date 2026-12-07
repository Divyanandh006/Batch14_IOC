package com.simplebank.dto;

import com.simplebank.entity.Account;
import com.simplebank.entity.AccountType;
import java.math.BigDecimal;

public record AccountResponse(
        String accountNumber,
        String customerName,
        String email,
        String phone,
        AccountType accountType,
        BigDecimal balance) {
    public static AccountResponse from(Account account) {
        return new AccountResponse(account.getAccountNumber(), account.getCustomerName(), account.getEmail(),
                account.getPhone(), account.getAccountType(), account.getBalance());
    }
}
