# MediCare - Hospital Appointment Booking System

A full-stack web application for hospital appointment booking built with PHP, MySQL, HTML, and CSS.

![MediCare Screenshot](https://via.placeholder.com/800x400/0ea5e9/ffffff?text=MediCare+Hospital+Booking+System)

## Features

### Patient Features
- **Browse Departments** - View all medical departments with descriptions and doctor counts
- **View Doctors** - Search and filter doctors by name, specialty, or department
- **Book Appointments** - Multi-step wizard for booking appointments:
  1. Select Department
  2. Select Doctor
  3. Select Date & Time
  4. Enter Patient Details
  5. Confirm Booking
- **My Appointments** - View, reschedule, and cancel appointments
- **User Authentication** - Register and login with secure password hashing

### Technical Features
- **CRUD Operations** - Create, Read, Update, Delete appointments
- **MySQLi Prepared Statements** - Secure database queries preventing SQL injection
- **Password Hashing** - Secure password storage using `password_hash()` and `password_verify()`
- **Session Management** - Secure user authentication with PHP sessions
- **Input Validation** - Server-side validation and sanitization
- **Responsive Design** - Mobile-friendly interface

## Technologies Used

- **Backend:** PHP 7.4+
- **Database:** MySQL with MySQLi extension
- **Frontend:** HTML5, CSS3, JavaScript
- **Icons:** Font Awesome 6
- **Styling:** Custom CSS with CSS Variables

## Project Structure

```
medicare/
├── assets/
│   ├── css/
│   │   └── style.css          # Main stylesheet
│   ├── js/
│   │   └── main.js            # JavaScript functionality
│   └── images/                # Image assets
├── includes/
│   ├── config.php             # Database configuration & helper functions
│   ├── header.php             # Common header component
│   └── footer.php             # Common footer component
├── sql/
│   └── database.sql           # Database schema & sample data
├── index.php                  # Home page
├── departments.php            # Departments listing
├── doctors.php                # Doctors listing with search/filter
├── book-appointment.php       # Multi-step booking wizard
├── booking-success.php        # Booking confirmation page
├── my-appointments.php        # User's appointments (CRUD)
├── login.php                  # User login
├── register.php               # User registration
├── logout.php                 # Logout handler
└── README.md                  # This file
```

## Database Schema

### Tables

1. **users** - Patient accounts
   - id, full_name, email, password, phone, created_at

2. **departments** - Medical departments
   - id, name, description, icon, created_at

3. **doctors** - Doctor profiles
   - id, full_name, department_id, specialization, bio, experience_years, rating, available_days, profile_image

4. **appointments** - Appointment bookings
   - id, user_id, doctor_id, appointment_date, appointment_time, patient_name, patient_email, patient_phone, notes, status, created_at

## Installation

### Prerequisites
- PHP 7.4 or higher
- MySQL 5.7 or higher
- Web server (Apache/Nginx)

### Setup Instructions

1. **Clone or download the project** to your web server directory:
   ```bash
   git clone <repository-url>
   cd medicare
   ```

2. **Create the database:**
   - Open phpMyAdmin or MySQL command line
   - Import the `sql/database.sql` file:
   ```bash
   mysql -u root -p < sql/database.sql
   ```
   Or use phpMyAdmin to import the SQL file.

3. **Configure database connection:**
   - Open `includes/config.php`
   - Update database credentials:
   ```php
   define('DB_HOST', 'localhost');
   define('DB_USERNAME', 'your_username');
   define('DB_PASSWORD', 'your_password');
   define('DB_NAME', 'medicare_db');
   ```

4. **Access the application:**
   - Open your browser
   - Navigate to `http://localhost/medicare/`

### Default Login Credentials
- **Email:** john@example.com
- **Password:** password123

## Security Features

### 1. SQL Injection Prevention
All database queries use MySQLi prepared statements:
```php
$stmt = $conn->prepare("SELECT * FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
```

### 2. Password Security
Passwords are hashed using PHP's `password_hash()`:
```php
$hashed_password = password_hash($password, PASSWORD_DEFAULT);
```

Verification uses `password_verify()`:
```php
if (password_verify($password, $hashed_password)) {
    // Login successful
}
```

### 3. Input Sanitization
All user inputs are sanitized:
```php
function sanitize($conn, $input) {
    return htmlspecialchars(strip_tags(trim($conn->real_escape_string($input))));
}
```

### 4. Session Security
- Sessions are started securely
- Session data is cleared on logout
- Session cookies are properly destroyed

### 5. XSS Prevention
Output is escaped using `htmlspecialchars()`:
```php
echo htmlspecialchars($user_input);
```

## CRUD Operations

### Create (Book Appointment)
```php
$stmt = $conn->prepare("INSERT INTO appointments 
    (user_id, doctor_id, appointment_date, appointment_time, patient_name, patient_email, patient_phone, notes, status) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'upcoming')");
```

### Read (View Appointments)
```php
$stmt = $conn->prepare("SELECT a.*, d.full_name as doctor_name 
                       FROM appointments a 
                       JOIN doctors d ON a.doctor_id = d.id 
                       WHERE a.user_id = ?");
```

### Update (Reschedule)
```php
$stmt = $conn->prepare("UPDATE appointments 
                       SET appointment_date = ?, appointment_time = ? 
                       WHERE id = ? AND user_id = ?");
```

### Delete (Cancel)
```php
$stmt = $conn->prepare("UPDATE appointments 
                       SET status = 'cancelled' 
                       WHERE id = ? AND user_id = ?");
```

## Pages Overview

### 1. Home Page (index.php)
- Hero section with call-to-action
- Statistics display
- Features section
- Featured departments
- About section
- Featured doctors
- CTA section

### 2. Departments Page (departments.php)
- Grid of all departments
- Doctor count per department
- Quick book/view actions

### 3. Doctors Page (doctors.php)
- Search by name or specialty
- Filter by department
- Doctor cards with ratings, experience
- Available days display
- Book appointment button

### 4. Book Appointment (book-appointment.php)
- 5-step wizard
- Department selection
- Doctor selection
- Date & time selection
- Patient details form
- Confirmation summary

### 5. My Appointments (my-appointments.php)
- Tabbed interface (Upcoming/Completed/Cancelled)
- Appointment cards with details
- Reschedule functionality
- Cancel with confirmation

### 6. Authentication (login.php, register.php)
- User registration with validation
- Secure login with password hashing
- Session management

## Customization

### Changing Colors
Edit CSS variables in `assets/css/style.css`:
```css
:root {
    --primary-color: #0ea5e9;
    --secondary-color: #10b981;
    /* ... */
}
```

### Adding Departments
Insert into `departments` table:
```sql
INSERT INTO departments (name, description, icon) 
VALUES ('New Department', 'Description', 'icon-name');
```

### Adding Doctors
Insert into `doctors` table with department_id reference.

## Browser Compatibility

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## License

This project is created for educational purposes.

## Credits

- Font Awesome for icons
- Unsplash for stock images
- Google Fonts (system fonts used)

## Support

For issues or questions, please refer to the project documentation or contact support.

---

**MediCare Hospital - Your Health, Our Priority**
