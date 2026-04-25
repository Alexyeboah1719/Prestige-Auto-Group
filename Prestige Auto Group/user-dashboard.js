/**
 * PRESTIGE AUTO GROUP - user-dashboard.js
 * Handles car browsing, booking, purchase, profile, import
 */

// ─── DATA ACCESS ──────────────────────────────────────────────────────
function getCars() { return JSON.parse(localStorage.getItem('pag_cars') || '[]'); }
function getBookings() { return JSON.parse(localStorage.getItem('pag_bookings') || '[]'); }
function saveBookings(b) { localStorage.setItem('pag_bookings', JSON.stringify(b)); }
function getPurchases() { return JSON.parse(localStorage.getItem('pag_purchases') || '[]'); }
function savePurchases(p) { localStorage.setItem('pag_purchases', JSON.stringify(p)); }
function getImports() { return JSON.parse(localStorage.getItem('pag_import_requests') || '[]'); }
function saveImports(imp) { localStorage.setItem('pag_import_requests', JSON.stringify(imp)); }
function getAirportPickups() { return JSON.parse(localStorage.getItem('pag_airport_pickups') || '[]'); }
function saveAirportPickups(p) { localStorage.setItem('pag_airport_pickups', JSON.stringify(p)); }
function getAirportZones() { 
  const zones = JSON.parse(localStorage.getItem('pag_airport_zones') || '[]');
  // Initialize default zones if none exist
  if (zones.length === 0) {
    const defaultZones = [
      { id: 'zone_a', name: 'Zone A (Close to Airport)', areas: ['East Legon', 'Airport', 'Dzorwulu'], price: 80 },
      { id: 'zone_b', name: 'Zone B (Mid-range)', areas: ['Madina', 'Achimota', 'Adenta'], price: 120 },
      { id: 'zone_c', name: 'Zone C (Far)', areas: ['Kasoa', 'Tema', 'Amasaman'], price: 150 }
    ];
    localStorage.setItem('pag_airport_zones', JSON.stringify(defaultZones));
    return defaultZones;
  }
  return zones;
}

let currentUser = null;
let selectedBookingCar = null;
let selectedPeriod = 'daily';

// ─── SHOW SECTION ─────────────────────────────────────────────────────
function showSection(sectionId) {
  document.querySelectorAll('.user-section').forEach(s => s.style.display = 'none');
  const target = document.getElementById(sectionId);
  if (target) target.style.display = 'block';

  document.querySelectorAll('.sidebar-nav .nav-link').forEach(l => l.classList.remove('active'));
  const activeLink = document.querySelector(`[data-section="${sectionId}"]`);
  if (activeLink) activeLink.classList.add('active');

  if (sectionId === 'sectionCars') renderAvailableCars();
  if (sectionId === 'sectionBookings') renderMyBookings();
  if (sectionId === 'sectionPurchases') renderMyPurchases();
  if (sectionId === 'sectionImport') { /* form ready */ }
  if (sectionId === 'sectionAirportPickup') {
    // Force refresh of pickup data when navigating to airport pickup section
    try {
      renderAirportPickups();
    } catch (error) {
      console.error('Error rendering airport pickups:', error);
      // Fallback: show a simple message
      const container = document.getElementById('userPickupRequests');
      if (container) {
        container.innerHTML = '<div class="text-center text-muted py-3">Unable to load pickup requests. Please try refreshing the page.</div>';
      }
    }
  }
  if (sectionId === 'sectionProfile') renderProfile();
}
window.showSection = showSection;

// ─── AVAILABLE CARS ───────────────────────────────────────────────────
function renderAvailableCars(filterType = 'all', filterListing = 'all', search = '') {
  const container = document.getElementById('carsGrid');
  if (!container) return;
  let cars = getCars().filter(c => c.available !== false);

  if (filterType !== 'all') cars = cars.filter(c => c.type === filterType);
  if (filterListing !== 'all') cars = cars.filter(c => c.listing === filterListing || c.listing === 'both');
  if (search) {
    const q = search.toLowerCase();
    cars = cars.filter(c => c.name.toLowerCase().includes(q) || c.year.toString().includes(q));
  }

  if (!cars.length) {
    container.innerHTML = `<div class="col-12"><div class="empty-state"><i class="bi bi-car-front" style="font-size:3rem;color:rgba(201,168,76,0.2);display:block;margin-bottom:15px;"></i><p style="color:var(--gray);">No cars match your filter. Try changing filters.</p></div></div>`;
    return;
  }

  container.innerHTML = cars.map(car => buildCarCard(car)).join('');
}

