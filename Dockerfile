FROM eclipse-temurin:17-jdk-alpine
WORKDIR /app

# Copy the entire project
COPY . .

# Compile the Java application
RUN javac -cp "lib/*" -d . src/DBConnection.java src/AttendanceServer.java

# Expose port (Render sets PORT env automatically, 8080 is default fallback)
EXPOSE 8080

# Run the server
CMD ["java", "-cp", ".:lib/*", "AttendanceServer"]
