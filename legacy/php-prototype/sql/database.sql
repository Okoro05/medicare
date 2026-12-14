-- MediCare Hospital Appointment Booking System
-- Database Schema

-- Create Database
CREATE DATABASE IF NOT EXISTS medicare_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE medicare_db;

-- Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Departments Table
CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50) DEFAULT 'heart',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Doctors Table
CREATE TABLE doctors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    department_id INT NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    bio TEXT,
    experience_years INT DEFAULT 0,
    rating DECIMAL(2,1) DEFAULT 5.0,
    available_days VARCHAR(100),
    profile_image VARCHAR(255) DEFAULT 'default-doctor.png',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
);

-- Appointments Table
CREATE TABLE appointments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    doctor_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    patient_name VARCHAR(100) NOT NULL,
    patient_email VARCHAR(100) NOT NULL,
    patient_phone VARCHAR(20) NOT NULL,
    notes TEXT,
    status ENUM('upcoming', 'completed', 'cancelled') DEFAULT 'upcoming',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
);

-- Insert Sample Departments
INSERT INTO departments (name, description, icon) VALUES
('Cardiology', 'Expert care for heart conditions including diagnostics, treatment, and prevention of cardiovascular diseases.', 'heart'),
('Neurology', 'Comprehensive diagnosis and treatment of disorders affecting the brain, spinal cord, and nervous system.', 'brain'),
('Orthopedics', 'Specialized care for bones, joints, ligaments, tendons, and muscles to restore mobility and reduce pain.', 'bone'),
('Ophthalmology', 'Complete eye care services from routine exams to advanced surgical procedures for vision correction.', 'eye'),
('Pediatrics', 'Dedicated healthcare for infants, children, and adolescents with a focus on growth and development.', 'child'),
('General Medicine', 'Primary healthcare services for adults including preventive care, chronic disease management, and wellness.', 'stethoscope'),
('Dermatology', 'Expert treatment for skin, hair, and nail conditions including cosmetic and medical dermatology.', 'capsule'),
('General Surgery', 'Advanced surgical procedures using minimally invasive techniques for faster recovery and better outcomes.', 'scissors');

-- Insert Sample Doctors
INSERT INTO doctors (full_name, department_id, specialization, bio, experience_years, rating, available_days, profile_image) VALUES
('Dr. Sarah Smith', 1, 'Interventional Cardiology', 'Dr. Smith is a board-certified cardiologist specializing in interventional procedures with over 15 years of experience.', 15, 4.9, 'Mon,Tue,Wed,Thu,Fri', 'doctor1.png'),
('Dr. Michael Johnson', 1, 'Electrophysiology', 'Dr. Johnson specializes in heart rhythm disorders and has performed over 2,000 cardiac procedures.', 12, 4.8, 'Mon,Wed,Fri', 'doctor2.png'),
('Dr. Lisa Chen', 2, 'Neurological Surgery', 'Dr. Chen is a renowned neurologist with expertise in treating complex neurological conditions and brain disorders.', 18, 4.9, 'Tue,Wed,Thu', 'doctor3.png'),
('Dr. Raj Patel', 3, 'Sports Medicine', 'Dr. Patel specializes in sports injuries and joint replacement surgery with a focus on minimally invasive techniques.', 10, 4.7, 'Mon,Tue,Thu,Fri', 'doctor4.png'),
('Dr. Emily Williams', 5, 'Pediatric Care', 'Dr. Williams is a compassionate pediatrician dedicated to providing comprehensive care for children of all ages.', 8, 4.9, 'Mon,Tue,Wed,Thu,Fri', 'doctor5.png'),
('Dr. James Brown', 6, 'Internal Medicine', 'Dr. Brown is a highly experienced internist providing comprehensive primary care and chronic disease management.', 20, 4.6, 'Mon,Tue,Wed,Thu,Fri', 'doctor6.png'),
('Dr. Susan Kim', 7, 'Cosmetic Dermatology', 'Dr. Kim offers advanced dermatological treatments including both medical and cosmetic procedures.', 11, 4.8, 'Tue,Wed,Thu,Fri', 'doctor7.png'),
('Dr. Robert Taylor', 8, 'Minimally Invasive Surgery', 'Dr. Taylor is a pioneer in minimally invasive surgical techniques with over two decades of surgical experience.', 22, 4.9, 'Mon,Tue,Thu', 'doctor8.png'),
('Dr. Maria Garcia', 4, 'Retinal Surgery', 'Dr. Garcia is an expert ophthalmologist specializing in retinal diseases and laser eye surgery.', 14, 4.8, 'Mon,Wed,Thu,Fri', 'doctor9.png'),
('Dr. David Lee', 2, 'Neurophysiology', 'Dr. Lee specializes in diagnosing and treating neurological disorders using advanced neurophysiological techniques.', 9, 4.7, 'Mon,Tue,Thu', 'doctor10.png');

-- Insert Sample User (password: password123)
INSERT INTO users (full_name, email, password, phone) VALUES
('John Doe', 'john@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '1234567890');

-- Insert Sample Appointments
INSERT INTO appointments (user_id, doctor_id, appointment_date, appointment_time, patient_name, patient_email, patient_phone, notes, status) VALUES
(1, 1, '2026-03-10', '09:00:00', 'John Doe', 'john@example.com', '1234567890', 'Regular checkup', 'upcoming'),
(1, 3, '2026-03-11', '10:00:00', 'John Doe', 'john@example.com', '1234567890', 'Follow-up consultation', 'upcoming'),
(1, 6, '2026-02-15', '14:00:00', 'John Doe', 'john@example.com', '1234567890', 'Annual physical', 'completed'),
(1, 2, '2026-01-20', '11:00:00', 'John Doe', 'john@example.com', '1234567890', 'ECG test', 'cancelled');