function buildCarCard(car) {
  const isRental = car.listing === 'rental' || car.listing === 'both';
  const isSale = car.listing === 'sale' || car.listing === 'both';
  const priceDisplay = isRental
    ? `GH₵ ${car.priceDaily?.toLocaleString()}<span class="car-price-label">/day</span>`
    : `GH₵ ${car.salePrice?.toLocaleString()}`;

  return `
  <div class="col-xl-4 col-md-6 mb-4">
    <div class="car-card h-100" onclick="openCarDetail('${car.id}')">
      <div class="car-card-image-wrap">
        <img src="${car.images && car.images.length > 0 ? car.images[0] : 'https://via.placeholder.com/400x300/1a1a1a/ffffff?text=No+Image'}" alt="${car.name}" loading="lazy">
        <span class="car-badge ${isRental && !isSale ? 'badge-rental' : isSale && !isRental ? 'badge-sale' : 'badge-rental'}">
          ${car.listing === 'both' ? 'Rent & Buy' : car.listing}
        </span>
        ${car.images && car.images.length > 1 ? `<div style="position:absolute;bottom:10px;right:10px;background:rgba(0,0,0,0.6);color:#fff;font-size:0.7rem;padding:3px 8px;border-radius:20px;"><i class="bi bi-images"></i> ${car.images.length}</div>` : ''}
      </div>
      <div class="car-card-body">
        <div class="car-year">${car.year}</div>
        <div class="car-name">${car.name}</div>
        <div class="car-specs">
          <span class="car-spec"><i class="bi bi-fuel-pump"></i>${car.fuel || 'Petrol'}</span>
          <span class="car-spec"><i class="bi bi-gear"></i>${car.transmission || 'Auto'}</span>
          <span class="car-spec"><i class="bi bi-people"></i>${car.seats || 5} Seats</span>
          <span class="car-spec"><i class="bi bi-palette"></i>${car.color || 'N/A'}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:15px;">
          <div class="car-price">${priceDisplay}</div>
          <button class="btn btn-gold btn-sm px-3" onclick="event.stopPropagation();openCarDetail('${car.id}')">
            View Details
          </button>
        </div>
      </div>
    </div>
  </div>`;
}

// ─── CAR DETAIL MODAL ─────────────────────────────────────────────────
function openCarDetail(carId) {
  const cars = getCars();
  const car = cars.find(c => c.id === carId);
  if (!car) return;
  selectedBookingCar = car;

  const body = document.getElementById('carDetailBody');
  if (!body) return;

  const isRental = car.listing === 'rental' || car.listing === 'both';
  const isSale = car.listing === 'sale' || car.listing === 'both';

  body.innerHTML = `
    <div class="row g-4">
      <div class="col-md-7">
        <img id="mainCarImg" src="${car.images[0]}" class="car-gallery-main" alt="${car.name}">
        <div class="car-gallery-thumbs mt-2">
          ${car.images.map((img, i) => `
            <img src="${img}" class="${i === 0 ? 'active' : ''}" onclick="switchMainImg(this,'${img}')" alt="view ${i+1}">
          `).join('')}
        </div>
      </div>
      <div class="col-md-5">
        <div class="mb-2"><span style="color:var(--gold);font-size:0.75rem;font-weight:700;letter-spacing:2px;">${car.year}</span></div>
        <h3 style="font-family:'Playfair Display',serif;font-weight:800;color:var(--white);margin-bottom:15px;">${car.name}</h3>
        
        <div class="car-detail-section mb-3">
          <div class="spec-row"><span class="spec-key">Type</span><span class="spec-val text-capitalize">${car.type}</span></div>
          <div class="spec-row"><span class="spec-key">Fuel</span><span class="spec-val">${car.fuel || 'Petrol'}</span></div>
          <div class="spec-row"><span class="spec-key">Transmission</span><span class="spec-val">${car.transmission || 'Automatic'}</span></div>
          <div class="spec-row"><span class="spec-key">Seats</span><span class="spec-val">${car.seats || 5}</span></div>
          <div class="spec-row"><span class="spec-key">Color</span><span class="spec-val">${car.color || 'N/A'}</span></div>
          ${car.mileage ? `<div class="spec-row"><span class="spec-key">Mileage</span><span class="spec-val">${car.mileage}</span></div>` : ''}
        </div>

        ${car.description ? `<p style="color:var(--gray);font-size:0.9rem;line-height:1.7;margin-bottom:15px;">${car.description}</p>` : ''}

        ${isRental ? `
        <div class="mb-4">
          <div style="color:var(--gold);font-size:0.75rem;font-weight:700;letter-spacing:2px;margin-bottom:12px;">RENTAL PRICING</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:15px;">
            ${car.priceDaily ? `<button class="booking-period-btn selected" onclick="selectPeriod(this,'daily',${car.priceDaily})" data-period="daily">Daily<br><strong>GH₵${car.priceDaily?.toLocaleString()}</strong></button>` : ''}
            ${car.priceWeekly ? `<button class="booking-period-btn" onclick="selectPeriod(this,'weekly',${car.priceWeekly})" data-period="weekly">Weekly<br><strong>GH₵${car.priceWeekly?.toLocaleString()}</strong></button>` : ''}
            ${car.priceMonthly ? `<button class="booking-period-btn" onclick="selectPeriod(this,'monthly',${car.priceMonthly})" data-period="monthly">Monthly<br><strong>GH₵${car.priceMonthly?.toLocaleString()}</strong></button>` : ''}
          </div>
          <div class="row g-2 mb-3">
            <div class="col-6"><label style="color:var(--gray);font-size:0.8rem;">Start Date</label>
              <input type="date" id="bookStartDate" class="form-control form-control-dark mt-1" min="${new Date().toISOString().split('T')[0]}">
            </div>
            <div class="col-6"><label style="color:var(--gray);font-size:0.8rem;">End Date</label>
              <input type="date" id="bookEndDate" class="form-control form-control-dark mt-1">
            </div>
          </div>
          <div id="bookingTotal" style="background:rgba(201,168,76,0.07);border:1px solid rgba(201,168,76,0.15);border-radius:10px;padding:12px 15px;display:none;margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;"><span style="color:var(--gray);">Total</span><span class="text-gold" id="totalPriceDisplay" style="font-weight:700;font-size:1.1rem;"></span></div>
          </div>
          <button class="btn btn-gold w-100 py-2" onclick="bookCar()"><i class="bi bi-calendar-check me-2"></i>Book Now</button>
        </div>` : ''}

        ${isSale ? `
        <div class="mb-3">
          <div style="color:var(--gold);font-size:0.75rem;font-weight:700;letter-spacing:2px;margin-bottom:8px;">SALE PRICE</div>
          <div class="price-tag mb-3">GH₵ ${car.salePrice?.toLocaleString()}</div>
          <div style="display:flex;gap:10px;">
            <button class="btn btn-gold flex-fill py-2" onclick="purchaseCar('${car.id}')"><i class="bi bi-bag-check me-2"></i>Buy Now</button>
            <a href="https://wa.me/233559080569?text=Hello%20Prestige%20Auto%20Group,%20I%20want%20to%20enquire%20about%20${encodeURIComponent(car.name + ' ' + car.year)}" target="_blank" class="btn btn-outline-gold flex-fill py-2"><i class="bi bi-whatsapp me-2"></i>Enquire</a>
          </div>
        </div>` : ''}
      </div>
    </div>
  `;

  // Attach date listeners for total calc
  setTimeout(() => {
    const sd = document.getElementById('bookStartDate');
    const ed = document.getElementById('bookEndDate');
    if (sd) sd.addEventListener('change', calcBookingTotal);
    if (ed) ed.addEventListener('change', calcBookingTotal);
    // Default selected period
    selectedPeriod = 'daily';
    window._selectedPricePerPeriod = car.priceDaily;
  }, 50);

  const modal = new bootstrap.Modal(document.getElementById('carDetailModal'));
  modal.show();
}
window.openCarDetail = openCarDetail;

