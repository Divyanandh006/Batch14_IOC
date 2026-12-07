# SimpleBank

SimpleBank is a beginner-friendly account and transaction management application. The backend is a layered Spring Boot REST API backed by MySQL; the frontend is a React single-page application built with Vite. Account and transaction information is loaded from the API—there is no demo-data fallback.

## Requirements

- Java 21 or newer
- Maven 3.9+
- Node.js 20+ and npm
- MySQL 8+

## Database setup

Create the database (or let the default JDBC URL create it if your MySQL user has permission):

```sql
CREATE DATABASE simplebank_db;
```

By default, the backend connects to `jdbc:mysql://localhost:3306/simplebank_db` as `root` with an empty password. Configure credentials with environment variables rather than putting passwords in source:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your-local-mysql-password"
```

Hibernate creates and updates the `accounts` and `transactions` tables with `spring.jpa.hibernate.ddl-auto=update`. Accounts use a single table with a discriminator column for `SAVINGS` and `CURRENT`; transaction rows reference their account with a foreign key. Use a migration tool and a deliberate schema migration strategy before deploying beyond local development.

## Run the application

Start the backend in a terminal:

```powershell
cd simplebank\backend
mvn spring-boot:run
```

The REST API listens on `http://localhost:8080`. In another terminal, start the frontend:

```powershell
cd simplebank\frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). To use a different backend URL, set `VITE_API_URL` before starting or building the frontend, for example `http://localhost:8080/api`. The API allows the frontend origin `http://localhost:5173` by default; change `FRONTEND_ORIGIN` to match a different local origin.

## Run checks

```powershell
cd simplebank\backend
mvn test
```

Backend integration tests use an in-memory H2 database in MySQL compatibility mode and do not need a local MySQL server. To validate the frontend production bundle:

```powershell
cd simplebank\frontend
npm install
npm run build
```

## REST API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Account count, combined balance, transaction count, and five recent transactions |
| `GET` | `/api/accounts?q=...` | List/search accounts by account number or customer name |
| `GET` | `/api/accounts/{accountNumber}` | Read account details |
| `POST` | `/api/accounts` | Open an account; the server generates its account number |
| `DELETE` | `/api/accounts/{accountNumber}` | Delete an account only when its balance is zero |
| `GET` | `/api/transactions` | List transaction history |
| `POST` | `/api/transactions/deposit` | Deposit a positive amount |
| `POST` | `/api/transactions/withdraw` | Withdraw a positive amount when funds are sufficient |

Account creation accepts `customerName`, `email`, `phone`, `accountType` (`SAVINGS` or `CURRENT`), and `initialDeposit`. A positive opening deposit is recorded as a deposit transaction. Money endpoints accept `accountNumber` and `amount`.

## Where to start reading

- `backend/src/main/java/com/simplebank/entity/Account.java` contains the private balance and the account operations. `SavingsAccount` and `CurrentAccount` extend this abstract entity and supply their type polymorphically.
- `backend/src/main/java/com/simplebank/service/TransactionService.java` is the business layer for deposits and withdrawals. Each operation locks the account and saves the balance update and ledger entry in one database transaction.
- `backend/src/main/java/com/simplebank/controller/` maps HTTP requests to service operations; validation and business logic live outside the controllers.
- `backend/src/main/java/com/simplebank/dto/` defines the validated request objects and API response shapes, separate from database entities.
- `backend/src/main/java/com/simplebank/repository/` contains the Spring Data JPA persistence interfaces.
- `frontend/src/api.js` is the single Axios client and API function collection. Route-level pages under `frontend/src/pages/` call these functions and render loading, error, and empty states.
- `frontend/src/App.jsx` defines the sidebar navigation and React Router routes; `frontend/src/styles.css` contains the responsive visual system.

The backend uses `BigDecimal` for monetary values. Account balance has no public setter: only the account's deposit and withdrawal operations can change it. A withdrawal that would make the balance negative is rejected, and the account lock prevents concurrent operations from spending the same funds.
