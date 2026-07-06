/**
 * auth.js — Login Page Logic
 *
 * Handles the login form submission.
 * Sends credentials to /api/auth/login.
 * Stores the JWT token in localStorage.
 * Redirects to /dashboard on success.
 */

// If user already has a valid token, skip login and go to dashboard
if (localStorage.getItem('sw_token')) {
  window.location.href = '/dashboard';
}

// Get form and error elements
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const loginBtn = document.getElementById('login-btn');

// Listen for form submit event
loginForm.addEventListener('submit', async function (e) {
  e.preventDefault(); // Prevent page reload on form submit

  // Hide any previous error messages
  loginError.style.display = 'none';

  // Get entered values
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();

  // Basic client-side validation
  if (!username || !password) {
    showError('Please enter both username and password.');
    return;
  }

  // Disable button while request is in progress
  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';

  try {
    // Send POST request to login API
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    // Parse JSON response
    const data = await response.json();

    if (response.ok && data.success) {
      // Store the token in localStorage for later use
      localStorage.setItem('sw_token', data.token);
      // Also store username to display in dashboard
      localStorage.setItem('sw_user', username);

      // Redirect to dashboard
      window.location.href = '/dashboard';
    } else {
      // Show error from server
      showError(data.message || 'Login failed. Please try again.');
    }
  } catch (err) {
    // Network or unexpected error
    showError('Network error. Is the server running?');
    console.error(err);
  } finally {
    // Re-enable the button
    loginBtn.disabled = false;
    loginBtn.textContent = 'Login';
  }
});

// Helper function to show error messages
function showError(message) {
  loginError.textContent = message;
  loginError.style.display = 'block';
}
