# syntax=docker/dockerfile:1

##########
# Build  #
##########
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

# Copia wrappers e definição do projeto primeiro (melhor cache de dependências)
COPY .mvn/ .mvn/
COPY mvnw mvnw.cmd pom.xml ./

# Ajusta permissão do wrapper no contexto Linux
RUN chmod +x mvnw

# Baixa dependências (offline-friendly em builds subsequentes quando cache existe)
RUN ./mvnw -B -DskipTests dependency:go-offline

# Código-fonte
COPY src ./src

# Empacota o JAR executável (sem testes)
RUN ./mvnw -B -DskipTests package

##########
# Runtime #
##########
FROM eclipse-temurin:21-jre AS runtime
WORKDIR /app

ENV TZ=UTC
# A aplicação lê PORT (padrão 8080 em application.properties)
ENV PORT=8080

# Usuário não-root
RUN groupadd --system --gid 10001 app && \
    useradd --system --uid 10001 --gid app --home-dir /app --shell /usr/sbin/nologin app

# Copia apenas o JAR gerado
COPY --from=build /workspace/target/*.jar /app/app.jar

RUN chown -R app:app /app

USER app:app

EXPOSE 8080

# O processo Java recebe SIGTERM diretamente (PID 1 no entrypoint exec)
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
