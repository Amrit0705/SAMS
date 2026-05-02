import java.sql.*;

/**
 * Database connection utility for Smart Attendance Monitoring System.
 * Uses SQLite to eliminate any database setup or password issues.
 */
public class DBConnection {
    private static final String DB_URL = "jdbc:sqlite:smart_attendance.db";

    private static Connection connection = null;

    public static Connection getConnection() throws SQLException {
        try {
            if (connection == null || connection.isClosed()) {
                Class.forName("org.sqlite.JDBC");
                connection = DriverManager.getConnection(DB_URL);
                // Enable foreign keys for SQLite
                connection.createStatement().execute("PRAGMA foreign_keys = ON");
                System.out.println("[DB] Connected to SQLite database successfully.");
            }
        } catch (ClassNotFoundException e) {
            System.err.println("[DB] SQLite JDBC Driver not found!");
            throw new SQLException("JDBC Driver not found", e);
        }
        return connection;
    }

    public static void closeConnection() {
        try {
            if (connection != null && !connection.isClosed()) {
                connection.close();
                System.out.println("[DB] Database connection closed.");
            }
        } catch (SQLException e) {
            System.err.println("[DB] Error closing connection: " + e.getMessage());
        }
    }

    public static boolean testConnection() {
        try {
            Connection conn = getConnection();
            if (conn != null && !conn.isClosed()) {
                System.out.println("[DB] Connection test successful!");
                return true;
            }
        } catch (SQLException e) {
            System.err.println("[DB] Connection test failed: " + e.getMessage());
        }
        return false;
    }
}
