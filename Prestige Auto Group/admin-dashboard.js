/**
 * PRESTIGE AUTO GROUP - admin-dashboard.js
 * Manages cars, bookings, sales, imports from admin perspective
 */

const CARS_KEY = 'pag_cars';
const BOOKINGS_KEY = 'pag_bookings';
const IMPORTS_KEY = 'pag_import_requests';
const PURCHASES_KEY = 'pag_purchases';
const AIRPORT_PICKUPS_KEY = 'pag_airport_pickups';
const AIRPORT_ZONES_KEY = 'pag_airport_zones';

// ─── DATA ACCESS ──────────────────────────────────────────────────────
function getCars() { return JSON.parse(localStorage.getItem(CARS_KEY) || '[]'); }
function saveCars(c) { localStorage.setItem(CARS_KEY, JSON.stringify(c)); }
function getBookings() { return JSON.parse(localStorage.getItem(BOOKINGS_KEY) || '[]'); }
function saveBookings(b) { localStorage.setItem(BOOKINGS_KEY, JSON.stringify(b)); }
function getImports() { return JSON.parse(localStorage.getItem(IMPORTS_KEY) || '[]'); }
function getPurchases() { return JSON.parse(localStorage.getItem(PURCHASES_KEY) || '[]'); }
function savePurchases(p) { localStorage.setItem(PURCHASES_KEY, JSON.stringify(p)); }
function getUsers() { return JSON.parse(localStorage.getItem('pag_users') || '[]'); }
function getAirportPickups() { return JSON.parse(localStorage.getItem(AIRPORT_PICKUPS_KEY) || '[]'); }
function saveAirportPickups(p) { localStorage.setItem(AIRPORT_PICKUPS_KEY, JSON.stringify(p)); }
function getAirportZones() { 
  const zones = JSON.parse(localStorage.getItem(AIRPORT_ZONES_KEY) || '[]');
  // Initialize default zones if none exist
  if (zones.length === 0) {
    const defaultZones = [
      { id: 'zone_a', name: 'Zone A (Close to Airport)', areas: ['East Legon', 'Airport', 'Dzorwulu'], price: 80 },
      { id: 'zone_b', name: 'Zone B (Mid-range)', areas: ['Madina', 'Achimota', 'Adenta'], price: 120 },
      { id: 'zone_c', name: 'Zone C (Far)', areas: ['Kasoa', 'Tema', 'Amasaman'], price: 150 }
    ];
    saveAirportZones(defaultZones);
    return defaultZones;
  }
  return zones;
}
function saveAirportZones(z) { localStorage.setItem(AIRPORT_ZONES_KEY, JSON.stringify(z)); }
function getAdminNotifications() { return JSON.parse(localStorage.getItem('pag_admin_notifications') || '[]'); }
function saveAdminNotifications(n) { localStorage.setItem('pag_admin_notifications', JSON.stringify(n)); }

