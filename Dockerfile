# Etapa de build: o profile "full" compila o front e o embute no JAR do Spring.
# Usa imagem glibc porque o frontend-maven-plugin baixa o Node oficial, incompatível com Alpine.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY backend/.mvn backend/.mvn
COPY backend/mvnw backend/pom.xml backend/
COPY backend/src backend/src
COPY frontend frontend
WORKDIR /app/backend
# Os testes não rodam aqui: rode ./mvnw test separadamente (dentro de backend/).
RUN --mount=type=cache,target=/root/.m2 sh mvnw -B -Pfull -DskipTests package

# Etapa final: só o JRE e o JAR, executados por um usuário sem privilégios.
FROM eclipse-temurin:21-jre
RUN useradd --system --no-create-home handyplan
WORKDIR /app
COPY --from=build /app/backend/target/*.jar app.jar
USER handyplan
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
