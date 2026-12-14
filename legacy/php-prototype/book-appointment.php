<?php
/**
 * MediCare - Book Appointment Page (Multi-Step Wizard)
 */
$page_title = 'Book Appointment';
require_once 'includes/config.php';



if (!isLoggedIn()) {
    header("Location: login.php");
    exit();
}

// Get pre-selected values from URL
$preselected_department = isset($_GET['department']) ? intval($_GET['department']) : 0;
$preselected_doctor = isset($_GET['doctor']) ? intval($_GET['doctor']) : 0;

// Handle form submission
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['confirm_booking'])) {
    // Get form data
    $department_id = intval($_POST['department_id']);
    $doctor_id = intval($_POST['doctor_id']);
    $appointment_date = sanitize($conn, $_POST['appointment_date']);
    $appointment_time = sanitize($conn, $_POST['appointment_time']);
    $patient_name = sanitize($conn, $_POST['patient_name']);
    $patient_email = sanitize($conn, $_POST['patient_email']);
    $patient_phone = sanitize($conn, $_POST['patient_phone']);
    $notes = sanitize($conn, $_POST['notes'] ?? '');
    
    // Get user ID if logged in
    $user_id = $_SESSION['user_id'];
    
    // Insert appointment using prepared statement
    $stmt = $conn->prepare("INSERT INTO appointments 
        (user_id, doctor_id, appointment_date, appointment_time, patient_name, patient_email, patient_phone, notes, status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'upcoming')");
    
    $stmt->bind_param("iissssss", $user_id, $doctor_id, $appointment_date, $appointment_time, 
                      $patient_name, $patient_email, $patient_phone, $notes);
    
    if ($stmt->execute()) {
        $appointment_id = $stmt->insert_id;
        showAlert('Appointment booked successfully!', 'success');
        redirect('booking-success.php?id=' . $appointment_id);
    } else {
        showAlert('Error booking appointment. Please try again.', 'error');
    }
    $stmt->close();
}

// Fetch all departments
$departments = [];
$result = $conn->query("SELECT id, name, icon FROM departments ORDER BY name");
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $departments[] = $row;
    }
}

// Fetch doctors based on selected department
$doctors = [];
$doctor_query = "SELECT d.*, dept.name as department_name FROM doctors d 
                 JOIN departments dept ON d.department_id = dept.id";
