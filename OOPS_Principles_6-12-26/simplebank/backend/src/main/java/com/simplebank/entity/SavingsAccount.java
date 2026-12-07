package com.simplebank.entity;

import java.math.BigDecimal;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("SAVINGS")
public class SavingsAccount extends Account {
    protected SavingsAccount() {
    }

    public SavingsAccount(String accountNumber, String customerName, String email, String phone, BigDecimal balance) {
        super(accountNumber, customerName, email, phone, balance);
    }

    @Override
    public AccountType getAccountType() {
        return AccountType.SAVINGS;
    }
}
