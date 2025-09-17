// ===============================
// JalSanchay Authentication System
// ===============================

document.addEventListener('DOMContentLoaded', function() {
    initAuthSystem();
});

function initAuthSystem() {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    
    if (loginForm) {
        initLoginForm();
    }
    
    if (signupForm) {
        initSignupForm();
    }
    
    // Initialize common auth features
    initPasswordToggles();
    initSocialLogins();
}

// ===============================
// LOGIN FUNCTIONALITY
// ===============================

function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    
    loginForm.addEventListener('submit', handleLogin);
    
    // Real-time validation
    const inputs = loginForm.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateLoginField(input));
        input.addEventListener('input', () => clearFieldError(input));
    });
}

async function handleLogin(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        email: formData.get('email'),
        password: formData.get('password'),
        remember: formData.get('remember') === 'on'
    };
    
    // Validate form
    if (!validateLoginData(data)) {
        return;
    }
    
    // Show loading state
    showLoginLoading(true);
    
    try {
        // Simulate API call
        const result = await simulateLoginAPI(data);
        
        if (result.success) {
            // Store user data
            const userData = {
                id: result.user.id,
                name: result.user.name,
                email: result.user.email,
                type: result.user.type,
                token: result.token,
                loginTime: new Date().toISOString()
            };
            
            // Store in localStorage or sessionStorage based on remember me
            const storage = data.remember ? localStorage : sessionStorage;
            storage.setItem('jalSanchayUser', JSON.stringify(userData));
            
            // Show success message
            showNotification('Login successful! Redirecting to dashboard...', 'success');
            
            // Clear any redirect flags
            sessionStorage.removeItem('dashboardRedirect');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.replace('dashboard.html');
            }, 1500);
            
        } else {
            throw new Error(result.message || 'Login failed');
        }
        
    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        showLoginLoading(false);
    }
}

function validateLoginData(data) {
    let isValid = true;
    
    // Email validation
    if (!data.email) {
        showFieldError('email', 'Email is required');
        isValid = false;
    } else if (!isValidEmail(data.email)) {
        showFieldError('email', 'Please enter a valid email address');
        isValid = false;
    }
    
    // Password validation
    if (!data.password) {
        showFieldError('password', 'Password is required');
        isValid = false;
    } else if (data.password.length < 6) {
        showFieldError('password', 'Password must be at least 6 characters');
        isValid = false;
    }
    
    return isValid;
}

function validateLoginField(input) {
    const value = input.value.trim();
    const name = input.name;
    
    switch (name) {
        case 'email':
            if (!value) {
                showFieldError(name, 'Email is required');
            } else if (!isValidEmail(value)) {
                showFieldError(name, 'Please enter a valid email address');
            } else {
                clearFieldError(input);
            }
            break;
            
        case 'password':
            if (!value) {
                showFieldError(name, 'Password is required');
            } else if (value.length < 6) {
                showFieldError(name, 'Password must be at least 6 characters');
            } else {
                clearFieldError(input);
            }
            break;
    }
}

// ===============================
// SIGNUP FUNCTIONALITY
// ===============================

function initSignupForm() {
    const signupForm = document.getElementById('signupForm');
    const passwordInput = document.getElementById('password');
    
    signupForm.addEventListener('submit', handleSignup);
    
    // Real-time validation
    const inputs = signupForm.querySelectorAll('input, select');
    inputs.forEach(input => {
        input.addEventListener('blur', () => validateSignupField(input));
        input.addEventListener('input', () => {
            clearFieldError(input);
            if (input.name === 'password') {
                updatePasswordStrength(input.value);
            }
        });
    });
    
    // Password strength indicator
    if (passwordInput) {
        passwordInput.addEventListener('input', (e) => {
            updatePasswordStrength(e.target.value);
        });
    }
}

