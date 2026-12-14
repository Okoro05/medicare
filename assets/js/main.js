/**
 * MediCare - Hospital Appointment Booking System
 * Main JavaScript File
 */

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all components
    initNavigation();
    initAlerts();
    initTabs();
    initConfirmations();
});

/**
 * Navigation functionality
 */
function initNavigation() {
    const navbar = document.querySelector('.navbar');
    
    // Add scroll effect to navbar
    window.addEventListener('scroll', function() {
        if (window.scrollY > 50) {
            navbar.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.boxShadow = '0 1px 2px 0 rgba(0, 0, 0, 0.05)';
        }
    });
}

/**
 * Auto-dismiss alerts
 */
function initAlerts() {
    const alerts = document.querySelectorAll('.alert');
    
    alerts.forEach(function(alert) {
        setTimeout(function() {
            alert.style.opacity = '0';
            alert.style.transition = 'opacity 0.5s ease';
            setTimeout(function() {
                alert.remove();
            }, 500);
        }, 5000);
    });
}

/**
 * Tab functionality for appointments page
 */
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(function(btn) {
        btn.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            
            // Remove active class from all buttons and contents
            tabBtns.forEach(function(b) { b.classList.remove('active'); });
            tabContents.forEach(function(c) { c.classList.add('hidden'); });
            
            // Add active class to clicked button and corresponding content
            this.classList.add('active');
            const content = document.getElementById(tabId + '-appointments');
            if (content) {
                content.classList.remove('hidden');
            }
        });
    });
}

/**
 * Confirmation dialogs for delete/cancel actions
 */
function initConfirmations() {
    const confirmButtons = document.querySelectorAll('[data-confirm]');
    
    confirmButtons.forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            const message = this.getAttribute('data-confirm');
            if (!confirm(message)) {
                e.preventDefault();
            }
        });
    });
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(function() {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.5s ease';
        setTimeout(function() {
            toast.remove();
        }, 500);
    }, 3000);
}

/**
 * Booking Wizard functionality
 */
const BookingWizard = {
    currentStep: 1,
    totalSteps: 5,
    formData: {},
    
    init: function() {
        this.bindEvents();
        this.updateStepDisplay();
    },
    
    bindEvents: function() {
        const self = this;
        
        // Selection cards
        document.querySelectorAll('.selection-card').forEach(function(card) {
            card.addEventListener('click', function() {
                const input = this.querySelector('input[type="radio"]');
                if (input) {
                    input.checked = true;
                    self.selectCard(this);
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
                
                const input = this.querySelector('input[type="radio"]');
                if (input) {
                    input.checked = true;
                }
            });
        });
        
        // Time cards
        document.querySelectorAll('.time-card').forEach(function(card) {
            card.addEventListener('click', function() {
                document.querySelectorAll('.time-card').forEach(function(c) {
                    c.classList.remove('selected');
                });
                this.classList.add('selected');
                
                const input = this.querySelector('input[type="radio"]');
                if (input) {
                    input.checked = true;
                }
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
    },
    
    selectCard: function(card) {
        const name = card.getAttribute('data-group');
        document.querySelectorAll('.selection-card[data-group="' + name + '"]').forEach(function(c) {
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
        
        const requiredInputs = currentStepEl.querySelectorAll('input[required], select[required]');
        let valid = true;
        
        requiredInputs.forEach(function(input) {
            if (!input.value) {
                valid = false;
                input.classList.add('error');
            } else {
                input.classList.remove('error');
            }
        });
        
        // Check for radio button selections
        const radioGroups = currentStepEl.querySelectorAll('input[type="radio"]');
        const radioNames = {};
        
        radioGroups.forEach(function(radio) {
            radioNames[radio.name] = true;
        });
        
        for (let name in radioNames) {
            const checked = currentStepEl.querySelector('input[name="' + name + '"]:checked');
            if (!checked) {
                valid = false;
            }
        }
        
        if (!valid) {
            showToast('Please fill in all required fields', 'error');
        }
        
        return valid;
    },
    
    nextStep: function() {
        if (this.currentStep < this.totalSteps) {
            document.getElementById('step-' + this.currentStep).classList.add('hidden');
            this.currentStep++;
            document.getElementById('step-' + this.currentStep).classList.remove('hidden');
            this.updateStepDisplay();
        }
    },
    
    prevStep: function() {
        if (this.currentStep > 1) {
            document.getElementById('step-' + this.currentStep).classList.add('hidden');
            this.currentStep--;
            document.getElementById('step-' + this.currentStep).classList.remove('hidden');
            this.updateStepDisplay();
        }
    },
    
    updateStepDisplay: function() {
        // Update step indicators
        document.querySelectorAll('.wizard-step').forEach(function(step, index) {
            step.classList.remove('active', 'completed');
            if (index + 1 < this.currentStep) {
                step.classList.add('completed');
            } else if (index + 1 === this.currentStep) {
                step.classList.add('active');
            }
        }.bind(this));
        
        // Update buttons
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
    }
};

// Initialize booking wizard if on booking page
if (document.querySelector('.booking-wizard')) {
    BookingWizard.init();
}

/**
 * Search and filter functionality for doctors page
 */
const DoctorFilter = {
    init: function() {
        this.bindEvents();
    },
    
    bindEvents: function() {
        const searchInput = document.getElementById('doctor-search');
        const departmentFilter = document.getElementById('department-filter');
        
        if (searchInput) {
            searchInput.addEventListener('input', this.filterDoctors.bind(this));
        }
        
        if (departmentFilter) {
            departmentFilter.addEventListener('change', this.filterDoctors.bind(this));
        }
    },
    
    filterDoctors: function() {
        const searchTerm = document.getElementById('doctor-search').value.toLowerCase();
        const departmentId = document.getElementById('department-filter').value;
        const doctorCards = document.querySelectorAll('.doctor-card');
        
        doctorCards.forEach(function(card) {
            const name = card.getAttribute('data-name').toLowerCase();
            const specialization = card.getAttribute('data-specialization').toLowerCase();
            const deptId = card.getAttribute('data-department');
            
            const matchesSearch = name.includes(searchTerm) || specialization.includes(searchTerm);
            const matchesDepartment = !departmentId || deptId === departmentId;
            
            if (matchesSearch && matchesDepartment) {
                card.style.display = '';
            } else {
                card.style.display = 'none';
            }
        });
    }
};

// Initialize doctor filter if on doctors page
if (document.getElementById('doctor-search')) {
    DoctorFilter.init();
}