// ─── STATS ────────────────────────────────────────────────────────────
function renderStats() {
  const cars = getCars();
  const bookings = getBookings();
  const purchases = getPurchases();
  const users = getUsers().filter(u => u.role !== 'admin');
  const imports = getImports();

  const totalRevenue = bookings
    .filter(b => b.status === 'approved')
    .reduce((s, b) => s + (parseFloat(b.totalPrice) || 0), 0)
    + purchases.filter(p => p.status === 'sold').reduce((s, p) => s + (parseFloat(p.price) || 0), 0);

  setEl('statTotalCars', cars.length);
  setEl('statAvailable', cars.filter(c => c.available !== false).length);
  setEl('statBookings', bookings.length);
  setEl('statRevenue', 'GH₵ ' + totalRevenue.toLocaleString());
  setEl('statUsers', users.length);
  setEl('statImports', imports.length);
  setEl('statPending', bookings.filter(b => b.status === 'pending').length);
  setEl('statSales', purchases.length);
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ─── CARS CRUD ────────────────────────────────────────────────────────
let editingCarId = null;
let uploadedImages = []; // base64 array

function openAddCarModal(carId = null) {
  editingCarId = carId;
  uploadedImages = [];
  const form = document.getElementById('carForm');
  if (!form) return;

  // Reset
  form.reset();
  document.getElementById('imagePreviewGrid').innerHTML = '';
  document.getElementById('modalCarTitle').textContent = carId ? 'Edit Car' : 'Add New Car';

  if (carId) {
    const cars = getCars();
    const car = cars.find(c => c.id === carId);
    if (car) {
      document.getElementById('carName').value = car.name || '';
      document.getElementById('carYear').value = car.year || '';
      document.getElementById('carType').value = car.type || 'sedan';
      document.getElementById('carFuel').value = car.fuel || 'Petrol';
      document.getElementById('carTransmission').value = car.transmission || 'Automatic';
      document.getElementById('carSeats').value = car.seats || 5;
      document.getElementById('carMileage').value = car.mileage || '';
      document.getElementById('carColor').value = car.color || '';
      document.getElementById('carListing').value = car.listing || 'rental';
      document.getElementById('carPriceDaily').value = car.priceDaily || '';
      document.getElementById('carPriceWeekly').value = car.priceWeekly || '';
      document.getElementById('carPriceMonthly').value = car.priceMonthly || '';
      document.getElementById('carSalePrice').value = car.salePrice || '';
      document.getElementById('carDescription').value = car.description || '';
      document.getElementById('carAvailable').checked = car.available !== false;
      uploadedImages = car.images ? [...car.images] : [];
      renderImagePreviews();
      togglePricingFields();
    }
  } else {
    togglePricingFields();
  }

  const modal = new bootstrap.Modal(document.getElementById('carModal'));
  modal.show();
}
window.openAddCarModal = openAddCarModal;

function togglePricingFields() {
  const listing = document.getElementById('carListing')?.value;
  const rentalFields = document.getElementById('rentalPricingFields');
  const saleFields = document.getElementById('salePricingFields');
  if (!rentalFields || !saleFields) return;
  if (listing === 'both') {
    rentalFields.style.display = 'block';
    saleFields.style.display = 'block';
  } else if (listing === 'sale') {
    rentalFields.style.display = 'none';
    saleFields.style.display = 'block';
  } else {
    rentalFields.style.display = 'block';
    saleFields.style.display = 'none';
  }
}
window.togglePricingFields = togglePricingFields;

function handleImageUpload(files) {
  const maxImages = 8;
  const remaining = maxImages - uploadedImages.length;
  const toProcess = Array.from(files).slice(0, remaining);

  toProcess.forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e => {
      uploadedImages.push(e.target.result);
      renderImagePreviews();
    };
    reader.readAsDataURL(file);
  });

  if (files.length > remaining) {
    showToast(`Max ${maxImages} images per car. Some images were skipped.`, 'warning');
  }
}

function renderImagePreviews() {
  const grid = document.getElementById('imagePreviewGrid');
  if (!grid) return;
  grid.innerHTML = uploadedImages.map((img, i) => `
    <div class="image-preview-item">
      <img src="${img}" alt="Car image ${i + 1}">
      <button class="image-preview-remove" onclick="removeImage(${i})" title="Remove">×</button>
    </div>
  `).join('');
}
window.removeImage = function(index) {
  uploadedImages.splice(index, 1);
  renderImagePreviews();
};

