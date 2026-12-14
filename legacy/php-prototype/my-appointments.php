<?php
/**
 * MediCare - My Appointments Page
 */
$page_title = 'My Appointments';
require_once 'includes/config.php';

// Check if user is logged in
if (!isLoggedIn()) {
    showAlert('Please login to view your appointments.', 'error');
    redirect('login.php');
}

$user_id = $_SESSION['user_id'];

// Handle cancel appointment
if (isset($_GET['cancel']) && is_numeric($_GET['cancel'])) {
    $appointment_id = intval($_GET['cancel']);
    
    // Verify the appointment belongs to this user
    $stmt = $conn->prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ? AND user_id = ?");
    $stmt->bind_param("ii", $appointment_id, $user_id);
    
    if ($stmt->execute() && $stmt->affected_rows > 0) {
        showAlert('Appointment cancelled successfully.', 'success');
    } else {
        showAlert('Failed to cancel appointment.', 'error');
    }
    $stmt->close();
    redirect('my-appointments.php');
}

// Handle reschedule (update date/time)
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['reschedule'])) {
    $appointment_id = intval($_POST['appointment_id']);
    $new_date = sanitize($conn, $_POST['new_date']);
    $new_time = sanitize($conn, $_POST['new_time']);
    
    $stmt = $conn->prepare("UPDATE appointments SET appointment_date = ?, appointment_time = ? WHERE id = ? AND user_id = ?");
    $stmt->bind_param("ssii", $new_date, $new_time, $appointment_id, $user_id);
    
    if ($stmt->execute() && $stmt->affected_rows > 0) {
        showAlert('Appointment rescheduled successfully.', 'success');
    } else {
        showAlert('Failed to reschedule appointment.', 'error');
    }
    $stmt->close();
    redirect('my-appointments.php');
}

// Fetch user's appointments
$appointments = [
    'upcoming' => [],
    'completed' => [],
    'cancelled' => []
];

