# SimpleBank

SimpleBank is a beginner-friendly full-stack banking management system planned in phases.

## Phase 1 status

The Spring Boot 3 Maven backend is scaffolded and configured for Java 21 and MySQL.

## Prerequisites

- JDK 21
- Maven 3.9+
- MySQL 8+
- Node.js 18+ (for the React frontend phases)

## Database setup

Create the database before starting the backend:

```sql
CREATE DATABASE simplebank_security_db;
```

Configure the connection with environment variables:

```text
DB_URL=jdbc:mysql://localhost:3306/simplebank_security_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
DB_USERNAME=root
DB_PASSWORD=<your-password>
SERVER_PORT=8080
```

## Backend setup

From the repository root:

```powershell
.\apache-maven-3.9.11\bin\mvn.cmd -f .\backend\pom.xml test
.\apache-maven-3.9.11\bin\mvn.cmd -f .\backend\pom.xml spring-boot:run
```
