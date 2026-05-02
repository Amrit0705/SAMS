#!/bin/bash
# Smart Attendance Monitoring System - Build & Run Script

echo "==================================="
echo " Smart Attendance Monitoring System"
echo "==================================="
echo ""

# Check if MySQL JDBC driver exists
if [ ! -f "lib/mysql-connector-j.jar" ] && ! ls lib/mysql-connector-*.jar 1>/dev/null 2>&1; then
    echo "[!] MySQL JDBC Driver not found in lib/"
    echo "[*] Downloading MySQL Connector/J..."
    mkdir -p lib
    curl -L -o lib/mysql-connector-j.jar \
        "https://repo1.maven.org/maven2/com/mysql/mysql-connector-j/8.3.0/mysql-connector-j-8.3.0.jar"
    if [ $? -ne 0 ]; then
        echo "[ERROR] Failed to download. Please download manually from:"
        echo "  https://dev.mysql.com/downloads/connector/j/"
        echo "  and place the .jar file in the lib/ directory"
        exit 1
    fi
    echo "[OK] Driver downloaded successfully."
fi

echo ""
echo "[1/2] Compiling Java source files..."
javac -cp "lib/*" -d . src/DBConnection.java src/AttendanceServer.java
if [ $? -ne 0 ]; then
    echo "[ERROR] Compilation failed!"
    exit 1
fi
echo "[OK] Compilation successful."

echo ""
echo "[2/2] Starting server..."
echo "-----------------------------------"
java -cp ".:lib/*" AttendanceServer