function saveCar() {
  const name = document.getElementById('carName').value.trim();
  const year = document.getElementById('carYear').value.trim();
  const type = document.getElementById('carType').value;
  const listing = document.getElementById('carListing').value;

  if (!name) return showToast('Car name is required.', 'error');
  if (!year) return showToast('Year is required.', 'error');
  if (uploadedImages.length === 0) return showToast('Please upload at least one image.', 'error');

  const listing_val = listing;
  const priceDaily = document.getElementById('carPriceDaily').value;
  const priceWeekly = document.getElementById('carPriceWeekly').value;
  const priceMonthly = document.getElementById('carPriceMonthly').value;
  const salePrice = document.getElementById('carSalePrice').value;

  if ((listing_val === 'rental' || listing_val === 'both') && !priceDaily) {
    return showToast('Daily rental price is required.', 'error');
  }
  if ((listing_val === 'sale' || listing_val === 'both') && !salePrice) {
    return showToast('Sale price is required.', 'error');
  }

  const carData = {
    id: editingCarId || 'car_' + Date.now(),
    name,
    year,
    type,
    fuel: document.getElementById('carFuel').value,
    transmission: document.getElementById('carTransmission').value,
    seats: document.getElementById('carSeats').value,
    mileage: document.getElementById('carMileage').value,
    color: document.getElementById('carColor').value,
    listing: listing_val,
    priceDaily: priceDaily ? parseFloat(priceDaily) : null,
    priceWeekly: priceWeekly ? parseFloat(priceWeekly) : null,
    priceMonthly: priceMonthly ? parseFloat(priceMonthly) : null,
    salePrice: salePrice ? parseFloat(salePrice) : null,
    description: document.getElementById('carDescription').value.trim(),
    available: document.getElementById('carAvailable').checked,
    images: uploadedImages,
    createdAt: editingCarId ? undefined : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const cars = getCars();
  if (editingCarId) {
    const idx = cars.findIndex(c => c.id === editingCarId);
    if (idx > -1) {
      carData.createdAt = cars[idx].createdAt;
      cars[idx] = carData;
    }
    showToast('Car updated successfully! ✅', 'success');
  } else {
    carData.createdAt = new Date().toISOString();
    cars.push(carData);
    showToast('Car added successfully! 🚗', 'success');
  }

  saveCars(cars);
  bootstrap.Modal.getInstance(document.getElementById('carModal')).hide();
  renderCarsTable();
  renderStats();
  
  // Refresh featured cars on landing page if function exists
  if (typeof window.refreshFeaturedCars === 'function') {
    window.refreshFeaturedCars();
  }
}
window.saveCar = saveCar;

function deleteCar(carId) {
  if (!confirm('Are you sure you want to delete this car?')) return;
  const cars = getCars().filter(c => c.id !== carId);
  saveCars(cars);
  showToast('Car deleted.', 'info');
  renderCarsTable();
  renderStats();
  
  // Refresh featured cars on landing page if function exists
  if (typeof window.refreshFeaturedCars === 'function') {
    window.refreshFeaturedCars();
  }
}
window.deleteCar = deleteCar;

function toggleCarAvailability(carId) {
  const cars = getCars();
  const car = cars.find(c => c.id === carId);
  if (car) {
    car.available = !car.available;
    saveCars(cars);
    renderCarsTable();
    showToast(`Car marked as ${car.available ? 'Available' : 'Unavailable'}.`, 'info');
  }
}
window.toggleCarAvailability = toggleCarAvailability;

function renderCarsTable() {
  const tbody = document.getElementById('carsTableBody');
  if (!tbody) return;
  const cars = getCars();
  if (!cars.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4">
      <div class="empty-state"><i class="bi bi-car-front"></i><p>No cars added yet.</p></div>
    </td></tr>`;
    return;
  }
  tbody.innerHTML = cars.map(car => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:12px;">
          <img src="${car.images[0]}" style="width:55px;height:40px;object-fit:cover;border-radius:8px;border:1px solid rgba(201,168,76,0.2);" alt="${car.name}">
          <div>
            <div style="font-weight:700;color:var(--white);">${car.name}</div>
            <div style="font-size:0.75rem;color:var(--gold);">${car.year}</div>
          </div>
        </div>
      </td>
      <td><span class="text-capitalize">${car.type}</span></td>
      <td>
        ${car.listing === 'rental' || car.listing === 'both' ? `<div style="font-size:0.85rem;">Rent: <span class="text-gold">GH₵${car.priceDaily?.toLocaleString()}/day</span></div>` : ''}
        ${car.listing === 'sale' || car.listing === 'both' ? `<div style="font-size:0.85rem;">Sale: <span class="text-gold">GH₵${car.salePrice?.toLocaleString()}</span></div>` : ''}
      </td>
      <td>
        <span class="car-badge ${car.listing === 'rental' ? 'badge-rental' : car.listing === 'sale' ? 'badge-sale' : 'badge-both'}" style="position:static;display:inline-block;">
          ${car.listing === 'both' ? 'Rent & Sale' : car.listing}
        </span>
      </td>
      <td>
        <span class="${car.available !== false ? 'status-approved' : 'status-rejected'}" style="display:inline-block;">
          ${car.available !== false ? 'Available' : 'Unavailable'}
        </span>
      </td>
      <td>
        <div style="display:flex;flex-wrap:wrap;gap:5px;">
          ${car.images.map(img => `<img src="${img}" style="width:28px;height:22px;object-fit:cover;border-radius:4px;" />`).join('')}
          <span style="font-size:0.75rem;color:var(--gray);align-self:center;">${car.images.length} img${car.images.length > 1 ? 's' : ''}</span>
        </div>
      </td>
      <td>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-sm btn-outline-gold" onclick="openAddCarModal('${car.id}')" title="Edit">
            <i class="bi bi-pencil"></i>
          </button>
          <button class="btn btn-sm" style="border:1px solid rgba(201,168,76,0.2);color:var(--gray);background:transparent;" onclick="toggleCarAvailability('${car.id}')" title="Toggle Availability">
            <i class="bi bi-toggle-${car.available !== false ? 'on' : 'off'}"></i>
          </button>
          <button class="btn btn-sm" style="border:1px solid rgba(231,76,60,0.3);color:#E74C3C;background:transparent;" onclick="deleteCar('${car.id}')" title="Delete">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ─── BOOKINGS ─────────────────────────────────────────────────────────
function renderBookingsTable(filter = 'all') {
  const tbody = document.getElementById('bookingsTableBody');
  if (!tbody) return;
  let bookings = getBookings();
  if (filter !== 'all') bookings = bookings.filter(b => b.status === filter);
  bookings = [...bookings].reverse();

  if (!bookings.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4"><div class="empty-state"><i class="bi bi-calendar-x"></i><p>No bookings found.</p></div></td></tr>`;
    return;
  }
  const cars = getCars();
  tbody.innerHTML = bookings.map(b => {
    const car = cars.find(c => c.id === b.carId) || {};
    return `
    <tr>
      <td><span style="color:var(--gold);font-weight:700;">#${b.bookingId}</span></td>
      <td>${b.userName || 'N/A'}</td>
      <td>${car.name || 'Unknown Car'} ${car.year || ''}</td>
      <td>${b.startDate || 'N/A'} → ${b.endDate || 'N/A'}</td>
      <td>GH₵ ${parseFloat(b.totalPrice || 0).toLocaleString()}</td>
      <td><span class="status-${b.status || 'pending'}">${capitalise(b.status || 'pending')}</span></td>
      <td>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${b.status === 'pending' ? `
            <button class="btn btn-sm" style="background:rgba(46,204,113,0.15);color:#2ECC71;border:1px solid rgba(46,204,113,0.3);" onclick="updateBookingStatus('${b.bookingId}','approved')">Approve</button>
            <button class="btn btn-sm" style="background:rgba(231,76,60,0.15);color:#E74C3C;border:1px solid rgba(231,76,60,0.3);" onclick="updateBookingStatus('${b.bookingId}','rejected')">Reject</button>
          ` : b.status === 'approved' ? `
            <button class="btn btn-sm" style="background:rgba(243,156,18,0.15);color:#F39C12;border:1px solid rgba(243,156,18,0.3);" onclick="updateBookingStatus('${b.bookingId}','cancelled')">Cancel</button>
          ` : `<span class="status-${b.status}">${capitalise(b.status)}</span>`}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function updateBookingStatus(bookingId, status) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.bookingId === bookingId);
  if (booking) {
    booking.status = status;
    saveBookings(bookings);
    renderBookingsTable();
    renderStats();
    
    let message = `Booking ${bookingId} ${status}.`;
    let toastType = 'info';
    
    if (status === 'approved') {
      toastType = 'success';
    } else if (status === 'cancelled') {
      message = `Booking ${bookingId} has been cancelled.`;
      toastType = 'warning';
    } else if (status === 'rejected') {
      message = `Booking ${bookingId} has been rejected.`;
      toastType = 'error';
    }
    
    showToast(message, toastType);
  }
}
window.updateBookingStatus = updateBookingStatus;

// ─── IMPORT REQUESTS ──────────────────────────────────────────────────
function renderImportsTable() {
  const tbody = document.getElementById('importsTableBody');
  if (!tbody) return;
  const imports = [...getImports()].reverse();
  if (!imports.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4"><div class="empty-state"><i class="bi bi-globe"></i><p>No import requests yet.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = imports.map(r => `
    <tr>
      <td style="color:var(--gold);font-weight:700;">#${r.id}</td>
      <td>${r.fullName}</td>
      <td>${r.phone}</td>
      <td>${r.carModel} (${r.year})</td>
      <td>GH₵ ${parseFloat(r.budget || 0).toLocaleString()}</td>
      <td>${new Date(r.submittedAt).toLocaleDateString('en-GB')}</td>
    </tr>
  `).join('');
}

// ─── USERS TABLE ──────────────────────────────────────────────────────
function renderUsersTable() {
  const tbody = document.getElementById('usersTableBody');
  if (!tbody) return;
  const users = getUsers().filter(u => u.role !== 'admin');
  if (!users.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-4"><div class="empty-state"><i class="bi bi-people"></i><p>No users registered yet.</p></div></td></tr>`;
    return;
  }
  const bookings = getBookings();
  tbody.innerHTML = users.map(u => {
    const userBookings = bookings.filter(b => b.userId === u.id);
    return `<tr>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="avatar-circle" style="width:35px;height:35px;font-size:0.9rem;">${u.name.charAt(0)}</div>
          <div>
            <div style="font-weight:700;color:var(--white);">${u.name}</div>
            <div style="font-size:0.75rem;color:var(--gray);">${u.email}</div>
          </div>
        </div>
      </td>
      <td>${u.phone || 'N/A'}</td>
      <td>${userBookings.length}</td>
      <td>${new Date(u.createdAt).toLocaleDateString('en-GB')}</td>
      <td><span class="status-approved">Active</span></td>
    </tr>`;
  }).join('');
}

// ─── AIRPORT PICKUP MANAGEMENT ───────────────────────────────────────────
function renderAirportPickupsTable() {
  const tbody = document.getElementById('airportPickupsTableBody');
  if (!tbody) return;
  const pickups = getAirportPickups();
  const zones = getAirportZones();
  
  if (!pickups.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center py-4"><div class="empty-state"><i class="bi bi-airplane"></i><p>No airport pickup requests yet.</p></div></td></tr>`;
    return;
  }
  
  tbody.innerHTML = pickups.map(p => {
    const zone = zones.find(z => z.id === p.zoneId);
    const paymentStatus = p.paymentStatus || 'n/a';
    const paymentStatusClass = paymentStatus === 'paid' ? 'status-approved' : paymentStatus === 'pending' ? 'status-pending' : 'status-rejected';
    
    // Check if payment is confirmed
    const isPaymentConfirmed = p.paymentConfirmed || false;
    
    return `<tr>
      <td><span style="color:var(--gold);font-weight:700;">#${p.pickupId}</span></td>
      <td>${p.userName || 'N/A'}</td>
      <td>${p.userPhone || 'N/A'}</td>
      <td>${p.pickupDate || 'N/A'}</td>
      <td>${p.flightNumber || 'N/A'}</td>
      <td>${zone ? `${zone.name} - ${p.destinationArea}` : 'N/A'}</td>
      <td>GH₵ ${parseFloat(p.price || 0).toLocaleString()}</td>
      <td><span class="status-${p.status || 'pending'}">${capitalise(p.status || 'pending')}</span></td>
      <td>
        <span class="${paymentStatusClass}">${capitalise(paymentStatus)}</span>
        ${paymentStatus === 'paid' && isPaymentConfirmed ? 
          `<div style="font-size:0.75rem;color:var(--gold);margin-top:2px;">
            <i class="bi bi-check-circle me-1"></i>Confirmed
          </div>` : 
          paymentStatus === 'paid' && !isPaymentConfirmed ? 
          `<div style="font-size:0.75rem;color:var(--gray);margin-top:2px;">
            <i class="bi bi-clock me-1"></i>Awaiting confirmation
          </div>` : ''
        }
      </td>
      <td>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${p.status === 'pending' ? `
            <button class="btn btn-sm" style="background:rgba(46,204,113,0.15);color:#2ECC71;border:1px solid rgba(46,204,113,0.3);" onclick="updateAirportPickupStatus('${p.pickupId}','approved')">Approve</button>
            <button class="btn btn-sm" style="background:rgba(231,76,60,0.15);color:#E74C3C;border:1px solid rgba(231,76,60,0.3);" onclick="updateAirportPickupStatus('${p.pickupId}','rejected')">Reject</button>
          ` : `<span class="status-${p.status}">${capitalise(p.status)}</span>`}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function updateAirportPickupStatus(pickupId, status) {
  const pickups = getAirportPickups();
  const pickup = pickups.find(p => p.pickupId === pickupId);
  if (pickup) {
    pickup.status = status;
    pickup.adminActionDate = new Date().toISOString();
    
    // When admin approves, notify user that payment is required
    if (status === 'approved') {
      pickup.paymentStatus = 'pending';
      pickup.approvedDate = new Date().toISOString();
      showToast(`Airport pickup ${pickupId} approved! User can now make payment.`, 'success');
    } else if (status === 'rejected') {
      pickup.paymentStatus = 'n/a';
      showToast(`Airport pickup ${pickupId} rejected.`, 'info');
    }
    
    saveAirportPickups(pickups);
    renderAirportPickupsTable();
  }
}
window.updateAirportPickupStatus = updateAirportPickupStatus;

function renderZonesTable() {
  const tbody = document.getElementById('zonesTableBody');
  if (!tbody) return;
  const zones = getAirportZones();
  
  tbody.innerHTML = zones.map(zone => `
    <tr>
      <td>
        <input type="text" id="zone-name-${zone.id}" value="${zone.name}" 
               class="form-control form-control-dark" style="font-size:0.9rem;">
      </td>
      <td>
        <input type="text" id="zone-areas-${zone.id}" value="${zone.areas.join(', ')}" 
               class="form-control form-control-dark" style="font-size:0.9rem;"
               placeholder="Areas separated by commas">
      </td>
      <td>
        <div style="display:flex;align-items:center;gap:5px;">
          <span style="color:var(--gold);font-weight:700;">GH₵</span>
          <input type="number" id="zone-price-${zone.id}" value="${zone.price}" 
                 class="form-control form-control-dark" style="width:100px;font-size:0.9rem;" 
                 min="0" step="5">
        </div>
      </td>
      <td>
        <div style="display:flex;gap:5px;">
          <button class="btn btn-sm btn-gold" onclick="saveZone('${zone.id}')">Save</button>
          <button class="btn btn-sm btn-dark-glass" onclick="resetZone('${zone.id}')">Reset</button>
          <button class="btn btn-sm" style="background:rgba(231,76,60,0.15);color:#E74C3C;border:1px solid rgba(231,76,60,0.3);" 
                  onclick="deleteZone('${zone.id}')">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function saveZone(zoneId) {
  const zones = getAirportZones();
  const zone = zones.find(z => z.id === zoneId);
  if (!zone) return;
  
  const newName = document.getElementById(`zone-name-${zoneId}`).value.trim();
  const newPrice = parseFloat(document.getElementById(`zone-price-${zoneId}`).value);
  const newAreas = document.getElementById(`zone-areas-${zoneId}`).value.trim();
  
  if (!newName) {
    showToast('Zone name cannot be empty!', 'error');
    return;
  }
  
  if (!newPrice || newPrice <= 0) {
    showToast('Price must be greater than 0!', 'error');
    return;
  }
  
  if (!newAreas) {
    showToast('Areas cannot be empty!', 'error');
    return;
  }
  
  zone.name = newName;
  zone.price = newPrice;
  zone.areas = newAreas.split(',').map(a => a.trim()).filter(a => a);
  
  saveAirportZones(zones);
  renderZonesTable();
  showToast('Zone updated successfully!', 'success');
}
window.saveZone = saveZone;

function resetZone(zoneId) {
  const zones = getAirportZones();
  const zone = zones.find(z => z.id === zoneId);
  if (!zone) return;
  
  document.getElementById(`zone-name-${zoneId}`).value = zone.name;
  document.getElementById(`zone-price-${zoneId}`).value = zone.price;
  document.getElementById(`zone-areas-${zoneId}`).value = zone.areas.join(', ');
}
window.resetZone = resetZone;

function deleteZone(zoneId) {
  if (!confirm('Are you sure you want to delete this zone? This action cannot be undone.')) {
    return;
  }
  
  const zones = getAirportZones();
  const updatedZones = zones.filter(z => z.id !== zoneId);
  
  if (updatedZones.length === 0) {
    showToast('You must have at least one zone!', 'error');
    return;
  }
  
  saveAirportZones(updatedZones);
  renderZonesTable();
  showToast('Zone deleted successfully!', 'success');
}
window.deleteZone = deleteZone;

function addNewZone() {
  const zones = getAirportZones();
  const newZoneId = 'zone_' + Date.now();
  
  const newZone = {
    id: newZoneId,
    name: 'New Zone',
    areas: ['Area 1', 'Area 2'],
    price: 100
  };
  
  zones.push(newZone);
  saveAirportZones(zones);
  renderZonesTable();
  showToast('New zone added! Please edit the details and save.', 'info');
}
window.addNewZone = addNewZone;

// ─── PURCHASE REQUESTS MANAGEMENT ───────────────────────────────────────
function renderPurchaseRequestsTable() {
  const tbody = document.getElementById('purchaseRequestsTableBody');
  if (!tbody) return;
  
  const purchases = getPurchases();
  const cars = getCars();
  
  if (!purchases.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4"><div class="empty-state"><i class="bi bi-bag-x"></i><p>No purchase requests yet.</p></div></td></tr>`;
    return;
  }
  
  tbody.innerHTML = purchases.map(p => {
    const car = cars.find(c => c.id === p.carId) || {};
    const statusClass = p.status === 'sold' ? 'status-approved' : p.status === 'incomplete' ? 'status-rejected' : 'status-pending';
    
    return `
      <tr>
        <td><span style="color:var(--gold);font-weight:700;">#${p.id}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="avatar-circle" style="width:30px;height:30px;font-size:0.8rem;">${p.userName?.charAt(0) || 'U'}</div>
            <div>
              <div style="font-weight:700;color:var(--white);font-size:0.9rem;">${p.userName || 'N/A'}</div>
              <div style="font-size:0.75rem;color:var(--gray);">${p.userEmail || 'N/A'}</div>
            </div>
          </div>
        </td>
        <td>
          <div style="font-weight:700;color:var(--white);">${p.carName || 'Unknown Car'}</div>
          <div style="font-size:0.75rem;color:var(--gray);">${p.carYear || ''}</div>
        </td>
        <td>${p.userPhone || 'N/A'}</td>
        <td>GH₵ ${parseFloat(p.price || 0).toLocaleString()}</td>
        <td><span class="${statusClass}">${capitalise(p.status || 'pending')}</span></td>
        <td>${new Date(p.requestDate || p.createdAt).toLocaleDateString('en-GB')}</td>
        <td>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${p.status === 'pending' ? `
              <a href="https://wa.me/233559080569?text=Hello%20Prestige%20Auto%20Group,%20I%20want%20to%20discuss%20purchase%20request%20${p.id}%20for%20${encodeURIComponent(p.carName + ' ' + p.carYear)}%20from%20${encodeURIComponent(p.userName)}" 
                 target="_blank" class="btn btn-sm btn-outline-gold">
                <i class="bi bi-whatsapp"></i>
              </a>
              <button class="btn btn-sm" style="background:rgba(46,204,113,0.15);color:#2ECC71;border:1px solid rgba(46,204,113,0.3);" 
                      onclick="updatePurchaseStatus('${p.id}','sold')">Sold</button>
              <button class="btn btn-sm" style="background:rgba(231,76,60,0.15);color:#E74C3C;border:1px solid rgba(231,76,60,0.3);" 
                      onclick="updatePurchaseStatus('${p.id}','incomplete')">Incomplete</button>
            ` : `<span class="status-${p.status}">${capitalise(p.status)}</span>`}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function updatePurchaseStatus(purchaseId, status) {
  try {
    const purchases = getPurchases();
    const purchase = purchases.find(p => p.id === purchaseId);
    
    if (!purchase) {
      showToast('Purchase request not found!', 'error');
      return;
    }
    
    purchase.status = status;
    purchase.updatedDate = new Date().toISOString();
    
    if (status === 'sold') {
      purchase.completedDate = new Date().toISOString();
      showToast(`Purchase ${purchaseId} marked as sold! Revenue updated.`, 'success');
    } else if (status === 'incomplete') {
      showToast(`Purchase ${purchaseId} marked as incomplete. No revenue recorded.`, 'info');
    }
    
    savePurchases(purchases);
    renderPurchaseRequestsTable();
    renderStats(); // Update revenue stats
  } catch (error) {
    console.error('Error updating purchase status:', error);
    showToast('Error updating purchase status. Please try again.', 'error');
  }
}
window.updatePurchaseStatus = updatePurchaseStatus;

// ─── NOTIFICATION SYSTEM ───────────────────────────────────────────────
function updateNotificationBadges() {
  const notifications = getAdminNotifications();
  const unreadNotifications = notifications.filter(n => !n.read);
  const paymentNotifications = unreadNotifications.filter(n => n.type === 'payment_completed');
  
  // Update airport pickup notification badge
  const badge = document.getElementById('airportPickupNotificationBadge');
  if (badge) {
    if (paymentNotifications.length > 0) {
      badge.textContent = paymentNotifications.length;
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }
}

function markNotificationsAsRead(type = null) {
  const notifications = getAdminNotifications();
  let updated = false;
  
  notifications.forEach(notification => {
    if (!notification.read) {
      if (type === null || notification.type === type) {
        notification.read = true;
        updated = true;
      }
    }
  });
  
  if (updated) {
    saveAdminNotifications(notifications);
    updateNotificationBadges();
  }
}

// ─── UTILS ────────────────────────────────────────────────────────────
function capitalise(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }

function showSection(sectionId) {
  document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
  const target = document.getElementById(sectionId);
  if (target) target.style.display = 'block';

  document.querySelectorAll('.sidebar-nav .nav-link').forEach(l => l.classList.remove('active'));
  const activeLink = document.querySelector(`[data-section="${sectionId}"]`);
  if (activeLink) activeLink.classList.add('active');

  // Render content based on section
  if (sectionId === 'sectionCars') renderCarsTable();
  if (sectionId === 'sectionBookings') renderBookingsTable();
  if (sectionId === 'sectionPurchases') renderPurchaseRequestsTable();
  if (sectionId === 'sectionImports') renderImportsTable();
  if (sectionId === 'sectionUsers') renderUsersTable();
  if (sectionId === 'sectionAirportPickups') {
    renderAirportPickupsTable();
    // Mark payment notifications as read when viewing airport pickups
    markNotificationsAsRead('payment_completed');
  }
  if (sectionId === 'sectionZones') renderZonesTable();
}
window.showSection = showSection;

// ─── MOBILE SIDEBAR ───────────────────────────────────────────────────
function toggleSidebar() {
  const sidebar = document.querySelector('.dashboard-sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  sidebar?.classList.toggle('show');
  overlay?.classList.toggle('show');
}
window.toggleSidebar = toggleSidebar;

// ─── INIT ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    // Sync avatar
    const sideAv = document.getElementById('adminAvatar');
    const topAv = document.getElementById('topAdminAvatar');
    const current = JSON.parse(localStorage.getItem('pag_current_user') || '{}');
    if (current.name && sideAv && topAv) {
      sideAv.textContent = topAv.textContent = current.name.charAt(0).toUpperCase();
    }

    // Initialize notification system
    updateNotificationBadges();

    // Initial render
    renderStats();
    showSection('sectionDashboard');
    
    // Sidebar nav click
    document.querySelectorAll('.sidebar-nav .nav-link[data-section]').forEach(link => {
      link.addEventListener('click', e => {
        e.preventDefault();
        showSection(link.getAttribute('data-section'));
        // Close sidebar on mobile
        if (window.innerWidth < 993) toggleSidebar();
      });
    });

    // Image upload drag & drop
    const uploadArea = document.getElementById('uploadArea');
    const imageInput = document.getElementById('carImages');
    if (uploadArea && imageInput) {
      uploadArea.addEventListener('click', () => imageInput.click());
      imageInput.addEventListener('change', e => handleImageUpload(e.target.files));
      uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.classList.add('drag-over'); });
      uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('drag-over'));
      uploadArea.addEventListener('drop', e => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        handleImageUpload(e.dataTransfer.files);
      });
    }

    // Booking filter tabs
    document.querySelectorAll('[data-booking-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-booking-filter]').forEach(b => b.classList.remove('active', 'btn-gold'));
        btn.classList.add('active', 'btn-gold');
        renderBookingsTable(btn.getAttribute('data-booking-filter'));
      });
    });
  }, 100);
});