<?php
/**
 * MediCare - Home Page
 */
$page_title = 'Home';
require_once 'includes/config.php';

// Fetch statistics
$stats = [
    'doctors' => 0,
    'departments' => 0,
    'patients' => 0,
    'years' => 15
];

// Count doctors
$result = $conn->query("SELECT COUNT(*) as count FROM doctors");
if ($result) {
    $stats['doctors'] = $result->fetch_assoc()['count'];
}

// Count departments
$result = $conn->query("SELECT COUNT(*) as count FROM departments");
if ($result) {
    $stats['departments'] = $result->fetch_assoc()['count'];
}

// Count appointments (patients)
$result = $conn->query("SELECT COUNT(DISTINCT patient_email) as count FROM appointments");
if ($result) {
    $stats['patients'] = $result->fetch_assoc()['count'] + 50000;
}

// Fetch featured departments (first 4)
$departments = [];
$result = $conn->query("SELECT d.*, COUNT(doc.id) as doctor_count 
                        FROM departments d 
                        LEFT JOIN doctors doc ON d.id = doc.department_id 
                        GROUP BY d.id 
                        LIMIT 4");
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $departments[] = $row;
    }
}

// Fetch featured doctors (first 3)
$doctors = [];
$result = $conn->query("SELECT d.*, dept.name as department_name 
                        FROM doctors d 
                        JOIN departments dept ON d.department_id = dept.id 
                        ORDER BY d.rating DESC 
                        LIMIT 3");
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $doctors[] = $row;
    }
}

include 'includes/header.php';
?>

<!-- Hero Section -->
<section class="hero">
    <div class="container">
        <div class="hero-content">
            <div class="hero-badge">
                <i class="fas fa-shield-alt"></i>
                <span>Trusted by 50,000+ Patients</span>
            </div>
            <h1 class="hero-title">
                Your Health, <span>Our Priority</span>
            </h1>
            <p class="hero-description">
                Experience world-class healthcare with our team of expert doctors. 
                Book your appointment today and take the first step towards better health.
            </p>
            <div class="hero-actions">
                <a href="book-appointment.php" class="btn btn-primary btn-lg">
                    <i class="far fa-calendar-check"></i>
                    Book Appointment
                </a>
                <a href="departments.php" class="btn btn-secondary btn-lg">
                    Explore Departments
                    <i class="fas fa-arrow-right"></i>
                </a>
            </div>
        </div>
    </div>
</section>

<!-- Stats Section -->
<section class="stats-section">
    <div class="container">
        <div class="stats-grid">
            <div class="stat-item">
                <h3><?php echo $stats['doctors']; ?>+</h3>
                <p>Expert Doctors</p>
            </div>
            <div class="stat-item">
                <h3><?php echo $stats['departments']; ?></h3>
                <p>Departments</p>
            </div>
            <div class="stat-item">
                <h3><?php echo number_format($stats['patients']); ?>+</h3>
                <p>Happy Patients</p>
            </div>
            <div class="stat-item">
                <h3><?php echo $stats['years']; ?>+</h3>
                <p>Years Experience</p>
            </div>
        </div>
    </div>
</section>

<!-- Features Section -->
<section class="section">
    <div class="container">
        <div class="section-header">
            <span class="section-tag">Why Choose Us</span>
            <h2 class="section-title">Healthcare Made Simple</h2>
            <p class="section-description">
                We combine cutting-edge technology with compassionate care to deliver an exceptional healthcare experience.
            </p>
        </div>
        
        <div class="features-grid">
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="far fa-calendar-check"></i>
                </div>
                <h3>Easy Booking</h3>
                <p>Book appointments online in just a few clicks with our intuitive scheduling system.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="far fa-clock"></i>
                </div>
                <h3>24/7 Availability</h3>
                <p>Access our booking system anytime, anywhere. Schedule appointments at your convenience.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="fas fa-shield-alt"></i>
                </div>
                <h3>Expert Doctors</h3>
                <p>Our team of board-certified specialists provides world-class medical care.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">
                    <i class="far fa-user"></i>
                </div>
                <h3>Patient-Centered</h3>
                <p>We put patients first with personalized care plans and dedicated support.</p>
            </div>
        </div>
    </div>
