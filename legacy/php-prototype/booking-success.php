<?php
/**
 * MediCare - Booking Success Page
 */
$page_title = 'Booking Confirmed';
require_once 'includes/config.php';

// Get appointment ID
$appointment_id = isset($_GET['id']) ? intval($_GET['id']) : 0;

if (!$appointment_id) {
    redirect('book-appointment.php');
}

// Fetch appointment details with doctor and department info
$stmt = $conn->prepare("SELECT a.*, d.full_name as doctor_name, d.specialization, dept.name as department_name 
                       FROM appointments a 
                       JOIN doctors d ON a.doctor_id = d.id 
                       JOIN departments dept ON d.department_id = dept.id 
                       WHERE a.id = ?");
$stmt->bind_param("i", $appointment_id);
$stmt->execute();
$result = $stmt->get_result();
$appointment = $result->fetch_assoc();
$stmt->close();

if (!$appointment) {
    redirect('book-appointment.php');
}

include 'includes/header.php';
?>

<!-- Success Page -->
<section class="section" style="background: var(--bg-light); min-height: calc(100vh - 70px); display: flex; align-items: center;">
    <div class="container">
        <div class="booking-wizard">
            <div class="wizard-content success-container">
                <div class="success-icon">
                    <i class="fas fa-check"></i>
                </div>
                <h2>Appointment Booked!</h2>
                <p>Your appointment has been successfully scheduled. You will receive a confirmation email shortly.</p>
                
                <div class="success-details">
                    <div class="summary-item" style="margin-bottom: 1rem;">
                        <div style="flex: 1;">
                            <div class="label">Doctor</div>
                            <div class="value"><?php echo htmlspecialchars($appointment['doctor_name']); ?></div>
                        </div>
                    </div>
                    <div class="summary-item" style="margin-bottom: 1rem;">
                        <div style="flex: 1;">
                            <div class="label">Department</div>
                            <div class="value"><?php echo htmlspecialchars($appointment['department_name']); ?></div>
                        </div>
                    </div>
                    <div class="summary-item" style="margin-bottom: 1rem;">
                        <div style="flex: 1;">
                            <div class="label">Date</div>
                            <div class="value"><?php echo date('Y-m-d', strtotime($appointment['appointment_date'])); ?></div>
                        </div>
                    </div>
                    <div class="summary-item">
                        <div style="flex: 1;">
                            <div class="label">Time</div>
                            <div class="value"><?php echo date('H:i', strtotime($appointment['appointment_time'])); ?></div>
                        </div>
                    </div>
                </div>
                
                <div class="success-actions">
                    <a href="my-appointments.php" class="btn btn-outline">
                        <i class="far fa-calendar"></i>
                        View My Appointments
                    </a>
                    <a href="index.php" class="btn btn-primary">
                        <i class="fas fa-home"></i>
                        Back to Home
                    </a>
                </div>
            </div>
        </div>
    </div>
</section>

<?php include 'includes/footer.php'; ?>
