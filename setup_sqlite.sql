-- Smart Attendance Monitoring System - SQLite Setup
-- This script initializes the SQLite database with your exact schema.

CREATE TABLE IF NOT EXISTS admin (
    a_id INTEGER PRIMARY KEY,
    u_name VARCHAR(50),
    u_pass VARCHAR(50)
);
INSERT OR IGNORE INTO admin VALUES (1,'admin','admin123');

CREATE TABLE IF NOT EXISTS branch (
    b_id INTEGER PRIMARY KEY,
    bname VARCHAR(50),
    seat INTEGER
);
INSERT OR IGNORE INTO branch VALUES (101,'CSE',120), (102,'ECE',100), (103,'EEE',90), (104,'MECH',80);

CREATE TABLE IF NOT EXISTS staff (
    s_id INTEGER PRIMARY KEY,
    name VARCHAR(50),
    address VARCHAR(100),
    branch INTEGER,
    FOREIGN KEY (branch) REFERENCES branch(b_id)
);
INSERT OR IGNORE INTO staff VALUES
(1,'Mr. Kumar','Chennai',101),(2,'Ms. Priya','Chennai',102),
(3,'Mr. Ramesh','Bangalore',103),(4,'Mr. Arjun','Coimbatore',104);

CREATE TABLE IF NOT EXISTS student (
    s_id INTEGER PRIMARY KEY,
    enroll_no VARCHAR(20) UNIQUE,
    name VARCHAR(50),
    address VARCHAR(100),
    branch INTEGER,
    FOREIGN KEY (branch) REFERENCES branch(b_id)
);
INSERT OR IGNORE INTO student VALUES
(1,'SRM001','Anant','Rajasthan',101),(2,'SRM002','Rahul','Tamil Nadu',101),
(3,'SRM003','Sneha','Kerala',102),(4,'SRM004','Amit','Delhi',102),
(5,'SRM005','Pooja','Karnataka',103),(6,'SRM006','Kiran','Andhra Pradesh',103),
(7,'SRM007','Neha','Maharashtra',104),(8,'SRM008','Vikram','Telangana',104),
(9,'SRM009','Rohit','Uttar Pradesh',101),(10,'SRM010','Simran','Punjab',102);

CREATE TABLE IF NOT EXISTS attendance (
    a_id INTEGER PRIMARY KEY,
    enroll_no VARCHAR(20),
    attend VARCHAR(10),
    staff INTEGER,
    FOREIGN KEY (enroll_no) REFERENCES student(enroll_no),
    FOREIGN KEY (staff) REFERENCES staff(s_id)
);
INSERT OR IGNORE INTO attendance VALUES
(1,'SRM001','Present',1),(2,'SRM002','Absent',1),
(3,'SRM003','Present',2),(4,'SRM004','Present',2),
(5,'SRM005','Absent',3),(6,'SRM006','Present',3),
(7,'SRM007','Present',4),(8,'SRM008','Absent',4),
(9,'SRM009','Present',1),(10,'SRM010','Present',2);

CREATE TABLE IF NOT EXISTS leave_table (
    l_id INTEGER PRIMARY KEY,
    enroll_no VARCHAR(20),
    days INTEGER,
    FOREIGN KEY (enroll_no) REFERENCES student(enroll_no)
);
INSERT OR IGNORE INTO leave_table VALUES
(1,'SRM002',2),(2,'SRM005',1),(3,'SRM008',4);

SELECT 'Database setup complete!' AS status;
