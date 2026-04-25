/**
 * PRESTIGE AUTO GROUP - auth.js
 * Handles user registration, login, session management
 */

const PAG_USERS_KEY = 'pag_users';
const PAG_CURRENT_KEY = 'pag_current_user';

// ─── HELPERS ──────────────────────────────────────────────────────────
function getUsers() {
  const u = localStorage.getItem(PAG_USERS_KEY);
  const users = u ? JSON.parse(u) : [];
  // Ensure default admin exists
  if (!users.find(x => x.email === 'admin@prestigeauto.gh')) {
    users.push({
      id: 'admin_001',
      name: 'Admin',
      email: 'admin@prestigeauto.gh',
      phone: '+233200000000',
      password: hashPassword('admin123'),
      role: 'admin',
      createdAt: new Date().toISOString()
    });
    saveUsers(users);
  }
  return users;
}

function saveUsers(users) {
  localStorage.setItem(PAG_USERS_KEY, JSON.stringify(users));
}

function hashPassword(pw) {
  // Simple obfuscation (not real crypto — fine for demo)
  return btoa(pw + '_pag_salt_2024');
}

function setCurrentUser(user) {
  const safe = { ...user };
  delete safe.password;
  localStorage.setItem(PAG_CURRENT_KEY, JSON.stringify(safe));
}

// ─── SIGNUP ───────────────────────────────────────────────────────────
function handleSignup(e) {
  e.preventDefault();
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim().toLowerCase();
  const phone = document.getElementById('signupPhone').value.trim();
  const password = document.getElementById('signupPassword').value;
  const confirm = document.getElementById('signupConfirm').value;
  const terms = document.getElementById('signupTerms').checked;

  // Validation
  if (!name || name.length < 2) return showAuthError('Please enter your full name.');
  if (!validateEmail(email)) return showAuthError('Please enter a valid email address.');
  if (!phone || phone.length < 10) return showAuthError('Please enter a valid phone number.');
  if (password.length < 6) return showAuthError('Password must be at least 6 characters.');
  if (password !== confirm) return showAuthError('Passwords do not match.');
  if (!terms) return showAuthError('Please accept the terms and conditions.');

  const users = getUsers();
  if (users.find(u => u.email === email)) {
    return showAuthError('An account with this email already exists. Please login.');
  }

  const newUser = {
    id: 'user_' + Date.now(),
    name,
    email,
    phone,
    password: hashPassword(password),
    role: 'user',
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  saveUsers(users);
  setCurrentUser(newUser);

  showToast('Account created successfully! Welcome to Prestige Auto Group! 🎉', 'success');
  setTimeout(() => { window.location.href = 'user-dashboard.html'; }, 1200);
}

// ─── LOGIN ────────────────────────────────────────────────────────────
function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) return showAuthError('Please enter your email and password.');

  const users = getUsers();
  const user = users.find(u => u.email === email && u.password === hashPassword(password));

  if (!user) {
    return showAuthError('Invalid email or password. Please try again.');
  }

  setCurrentUser(user);
  showToast(`Welcome back, ${user.name.split(' ')[0]}! 👋`, 'success');

  setTimeout(() => {
    if (user.role === 'admin') {
      window.location.href = 'admin-dashboard.html';
    } else {
      window.location.href = 'user-dashboard.html';
    }
  }, 1000);
}

// ─── PASSWORD TOGGLE ──────────────────────────────────────────────────
function togglePassword(inputId, btnId) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
  if (!input || !btn) return;
  if (input.type === 'password') {
    input.type = 'text';
    btn.innerHTML = '<i class="bi bi-eye-slash"></i>';
  } else {
    input.type = 'password';
    btn.innerHTML = '<i class="bi bi-eye"></i>';
  }
}
window.togglePassword = togglePassword;

// ─── UTILS ────────────────────────────────────────────────────────────
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showAuthError(msg) {
  const el = document.getElementById('authError');
  if (el) {
    el.textContent = msg;
    el.style.display = 'block';
    setTimeout(() => el.style.display = 'none', 4000);
  }
  showToast(msg, 'error');
}

// ─── ROUTE GUARD ──────────────────────────────────────────────────────
function requireAuth(role = null) {
  const user = JSON.parse(localStorage.getItem(PAG_CURRENT_KEY) || 'null');
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  if (role && user.role !== role) {
    showToast('Access denied. Redirecting...', 'error');
    setTimeout(() => {
      window.location.href = user.role === 'admin' ? 'admin-dashboard.html' : 'user-dashboard.html';
    }, 800);
    return null;
  }
  return user;
}

// ─── INIT ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  getUsers(); // Ensure admin seeded

  const signupForm = document.getElementById('signupForm');
  if (signupForm) signupForm.addEventListener('submit', handleSignup);

  const loginForm = document.getElementById('loginForm');
  if (loginForm) loginForm.addEventListener('submit', handleLogin);
});