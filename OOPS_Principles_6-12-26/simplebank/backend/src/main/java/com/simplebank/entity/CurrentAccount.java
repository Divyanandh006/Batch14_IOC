package com.simplebank.entity;

import java.math.BigDecimal;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("CURRENT")
public class CurrentAccount extends Account {
    protected CurrentAccount() {
    }

    public CurrentAccount(String accountNumber, String customerName, String email, String phone, BigDecimal balance) {
        super(accountNumber, customerName, email, phone, balance);
    }

    @Override
    public AccountType getAccountType() {
        return AccountType.CURRENT;
    }
}