$stmt = $conn->prepare("SELECT a.*, d.full_name as doctor_name, d.specialization, dept.name as department_name 
                       FROM appointments a 
                       JOIN doctors d ON a.doctor_id = d.id 
                       JOIN departments dept ON d.department_id = dept.id 
                       WHERE a.user_id = ? 
                       ORDER BY a.appointment_date DESC, a.appointment_time DESC");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

while ($row = $result->fetch_assoc()) {
    $appointments[$row['status']][] = $row;
}
$stmt->close();

// Count appointments
$counts = [
    'upcoming' => count($appointments['upcoming']),
    'completed' => count($appointments['completed']),
    'cancelled' => count($appointments['cancelled'])
];

// Get active tab
$active_tab = isset($_GET['tab']) ? sanitize($conn, $_GET['tab']) : 'upcoming';
if (!in_array($active_tab, ['upcoming', 'completed', 'cancelled'])) {
    $active_tab = 'upcoming';
}

include 'includes/header.php';
?>

<!-- My Appointments Page -->
<section class="section" style="background: var(--bg-white); min-height: calc(100vh - 70px);">
    <div class="container">
        <!-- Page Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
            <div>
                <h1 style="font-size: 2rem; font-weight: 700; margin-bottom: 0.5rem;">My Appointments</h1>
                <p style="color: var(--text-medium);">View and manage all your scheduled appointments.</p>
            </div>
            <a href="book-appointment.php" class="btn btn-primary">
                <i class="far fa-calendar-plus"></i>
                New Appointment
            </a>
        </div>
        
        <!-- Tabs -->
        <div class="appointments-tabs">
            <a href="?tab=upcoming" class="tab-btn <?php echo $active_tab === 'upcoming' ? 'active' : ''; ?>">
                <i class="far fa-calendar"></i>
                Upcoming
                <span class="tab-count"><?php echo $counts['upcoming']; ?></span>
            </a>
            <a href="?tab=completed" class="tab-btn <?php echo $active_tab === 'completed' ? 'active' : ''; ?>">
                <i class="fas fa-check-circle"></i>
                Completed
                <span class="tab-count"><?php echo $counts['completed']; ?></span>
            </a>
            <a href="?tab=cancelled" class="tab-btn <?php echo $active_tab === 'cancelled' ? 'active' : ''; ?>">
                <i class="fas fa-times-circle"></i>
                Cancelled
                <span class="tab-count"><?php echo $counts['cancelled']; ?></span>
            </a>
        </div>
        
        <!-- Appointments List -->
        <div class="appointments-list">
            <?php if (empty($appointments[$active_tab])): ?>
            <div class="empty-state" style="padding: 3rem;">
                <div class="empty-state-icon">
                    <i class="far fa-calendar"></i>
                </div>
                <h3>No <?php echo $active_tab; ?> appointments</h3>
                <p>
                    <?php if ($active_tab === 'upcoming'): ?>
                    You don't have any upcoming appointments. Book one now!
                    <?php elseif ($active_tab === 'completed'): ?>
                    You haven't completed any appointments yet.
                    <?php else: ?>
                    You don't have any cancelled appointments.
                    <?php endif; ?>
                </p>
                <?php if ($active_tab === 'upcoming'): ?>
                <a href="book-appointment.php" class="btn btn-primary">Book Appointment</a>
                <?php endif; ?>
            </div>
            <?php else: ?>
                <?php foreach ($appointments[$active_tab] as $appointment): 
                    $initials = implode('', array_map(function($n) { return $n[0]; }, explode(' ', $appointment['doctor_name'])));
                ?>
                <div class="appointment-card">
                    <div class="appointment-doctor-image">
                        <span><?php echo $initials; ?></span>
                    </div>
                    <div class="appointment-details">
                        <div class="appointment-header">
                            <div>
                                <h4><?php echo htmlspecialchars($appointment['doctor_name']); ?></h4>
                                <p class="specialization"><?php echo htmlspecialchars($appointment['specialization']); ?></p>
                            </div>
                            <span class="status-badge <?php echo $appointment['status']; ?>">
                                <?php echo ucfirst($appointment['status']); ?>
                            </span>
                        </div>
                        
                        <div class="appointment-info">
                            <div class="appointment-info-item">
                                <i class="far fa-calendar"></i>
                                <span><?php echo date('Y-m-d', strtotime($appointment['appointment_date'])); ?></span>
                            </div>
                            <div class="appointment-info-item">
                                <i class="far fa-clock"></i>
                                <span><?php echo date('H:i', strtotime($appointment['appointment_time'])); ?></span>
                            </div>
                            <div class="appointment-info-item">
                                <i class="far fa-user"></i>
                                <span><?php echo htmlspecialchars($appointment['patient_name']); ?></span>
                            </div>
                            <?php if ($appointment['notes']): ?>
                            <div class="appointment-info-item">
                                <i class="far fa-sticky-note"></i>
                                <span><?php echo htmlspecialchars(substr($appointment['notes'], 0, 30)) . (strlen($appointment['notes']) > 30 ? '...' : ''); ?></span>
                            </div>
                            <?php endif; ?>
                        </div>
                        
                        <?php if ($appointment['status'] === 'upcoming'): ?>
                        <div class="appointment-actions">
                            <button type="button" class="btn btn-outline btn-sm" 
                                    onclick="openRescheduleModal(<?php echo $appointment['id']; ?>, '<?php echo $appointment['appointment_date']; ?>', '<?php echo $appointment['appointment_time']; ?>')">
                                <i class="far fa-calendar-alt"></i>
                                Reschedule
                            </button>
                            <a href="?cancel=<?php echo $appointment['id']; ?>" 
                               class="btn btn-danger btn-sm"
                               data-confirm="Are you sure you want to cancel this appointment?"
                               onclick="return confirm('Are you sure you want to cancel this appointment?')">
                                <i class="fas fa-times"></i>
                                Cancel Appointment
                            </a>
                        </div>
                        <?php endif; ?>
                    </div>
                </div>
                <?php endforeach; ?>
            <?php endif; ?>
        </div>
    </div>
</section>

<!-- Reschedule Modal -->
<div id="reschedule-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; align-items: center; justify-content: center;">
    <div style="background: white; border-radius: var(--radius-lg); padding: 2rem; max-width: 400px; width: 90%;">
        <h3 style="margin-bottom: 1.5rem;">Reschedule Appointment</h3>
        <form method="POST" action="">
            <input type="hidden" name="appointment_id" id="reschedule-appointment-id">
            <div class="form-group">
                <label>New Date</label>
                <input type="date" name="new_date" id="reschedule-date" class="form-control" required 
                       min="<?php echo date('Y-m-d'); ?>">
            </div>
            <div class="form-group">
                <label>New Time</label>
                <select name="new_time" id="reschedule-time" class="form-control" required>
                    <option value="09:00">09:00</option>
                    <option value="10:00">10:00</option>
                    <option value="11:00">11:00</option>
                    <option value="14:00">14:00</option>
                    <option value="15:00">15:00</option>
                    <option value="16:00">16:00</option>
                </select>
            </div>
            <div style="display: flex; gap: 1rem; margin-top: 1.5rem;">
                <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="closeRescheduleModal()">Cancel</button>
                <button type="submit" name="reschedule" class="btn btn-primary" style="flex: 1;">Save Changes</button>
            </div>
        </form>
    </div>
</div>

<script>
function openRescheduleModal(appointmentId, currentDate, currentTime) {
    document.getElementById('reschedule-appointment-id').value = appointmentId;
    document.getElementById('reschedule-date').value = currentDate;
    document.getElementById('reschedule-time').value = currentTime;
    document.getElementById('reschedule-modal').style.display = 'flex';
}

function closeRescheduleModal() {
    document.getElementById('reschedule-modal').style.display = 'none';
}

// Close modal on outside click
document.getElementById('reschedule-modal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeRescheduleModal();
    }
});
</script>

<?php include 'includes/footer.php'; ?>
