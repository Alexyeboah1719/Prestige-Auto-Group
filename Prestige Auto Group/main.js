/**
 * PRESTIGE AUTO GROUP - main.js
 * Handles navigation, scroll effects, reveal animations, toasts
 */

// ─── NAVBAR SCROLL EFFECT ────────────────────────────────────────────
function initNavbar() {
  const navbar = document.querySelector('.navbar-prestige');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  // Set active nav link
  const links = document.querySelectorAll('.navbar-prestige .nav-link');
  links.forEach(link => {
    const href = link.getAttribute('href');
    if (href && (window.location.pathname.endsWith(href) ||
        (window.location.pathname === '/' && href === '../index.html') ||
        (window.location.pathname.endsWith('index.html') && href === '../index.html'))) {
      link.classList.add('active');
    }
  });
}

// ─── SCROLL REVEAL ────────────────────────────────────────────────────
function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('visible'), i * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  elements.forEach(el => observer.observe(el));
}

// ─── TOAST NOTIFICATIONS ──────────────────────────────────────────────
function showToast(message, type = 'info', title = 'Prestige Auto') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const id = 'toast_' + Date.now();
  const html = `
    <div id="${id}" class="toast toast-prestige show mb-2" role="alert" aria-live="assertive">
      <div class="toast-header">
        <span class="me-2">${icons[type] || '🔔'}</span>
        <strong class="me-auto">${title}</strong>
        <button type="button" class="btn-close" onclick="removeToast('${id}')"></button>
      </div>
      <div class="toast-body">${message}</div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
  setTimeout(() => removeToast(id), 4000);
}

function removeToast(id) {
  const el = document.getElementById(id);
  if (el) {
    el.style.opacity = '0';
    el.style.transform = 'translateX(100%)';
    el.style.transition = 'all 0.3s ease';
    setTimeout(() => el.remove(), 300);
  }
}
window.removeToast = removeToast;

// ─── COUNTER ANIMATION ────────────────────────────────────────────────
function animateCounters() {
  const counters = document.querySelectorAll('.counter');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.getAttribute('data-target'));
        let current = 0;
        const increment = target / 60;
        const timer = setInterval(() => {
          current += increment;
          if (current >= target) {
            current = target;
            clearInterval(timer);
          }
          el.textContent = Math.floor(current) + (el.getAttribute('data-suffix') || '');
        }, 16);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.3 });
  counters.forEach(c => observer.observe(c));
}

// ─── CHECK AUTH STATE ─────────────────────────────────────────────────
function getCurrentUser() {
  const u = localStorage.getItem('pag_current_user');
  return u ? JSON.parse(u) : null;
}

function updateNavAuth() {
  const user = getCurrentUser();
  const loginLink = document.getElementById('navLoginLink');
  const userMenu = document.getElementById('navUserMenu');
  if (!loginLink && !userMenu) return;

  if (user) {
    if (loginLink) loginLink.style.display = 'none';
    if (userMenu) {
      userMenu.style.display = 'flex';
      const nameEl = document.getElementById('navUserName');
      if (nameEl) nameEl.textContent = user.name.split(' ')[0];
      const avatarEl = document.getElementById('navUserAvatar');
      if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();
    }
  } else {
    if (loginLink) loginLink.style.display = '';
    if (userMenu) userMenu.style.display = 'none';
  }
}

function logoutUser() {
  localStorage.removeItem('pag_current_user');
  showToast('Logged out successfully. See you soon!', 'info');
  setTimeout(() => { window.location.href = 'index.html'; }, 1000);
}
window.logoutUser = logoutUser;

// ─── REFRESH FEATURED CARS (called from admin dashboard) ─────────────
function refreshFeaturedCars() {
  loadFeaturedCars();
}
window.refreshFeaturedCars = refreshFeaturedCars;

// ─── LOAD CARS DYNAMICALLY ─────────────────────────────────────
function loadFeaturedCars() {
  const cars = JSON.parse(localStorage.getItem('pag_cars') || '[]');
  const grid = document.getElementById('featuredCarsGrid');
  const loading = document.getElementById('featuredLoading');
  
  if (!grid) return;
  
  // If no cars in localStorage, show default cars
  if (!cars.length) {
    showDefaultCars();
    return;
  }
  
  // Show uploaded cars
  loading?.remove();
  const availableCars = cars.filter(c => c.available !== false);
  // Sort by creation date (newest first) and take only 3 most recent cars
  const sortedCars = availableCars.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const featured = sortedCars.slice(0, 3);
  
  grid.innerHTML = featured.map(car => {
    const isRental = car.listing === 'rental' || car.listing === 'both';
    const isSale = car.listing === 'sale' || car.listing === 'both';
    const priceDisplay = isRental && car.dailyPrice ? `GH₵${car.dailyPrice}/day` : 
                      isSale && car.salePrice ? `GH₵${car.salePrice}` : 'Price on request';
    
    return `
      <div class="col-lg-4 col-md-6 mb-4 reveal delay-${Math.floor(Math.random() * 4) + 1}">
        <div class="car-card">
          <div class="car-card-image" style="background-image:url('${car.images?.[0] || getDefaultCarImage(car.type)}');">
            ${isRental ? '<span class="car-badge rental">For Rent</span>' : ''}
            ${isSale ? '<span class="car-badge sale">For Sale</span>' : ''}
          </div>
          <div class="car-card-body">
            <div class="car-year">${car.year}</div>
            <div class="car-name">${car.make} ${car.model}</div>
            <div class="car-specs">
              <span class="car-spec"><i class="bi bi-fuel-pump"></i>${car.fuel || 'Petrol'}</span>
              <span class="car-spec"><i class="bi bi-gear"></i>${car.transmission || 'Auto'}</span>
              <span class="car-spec"><i class="bi bi-people"></i>${car.seats || 5} Seats</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:15px;">
              <div class="car-price">${priceDisplay}</div>
              <a href="${isRental ? 'rentals' : 'sales'}.html" class="btn btn-gold btn-sm px-3">View</a>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function showDefaultCars() {
  const grid = document.getElementById('featuredCarsGrid');
  const loading = document.getElementById('featuredLoading');
  
  if (!grid || !loading) return;
  
  const defaultCars = [
    {
      make: 'Mercedes-Benz',
      model: 'E-Class',
      year: 2023,
      type: 'sedan',
      fuel: 'Petrol',
      transmission: 'Automatic',
      seats: 5,
      listing: 'both',
      dailyPrice: 250,
      salePrice: 85000,
      image: 'https://images.unsplash.com/photo-1550355148-5cf8c5b5b5d?w=800&h=600&fit=crop'
    },
    {
      make: 'BMW',
      model: 'X5',
      year: 2023,
      type: 'suv',
      fuel: 'Petrol',
      transmission: 'Automatic',
      seats: 7,
      listing: 'both',
      dailyPrice: 300,
      salePrice: 95000,
      image: 'https://images.unsplash.com/photo-1552519507-4b9d1d0f6d1d?w=800&h=600&fit=crop'
    },
    {
      make: 'Toyota',
      model: 'Land Cruiser',
      year: 2023,
      type: 'suv',
      fuel: 'Diesel',
      transmission: 'Automatic',
      seats: 8,
      listing: 'both',
      dailyPrice: 350,
      salePrice: 120000,
      image: 'https://images.unsplash.com/photo-1549394342-1923a3d8d3b?w=800&h=600&fit=crop'
    }
  ];
  
  loading?.remove();
  grid.innerHTML = defaultCars.map((car, index) => `
    <div class="col-lg-4 col-md-6 mb-4 reveal delay-${index + 1}">
      <div class="car-card">
        <div class="car-card-image" style="background-image:url('${car.image}');">
          <span class="car-badge rental">For Rent</span>
          <span class="car-badge sale">For Sale</span>
        </div>
        <div class="car-card-body">
          <div class="car-year">${car.year}</div>
          <div class="car-name">${car.make} ${car.model}</div>
          <div class="car-specs">
            <span class="car-spec"><i class="bi bi-fuel-pump"></i>${car.fuel}</span>
            <span class="car-spec"><i class="bi bi-gear"></i>${car.transmission}</span>
            <span class="car-spec"><i class="bi bi-people"></i>${car.seats} Seats</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:15px;">
            <div class="car-price">GH₵${car.dailyPrice}/day • GH₵${car.salePrice}</div>
            <a href="rentals.html" class="btn btn-gold btn-sm px-3">View</a>
          </div>
        </div>
      </div>
    </div>
  `).join('');
}

function getDefaultCarImage(carType) {
  const images = {
    sedan: 'https://images.unsplash.com/photo-1550355148-5cf8c5b5b5d?w=800&h=600&fit=crop',
    suv: 'https://images.unsplash.com/photo-1549394342-1923a3d8d3b?w=800&h=600&fit=crop',
    truck: 'https://images.unsplash.com/photo-1559056996-5c5d8b9c5e2c?w=800&h=600&fit=crop',
    van: 'https://images.unsplash.com/photo-1570122617700-4b919cd2b0c7?w=800&h=600&fit=crop',
    convertible: 'https://images.unsplash.com/photo-1583121274602-3e282ec5c978?w=800&h=600&fit=crop'
  };
  return images[carType] || images.sedan;
}

// ─── INIT ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initScrollReveal();
  animateCounters();
  updateNavAuth();
  loadFeaturedCars();
});