async function handleSignup(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        location: formData.get('location'),
        password: formData.get('password'),
        confirmPassword: formData.get('confirmPassword'),
        accountType: formData.get('accountType'),
        terms: formData.get('terms') === 'on',
        newsletter: formData.get('newsletter') === 'on'
    };
    
    // Validate form
    if (!validateSignupData(data)) {
        return;
    }
    
    // Show loading state
    showSignupLoading(true);
    
    try {
        // Simulate API call
        const result = await simulateSignupAPI(data);
        
        if (result.success) {
            // Show success message
            showNotification('Account created successfully! You can now login.', 'success');
            
            // Redirect to login
            setTimeout(() => {
                window.location.replace('login.html');
            }, 2000);
            
        } else {
            throw new Error(result.message || 'Signup failed');
        }
        
    } catch (error) {
        showNotification(error.message, 'error');
    } finally {
        showSignupLoading(false);
    }
}

function validateSignupData(data) {
    let isValid = true;
    
    // Required fields validation
    const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'location', 'password', 'confirmPassword', 'accountType'];
    
    requiredFields.forEach(field => {
        if (!data[field] || data[field].trim() === '') {
            showFieldError(field, `${getFieldLabel(field)} is required`);
            isValid = false;
        }
    });
    
    // Email validation
    if (data.email && !isValidEmail(data.email)) {
        showFieldError('email', 'Please enter a valid email address');
        isValid = false;
    }
    
    // Phone validation
    if (data.phone && !isValidPhone(data.phone)) {
        showFieldError('phone', 'Please enter a valid phone number');
        isValid = false;
    }
    
    // Password validation
    if (data.password) {
        const passwordStrength = getPasswordStrength(data.password);
        if (passwordStrength.score < 3) {
            showFieldError('password', 'Password is too weak. Please use a stronger password.');
            isValid = false;
        }
    }
    
    // Password confirmation
    if (data.password !== data.confirmPassword) {
        showFieldError('confirmPassword', 'Passwords do not match');
        isValid = false;
    }
    
    // Terms acceptance
    if (!data.terms) {
        showFieldError('terms', 'You must agree to the Terms of Service');
        isValid = false;
    }
    
    return isValid;
}

function validateSignupField(input) {
    const value = input.value.trim();
    const name = input.name;
    
    switch (name) {
        case 'firstName':
        case 'lastName':
            if (!value) {
                showFieldError(name, `${getFieldLabel(name)} is required`);
            } else if (value.length < 2) {
                showFieldError(name, `${getFieldLabel(name)} must be at least 2 characters`);
            } else {
                clearFieldError(input);
            }
            break;
            
        case 'email':
            if (!value) {
                showFieldError(name, 'Email is required');
            } else if (!isValidEmail(value)) {
                showFieldError(name, 'Please enter a valid email address');
            } else {
                clearFieldError(input);
            }
            break;
            
        case 'phone':
            if (!value) {
                showFieldError(name, 'Phone number is required');
            } else if (!isValidPhone(value)) {
                showFieldError(name, 'Please enter a valid phone number');
            } else {
                clearFieldError(input);
            }
            break;
            
        case 'password':
            if (!value) {
                showFieldError(name, 'Password is required');
            } else {
                const strength = getPasswordStrength(value);
                if (strength.score < 3) {
                    showFieldError(name, strength.feedback);
                } else {
                    clearFieldError(input);
                }
            }
            break;
            
        case 'confirmPassword':
            const originalPassword = document.getElementById('password').value;
            if (!value) {
                showFieldError(name, 'Please confirm your password');
            } else if (value !== originalPassword) {
                showFieldError(name, 'Passwords do not match');
            } else {
                clearFieldError(input);
            }
            break;
    }
}

// ===============================
// PASSWORD UTILITIES
// ===============================

