<?php
/**
 * MediCare - Doctors Page
 */
$page_title = 'Doctors';
require_once 'includes/config.php';

// Get filter parameters
$search = isset($_GET['search']) ? sanitize($conn, $_GET['search']) : '';
$department_filter = isset($_GET['department']) ? intval($_GET['department']) : 0;

// Build query
$query = "SELECT d.*, dept.name as department_name 
          FROM doctors d 
          JOIN departments dept ON d.department_id = dept.id 
          WHERE 1=1";

if ($search) {
    $query .= " AND (d.full_name LIKE '%$search%' OR d.specialization LIKE '%$search%')";
}

if ($department_filter) {
    $query .= " AND d.department_id = $department_filter";
}

$query .= " ORDER BY d.rating DESC";

// Fetch doctors
$doctors = [];
$result = $conn->query($query);
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $doctors[] = $row;
    }
}

// Fetch all departments for filter
$departments = [];
$result = $conn->query("SELECT id, name FROM departments ORDER BY name");
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $departments[] = $row;
    }
}

include 'includes/header.php';
?>

<!-- Page Header -->
<section class="section" style="background: var(--bg-white); padding-bottom: 0;">
    <div class="container">
        <div style="text-align: center; max-width: 700px; margin: 0 auto 3rem;">
            <h1 style="font-size: 2.5rem; font-weight: 700; margin-bottom: 1rem;">Our Doctors</h1>
            <p style="font-size: 1.125rem; color: var(--text-medium);">
                Find and book appointments with our experienced medical professionals across all specialties.
            </p>
        </div>
        
        <!-- Search & Filter -->
        <form method="GET" class="search-filter">
            <div class="search-box">
                <i class="fas fa-search"></i>
                <input type="text" name="search" id="doctor-search" placeholder="Search by name or specialty..." 
                       value="<?php echo htmlspecialchars($search); ?>">
            </div>
            <select name="department" id="department-filter" class="filter-select">
                <option value="">All Departments</option>
                <?php foreach ($departments as $dept): ?>
                <option value="<?php echo $dept['id']; ?>" <?php echo $department_filter == $dept['id'] ? 'selected' : ''; ?>>
                    <?php echo htmlspecialchars($dept['name']); ?>
                </option>
                <?php endforeach; ?>
            </select>
            <button type="submit" class="btn btn-primary">
                <i class="fas fa-filter"></i>
                Filter
            </button>
            <?php if ($search || $department_filter): ?>
            <a href="doctors.php" class="btn btn-secondary">
                <i class="fas fa-times"></i>
                Clear
            </a>
            <?php endif; ?>
        </form>
    </div>
</section>

<!-- Doctors Grid -->
<section class="section" style="background: var(--bg-white); padding-top: 0;">
    <div class="container">
        <?php if (empty($doctors)): ?>
        <div class="empty-state">
            <div class="empty-state-icon">
                <i class="fas fa-user-md"></i>
            </div>
            <h3>No doctors found</h3>
            <p>Try adjusting your search criteria or browse all departments.</p>
            <a href="doctors.php" class="btn btn-primary">View All Doctors</a>
        </div>
        <?php else: ?>
        <div class="doctors-grid">
            <?php foreach ($doctors as $doctor): 
                $initials = implode('', array_map(function($n) { return $n[0]; }, explode(' ', $doctor['full_name'])));
                $available_days = explode(',', $doctor['available_days']);
                $day_labels = ['Mon' => 'M', 'Tue' => 'T', 'Wed' => 'W', 'Thu' => 'T', 'Fri' => 'F', 'Sat' => 'S', 'Sun' => 'S'];
            ?>
            <div class="doctor-card" 
                 data-name="<?php echo htmlspecialchars(strtolower($doctor['full_name'])); ?>" 
                 data-specialization="<?php echo htmlspecialchars(strtolower($doctor['specialization'])); ?>"
                 data-department="<?php echo $doctor['department_id']; ?>">
                <div class="doctor-info">
                    <div class="doctor-header">
                        <div class="doctor-image">
                            <span><?php echo $initials; ?></span>
                        </div>
                        <div class="doctor-meta">
                            <h3><?php echo htmlspecialchars($doctor['full_name']); ?></h3>
                            <p class="specialization"><?php echo htmlspecialchars($doctor['specialization']); ?></p>
                        </div>
                    </div>
                    <p class="doctor-bio">
                        <?php echo htmlspecialchars($doctor['bio']); ?>
                    </p>
                    <div class="doctor-stats">
                        <span class="doctor-stat rating">
                            <i class="fas fa-star"></i>
                            <?php echo $doctor['rating']; ?>
                        </span>
                        <span class="doctor-stat">
                            <i class="fas fa-briefcase"></i>
                            <?php echo $doctor['experience_years']; ?> yrs
                        </span>
                        <span class="doctor-stat">
                            <i class="far fa-clock"></i>
                            <?php echo count($available_days); ?> days/week
                        </span>
                    </div>
                    <span class="doctor-department-tag"><?php echo htmlspecialchars($doctor['department_name']); ?></span>
                    
                    <div class="available-days">
                        <?php foreach ($day_labels as $day => $label): ?>
                        <span class="day-badge <?php echo in_array($day, $available_days) ? 'active' : ''; ?>">
                            <?php echo $label; ?>
                        </span>
                        <?php endforeach; ?>
                    </div>
                    
                    <a href="book-appointment.php?doctor=<?php echo $doctor['id']; ?>" class="btn btn-primary" style="width: 100%;">
                        <i class="far fa-calendar-check"></i>
                        Book Appointment
                    </a>
                </div>
            </div>
            <?php endforeach; ?>
        </div>
        <?php endif; ?>
    </div>
</section>

<?php include 'includes/footer.php'; ?>