function switchMainImg(thumb, src) {
  document.getElementById('mainCarImg').src = src;
  document.querySelectorAll('.car-gallery-thumbs img').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
}
window.switchMainImg = switchMainImg;

function selectPeriod(btn, period, price) {
  selectedPeriod = period;
  window._selectedPricePerPeriod = price;
  document.querySelectorAll('.booking-period-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  calcBookingTotal();
}
window.selectPeriod = selectPeriod;

function calcBookingTotal() {
  const sd = document.getElementById('bookStartDate')?.value;
  const ed = document.getElementById('bookEndDate')?.value;
  const totalBox = document.getElementById('bookingTotal');
  const totalDisp = document.getElementById('totalPriceDisplay');
  if (!sd || !ed || !totalBox || !totalDisp) return;

  const start = new Date(sd);
  const end = new Date(ed);
  if (end <= start) return;

  const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  const price = window._selectedPricePerPeriod || 0;
  let total;

  if (selectedPeriod === 'daily') total = diffDays * price;
  else if (selectedPeriod === 'weekly') total = Math.ceil(diffDays / 7) * price;
  else total = Math.ceil(diffDays / 30) * price;

  totalDisp.textContent = `GH₵ ${total.toLocaleString()}`;
  totalBox.style.display = 'block';
  window._calculatedTotal = total;
  window._calculatedDays = diffDays;
}
window.calcBookingTotal = calcBookingTotal;

function bookCar() {
  const sd = document.getElementById('bookStartDate')?.value;
  const ed = document.getElementById('bookEndDate')?.value;
  if (!sd || !ed) return showToast('Please select start and end dates.', 'error');
  if (new Date(ed) <= new Date(sd)) return showToast('End date must be after start date.', 'error');
  if (!window._calculatedTotal) return showToast('Please select dates to calculate price.', 'error');

  const bookingId = 'BK' + Date.now().toString().slice(-6);
  const booking = {
    bookingId,
    userId: currentUser.id,
    userName: currentUser.name,
    userEmail: currentUser.email,
    userPhone: currentUser.phone,
    carId: selectedBookingCar.id,
    carName: selectedBookingCar.name,
    period: selectedPeriod,
    startDate: sd,
    endDate: ed,
    days: window._calculatedDays,
    totalPrice: window._calculatedTotal,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  const bookings = getBookings();
  bookings.push(booking);
  saveBookings(bookings);

  bootstrap.Modal.getInstance(document.getElementById('carDetailModal')).hide();
  showToast(`Booking #${bookingId} submitted! Awaiting approval. 🎉`, 'success');
}
window.bookCar = bookCar;

function purchaseCar(carId) {
  if (!confirm('Confirm purchase request for this vehicle? Our team will contact you to complete the transaction.')) return;
  const car = getCars().find(c => c.id === carId);
  if (!car) return;

  const purchase = {
    id: 'PUR' + Date.now().toString().slice(-6),
    userId: currentUser.id,
    userName: currentUser.name,
    userPhone: currentUser.phone,
    userEmail: currentUser.email,
    carId: car.id,
    carName: car.name,
    carYear: car.year,
    price: car.salePrice,
    status: 'pending',
    requestDate: new Date().toISOString(),
    adminNotified: false
  };

  const purchases = getPurchases();
  purchases.push(purchase);
  savePurchases(purchases);

  // Simulate admin notification (in real app, this would send SMS/email)
  notifyAdminOfNewPurchase(purchase);

  bootstrap.Modal.getInstance(document.getElementById('carDetailModal')).hide();
  showToast(`Purchase request submitted! We'll contact you at ${currentUser.phone} to complete the transaction. 🚗`, 'success', 'Purchase Request');
}
window.purchaseCar = purchaseCar;

function notifyAdminOfNewPurchase(purchase) {
  // In a real application, this would send SMS/email to admin
  // For now, we'll store the notification and show a console log
  console.log('ADMIN NOTIFICATION: New purchase request', purchase);
  
  // Store notification for admin dashboard
  const notifications = JSON.parse(localStorage.getItem('pag_admin_notifications') || '[]');
  notifications.push({
    id: 'NOTIF_' + Date.now(),
    type: 'purchase_request',
    title: 'New Car Purchase Request',
    message: `${purchase.userName} wants to purchase ${purchase.carName} ${purchase.carYear} for GH₵${purchase.price.toLocaleString()}`,
    details: purchase,
    timestamp: new Date().toISOString(),
    read: false
  });
  localStorage.setItem('pag_admin_notifications', JSON.stringify(notifications));
  
  // Update admin notification count (if admin is online)
  updateAdminNotificationCount();
}

function updateAdminNotificationCount() {
  // This would update admin dashboard notification badge
  // For now, just store the count
  const notifications = JSON.parse(localStorage.getItem('pag_admin_notifications') || '[]');
  const unreadCount = notifications.filter(n => !n.read).length;
  localStorage.setItem('pag_admin_notification_count', unreadCount.toString());
}

function notifyAdminOfPaymentCompletion(pickup, paymentData) {
  // Store notification for admin dashboard
  const notifications = JSON.parse(localStorage.getItem('pag_admin_notifications') || '[]');
  notifications.push({
    id: 'NOTIF_' + Date.now(),
    type: 'payment_completed',
    title: 'Payment Completed',
    message: `${pickup.userName} has completed payment for airport pickup ${pickup.pickupId} - GH₵${pickup.price}`,
    details: {
      pickupId: pickup.pickupId,
      userName: pickup.userName,
      userPhone: pickup.userPhone,
      amount: pickup.price,
      paymentMethod: paymentData.method,
      paymentDate: pickup.paymentDate
    },
    timestamp: new Date().toISOString(),
    read: false
  });
  localStorage.setItem('pag_admin_notifications', JSON.stringify(notifications));
  
  // Update admin notification count
  updateAdminNotificationCount();
  
  // Log for debugging
  console.log('ADMIN NOTIFICATION: Payment completed', pickup.pickupId);
}

// ─── MY BOOKINGS ──────────────────────────────────────────────────────
function renderMyBookings() {
  const container = document.getElementById('bookingsContainer');
  if (!container) return;
  
  // Safety check for currentUser
  if (!currentUser || !currentUser.id) {
    container.innerHTML = '<div class="text-center text-muted py-3">Please log in to view bookings</div>';
    return;
  }
  
  const bookings = getBookings()
    .filter(b => b.userId === currentUser.id)
    .reverse();

  if (!bookings.length) {
    container.innerHTML = `<div class="empty-state"><i class="bi bi-calendar-x" style="font-size:3rem;color:rgba(201,168,76,0.2);display:block;margin-bottom:15px;"></i><p style="color:var(--gray);">No bookings yet. Go rent a car!</p></div>`;
    return;
  }

  const cars = getCars();
  container.innerHTML = `<div class="dashboard-table"><table class="table table-borderless">
    <thead><tr><th>Booking ID</th><th>Car</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
    <tbody>${bookings.map(b => {
      const car = cars.find(c => c.id === b.carId) || {};
      return `<tr>
        <td><span style="color:var(--gold);font-weight:700;">#${b.bookingId}</span></td>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            ${car.images ? `<img src="${car.images[0]}" style="width:45px;height:34px;object-fit:cover;border-radius:6px;">` : ''}
            <div><div style="font-weight:600;color:var(--white);">${b.carName}</div>
            <div style="font-size:0.75rem;color:var(--gray);">${capitalise(b.period)}</div></div>
          </div>
        </td>
        <td style="font-size:0.85rem;">${b.startDate} → ${b.endDate}</td>
        <td style="color:var(--gold);font-weight:700;">GH₵ ${parseFloat(b.totalPrice || 0).toLocaleString()}</td>
        <td><span class="status-${b.status}">${capitalise(b.status)}</span></td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

// ─── MY PURCHASES ─────────────────────────────────────────────────────
function renderMyPurchases() {
  const container = document.getElementById('purchasesContainer');
  if (!container) return;
  
  // Safety check for currentUser
  if (!currentUser || !currentUser.id) {
    container.innerHTML = '<div class="text-center text-muted py-3">Please log in to view purchases</div>';
    return;
  }
  
  const purchases = getPurchases()
    .filter(p => p.userId === currentUser.id)
    .reverse();

  if (!purchases.length) {
    container.innerHTML = `<div class="empty-state"><i class="bi bi-bag-x" style="font-size:3rem;color:rgba(201,168,76,0.2);display:block;margin-bottom:15px;"></i><p style="color:var(--gray);">No purchases yet.</p></div>`;
    return;
  }
  const cars = getCars();
  container.innerHTML = `<div class="row g-4">${purchases.map(p => {
    const car = cars.find(c => c.id === p.carId) || {};
    const statusBadge = p.status === 'sold' ? 'badge-sale' : p.status === 'incomplete' ? 'badge-rental' : 'badge-pending';
    const statusText = p.status === 'sold' ? 'Sold' : p.status === 'incomplete' ? 'Incomplete' : 'Pending';
    
    return `<div class="col-md-6 col-xl-4">
      <div class="car-card">
        <div class="car-card-image-wrap">
          ${car.images ? `<img src="${car.images[0]}" alt="${p.carName}">` : `<div style="background:var(--black-light);height:100%;display:flex;align-items:center;justify-content:center;color:var(--gray);">No Image</div>`}
          <span class="car-badge ${statusBadge}" style="position:absolute;">${statusText}</span>
        </div>
        <div class="car-card-body">
          <div class="car-year">${p.carYear || ''}</div>
          <div class="car-name">${p.carName}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:15px;">
            <div class="car-price">GH₵ ${parseFloat(p.price || 0).toLocaleString()}</div>
            <span class="status-${p.status}">${capitalise(p.status)}</span>
          </div>
          <div style="font-size:0.75rem;color:var(--gray);margin-top:8px;">Request: ${new Date(p.requestDate || p.createdAt).toLocaleDateString('en-GB')}</div>
          ${p.status === 'pending' ? `
            <div class="mt-2">
              <a href="https://wa.me/233559080569?text=Hello%20Prestige%20Auto%20Group,%20I%20want%20to%20follow%20up%20on%20my%20purchase%20request%20for%20${encodeURIComponent(p.carName + ' ' + p.carYear)}%20(ID:%20${p.id})" 
                 target="_blank" class="btn btn-outline-gold btn-sm w-100">
                <i class="bi bi-whatsapp me-2"></i>Follow Up on WhatsApp
              </a>
            </div>
          ` : ''}
          ${p.status === 'sold' ? `
            <div class="mt-2" style="color:var(--gold);font-size:0.85rem;">
              <i class="bi bi-check-circle me-1"></i>Purchase completed successfully!
            </div>
          ` : ''}
          ${p.status === 'incomplete' ? `
            <div class="mt-2" style="color:var(--gray);font-size:0.85rem;">
              <i class="bi bi-x-circle me-1"></i>Purchase was not completed
            </div>
          ` : ''}
        </div>
      </div>
    </div>`;
  }).join('')}</div>`;
}

// ─── IMPORT REQUEST ───────────────────────────────────────────────────
function submitImportRequest(e) {
  e.preventDefault();
  const data = {
    id: 'IMP' + Date.now().toString().slice(-6),
    fullName: document.getElementById('importName').value.trim(),
    phone: document.getElementById('importPhone').value.trim(),
    carModel: document.getElementById('importModel').value.trim(),
    year: document.getElementById('importYear').value.trim(),
    budget: document.getElementById('importBudget').value.trim(),
    notes: document.getElementById('importNotes').value.trim(),
    userId: currentUser.id,
    submittedAt: new Date().toISOString()
  };

  if (!data.fullName || !data.phone || !data.carModel || !data.year || !data.budget) {
    return showToast('Please fill all required fields.', 'error');
  }

  const imports = getImports();
  imports.push(data);
  saveImports(imports);
  e.target.reset();
  showToast('Import request submitted! We\'ll get back to you within 24 hours. 🌍', 'success', 'Import Request');
}

// ─── PROFILE ──────────────────────────────────────────────────────────
function renderProfile() {
  if (!currentUser) return;
  const fields = {
    profileName: currentUser.name,
    profileEmail: currentUser.email,
    profilePhone: currentUser.phone || ''
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
  const av = document.getElementById('profileAvatar');
  if (av) av.textContent = currentUser.name.charAt(0);
}

function saveProfile(e) {
  e.preventDefault();
  const name = document.getElementById('profileName').value.trim();
  const phone = document.getElementById('profilePhone').value.trim();
  if (!name) return showToast('Name is required.', 'error');

  const users = JSON.parse(localStorage.getItem('pag_users') || '[]');
  const idx = users.findIndex(u => u.id === currentUser.id);
  if (idx > -1) {
    users[idx].name = name;
    users[idx].phone = phone;
    localStorage.setItem('pag_users', JSON.stringify(users));
    currentUser.name = name;
    currentUser.phone = phone;
    localStorage.setItem('pag_current_user', JSON.stringify(currentUser));
    showToast('Profile updated successfully!', 'success');
    renderProfile();
    setEl('userDisplayName', name.split(' ')[0]);
  }
}
window.saveProfile = saveProfile;

// ─── CONTACT ADMIN ────────────────────────────────────────────────────
function sendAdminMessage(e) {
  e.preventDefault();
  const subject = document.getElementById('msgSubject').value.trim();
  const message = document.getElementById('msgBody').value.trim();
  if (!subject || !message) return showToast('Please fill all fields.', 'error');

  // Store message
  const msgs = JSON.parse(localStorage.getItem('pag_messages') || '[]');
  msgs.push({ userId: currentUser.id, userName: currentUser.name, subject, message, createdAt: new Date().toISOString() });
  localStorage.setItem('pag_messages', JSON.stringify(msgs));

  e.target.reset();
  showToast('Message sent to admin! We\'ll respond shortly. 📩', 'success');
}

// ─── FILTERS ─────────────────────────────────────────────────────────
function applyCarFilters() {
  const type = document.getElementById('filterType')?.value || 'all';
  const listing = document.getElementById('filterListing')?.value || 'all';
  const search = document.getElementById('carSearch')?.value || '';
  renderAvailableCars(type, listing, search);
}
window.applyCarFilters = applyCarFilters;

// ─── UTILS ────────────────────────────────────────────────────────────
function capitalise(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; }
function setEl(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }

function toggleSidebar() {
  const sidebar = document.querySelector('.dashboard-sidebar');
  const overlay = document.querySelector('.sidebar-overlay');
  sidebar?.classList.toggle('show');
  overlay?.classList.toggle('show');
}
window.toggleSidebar = toggleSidebar;

// ─── INIT ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  currentUser = requireAuth('user');
  if (!currentUser) return;

  setEl('userDisplayName', currentUser.name.split(' ')[0]);
  setEl('userFullName', currentUser.name);
  const av = document.getElementById('userAvatar');
  if (av) av.textContent = currentUser.name.charAt(0);

  // Quick stats
  const myBookings = getBookings().filter(b => b.userId === currentUser.id);
  const myPurchases = getPurchases().filter(p => p.userId === currentUser.id);
  setEl('myBookingsCount', myBookings.length);
  setEl('myPurchasesCount', myPurchases.length);
  setEl('myActiveBookings', myBookings.filter(b => b.status === 'approved').length);

  showSection('sectionCars');

  // Sidebar nav
  document.querySelectorAll('.sidebar-nav .nav-link[data-section]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      showSection(link.getAttribute('data-section'));
      if (window.innerWidth < 993) toggleSidebar();
    });
  });

  // Import form
  const importForm = document.getElementById('importForm');
  if (importForm) importForm.addEventListener('submit', submitImportRequest);

  // Contact form
  const contactForm = document.getElementById('contactAdminForm');
  if (contactForm) contactForm.addEventListener('submit', sendAdminMessage);

  // Airport pickup form
  const airportPickupForm = document.getElementById('airportPickupForm');
  if (airportPickupForm) airportPickupForm.addEventListener('submit', submitAirportPickup);
  
  // Load airport pickup zones
  loadAirportPickupZones();

  // Payment method listeners
  document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      const momoFields = document.getElementById('momoFields');
      const cardFields = document.getElementById('cardFields');
      
      if (e.target.value === 'momo') {
        momoFields.style.display = 'block';
        cardFields.style.display = 'none';
      } else if (e.target.value === 'card') {
        momoFields.style.display = 'none';
        cardFields.style.display = 'block';
      }
    });
  });

  // Filters
  ['filterType', 'filterListing', 'carSearch'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener(id === 'carSearch' ? 'input' : 'change', applyCarFilters);
  });

