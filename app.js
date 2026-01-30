// ============================================
// CIRCULAR ECONOMY MARKETPLACE - APP LOGIC
// ============================================

// Material pricing per kg (in INR)
const MATERIAL_PRICES = {
  'Plastic': 25,
  'Metal': 45,
  'Paper': 8,
  'Textile': 15,
  'E-waste': 60
};

// Quality multipliers
const QUALITY_MULTIPLIERS = {
  'A': 1.2,
  'B': 1.0,
  'C': 0.8
};

// Material icons mapping
const MATERIAL_ICONS = {
  'Plastic': '🔄',
  'Metal': '⚙️',
  'Paper': '📄',
  'Textile': '👕',
  'E-waste': '💻'
};

// Status badge mapping
const STATUS_BADGES = {
  'Open': 'badge-info',
  'Buyer Found': 'badge-warning',
  'Picked Up': 'badge-success',
  'Paid': 'badge-success'
};

// ============================================
// DATA STORAGE
// ============================================

let listings = [];
let transactions = [];
let notifications = [];

// Load data from shared state
function loadData() {
  const state = getSharedState();
  const user = getCurrentUser();

  if (!user || user.role !== 'generator') {
    window.location.href = 'role-selection.html';
    return;
  }

  // Filter listings for this generator
  listings = state.listings.filter(l => l.generatorId === user.id);

  // Filter transactions for this generator
  transactions = state.transactions.filter(t => {
    const listing = state.listings.find(l => l.id === t.listingId);
    return listing && listing.generatorId === user.id;
  });

  // Get notifications for this user
  notifications = getUserNotifications(user.id).slice(0, 5);

  // Initialize with dummy data if empty
  if (state.listings.length === 0) {
    initializeDummyData();
  }
}

// Save data to shared state
function saveData() {
  // Data is automatically saved through shared-state.js functions
  // This function is kept for compatibility
}

// ============================================
// DUMMY DATA INITIALIZATION
// ============================================

function initializeDummyData() {
  // Sample listings
  listings = [
    {
      id: 1,
      material: 'Plastic',
      quantity: 150,
      quality: 'A',
      location: 'Mumbai, 400001',
      pickupDate: '2026-02-05',
      price: 4500,
      status: 'Open',
      createdAt: '2026-01-28'
    },
    {
      id: 2,
      material: 'Metal',
      quantity: 80,
      quality: 'B',
      location: 'Pune, 411001',
      pickupDate: '2026-02-08',
      price: 3600,
      status: 'Buyer Found',
      buyer: 'GreenRecycle Industries',
      createdAt: '2026-01-25'
    },
    {
      id: 3,
      material: 'Paper',
      quantity: 200,
      quality: 'A',
      location: 'Delhi, 110001',
      pickupDate: '2026-02-03',
      price: 1920,
      status: 'Open',
      createdAt: '2026-01-27'
    }
  ];

  // Sample transactions
  transactions = [
    {
      id: 1,
      date: '2026-01-20',
      material: 'E-waste',
      quantity: 50,
      buyer: 'TechCycle Solutions',
      amount: 3600,
      status: 'Paid'
    },
    {
      id: 2,
      date: '2026-01-15',
      material: 'Textile',
      quantity: 120,
      buyer: 'FabricLoop Co.',
      amount: 2160,
      status: 'Paid'
    },
    {
      id: 3,
      date: '2026-01-10',
      material: 'Plastic',
      quantity: 100,
      buyer: 'PlastiCare Recyclers',
      amount: 3000,
      status: 'Paid'
    },
    {
      id: 4,
      date: '2026-01-05',
      material: 'Metal',
      quantity: 75,
      buyer: 'MetalWorks India',
      amount: 4050,
      status: 'Paid'
    }
  ];

  // Sample notifications
  notifications = [
    {
      id: 1,
      title: 'Buyer accepted your listing',
      message: 'GreenRecycle Industries accepted your Metal listing (80 kg)',
      time: '2 hours ago',
      icon: '✅'
    },
    {
      id: 2,
      title: 'Pickup scheduled',
      message: 'Pickup scheduled for Feb 8, 2026 at your location',
      time: '5 hours ago',
      icon: '📅'
    },
    {
      id: 3,
      title: 'Payment completed',
      message: 'You received ₹3,600 for E-waste transaction',
      time: '1 day ago',
      icon: '💰'
    }
  ];

  saveData();
}

