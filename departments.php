<?php
/**
 * MediCare - Departments Page
 */
$page_title = 'Departments';
require_once 'includes/config.php';

// Fetch all departments with doctor count
$departments = [];
$result = $conn->query("SELECT d.*, COUNT(doc.id) as doctor_count 
                        FROM departments d 
                        LEFT JOIN doctors doc ON d.id = doc.department_id 
                        GROUP BY d.id 
                        ORDER BY d.name");
if ($result) {
    while ($row = $result->fetch_assoc()) {
        // Fetch some doctors for this department
        $doctors_result = $conn->query("SELECT full_name FROM doctors WHERE department_id = {$row['id']} LIMIT 2");
        $row['doctors'] = [];
        if ($doctors_result) {
            while ($doc = $doctors_result->fetch_assoc()) {
                $row['doctors'][] = $doc['full_name'];
            }
        }
        $departments[] = $row;
    }
}

include 'includes/header.php';
?>

<!-- Page Header -->
<section class="section" style="background: linear-gradient(rgba(15, 23, 42, 0.8), rgba(15, 23, 42, 0.9)), url('https://images.unsplash.com/photo-1587351021759-3e566b2af923?w=1920') center/cover; color: white; padding: 6rem 0;">
    <div class="container">
        <div style="text-align: center;">
            <h1 style="font-size: 3rem; font-weight: 700; margin-bottom: 1rem;">Our Departments</h1>
            <p style="font-size: 1.125rem; opacity: 0.9; max-width: 600px; margin: 0 auto;">
                Explore our specialized medical departments, each staffed with experienced professionals dedicated to providing exceptional care.
            </p>
        </div>
    </div>
</section>

<!-- Departments Grid -->
<section class="section" style="background: var(--bg-white);">
    <div class="container">
        <div class="departments-grid">
            <?php foreach ($departments as $dept): ?>
            <div class="department-card">
                <div class="department-header">
                    <div class="department-title">
                        <div class="department-icon">
                            <i class="fas fa-<?php echo htmlspecialchars($dept['icon']); ?>"></i>
                        </div>
                        <h3><?php echo htmlspecialchars($dept['name']); ?></h3>
                    </div>
                    <span class="doctor-count">
                        <i class="fas fa-user-md"></i>
                        <?php echo $dept['doctor_count']; ?> Doctors
                    </span>
                </div>
                <p class="department-description">
                    <?php echo htmlspecialchars($dept['description']); ?>
                </p>
                
                <?php if (!empty($dept['doctors'])): ?>
                <div class="department-doctors">
                    <div class="doctor-avatars">
                        <?php foreach ($dept['doctors'] as $i => $doc_name): 
                            $initials = implode('', array_map(function($n) { return $n[0]; }, explode(' ', $doc_name)));
                        ?>
                        <div class="doctor-avatar" title="<?php echo htmlspecialchars($doc_name); ?>">
                            <?php echo $initials; ?>
                        </div>
                        <?php endforeach; ?>
                    </div>
                    <span style="font-size: 0.875rem; color: var(--text-medium);">
                        <?php echo implode(', ', array_map(function($d) { return htmlspecialchars($d); }, $dept['doctors'])); ?>
                        <?php if ($dept['doctor_count'] > 2): ?>
                            +<?php echo $dept['doctor_count'] - 2; ?> more
                        <?php endif; ?>
                    </span>
                </div>
                <?php endif; ?>
                
                <div class="department-actions">
                    <a href="book-appointment.php?department=<?php echo $dept['id']; ?>" class="btn btn-primary btn-sm">
                        <i class="far fa-calendar-check"></i>
                        Book Appointment
                    </a>
                    <a href="doctors.php?department=<?php echo $dept['id']; ?>" class="btn btn-secondary btn-sm">
                        View Doctors
                        <i class="fas fa-arrow-right"></i>
                    </a>
                </div>
            </div>
            <?php endforeach; ?>
        </div>
    </div>
</section>

<!-- CTA Section -->
<section class="cta-section">
    <div class="container">
        <h2>Need Help Choosing?</h2>
        <p>Our team is here to help you find the right department and specialist for your needs.</p>
        <a href="doctors.php" class="btn btn-lg">
            <i class="fas fa-user-md"></i>
            View All Doctors
        </a>
    </div>
</section>

<?php include 'includes/footer.php'; ?>