// ─── AIRPORT PICKUP ───────────────────────────────────────────────
function submitAirportPickup(e) {
  e.preventDefault();
  
  const zoneId = document.getElementById('destinationZone').value;
  const zones = getAirportZones();
  const selectedZone = zones.find(z => z.id === zoneId);
  
  if (!selectedZone) {
    showToast('Please select a destination area', 'error');
    return;
  }
  
  const pickup = {
    pickupId: 'AP' + Date.now().toString().slice(-6),
    userId: currentUser.id,
    userName: currentUser.name,
    userPhone: currentUser.phone,
    userEmail: currentUser.email,
    pickupDate: document.getElementById('pickupDate').value,
    pickupTime: document.getElementById('pickupTime').value,
    flightNumber: document.getElementById('flightNumber').value.trim(),
    zoneId: zoneId,
    destinationArea: document.getElementById('destinationZone').options[document.getElementById('destinationZone').selectedIndex].text,
    specificAddress: document.getElementById('specificAddress').value.trim(),
    specialInstructions: document.getElementById('specialInstructions').value.trim(),
    price: selectedZone.price,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  
  const pickups = getAirportPickups();
  pickups.push(pickup);
  saveAirportPickups(pickups);
  
  showToast('Airport pickup request submitted! We will review and get back to you soon. 🛬', 'success');
  document.getElementById('airportPickupForm').reset();
  document.getElementById('pricingInfo').textContent = 'Select a destination area to see pricing';
  renderAirportPickups();
}

function loadAirportPickupZones() {
  const select = document.getElementById('destinationZone');
  if (!select) return;
  
  const zones = getAirportZones();
  select.innerHTML = '<option value="">Select your destination area</option>';
  
  zones.forEach(zone => {
    const option = document.createElement('option');
    option.value = zone.id;
    option.textContent = `${zone.name} - GH₵${zone.price}`;
    select.appendChild(option);
  });
  
  // Add change event listener to update pricing info
  select.addEventListener('change', updatePricingInfo);
}

function updatePricingInfo() {
  const zoneId = document.getElementById('destinationZone').value;
  const pricingInfo = document.getElementById('pricingInfo');
  
  if (!zoneId) {
    pricingInfo.textContent = 'Select a destination area to see pricing';
    return;
  }
  
  const zones = getAirportZones();
  const zone = zones.find(z => z.id === zoneId);
  
  if (zone) {
    pricingInfo.innerHTML = `
      <div><strong>${zone.name}</strong></div>
      <div>Covers: ${zone.areas.join(', ')}</div>
      <div style="font-size:1.1rem;font-weight:700;margin-top:5px;">Price: GH₵${zone.price}</div>
    `;
  }
}

function renderAirportPickups() {
  const container = document.getElementById('userPickupRequests');
  if (!container) return;
  
  // Safety check for currentUser
  if (!currentUser || !currentUser.id) {
    container.innerHTML = '<div class="text-center text-muted py-3">Please log in to view pickup requests</div>';
    return;
  }
  
  const pickups = getAirportPickups().filter(p => p.userId === currentUser.id);
  
  if (!pickups.length) {
    container.innerHTML = '<div class="text-center text-muted py-3">No pickup requests yet</div>';
    return;
  }
  
  container.innerHTML = pickups.map(p => {
    const statusClass = p.status === 'approved' ? 'status-approved' : p.status === 'rejected' ? 'status-rejected' : 'status-pending';
    const statusText = p.status.charAt(0).toUpperCase() + p.status.slice(1);
    const date = new Date(p.pickupDate).toLocaleDateString('en-GB');
    const paymentStatus = p.paymentStatus || (p.status === 'approved' ? 'pending' : 'n/a');
    const paymentStatusClass = paymentStatus === 'paid' ? 'status-approved' : paymentStatus === 'pending' ? 'status-pending' : 'status-rejected';
    
    return `
      <div class="mb-3 p-3" style="background:var(--black-light);border:1px solid rgba(201,168,76,0.1);border-radius:10px;">
        <div class="d-flex justify-content-between align-items-start mb-2">
          <div>
            <div style="font-weight:700;color:var(--gold);">#${p.pickupId}</div>
            <div style="font-size:0.85rem;color:var(--gray);">${date} at ${p.pickupTime}</div>
          </div>
          <div class="text-end">
            <span class="status-badge ${statusClass}">${statusText}</span>
            ${p.status === 'approved' ? `<div class="mt-1"><span class="status-badge ${paymentStatusClass}">Payment: ${paymentStatus}</span></div>` : ''}
          </div>
        </div>
        <div style="font-size:0.9rem;margin-bottom:8px;">
          <div><strong>Flight:</strong> ${p.flightNumber}</div>
          <div><strong>Destination:</strong> ${p.destinationArea}</div>
          <div><strong>Price:</strong> GH₵${p.price}</div>
        </div>
        ${p.specificAddress ? `<div style="font-size:0.85rem;color:var(--gray);font-style:italic;">${p.specificAddress}</div>` : ''}
        ${p.status === 'approved' && paymentStatus === 'pending' ? `
          <div class="mt-3">
            <button class="btn btn-gold btn-sm" onclick="openPaymentModal('${p.pickupId}')">
              <i class="bi bi-credit-card me-2"></i>Pay Now
            </button>
          </div>
        ` : ''}
        ${paymentStatus === 'paid' ? `
          <div class="mt-2" style="color:var(--gold);font-size:0.85rem;">
            <i class="bi bi-check-circle me-1"></i>Payment completed successfully!
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}
window.renderAirportPickups = renderAirportPickups;

let currentPaymentPickupId = null;

function openPaymentModal(pickupId) {
  currentPaymentPickupId = pickupId;
  const pickups = getAirportPickups();
  const pickup = pickups.find(p => p.pickupId === pickupId);
  
  if (!pickup) {
    showToast('Pickup request not found!', 'error');
    return;
  }
  
  // Display payment details
  const paymentDetails = document.getElementById('paymentDetails');
  paymentDetails.innerHTML = `
    <div style="background:rgba(201,168,76,0.04);border:1px solid rgba(201,168,76,0.1);border-radius:10px;padding:15px;">
      <h6 style="color:var(--gold);font-weight:700;margin-bottom:10px;">Payment Details</h6>
      <div style="font-size:0.9rem;">
        <div><strong>Pickup ID:</strong> #${pickup.pickupId}</div>
        <div><strong>Date:</strong> ${pickup.pickupDate} at ${pickup.pickupTime}</div>
        <div><strong>Destination:</strong> ${pickup.destinationArea}</div>
        <div><strong>Amount:</strong> <span style="color:var(--gold);font-size:1.1rem;font-weight:700;">GH₵${pickup.price}</span></div>
      </div>
    </div>
  `;
  
  // Reset form
  document.getElementById('paymentForm').reset();
  document.getElementById('momoFields').style.display = 'none';
  document.getElementById('cardFields').style.display = 'none';
  
  // Show modal
  const modal = new bootstrap.Modal(document.getElementById('paymentModal'));
  modal.show();
}
window.openPaymentModal = openPaymentModal;

function processPayment() {
  const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked');
  
  if (!paymentMethod) {
    showToast('Please select a payment method!', 'error');
    return;
  }
  
  const method = paymentMethod.value;
  let paymentData = {
    method: method,
    amount: 0,
    status: 'completed',
    timestamp: new Date().toISOString()
  };
  
  // Validate based on payment method
  if (method === 'momo') {
    const network = document.getElementById('momoNetwork').value;
    const number = document.getElementById('momoNumber').value.trim();
    
    if (!network || !number) {
      showToast('Please fill in all mobile money fields!', 'error');
      return;
    }
    
    paymentData.network = network;
    paymentData.phoneNumber = number;
    
  } else if (method === 'card') {
    const cardNumber = document.getElementById('cardNumber').value.trim();
    const expiry = document.getElementById('cardExpiry').value.trim();
    const cvv = document.getElementById('cardCVV').value.trim();
    
    if (!cardNumber || !expiry || !cvv) {
      showToast('Please fill in all card details!', 'error');
      return;
    }
    
    paymentData.cardNumber = '****-****-****-' + cardNumber.slice(-4);
    paymentData.expiry = expiry;
  }
  
  // Get receipt email
  const receiptEmail = document.getElementById('receiptEmail').value.trim();
  if (receiptEmail) {
    paymentData.receiptEmail = receiptEmail;
  }
  
  // Update pickup payment status
  const pickups = getAirportPickups();
  const pickup = pickups.find(p => p.pickupId === currentPaymentPickupId);
  
  if (pickup) {
    pickup.paymentStatus = 'paid';
    pickup.paymentData = paymentData;
    pickup.paymentDate = new Date().toISOString();
    pickup.amount = pickup.price; // Store the actual amount paid
    pickup.paymentConfirmed = true;
    pickup.paymentConfirmedAt = new Date().toISOString();
    
    saveAirportPickups(pickups);
    
    // Notify admin of payment completion
    notifyAdminOfPaymentCompletion(pickup, paymentData);
    
    // Close modal
    bootstrap.Modal.getInstance(document.getElementById('paymentModal')).hide();
    
    // Show success message
    showToast(`Payment of GH₵${pickup.price} completed successfully! 🎉`, 'success');
    
    // Refresh display
    renderAirportPickups();
  }
}
window.processPayment = processPayment;
});