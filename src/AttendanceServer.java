import com.sun.net.httpserver.*;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.file.*;
import java.sql.*;
import java.util.*;

/**
 * Smart Attendance Monitoring System - Backend Server
 * Uses Java's built-in HTTP server + JDBC for MySQL connectivity.
 */
public class AttendanceServer {
    private static final int PORT = System.getenv("PORT") != null ? Integer.parseInt(System.getenv("PORT")) : 8080;
    private static boolean dbConnected = false;

    public static void main(String[] args) throws Exception {
        System.out.println("=== Smart Attendance Monitoring System ===");
        System.out.println("Testing database connection...");
        dbConnected = DBConnection.testConnection();
        if (!dbConnected) {
            System.err.println("[WARN] DB not connected. Server will start but API calls will fail.");
            System.err.println("[WARN] Set MYSQL_PASS env var or edit src/DBConnection.java");
        } else {
            // Auto-setup SQLite database on startup for ephemeral environments like Render
            try {
                String sqlPath = "setup_sqlite.sql";
                if (new File(sqlPath).exists()) {
                    System.out.println("[DB] Running setup script...");
                    String sqlContent = new String(Files.readAllBytes(Paths.get(sqlPath)));
                    String[] statements = sqlContent.split(";");
                    Connection conn = DBConnection.getConnection();
                    Statement stmt = conn.createStatement();
                    for (String s : statements) {
                        if (!s.trim().isEmpty()) {
                            try { stmt.execute(s); } catch(Exception e) {} // ignore insert duplicates or select outputs
                        }
                    }
                    stmt.close();
                    System.out.println("[DB] Setup complete!");
                }
            } catch (Exception e) {
                System.err.println("[WARN] Failed to run setup script: " + e.getMessage());
            }
        }

        HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);

        // Static files
        server.createContext("/", exchange -> {
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/")) path = "/index.html";
            // Don't serve API paths as static files
            if (path.startsWith("/api")) { sendJson(exchange, 404, "{\"success\":false,\"message\":\"Not found\"}"); return; }
            File file = new File("public" + path);
            if (file.exists() && file.isFile()) {
                String mime = "text/html";
                if (path.endsWith(".css")) mime = "text/css";
                else if (path.endsWith(".js")) mime = "application/javascript";
                exchange.getResponseHeaders().set("Content-Type", mime);
                byte[] bytes = Files.readAllBytes(file.toPath());
                exchange.sendResponseHeaders(200, bytes.length);
                exchange.getResponseBody().write(bytes);
            } else {
                exchange.sendResponseHeaders(404, 0);
            }
            exchange.getResponseBody().close();
        });

        server.createContext("/api/login", AttendanceServer::handleLogin);
        server.createContext("/api/students", AttendanceServer::handleStudents);
        server.createContext("/api/staff", AttendanceServer::handleStaff);
        server.createContext("/api/branches", AttendanceServer::handleBranches);
        server.createContext("/api/attendance", AttendanceServer::handleAttendance);
        server.createContext("/api/leaves", AttendanceServer::handleLeaves);

