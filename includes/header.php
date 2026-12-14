<?php
/**
 * MediCare - Header Component
 */
require_once 'config.php';

// Get current page for active state
$current_page = basename($_SERVER['PHP_SELF'], '.php');
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo isset($page_title) ? $page_title . ' - ' : ''; ?>MediCare - Hospital Appointment Booking</title>
    <link rel="stylesheet" href="assets/css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
    <!-- Navigation -->
    <nav class="navbar">
        <div class="container">
            <a href="index.php" class="logo">
                <div class="logo-icon">
                    <i class="fas fa-stethoscope"></i>
                </div>
                <span>MediCare</span>
            </a>
            
            <ul class="nav-links">
                <li><a href="index.php" class="<?php echo $current_page == 'index' ? 'active' : ''; ?>">Home</a></li>
                <li><a href="departments.php" class="<?php echo $current_page == 'departments' ? 'active' : ''; ?>">Departments</a></li>
                <li><a href="doctors.php" class="<?php echo $current_page == 'doctors' ? 'active' : ''; ?>">Doctors</a></li>
                <?php if (isLoggedIn()): ?>
                <li><a href="my-appointments.php" class="<?php echo $current_page == 'my-appointments' ? 'active' : ''; ?>">My Appointments</a></li>
                <?php endif; ?>
            </ul>
            
            <div class="nav-actions">
                <?php if (isLoggedIn()): ?>
                <span style="color: var(--text-medium); font-size: 0.9rem; margin-right: 1rem;">
                    <i class="far fa-user"></i>
                    <?php echo htmlspecialchars($_SESSION['user_name'] ?? 'User'); ?>
                </span>
                <a href="logout.php" class="btn btn-secondary btn-sm">
                    <i class="fas fa-sign-out-alt"></i>
                    Logout
                </a>
                <?php else: ?>
                <a href="login.php" class="btn btn-secondary btn-sm" style="margin-right: 0.5rem;">
                    <i class="fas fa-sign-in-alt"></i>
                    Login
                </a>
                <a href="book-appointment.php" class="btn btn-primary btn-sm">
                    <i class="far fa-calendar-check"></i>
                    Book Appointment
                </a>
                <?php endif; ?>
            </div>
        </div>
    </nav>
    
    <?php displayAlert(); ?>
