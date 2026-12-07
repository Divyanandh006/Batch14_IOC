package com.simplebank;

import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class BankingApiIntegrationTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void createsAccountAndPersistsDepositAndWithdrawal() throws Exception {
        String account = mockMvc.perform(post("/api/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerName":"Ada Lovelace","email":"ada@example.com","phone":"+1 555 123 4567",
                                 "accountType":"SAVINGS","initialDeposit":100.00}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.balance", is(100.0)))
                .andReturn().getResponse().getContentAsString();
        String accountNumber = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(account).get("accountNumber").asText();

        mockMvc.perform(post("/api/transactions/deposit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accountNumber\":\"" + accountNumber + "\",\"amount\":25.50}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/transactions/withdraw")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accountNumber\":\"" + accountNumber + "\",\"amount\":30.00}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/accounts/" + accountNumber))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.balance", is(95.5)));
        mockMvc.perform(get("/api/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()", is(3)));
    }

    @Test
    void refusesOverdraftAndDeletionOfFundedAccount() throws Exception {
        String account = mockMvc.perform(post("/api/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerName":"Grace Hopper","email":"grace@example.com","phone":"555-123-4567",
                                 "accountType":"CURRENT","initialDeposit":40.00}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String accountNumber = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(account).get("accountNumber").asText();

        mockMvc.perform(post("/api/transactions/withdraw")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accountNumber\":\"" + accountNumber + "\",\"amount\":40.01}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(delete("/api/accounts/" + accountNumber))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/accounts/" + accountNumber))
                .andExpect(jsonPath("$.balance", is(40.0)));
    }

    @Test
    void deletesZeroBalanceAccountAndItsTransactions() throws Exception {
        String account = mockMvc.perform(post("/api/accounts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"customerName":"Katherine Johnson","email":"katherine@example.com","phone":"555-123-4567",
                                 "accountType":"SAVINGS","initialDeposit":0}
                                """))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String accountNumber = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(account).get("accountNumber").asText();

        mockMvc.perform(post("/api/transactions/deposit")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accountNumber\":\"" + accountNumber + "\",\"amount\":20.00}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/transactions/withdraw")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"accountNumber\":\"" + accountNumber + "\",\"amount\":20.00}"))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/accounts/" + accountNumber))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/accounts/" + accountNumber))
                .andExpect(status().isNotFound());
    }
}