// ============================================
// CALCULATIONS
// ============================================

function calculatePrice(material, quantity, quality) {
  const basePrice = MATERIAL_PRICES[material] || 0;
  const multiplier = QUALITY_MULTIPLIERS[quality] || 1;
  return Math.round(basePrice * quantity * multiplier);
}

function calculateTotalWaste() {
  return listings.reduce((sum, listing) => sum + listing.quantity, 0) +
    transactions.reduce((sum, tx) => sum + tx.quantity, 0);
}

function calculateTotalEarnings() {
  return transactions.reduce((sum, tx) => sum + tx.amount, 0);
}

function calculateWasteDiverted() {
  // Assuming all waste is diverted from landfill
  return calculateTotalWaste();
}

function calculateCO2Saved() {
  // Average CO2 savings: 0.5 kg CO2 per kg of waste recycled
  return Math.round(calculateTotalWaste() * 0.5);
}

// ============================================
// UI RENDERING
// ============================================

function renderSummaryCards() {
  const summaryCardsContainer = document.getElementById('summaryCards');
  if (!summaryCardsContainer) return;

  const totalWaste = calculateTotalWaste();
  const totalEarnings = calculateTotalEarnings();
  const wasteDiverted = calculateWasteDiverted();
  const co2Saved = calculateCO2Saved();

  summaryCardsContainer.innerHTML = `
    <div class="summary-card fade-in">
      <div class="summary-card-icon green">📦</div>
      <div class="summary-card-value">${totalWaste.toLocaleString()}</div>
      <div class="summary-card-label">Total Waste Listed (kg)</div>
    </div>
    
    <div class="summary-card fade-in" style="animation-delay: 0.1s">
      <div class="summary-card-icon green">💰</div>
      <div class="summary-card-value">₹${totalEarnings.toLocaleString()}</div>
      <div class="summary-card-label">Total Earnings</div>
    </div>
    
    <div class="summary-card fade-in" style="animation-delay: 0.2s">
      <div class="summary-card-icon blue">🌍</div>
      <div class="summary-card-value">${wasteDiverted.toLocaleString()}</div>
      <div class="summary-card-label">Waste Diverted from Landfill (kg)</div>
    </div>
    
    <div class="summary-card fade-in" style="animation-delay: 0.3s">
      <div class="summary-card-icon blue">🌱</div>
      <div class="summary-card-value">${co2Saved.toLocaleString()}</div>
      <div class="summary-card-label">CO₂ Saved (kg)</div>
    </div>
  `;
}

