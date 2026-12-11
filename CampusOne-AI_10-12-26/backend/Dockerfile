# ---------- Build stage ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Dependency layer first for better caching
COPY pom.xml .
RUN mvn -q dependency:go-offline

COPY src ./src
RUN mvn -q package -DskipTests

# ---------- Runtime stage ----------
FROM eclipse-temurin:21-jre
WORKDIR /app

# Non-root user for security
RUN groupadd -r campusone && useradd -r -g campusone campusone

COPY --from=build /app/target/campusone-backend-0.0.1-SNAPSHOT.jar app.jar

# Uploads directory is a mounted volume at runtime; create with right ownership
RUN mkdir -p /app/uploads && chown -R campusone:campusone /app

USER campusone

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