        server.setExecutor(null);
        server.start();
        System.out.println("\n✅ Server started at http://localhost:" + PORT);
        System.out.println("   Open your browser and go to http://localhost:" + PORT);
    }

    // ===== HELPERS =====
    static String readBody(HttpExchange ex) throws IOException {
        return new String(ex.getRequestBody().readAllBytes());
    }
    static void sendJson(HttpExchange ex, int code, String json) throws IOException {
        ex.getResponseHeaders().set("Content-Type", "application/json");
        byte[] b = json.getBytes();
        ex.sendResponseHeaders(code, b.length);
        exchange(ex, b);
    }
    static void exchange(HttpExchange ex, byte[] b) throws IOException {
        ex.getResponseBody().write(b);
        ex.getResponseBody().close();
    }
    static String esc(String s) { return s == null ? "" : s.replace("\\","\\\\").replace("\"", "\\\""); }

    static Map<String,String> parseJson(String json) {
        Map<String,String> map = new HashMap<>();
        json = json.trim();
        if (json.startsWith("{")) json = json.substring(1);
        if (json.endsWith("}")) json = json.substring(0, json.length()-1);
        // Match "key":value patterns
        java.util.regex.Matcher m = java.util.regex.Pattern
            .compile("\"([^\"]+)\"\\s*:\\s*(?:\"([^\"]*)\"|([0-9]+))").matcher(json);
        while (m.find()) {
            map.put(m.group(1), m.group(2) != null ? m.group(2) : m.group(3));
        }
        return map;
    }

    static String extractId(String path, String base) {
        String rest = path.substring(base.length());
        if (rest.startsWith("/")) rest = rest.substring(1);
        return rest.isEmpty() ? null : rest;
    }

    // ===== LOGIN =====
    static void handleLogin(HttpExchange ex) throws IOException {
        if (!ex.getRequestMethod().equals("POST")) { sendJson(ex, 405, "{\"success\":false}"); return; }
        Map<String,String> body = parseJson(readBody(ex));
        String user = body.getOrDefault("username","");
        String pass = body.getOrDefault("password","");
        try {
            Connection conn = DBConnection.getConnection();
            PreparedStatement ps = conn.prepareStatement("SELECT * FROM admin WHERE u_name=? AND u_pass=?");
            ps.setString(1, user); ps.setString(2, pass);
            ResultSet rs = ps.executeQuery();
            boolean found = rs.next();
            rs.close(); ps.close();
            sendJson(ex, 200, found
                ? "{\"success\":true,\"message\":\"Login successful\"}"
                : "{\"success\":false,\"message\":\"Invalid username or password\"}");
        } catch (SQLException e) {
            sendJson(ex, 500, "{\"success\":false,\"message\":\"DB Error: " + esc(e.getMessage()) + "\"}");
        }
    }

    // ===== STUDENTS =====
    static void handleStudents(HttpExchange ex) throws IOException {
        String method = ex.getRequestMethod();
        String id = extractId(ex.getRequestURI().getPath(), "/api/students");
        try {
            Connection conn = DBConnection.getConnection();
            if (method.equals("GET")) {
                ResultSet rs = conn.createStatement().executeQuery("SELECT * FROM student ORDER BY s_id");
                StringBuilder sb = new StringBuilder("{\"data\":[");
                boolean f = true;
                while (rs.next()) {
                    if (!f) sb.append(","); f = false;
                    sb.append(String.format("{\"s_id\":%d,\"enroll_no\":\"%s\",\"name\":\"%s\",\"address\":\"%s\",\"branch\":%d}",
                        rs.getInt("s_id"), esc(rs.getString("enroll_no")), esc(rs.getString("name")),
                        esc(rs.getString("address")), rs.getInt("branch")));
                }
                sb.append("]}"); rs.close();
                sendJson(ex, 200, sb.toString());
            } else if (method.equals("POST") && id == null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("INSERT INTO student (enroll_no, name, address, branch) VALUES(?,?,?,?)");
                ps.setString(1, b.get("enroll_no"));
                ps.setString(2, b.get("name")); ps.setString(3, b.get("address"));
                ps.setInt(4, Integer.parseInt(b.get("branch")));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("POST") && id != null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("UPDATE student SET enroll_no=?,name=?,address=?,branch=? WHERE s_id=?");
                ps.setString(1, b.get("enroll_no")); ps.setString(2, b.get("name"));
                ps.setString(3, b.get("address")); ps.setInt(4, Integer.parseInt(b.get("branch")));
                ps.setInt(5, Integer.parseInt(id));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("DELETE") && id != null) {
                PreparedStatement ps = conn.prepareStatement("DELETE FROM student WHERE s_id=?");
                ps.setInt(1, Integer.parseInt(id)); ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else { sendJson(ex, 405, "{\"success\":false}"); }
        } catch (Exception e) {
            sendJson(ex, 500, "{\"success\":false,\"message\":\"" + esc(e.getMessage()) + "\"}");
        }
    }

    // ===== STAFF =====
    static void handleStaff(HttpExchange ex) throws IOException {
        String method = ex.getRequestMethod();
        String id = extractId(ex.getRequestURI().getPath(), "/api/staff");
        try {
            Connection conn = DBConnection.getConnection();
            if (method.equals("GET")) {
                ResultSet rs = conn.createStatement().executeQuery("SELECT * FROM staff ORDER BY s_id");
                StringBuilder sb = new StringBuilder("{\"data\":[");
                boolean f = true;
                while (rs.next()) {
                    if (!f) sb.append(","); f = false;
                    sb.append(String.format("{\"s_id\":%d,\"name\":\"%s\",\"address\":\"%s\",\"branch\":%d}",
                        rs.getInt("s_id"), esc(rs.getString("name")),
                        esc(rs.getString("address")), rs.getInt("branch")));
                }
                sb.append("]}"); rs.close();
                sendJson(ex, 200, sb.toString());
            } else if (method.equals("POST") && id == null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("INSERT INTO staff (name, address, branch) VALUES(?,?,?)");
                ps.setString(1, b.get("name"));
                ps.setString(2, b.get("address")); ps.setInt(3, Integer.parseInt(b.get("branch")));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("POST") && id != null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("UPDATE staff SET name=?,address=?,branch=? WHERE s_id=?");
                ps.setString(1, b.get("name")); ps.setString(2, b.get("address"));
                ps.setInt(3, Integer.parseInt(b.get("branch"))); ps.setInt(4, Integer.parseInt(id));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("DELETE") && id != null) {
                PreparedStatement ps = conn.prepareStatement("DELETE FROM staff WHERE s_id=?");
                ps.setInt(1, Integer.parseInt(id)); ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else { sendJson(ex, 405, "{\"success\":false}"); }
        } catch (Exception e) {
            sendJson(ex, 500, "{\"success\":false,\"message\":\"" + esc(e.getMessage()) + "\"}");
        }
    }

    // ===== BRANCHES =====
    static void handleBranches(HttpExchange ex) throws IOException {
        String method = ex.getRequestMethod();
        String id = extractId(ex.getRequestURI().getPath(), "/api/branches");
        try {
            Connection conn = DBConnection.getConnection();
            if (method.equals("GET")) {
                ResultSet rs = conn.createStatement().executeQuery("SELECT * FROM branch ORDER BY b_id");
                StringBuilder sb = new StringBuilder("{\"data\":[");
                boolean f = true;
                while (rs.next()) {
                    if (!f) sb.append(","); f = false;
                    sb.append(String.format("{\"b_id\":%d,\"bname\":\"%s\",\"seat\":%d}",
                        rs.getInt("b_id"), esc(rs.getString("bname")), rs.getInt("seat")));
                }
                sb.append("]}"); rs.close();
                sendJson(ex, 200, sb.toString());
            } else if (method.equals("POST") && id == null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("INSERT INTO branch (bname, seat) VALUES(?,?)");
                ps.setString(1, b.get("bname"));
                ps.setInt(2, Integer.parseInt(b.get("seat")));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("POST") && id != null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("UPDATE branch SET bname=?,seat=? WHERE b_id=?");
                ps.setString(1, b.get("bname")); ps.setInt(2, Integer.parseInt(b.get("seat")));
                ps.setInt(3, Integer.parseInt(id));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("DELETE") && id != null) {
                PreparedStatement ps = conn.prepareStatement("DELETE FROM branch WHERE b_id=?");
                ps.setInt(1, Integer.parseInt(id)); ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else { sendJson(ex, 405, "{\"success\":false}"); }
        } catch (Exception e) {
            sendJson(ex, 500, "{\"success\":false,\"message\":\"" + esc(e.getMessage()) + "\"}");
        }
    }

    // ===== ATTENDANCE =====
    static void handleAttendance(HttpExchange ex) throws IOException {
        String method = ex.getRequestMethod();
        String id = extractId(ex.getRequestURI().getPath(), "/api/attendance");
        try {
            Connection conn = DBConnection.getConnection();
            if (method.equals("GET")) {
                ResultSet rs = conn.createStatement().executeQuery("SELECT * FROM attendance ORDER BY a_id");
                StringBuilder sb = new StringBuilder("{\"data\":[");
                boolean f = true;
                while (rs.next()) {
                    if (!f) sb.append(","); f = false;
                    sb.append(String.format("{\"a_id\":%d,\"enroll_no\":\"%s\",\"attend\":\"%s\",\"staff\":%d}",
                        rs.getInt("a_id"), esc(rs.getString("enroll_no")),
                        esc(rs.getString("attend")), rs.getInt("staff")));
                }
                sb.append("]}"); rs.close();
                sendJson(ex, 200, sb.toString());
            } else if (method.equals("POST") && id == null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("INSERT INTO attendance (enroll_no, attend, staff) VALUES(?,?,?)");
                ps.setString(1, b.get("enroll_no"));
                ps.setString(2, b.get("attend")); ps.setInt(3, Integer.parseInt(b.get("staff")));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("POST") && id != null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("UPDATE attendance SET enroll_no=?,attend=?,staff=? WHERE a_id=?");
                ps.setString(1, b.get("enroll_no")); ps.setString(2, b.get("attend"));
                ps.setInt(3, Integer.parseInt(b.get("staff"))); ps.setInt(4, Integer.parseInt(id));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("DELETE") && id != null) {
                PreparedStatement ps = conn.prepareStatement("DELETE FROM attendance WHERE a_id=?");
                ps.setInt(1, Integer.parseInt(id)); ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else { sendJson(ex, 405, "{\"success\":false}"); }
        } catch (Exception e) {
            sendJson(ex, 500, "{\"success\":false,\"message\":\"" + esc(e.getMessage()) + "\"}");
        }
    }

    // ===== LEAVES =====
    static void handleLeaves(HttpExchange ex) throws IOException {
        String method = ex.getRequestMethod();
        String id = extractId(ex.getRequestURI().getPath(), "/api/leaves");
        try {
            Connection conn = DBConnection.getConnection();
            if (method.equals("GET")) {
                ResultSet rs = conn.createStatement().executeQuery("SELECT * FROM leave_table ORDER BY l_id");
                StringBuilder sb = new StringBuilder("{\"data\":[");
                boolean f = true;
                while (rs.next()) {
                    if (!f) sb.append(","); f = false;
                    sb.append(String.format("{\"l_id\":%d,\"enroll_no\":\"%s\",\"days\":%d}",
                        rs.getInt("l_id"), esc(rs.getString("enroll_no")), rs.getInt("days")));
                }
                sb.append("]}"); rs.close();
                sendJson(ex, 200, sb.toString());
            } else if (method.equals("POST") && id == null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("INSERT INTO leave_table (enroll_no, days) VALUES(?,?)");
                ps.setString(1, b.get("enroll_no"));
                ps.setInt(2, Integer.parseInt(b.get("days")));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("POST") && id != null) {
                Map<String,String> b = parseJson(readBody(ex));
                PreparedStatement ps = conn.prepareStatement("UPDATE leave_table SET enroll_no=?,days=? WHERE l_id=?");
                ps.setString(1, b.get("enroll_no")); ps.setInt(2, Integer.parseInt(b.get("days")));
                ps.setInt(3, Integer.parseInt(id));
                ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else if (method.equals("DELETE") && id != null) {
                PreparedStatement ps = conn.prepareStatement("DELETE FROM leave_table WHERE l_id=?");
                ps.setInt(1, Integer.parseInt(id)); ps.executeUpdate(); ps.close();
                sendJson(ex, 200, "{\"success\":true}");
            } else { sendJson(ex, 405, "{\"success\":false}"); }
        } catch (Exception e) {
            sendJson(ex, 500, "{\"success\":false,\"message\":\"" + esc(e.getMessage()) + "\"}");
        }
    }
}