function renderActiveListings() {
  const activeListingsContainer = document.getElementById('activeListings');
  const activeListingsCount = document.getElementById('activeListingsCount');

  if (!activeListingsContainer) return;

  const activeListings = listings.filter(l => l.status !== 'Paid');

  if (activeListingsCount) {
    activeListingsCount.textContent = `${activeListings.length} Active`;
  }

  if (activeListings.length === 0) {
    activeListingsContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        <p class="empty-state-text">No active listings yet. Create your first waste listing above!</p>
      </div>
    `;
    return;
  }

  activeListingsContainer.innerHTML = activeListings.map(listing => `
    <div class="listing-item fade-in">
      <div class="listing-header">
        <div>
          <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem;">
            <span style="font-size: 2rem;">${MATERIAL_ICONS[listing.material]}</span>
            <div>
              <h3 class="listing-title">${listing.material}</h3>
              <span class="quality-indicator quality-${listing.quality.toLowerCase()}">
                Grade ${listing.quality}
              </span>
            </div>
          </div>
          <div class="listing-meta">
            <span class="listing-meta-item">
              <strong>📦 ${listing.quantity} kg</strong>
            </span>
            <span class="listing-meta-item">
              📍 ${listing.location}
            </span>
            <span class="listing-meta-item">
              📅 ${new Date(listing.pickupDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </div>
        <span class="badge ${STATUS_BADGES[listing.status]}">${listing.status}</span>
      </div>
      
      <div class="listing-footer">
        <div class="price-tag">₹${listing.price.toLocaleString()}</div>
        ${listing.buyer ? `<div style="font-size: 0.875rem; color: var(--color-text-secondary);">
          <strong>Buyer:</strong> ${listing.buyer}
        </div>` : ''}
      </div>
    </div>
  `).join('');
}

function renderTransactionHistory() {
  const transactionHistoryContainer = document.getElementById('transactionHistory');
  if (!transactionHistoryContainer) return;

  if (transactions.length === 0) {
    transactionHistoryContainer.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2rem; color: var(--color-text-secondary);">
          No transactions yet
        </td>
      </tr>
    `;
    return;
  }

  transactionHistoryContainer.innerHTML = transactions.map(tx => `
    <tr>
      <td>${new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
      <td>
        <span style="display: inline-flex; align-items: center; gap: 0.5rem;">
          ${MATERIAL_ICONS[tx.material]} ${tx.material}
        </span>
      </td>
      <td>${tx.quantity} kg</td>
      <td>${tx.buyer}</td>
      <td><strong>₹${tx.amount.toLocaleString()}</strong></td>
      <td><span class="badge ${STATUS_BADGES[tx.status]}">${tx.status}</span></td>
    </tr>
  `).join('');
}

function renderNotifications() {
  const notificationsContainer = document.getElementById('notifications');
  if (!notificationsContainer) return;

  if (notifications.length === 0) {
    notificationsContainer.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔔</div>
        <p class="empty-state-text">No notifications yet</p>
      </div>
    `;
    return;
  }

  notificationsContainer.innerHTML = notifications.map(notif => `
    <div class="notification fade-in">
      <div class="notification-icon">${notif.icon}</div>
      <div class="notification-content">
        <div class="notification-title">${notif.title}</div>
        <p style="font-size: 0.875rem; color: var(--color-text-secondary); margin: 0;">
          ${notif.message}
        </p>
        <div class="notification-time">${notif.time}</div>
      </div>
    </div>
  `).join('');
}

function renderAll() {
  renderSummaryCards();
  renderActiveListings();
  renderTransactionHistory();
  renderNotifications();
}

// ============================================
// FORM HANDLING
// ============================================

function setupFormHandlers() {
  const wasteListingForm = document.getElementById('wasteListingForm');
  if (!wasteListingForm) return;

  const materialTypeSelect = document.getElementById('materialType');
  const quantityInput = document.getElementById('quantity');
  const qualitySelect = document.getElementById('quality');
  const priceInput = document.getElementById('price');

  // Auto-calculate price when material, quantity, or quality changes
  function updatePrice() {
    const material = materialTypeSelect.value;
    const quantity = parseFloat(quantityInput.value) || 0;
    const quality = qualitySelect.value;

    if (material && quantity > 0 && quality) {
      const calculatedPrice = calculatePrice(material, quantity, quality);
      priceInput.value = calculatedPrice;
    }
  }

  materialTypeSelect.addEventListener('change', updatePrice);
  quantityInput.addEventListener('input', updatePrice);
  qualitySelect.addEventListener('change', updatePrice);

  // Set minimum pickup date to tomorrow
  const pickupDateInput = document.getElementById('pickupDate');
  if (pickupDateInput) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    pickupDateInput.min = tomorrow.toISOString().split('T')[0];
  }

  // Form submission
  wasteListingForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const user = getCurrentUser();

    // Create listing using shared state function
    const listingData = {
      material: materialTypeSelect.value,
      quantity: parseFloat(quantityInput.value),
      quality: qualitySelect.value,
      location: document.getElementById('location').value,
      pickupDate: pickupDateInput.value,
      price: parseFloat(priceInput.value)
    };

    const newListing = createListing(listingData);

    // Add notification using shared state function
    createNotification(user.id, 'listing_created', {
      title: 'New listing created',
      message: `Your ${newListing.material} listing (${newListing.quantity} kg) is now live`,
      icon: '✨'
    });

    // Reload local data
    loadData();

    // Reset form
    wasteListingForm.reset();

    // Re-render
    renderAll();

    // Scroll to active listings
    document.getElementById('activeListings').scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Show success message
    alert('✅ Waste listing created successfully!');
  });
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', () => {
  loadData();
  renderAll();
  setupFormHandlers();

  // Setup state sync for real-time updates
  setupStateSync(() => {
    loadData();
    renderAll();
  });
});