</section>

<!-- Departments Section -->
<section class="section" style="background: var(--bg-white);">
    <div class="container">
        <div class="section-header" style="display: flex; justify-content: space-between; align-items: flex-end; max-width: none;">
            <div style="text-align: left;">
                <span class="section-tag">Our Specialties</span>
                <h2 class="section-title">Medical Departments</h2>
                <p class="section-description">
                    Comprehensive care across multiple specialties with state-of-the-art facilities.
                </p>
            </div>
            <a href="departments.php" class="btn btn-outline" style="margin-bottom: 1rem;">
                View All
                <i class="fas fa-arrow-right"></i>
            </a>
        </div>
        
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
                    <?php echo htmlspecialchars(substr($dept['description'], 0, 120)) . '...'; ?>
                </p>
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

<!-- About Section -->
<section class="section about-section">
    <div class="container">
        <div class="about-grid">
            <div class="about-content">
                <span class="section-tag">About MediCare</span>
                <h2>Providing Quality Healthcare for Over 15 Years</h2>
                <p>
                    At MediCare Hospital, we believe everyone deserves access to exceptional healthcare. 
                    Our state-of-the-art facility combines advanced medical technology with a compassionate 
                    approach to patient care.
                </p>
                <p>
                    With over 50 experienced doctors across 8 specialized departments, we offer 
                    comprehensive medical services tailored to your unique needs.
                </p>
                <a href="doctors.php" class="btn btn-primary">
                    Meet Our Doctors
                    <i class="fas fa-arrow-right"></i>
                </a>
            </div>
            <div class="about-images">
                <div class="about-image large">
                    <img src="https://images.unsplash.com/photo-1551076805-e1869033e561?w=600" alt="Medical consultation">
                </div>
                <div class="about-image">
                    <img src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400" alt="Hospital reception">
                </div>
                <div class="about-image">
                    <img src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400" alt="Medical team">
                </div>
            </div>
        </div>
    </div>
</section>

<!-- Featured Doctors Section -->
<section class="section" style="background: var(--bg-white);">
    <div class="container">
        <div class="section-header" style="display: flex; justify-content: space-between; align-items: flex-end; max-width: none;">
            <div style="text-align: left;">
                <span class="section-tag">Our Team</span>
                <h2 class="section-title">Featured Doctors</h2>
                <p class="section-description">
                    Meet some of our highly qualified and experienced medical professionals.
                </p>
            </div>
            <a href="doctors.php" class="btn btn-outline" style="margin-bottom: 1rem;">
                View All
                <i class="fas fa-arrow-right"></i>
            </a>
        </div>
        
        <div class="doctors-grid">
            <?php foreach ($doctors as $doctor): 
                $initials = implode('', array_map(function($n) { return $n[0]; }, explode(' ', $doctor['full_name'])));
            ?>
            <div class="doctor-card">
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
                        <?php echo htmlspecialchars(substr($doctor['bio'], 0, 100)) . '...'; ?>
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
                            <?php echo count(explode(',', $doctor['available_days'])); ?> days/week
                        </span>
                    </div>
                    <span class="doctor-department-tag"><?php echo htmlspecialchars($doctor['department_name']); ?></span>
                    <a href="book-appointment.php?doctor=<?php echo $doctor['id']; ?>" class="btn btn-primary" style="width: 100%;">
                        <i class="far fa-calendar-check"></i>
                        Book Appointment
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
        <h2>Ready to Book Your Appointment?</h2>
        <p>Take the first step towards better health. Our expert doctors are ready to help you.</p>
        <a href="book-appointment.php" class="btn btn-lg">
            <i class="far fa-calendar-check"></i>
            Book Now
        </a>
    </div>
</section>

<?php include 'includes/footer.php'; ?>
