package com.simplebank.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalAccounts,
        BigDecimal totalBalance,
        long totalTransactions,
        List<TransactionResponse> recentTransactions) {
}
