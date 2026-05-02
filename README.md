# Smart Attendance Monitoring System

A full-stack web application for managing student attendance with a **Java + JDBC backend** and a **modern HTML/CSS/JS frontend**.

## Prerequisites

1. **Java 21+** (already installed)
2. **MySQL** running locally with the `smart_attendance` database created
3. **MySQL JDBC Driver** (auto-downloaded by `run.sh`)

## Quick Start

### 1. Set up the Database

Run your SQL script in MySQL to create the `smart_attendance` database and all tables.

### 2. Configure Database Credentials

Edit `src/DBConnection.java` and update:
```java
private static final String DB_URL = "jdbc:mysql://localhost:3306/smart_attendance";
private static final String DB_USER = "root";
private static final String DB_PASS = "";  // Your MySQL password
```

### 3. Run the Application

```bash
chmod +x run.sh
./run.sh
```

### 4. Open in Browser

Navigate to: **http://localhost:8080**

Login with: `admin` / `admin123`

## Project Structure

```
smart-attendance-system/
├── public/
│   ├── index.html      # Frontend UI
│   ├── style.css       # Premium dark theme CSS
│   └── app.js          # Frontend JavaScript (API calls, CRUD)
├── src/
│   ├── DBConnection.java       # JDBC connection utility
│   └── AttendanceServer.java   # HTTP server with REST API
├── lib/                # MySQL JDBC driver (.jar)
├── run.sh              # Build & run script
└── README.md
```

## Features

- **Admin Login** with database authentication
- **Dashboard** with attendance statistics
- **CRUD Operations** for Students, Staff, Branches, Attendance, Leaves
- **Modern UI** with glassmorphism, gradients, dark theme, micro-animations
- **Responsive Design** for mobile and desktop