if ($preselected_department) {
        $stmt = $conn->prepare("
    SELECT d.*, dept.name as department_name
    FROM doctors d
    JOIN departments dept ON d.department_id = dept.id
    WHERE d.department_id = ?
    ORDER BY d.full_name
    ");

    $stmt->bind_param("i", $preselected_department);
    $stmt->execute();
    $result = $stmt->get_result();
}
$doctor_query .= " ORDER BY d.full_name";

$result = $conn->query($doctor_query);
if ($result) {
    while ($row = $result->fetch_assoc()) {
        $doctors[] = $row;
    }
}

// Fetch single doctor if preselected
$selected_doctor = null;
if ($preselected_doctor) {
    $stmt = $conn->prepare("SELECT d.*, dept.name as department_name FROM doctors d 
                           JOIN departments dept ON d.department_id = dept.id 
                           WHERE d.id = ?");
    $stmt->bind_param("i", $preselected_doctor);
    $stmt->execute();
    $result = $stmt->get_result();
    $selected_doctor = $result->fetch_assoc();
    $stmt->close();
}

// Generate available dates (next 14 days)
$available_dates = [];
for ($i = 0; $i < 14; $i++) {
    $date = date('Y-m-d', strtotime("+$i days"));
    $day_name = date('D', strtotime($date));
    $available_dates[] = [
        'date' => $date,
        'day' => $day_name,
        'display_date' => date('M j', strtotime($date))
    ];
}

// Available time slots
$time_slots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

include 'includes/header.php';
?>

<!-- Booking Wizard -->
<section class="section" style="background: var(--bg-light); min-height: calc(100vh - 70px);">
    <div class="container">
        <div class="booking-wizard">
            <div class="wizard-header">
                <h1>Book an Appointment</h1>
                <p>Follow the steps below to schedule your visit with one of our specialists.</p>
            </div>
            
            <!-- Wizard Steps -->
            <div class="wizard-steps">
                <div class="wizard-step <?php echo $preselected_department || $preselected_doctor ? 'completed' : 'active'; ?>">
                    <div class="step-number">
                        <?php if ($preselected_department || $preselected_doctor): ?>
                        <i class="fas fa-check"></i>
                        <?php else: ?>1<?php endif; ?>
                    </div>
                    <span class="step-label">Department</span>
                </div>
                <div class="wizard-step <?php echo $preselected_doctor ? 'completed' : ($preselected_department ? 'active' : ''); ?>">
                    <div class="step-number">
                        <?php if ($preselected_doctor): ?>
                        <i class="fas fa-check"></i>
                        <?php else: ?>2<?php endif; ?>
                    </div>
                    <span class="step-label">Doctor</span>
                </div>
                <div class="wizard-step">
                    <div class="step-number">3</div>
                    <span class="step-label">Date & Time</span>
                </div>
                <div class="wizard-step">
                    <div class="step-number">4</div>
                    <span class="step-label">Your Details</span>
                </div>
                <div class="wizard-step">
                    <div class="step-number">5</div>
                    <span class="step-label">Confirm</span>
                </div>
            </div>
            
            <form method="POST" action="" id="booking-form">
                <!-- Step 1: Select Department -->
                <div class="wizard-content" id="step-1" <?php echo $preselected_department || $preselected_doctor ? 'style="display: none;"' : ''; ?>>
                    <h3>Select Department</h3>
                    <div class="selection-grid">
                        <?php foreach ($departments as $dept): ?>
                        <label class="selection-card <?php echo $preselected_department == $dept['id'] ? 'selected' : ''; ?>" 
                               data-group="department">
                            <input type="radio" name="department_id" value="<?php echo $dept['id']; ?>" 
                                   <?php echo $preselected_department == $dept['id'] ? 'checked' : ''; ?> required>
                            <div class="selection-icon">
                                <i class="fas fa-<?php echo $dept['icon']; ?>"></i>
                            </div>
                            <div class="selection-info">
                                <h4><?php echo htmlspecialchars($dept['name']); ?></h4>
                                <p>Select this department</p>
                            </div>
                        </label>
                        <?php endforeach; ?>
                    </div>
                </div>
                
                <!-- Step 2: Select Doctor -->
                <div class="wizard-content" id="step-2" 
                     <?php echo !$preselected_department && !$preselected_doctor ? 'style="display: none;"' : ''; ?>
                     <?php echo $preselected_doctor ? 'style="display: none;"' : ''; ?>>
                    <h3>Select Doctor</h3>
                    <div class="selection-grid" style="grid-template-columns: 1fr;">
                        <?php foreach ($doctors as $doctor): 
                            $initials = implode('', array_map(function($n) { return $n[0]; }, explode(' ', $doctor['full_name'])));
                        ?>
                        <label class="doctor-selection-card <?php echo $preselected_doctor == $doctor['id'] ? 'selected' : ''; ?>">
                            <input type="radio" name="doctor_id" value="<?php echo $doctor['id']; ?>" 
                                   <?php echo $preselected_doctor == $doctor['id'] ? 'checked' : ''; ?> required>
                            <div class="doctor-image">
                                <span><?php echo $initials; ?></span>
                            </div>
                            <div class="selection-info">
                                <h4><?php echo htmlspecialchars($doctor['full_name']); ?></h4>
                                <p style="color: var(--primary-color);"><?php echo htmlspecialchars($doctor['specialization']); ?></p>
                                <div class="doctor-stats" style="margin-top: 0.5rem;">
                                    <span class="doctor-stat rating">
                                        <i class="fas fa-star"></i>
                                        <?php echo $doctor['rating']; ?>
                                    </span>
                                    <span class="doctor-stat">
                                        <i class="fas fa-briefcase"></i>
                                        <?php echo $doctor['experience_years']; ?> yrs exp.
                                    </span>
                                </div>
                            </div>
                        </label>
                        <?php endforeach; ?>
                    </div>
                </div>
                
                <!-- Step 3: Date & Time -->
                <div class="wizard-content" id="step-3" style="display: none;">
                    <h3>Select Date & Time</h3>
                    
                    <div style="margin-bottom: 1.5rem;">
                        <label style="display: block; margin-bottom: 0.75rem; font-weight: 500;">Select Date</label>
                        <div class="date-grid">
                            <?php foreach ($available_dates as $date): ?>
                            <label class="date-card">
                                <input type="radio" name="appointment_date" value="<?php echo $date['date']; ?>" required>
                                <div class="day"><?php echo $date['day']; ?></div>
                                <div class="date"><?php echo $date['display_date']; ?></div>
                            </label>
                            <?php endforeach; ?>
                        </div>
                    </div>
                    
                    <div>
                        <label style="display: block; margin-bottom: 0.75rem; font-weight: 500;">Select Time</label>
                        <div class="time-grid">
                            <?php foreach ($time_slots as $time): 
                                $display_time = date('H:i', strtotime($time));
                            ?>
                            <label class="time-card">
                                <input type="radio" name="appointment_time" value="<?php echo $time; ?>" required>
                                <i class="far fa-clock"></i>
                                <?php echo $display_time; ?>
                            </label>
                            <?php endforeach; ?>
                        </div>
                    </div>
                </div>
                
                <!-- Step 4: Your Details -->
                <div class="wizard-content" id="step-4" style="display: none;">
                    <h3>Your Details</h3>
                    
                    <div class="form-group">
                        <label><i class="far fa-user"></i> Full Name</label>
                        <input type="text" name="patient_name" class="form-control" 
                               placeholder="Enter your full name" required
                               value="<?php echo isLoggedIn() ? htmlspecialchars($_SESSION['user_name'] ?? '') : ''; ?>">
                    </div>
                    
                    <div class="form-group">
                        <label><i class="far fa-envelope"></i> Email Address</label>
                        <input type="email" name="patient_email" class="form-control" 
                               placeholder="Enter your email" required
                               value="<?php echo isLoggedIn() ? htmlspecialchars($_SESSION['user_email'] ?? '') : ''; ?>">
                    </div>
                    
                    <div class="form-group">
                        <label><i class="fas fa-phone"></i> Phone Number</label>
                        <input type="tel" name="patient_phone" class="form-control" 
                               placeholder="Enter your phone number" required>
                    </div>
                    
                    <div class="form-group">
                        <label><i class="far fa-sticky-note"></i> Notes (Optional)</label>
                        <textarea name="notes" class="form-control" 
                                  placeholder="Any additional information or symptoms..."></textarea>
                    </div>
                </div>
                
                <!-- Step 5: Confirmation -->
                <div class="wizard-content" id="step-5" style="display: none;">
                    <h3>Confirm Your Appointment</h3>
                    
                    <div class="confirmation-summary">
                        <h4>Appointment Summary</h4>
                        <div class="summary-grid">
                            <div class="summary-item">
                                <i class="fas fa-stethoscope"></i>
                                <div>
                                    <div class="label">Department</div>
                                    <div class="value" id="summary-department">-</div>
                                </div>
                            </div>
                            <div class="summary-item">
                                <i class="far fa-user"></i>
                                <div>
                                    <div class="label">Doctor</div>
                                    <div class="value" id="summary-doctor">-</div>
                                </div>
                            </div>
                            <div class="summary-item">
                                <i class="far fa-calendar"></i>
                                <div>
                                    <div class="label">Date</div>
                                    <div class="value" id="summary-date">-</div>
                                </div>
                            </div>
                            <div class="summary-item">
                                <i class="far fa-clock"></i>
                                <div>
                                    <div class="label">Time</div>
                                    <div class="value" id="summary-time">-</div>
                                </div>
                            </div>
                            <div class="summary-item">
                                <i class="far fa-user"></i>
                                <div>
                                    <div class="label">Patient</div>
                                    <div class="value" id="summary-patient">-</div>
                                </div>
                            </div>
                            <div class="summary-item">
                                <i class="far fa-envelope"></i>
                                <div>
                                    <div class="label">Email</div>
                                    <div class="value" id="summary-email">-</div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <input type="hidden" name="confirm_booking" value="1">
                </div>
                
                <!-- Wizard Actions -->
                <div class="wizard-actions">
                    <button type="button" class="btn btn-secondary" id="wizard-back" style="visibility: <?php echo $preselected_department || $preselected_doctor ? 'visible' : 'hidden'; ?>;">
                        <i class="fas fa-arrow-left"></i>
                        Back
                    </button>
                    <button type="button" class="btn btn-primary" id="wizard-next">
                        Next
                        <i class="fas fa-arrow-right"></i>
                    </button>
                    <button type="submit" class="btn btn-success hidden" id="wizard-submit">
                        <i class="fas fa-check"></i>
                        Confirm Booking
                    </button>
                </div>
            </form>
        </div>
    </div>
</section>

<script>
// Booking Wizard JavaScript
const BookingWizard = {
    currentStep: <?php echo $preselected_doctor ? 3 : ($preselected_department ? 2 : 1); ?>,
    totalSteps: 5,
    departments: <?php echo json_encode(array_column($departments, 'name', 'id')); ?>,
    doctors: <?php echo json_encode(array_column($doctors, 'full_name', 'id')); ?>,
    
    init: function() {
        this.bindEvents();
        this.updateStepDisplay();
        
        // If preselected, update summary
        if (this.currentStep > 1) {
            this.updateSummary();
        }
    },
    
    bindEvents: function() {
        const self = this;
        
        // Selection cards
        document.querySelectorAll('.selection-card').forEach(function(card) {
            card.addEventListener('click', function() {
                const input = this.querySelector('input[type="radio"]');
                if (input) {
                    input.checked = true;
                    self.selectCard(this, 'department');
                }
            });
        });
        
        // Doctor selection cards
        document.querySelectorAll('.doctor-selection-card').forEach(function(card) {
            card.addEventListener('click', function() {
                const input = this.querySelector('input[type="radio"]');
                if (input) {
                    input.checked = true;
                    self.selectDoctorCard(this);
                }
            });
        });
        
        // Date cards
        document.querySelectorAll('.date-card').forEach(function(card) {
            card.addEventListener('click', function() {
                document.querySelectorAll('.date-card').forEach(function(c) {
                    c.classList.remove('selected');
                });
                this.classList.add('selected');
            });
        });
        
        // Time cards
        document.querySelectorAll('.time-card').forEach(function(card) {
            card.addEventListener('click', function() {
                document.querySelectorAll('.time-card').forEach(function(c) {
                    c.classList.remove('selected');
                });
                this.classList.add('selected');
            });
        });
        
        // Next button
        const nextBtn = document.getElementById('wizard-next');
        if (nextBtn) {
            nextBtn.addEventListener('click', function(e) {
                e.preventDefault();
                if (self.validateStep()) {
                    self.nextStep();
                }
            });
        }
        
        // Back button
        const backBtn = document.getElementById('wizard-back');
        if (backBtn) {
            backBtn.addEventListener('click', function(e) {
                e.preventDefault();
                self.prevStep();
            });
        }
        
        // Form inputs for live summary update
        document.querySelectorAll('input[name="patient_name"], input[name="patient_email"]').forEach(function(input) {
            input.addEventListener('input', function() {
                self.updateSummary();
            });
        });
    },
    
    selectCard: function(card, group) {
        document.querySelectorAll('.selection-card[data-group="' + group + '"]').forEach(function(c) {
            c.classList.remove('selected');
        });
        card.classList.add('selected');
    },
    
    selectDoctorCard: function(card) {
        document.querySelectorAll('.doctor-selection-card').forEach(function(c) {
            c.classList.remove('selected');
        });
        card.classList.add('selected');
    },
    
    validateStep: function() {
        const currentStepEl = document.getElementById('step-' + this.currentStep);
        if (!currentStepEl) return true;
        
        // Check for radio selections
        const radioInputs = currentStepEl.querySelectorAll('input[type="radio"]');
        const radioGroups = {};
        
        radioInputs.forEach(function(radio) {
            if (!radioGroups[radio.name]) {
                radioGroups[radio.name] = false;
            }
            if (radio.checked) {
                radioGroups[radio.name] = true;
            }
        });
        
        for (let name in radioGroups) {
            if (!radioGroups[name]) {
                alert('Please make a selection to continue.');
                return false;
            }
        }
        
        // Check text inputs
        const textInputs = currentStepEl.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"]');
        for (let input of textInputs) {
            if (input.required && !input.value.trim()) {
                input.focus();
                alert('Please fill in all required fields.');
                return false;
            }
        }
        
        return true;
    },
    
    nextStep: function() {
        if (this.currentStep < this.totalSteps) {
            document.getElementById('step-' + this.currentStep).style.display = 'none';
            this.currentStep++;
            document.getElementById('step-' + this.currentStep).style.display = 'block';
            this.updateStepDisplay();
            this.updateSummary();
        }
    },
    
    prevStep: function() {
        if (this.currentStep > 1) {
            document.getElementById('step-' + this.currentStep).style.display = 'none';
            this.currentStep--;
            document.getElementById('step-' + this.currentStep).style.display = 'block';
            this.updateStepDisplay();
        }
    },
    
    updateStepDisplay: function() {
        const steps = document.querySelectorAll('.wizard-step');
        steps.forEach(function(step, index) {
            step.classList.remove('active', 'completed');
            if (index + 1 < BookingWizard.currentStep) {
                step.classList.add('completed');
                step.querySelector('.step-number').innerHTML = '<i class="fas fa-check"></i>';
            } else if (index + 1 === BookingWizard.currentStep) {
                step.classList.add('active');
                step.querySelector('.step-number').textContent = index + 1;
            } else {
                step.querySelector('.step-number').textContent = index + 1;
            }
        });
        
        const backBtn = document.getElementById('wizard-back');
        const nextBtn = document.getElementById('wizard-next');
        const submitBtn = document.getElementById('wizard-submit');
        
        if (backBtn) {
            backBtn.style.visibility = this.currentStep === 1 ? 'hidden' : 'visible';
        }
        
        if (nextBtn && submitBtn) {
            if (this.currentStep === this.totalSteps) {
                nextBtn.classList.add('hidden');
                submitBtn.classList.remove('hidden');
            } else {
                nextBtn.classList.remove('hidden');
                submitBtn.classList.add('hidden');
            }
        }
    },
    
    updateSummary: function() {
        // Get selected values
        const deptInput = document.querySelector('input[name="department_id"]:checked');
        const doctorInput = document.querySelector('input[name="doctor_id"]:checked');
        const dateInput = document.querySelector('input[name="appointment_date"]:checked');
        const timeInput = document.querySelector('input[name="appointment_time"]:checked');
        const nameInput = document.querySelector('input[name="patient_name"]');
        const emailInput = document.querySelector('input[name="patient_email"]');
        
        // Update summary display
        if (deptInput) {
            document.getElementById('summary-department').textContent = this.departments[deptInput.value] || '-';
        }
        if (doctorInput) {
            document.getElementById('summary-doctor').textContent = this.doctors[doctorInput.value] || '-';
        }
        if (dateInput) {
            document.getElementById('summary-date').textContent = dateInput.value;
        }
        if (timeInput) {
            document.getElementById('summary-time').textContent = timeInput.value;
        }
        if (nameInput) {
            document.getElementById('summary-patient').textContent = nameInput.value || '-';
        }
        if (emailInput) {
            document.getElementById('summary-email').textContent = emailInput.value || '-';
        }
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    BookingWizard.init();
});
</script>

<?php include 'includes/footer.php'; ?>