function updatePasswordStrength(password) {
    const strengthIndicator = document.getElementById('passwordStrength');
    if (!strengthIndicator) return;
    
    const strength = getPasswordStrength(password);
    const fill = strengthIndicator.querySelector('.strength-fill');
    const text = strengthIndicator.querySelector('.strength-text');
    
    // Update progress bar
    fill.style.width = `${(strength.score / 4) * 100}%`;
    
    // Update color and text
    switch (strength.score) {
        case 0:
        case 1:
            fill.style.background = '#ef4444';
            text.textContent = 'Weak';
            break;
        case 2:
            fill.style.background = '#f59e0b';
            text.textContent = 'Fair';
            break;
        case 3:
            fill.style.background = '#3b82f6';
            text.textContent = 'Good';
            break;
        case 4:
            fill.style.background = '#22c55e';
            text.textContent = 'Strong';
            break;
    }
}

function getPasswordStrength(password) {
    let score = 0;
    let feedback = 'Password is too weak';
    
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    
    if (score >= 4) {
        feedback = 'Strong password';
    } else if (score >= 3) {
        feedback = 'Good password';
    } else if (score >= 2) {
        feedback = 'Fair password - consider adding numbers or symbols';
    }
    
    return { score, feedback };
}

function initPasswordToggles() {
    const passwordToggles = document.querySelectorAll('.password-toggle');
    
    passwordToggles.forEach(toggle => {
        toggle.addEventListener('click', () => {
            const input = toggle.parentElement.querySelector('input');
            const icon = toggle.querySelector('i');
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });
}

// ===============================
// SOCIAL LOGIN
// ===============================

function initSocialLogins() {
    const googleBtn = document.querySelector('.google-btn');
    const facebookBtn = document.querySelector('.facebook-btn');
    
    if (googleBtn) {
        googleBtn.addEventListener('click', () => handleSocialLogin('google'));
    }
    
    if (facebookBtn) {
        facebookBtn.addEventListener('click', () => handleSocialLogin('facebook'));
    }
}

function handleSocialLogin(provider) {
    showNotification(`${provider.charAt(0).toUpperCase() + provider.slice(1)} login is not yet implemented in this demo.`, 'info');
    
    // In a real application, you would integrate with the respective OAuth providers
    // Example for Google: window.location.href = '/auth/google';
}

// ===============================
// API SIMULATION
// ===============================

function simulateLoginAPI(data) {
    return new Promise((resolve) => {
        setTimeout(() => {
            // Get registered users from localStorage
            const registeredUsers = JSON.parse(localStorage.getItem('jalSanchayRegisteredUsers') || '[]');
            
            // Find user with matching email and password
            const user = registeredUsers.find(u => u.email === data.email && u.password === data.password);
            
            if (user) {
                resolve({
                    success: true,
                    user: {
                        id: user.id,
                        name: `${user.firstName} ${user.lastName}`,
                        email: user.email,
                        type: user.accountType || 'Individual'
                    },
                    token: `token_${user.id}_${Date.now()}`
                });
            } else {
                // Also check for demo credentials
                if (data.email === 'demo@jalsanchay.com' && data.password === 'demo123') {
                    resolve({
                        success: true,
                        user: {
                            id: 'demo',
                            name: 'Demo User',
                            email: data.email,
                            type: 'Individual'
                        },
                        token: 'demo_token_123'
                    });
                } else {
                    resolve({
                        success: false,
                        message: 'Invalid email or password. Please sign up first if you don\'t have an account.'
                    });
                }
            }
        }, 1000);
    });
}

function simulateSignupAPI(data) {
    return new Promise((resolve) => {
        setTimeout(() => {
            // Get existing registered users
            const registeredUsers = JSON.parse(localStorage.getItem('jalSanchayRegisteredUsers') || '[]');
            
            // Check if email already exists
            const existingUser = registeredUsers.find(u => u.email === data.email);
            if (existingUser) {
                resolve({
                    success: false,
                    message: 'An account with this email already exists. Please login instead.'
                });
                return;
            }
            
            // Create new user
            const newUser = {
                id: Date.now().toString(),
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                phone: data.phone,
                location: data.location,
                password: data.password, // In real app, this would be hashed
                accountType: data.accountType,
                newsletter: data.newsletter,
                createdAt: new Date().toISOString()
            };
            
            // Add to registered users
            registeredUsers.push(newUser);
            localStorage.setItem('jalSanchayRegisteredUsers', JSON.stringify(registeredUsers));
            
            resolve({
                success: true,
                message: 'Account created successfully! You can now login.',
                user: newUser
            });
        }, 1500);
    });
}

// ===============================
// UI UTILITIES
// ===============================

function showLoginLoading(show) {
    const btn = document.getElementById('loginBtn');
    const btnText = btn.querySelector('.btn-text');
    const btnLoader = btn.querySelector('.btn-loader');
    
    if (show) {
        btnText.style.display = 'none';
        btnLoader.style.display = 'block';
        btn.disabled = true;
    } else {
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        btn.disabled = false;
    }
}

function showSignupLoading(show) {
    const btn = document.getElementById('signupBtn');
    const btnText = btn.querySelector('.btn-text');
    const btnLoader = btn.querySelector('.btn-loader');
    
    if (show) {
        btnText.style.display = 'none';
        btnLoader.style.display = 'block';
        btn.disabled = true;
    } else {
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
        btn.disabled = false;
    }
}

function showFieldError(fieldName, message) {
    const errorElement = document.getElementById(`${fieldName}-error`);
    const inputElement = document.querySelector(`[name="${fieldName}"]`);
    
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
    
    if (inputElement) {
        inputElement.style.borderColor = '#ef4444';
    }
}

function clearFieldError(input) {
    const errorElement = document.getElementById(`${input.name}-error`);
    
    if (errorElement) {
        errorElement.style.display = 'none';
    }
    
    input.style.borderColor = '';
}

// ===============================
// VALIDATION UTILITIES
// ===============================

function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function isValidPhone(phone) {
    const re = /^[\+]?[(]?[\d\s\-\(\)]{10,}$/;
    return re.test(phone.replace(/\s/g, ''));
}

function getFieldLabel(fieldName) {
    const labels = {
        'firstName': 'First Name',
        'lastName': 'Last Name',
        'email': 'Email',
        'phone': 'Phone',
        'location': 'Location',
        'password': 'Password',
        'confirmPassword': 'Confirm Password',
        'accountType': 'Account Type'
    };
    return labels[fieldName] || fieldName;
}

// ===============================
// NOTIFICATION SYSTEM
// ===============================

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button class="notification-close" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
        z-index: 10000;
        min-width: 300px;
        animation: slideInRight 0.3s ease-out;
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

function getNotificationIcon(type) {
    switch (type) {
        case 'success': return 'check-circle';
        case 'error': return 'exclamation-circle';
        case 'warning': return 'exclamation-triangle';
        default: return 'info-circle';
    }
}

// ===============================
// SESSION MANAGEMENT
// ===============================

function getCurrentUser() {
    const userData = localStorage.getItem('jalSanchayUser') || sessionStorage.getItem('jalSanchayUser');
    return userData ? JSON.parse(userData) : null;
}

function isUserLoggedIn() {
    return getCurrentUser() !== null;
}

function logout() {
    localStorage.removeItem('jalSanchayUser');
    sessionStorage.removeItem('jalSanchayUser');
    window.location.href = 'index.html';
}

// Auto-redirect to dashboard if already logged in (optional)
// Commented out to prevent redirect loops - users can manually go to dashboard
/*
if (isUserLoggedIn() && 
    (window.location.pathname.includes('login.html') || window.location.pathname.includes('signup.html'))) {
    console.log('User already logged in');
    // Uncomment next line if you want auto-redirect:
    // window.location.href = 'dashboard.html';
}
*/

// Export for use in other scripts
window.JalSanchayAuth = {
    getCurrentUser,
    isUserLoggedIn,
    logout,
    showNotification
};