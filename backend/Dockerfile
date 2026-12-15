# Build stage: compile and package the Spring Boot jar (tests run separately with `mvnw test`).
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY src/ src/
RUN ./mvnw -q -B package -DskipTests && cp target/*.jar app.jar

# Run stage: small JRE image, non-root user.
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 fashioning
COPY --from=build /app/app.jar app.jar
USER fashioning
EXPOSE 8082
# UTC: consistent timestamps, and PostgreSQL rejects some legacy JVM zone names.
ENTRYPOINT ["java", "-Duser.timezone=UTC", "-jar", "app.jar"]
