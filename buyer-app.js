// ============================================
// BUYER DASHBOARD LOGIC
// ============================================

let currentFilters = {
  materials: [],
  qualities: []
};

let selectedListing = null; // Store currently viewed listing

// Helper functions for "Intelligence" features
function calculateMockDistance(location) {
  // Generate a consistent pseudo-random distance based on string length
  const hash = location.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return (hash % 25) + 2; // Returns 2-27 km
}

function getSellerRating(generatorName) {
  const hash = generatorName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return ((hash % 15) / 10 + 3.5).toFixed(1); // Returns 3.5 - 5.0
}

function getMarketAveragePrice(material) {
  const prices = {
    'Plastic': 48,
    'Metal': 45,
    'Paper': 12,
    'Textile': 22,
    'E-waste': 85
  };
  return prices[material] || 30;
}

// ============================================
// INITIALIZATION
// ============================================

function initializeBuyerDashboard() {
  const user = getCurrentUser();

  if (!user || user.role !== 'buyer') {
    window.location.href = 'role-selection.html';
    return;
  }

  renderBuyerSummaryCards();
  renderFilters();
  renderMarketplaceListings();
  renderActivePurchases();
  renderBuyerNotifications();

  // Setup state sync
  setupStateSync(() => {
    renderBuyerSummaryCards();
    renderMarketplaceListings();
    renderActivePurchases();
    renderBuyerNotifications();
  });
}

// ============================================
// SUMMARY CARDS
// ============================================

function renderBuyerSummaryCards() {
  const container = document.getElementById('buyerSummaryCards');
  if (!container) return;

  const user = getCurrentUser();
  const listings = getAllListings();

  // Available listings (Posted or Open status)
  const availableListings = listings.filter(l =>
    l.status === 'Posted' || l.status === 'Open'
  ).length;

  // Active purchases (buyer's accepted listings)
  const activePurchases = listings.filter(l =>
    l.buyerId === user.id && l.status !== 'Paid'
  ).length;

  // Calculate savings vs virgin materials
  const purchasedListings = listings.filter(l => l.buyerId === user.id);
  const totalSavings = purchasedListings.reduce((sum, l) => {
    return sum + calculateSavings(l.material, l.quantity);
  }, 0);

  // Calculate CO2 impact
  const totalWaste = calculateTotalWaste(user.id, 'buyer');
  const co2Impact = calculateCO2Saved(totalWaste);
  const treesPlanted = Math.round(co2Impact / 20); // Approx 20kg CO2 per tree/year

  container.innerHTML = `
    <div class="summary-card fade-in">
      <div class="summary-card-icon blue">🛒</div>
      <div class="summary-card-value">${availableListings}</div>
      <div class="summary-card-label">Available Listings</div>
    </div>
    
    <div class="summary-card fade-in" style="animation-delay: 0.1s">
      <div class="summary-card-icon green">📦</div>
      <div class="summary-card-value">${activePurchases}</div>
      <div class="summary-card-label">Active Purchases</div>
    </div>
    
    <div class="summary-card fade-in" style="animation-delay: 0.2s">
      <div class="summary-card-icon green">💰</div>
      <div class="summary-card-value">₹${totalSavings.toLocaleString()}</div>
      <div class="summary-card-label">Saved vs Virgin Materials</div>
    </div>
    
    <div class="summary-card fade-in" style="animation-delay: 0.3s">
      <div class="summary-card-icon blue">🌳</div>
      <div class="summary-card-value">${treesPlanted}</div>
      <div class="summary-card-label">Equivalent Trees Planted</div>
    </div>
  `;
}

// ============================================
// FILTERS
// ============================================

function renderFilters() {
  // Material filters
  const materialFiltersContainer = document.getElementById('materialFilters');
  if (materialFiltersContainer) {
    const materials = ['Plastic', 'Metal', 'Paper', 'Textile', 'E-waste'];
    materialFiltersContainer.innerHTML = materials.map(material => `
      <div class="filter-checkbox">
        <input 
          type="checkbox" 
          id="filter-${material}" 
          value="${material}"
          onchange="toggleMaterialFilter('${material}')"
        >
        <label for="filter-${material}">${MATERIAL_ICONS[material]} ${material}</label>
      </div>
    `).join('');
  }

  // Quality filters
  const qualityFiltersContainer = document.getElementById('qualityFilters');
  if (qualityFiltersContainer) {
    const qualities = ['A', 'B', 'C'];
    qualityFiltersContainer.innerHTML = qualities.map(quality => `
      <div class="filter-checkbox">
        <input 
          type="checkbox" 
          id="filter-quality-${quality}" 
          value="${quality}"
          onchange="toggleQualityFilter('${quality}')"
        >
        <label for="filter-quality-${quality}">Grade ${quality}</label>
      </div>
    `).join('');
  }
}

function toggleMaterialFilter(material) {
  const index = currentFilters.materials.indexOf(material);
  if (index > -1) {
    currentFilters.materials.splice(index, 1);
  } else {
    currentFilters.materials.push(material);
  }
  renderMarketplaceListings();
}

function toggleQualityFilter(quality) {
  const index = currentFilters.qualities.indexOf(quality);
  if (index > -1) {
    currentFilters.qualities.splice(index, 1);
  } else {
    currentFilters.qualities.push(quality);
  }
  renderMarketplaceListings();
}

function clearFilters() {
  currentFilters = {
    materials: [],
    qualities: []
  };

  // Uncheck all checkboxes
  document.querySelectorAll('.filter-checkbox input[type="checkbox"]').forEach(cb => {
    cb.checked = false;
  });

  renderMarketplaceListings();
}

// ============================================
// MARKETPLACE LISTINGS
// ============================================

function renderMarketplaceListings() {
  const container = document.getElementById('marketplaceListings');
  const countBadge = document.getElementById('listingsCount');
  if (!container) return;

  let listings = getAllListings().filter(l =>
    l.status === 'Posted' || l.status === 'Open'
  );

  // Apply filters
  if (currentFilters.materials.length > 0) {
    listings = listings.filter(l => currentFilters.materials.includes(l.material));
  }

  if (currentFilters.qualities.length > 0) {
    listings = listings.filter(l => currentFilters.qualities.includes(l.quality));
  }

  if (countBadge) {
    countBadge.textContent = `${listings.length} Available`;
  }

  if (listings.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <div class="empty-state-icon">🔍</div>
        <p class="empty-state-text">No listings found matching your filters</p>
        <button class="btn btn-outline" onclick="clearFilters()">Clear Filters</button>
      </div>
    `;
    return;
  }

  container.innerHTML = listings.map(listing => {
    // Generate intelligent metrics
    const distance = calculateMockDistance(listing.location);
    const sellerRating = getSellerRating(listing.generatorName || 'Waste Generator');
    const isDealsGood = listing.price < (getMarketAveragePrice(listing.material) * listing.quantity);

    return `
    <div class="marketplace-card fade-in" onclick="viewListingDetail(${listing.id})">
      <div class="marketplace-card-header">
        <div class="marketplace-card-material">
          <span class="marketplace-card-icon">${MATERIAL_ICONS[listing.material]}</span>
          <div>
            <div class="marketplace-card-title">${listing.material}</div>
            <span class="quality-indicator quality-${listing.quality.toLowerCase()}">
              Grade ${listing.quality}
            </span>
          </div>
        </div>
        ${distance < 5 ? '<span class="badge badge-success">Nearby</span>' : '<span class="badge badge-info">Verified</span>'}
      </div>
      
      <div class="marketplace-card-meta">
        <div><strong>📦 Quantity:</strong> ${listing.quantity} kg</div>
        <div style="display:flex; justify-content:space-between;">
           <span><strong>📍 Location:</strong> ${listing.location}</span>
           <span class="distance-badge">${distance} km away</span>
        </div>
        <div>
            <strong>🏭 Seller:</strong> ${listing.generatorName || 'Waste Generator'}
            <span class="verified-badge">★ ${sellerRating}</span>
        </div>
        <div><strong>📅 Pickup:</strong> ${new Date(listing.pickupDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
      </div>
      
      <div class="marketplace-card-price">
        ₹${listing.price.toLocaleString()}
        ${isDealsGood ? '<span style="font-size:0.7rem; color:var(--color-success); display:block;">↓ Below Market Price</span>' : ''}
      </div>
      
      <div class="marketplace-card-footer">
        <button class="btn btn-primary btn-sm btn-full" onclick="event.stopPropagation(); viewListingDetail(${listing.id})">
          View Details
        </button>
      </div>
    </div>
  `}).join('');
}

// ============================================
// LISTING DETAIL MODAL
// ============================================

function viewListingDetail(listingId) {
  const listing = getListingById(listingId);
  if (!listing) return;

  selectedListing = listing;

  const modal = document.getElementById('listingDetailModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const modalFooter = document.getElementById('modalFooter');

  modalTitle.textContent = `${listing.material} - ${listing.quantity} kg`;

  // Calculate metrics for detail view
  const marketPrice = getMarketAveragePrice(listing.material) * listing.quantity;
  const sellerRating = getSellerRating(listing.generatorName || 'Waste Generator');
  const distance = calculateMockDistance(listing.location);

  modalBody.innerHTML = `
    <div class="detail-section">
      <h3 class="detail-section-title">Listing Details</h3>
      <div class="detail-grid">
        <div class="detail-item">
          <span class="detail-label">Material Type</span>
          <span class="detail-value">${MATERIAL_ICONS[listing.material]} ${listing.material}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Quality Grade</span>
          <span class="detail-value">
            <span class="quality-indicator quality-${listing.quality.toLowerCase()}">
              Grade ${listing.quality}
            </span>
          </span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Quantity</span>
          <span class="detail-value">${listing.quantity} kg</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Location</span>
          <span class="detail-value">${listing.location} <span class="distance-badge">${distance} km</span></span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Pickup Date</span>
          <span class="detail-value">${new Date(listing.pickupDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
      </div>
    </div>
    
    <div class="detail-section">
      <h3 class="detail-section-title">Seller Trust Panel</h3>
      <div class="detail-grid">
        <div class="detail-item">
          <span class="detail-label">Seller Name</span>
          <span class="detail-value">
            ${listing.generatorName || 'Waste Generator'} 
            <span class="verified-badge">Verified Generator</span>
          </span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Rating</span>
          <span class="detail-value">
            <span class="rating-stars">★★★★☆</span> 
            <strong>${sellerRating} / 5.0</strong>
          </span>
        </div>
         <div class="detail-item">
          <span class="detail-label">Completed Transactions</span>
          <span class="detail-value">124 Orders</span>
        </div>
      </div>
    </div>

    <div class="detail-section">
      <h3 class="detail-section-title">Price Intelligence</h3>
      <div style="background: var(--color-bg-tertiary); padding: 1rem; border-radius: var(--radius-md);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span style="color: var(--color-text-secondary);">Listed Price:</span>
          <strong style="font-size: 1.25rem; color: var(--color-primary);">₹${listing.price.toLocaleString()}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
          <span style="color: var(--color-text-secondary);">Market Average:</span>
          <strong>₹${marketPrice.toLocaleString()}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--color-border); padding-top: 0.5rem; margin-top: 0.5rem;">
          <span>Potential Savings:</span>
          <strong style="color: var(--color-success);">₹${(marketPrice - listing.price).toLocaleString()}</strong>
        </div>
      </div>
    </div>
            </div>
      </div>
    </div>
    
    <div class="detail-section">
      <h3 class="detail-section-title">Traceability Timeline</h3>
      <div class="timeline">
        <div class="timeline-item completed">
          <div class="timeline-title">✅ Generated</div>
          <div class="timeline-time">${new Date(listing.createdAt).toLocaleString('en-IN')}</div>
        </div>
        <div class="timeline-item completed">
          <div class="timeline-title">✅ Listed on Marketplace</div>
          <div class="timeline-time">${new Date(listing.createdAt).toLocaleString('en-IN')}</div>
        </div>
        <div class="timeline-item">
          <div class="timeline-title">⏳ Awaiting Buyer</div>
          <div class="timeline-time">Pending</div>
        </div>
        <div class="timeline-item">
          <div class="timeline-title">⏳ Pickup</div>
          <div class="timeline-time">Pending</div>
        </div>
      </div>
    </div>
    
    <div class="detail-section">
      <h3 class="detail-section-title">Environmental Impact</h3>
      <div class="detail-grid">
        <div class="detail-item">
          <span class="detail-label">CO₂ Saved</span>
          <span class="detail-value">${calculateCO2Saved(listing.quantity)} kg</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">Savings vs Virgin</span>
          <span class="detail-value">₹${calculateSavings(listing.material, listing.quantity).toLocaleString()}</span>
        </div>
      </div>
    </div>
  `;

  modalFooter.innerHTML = `
    <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
    <button class="btn btn-secondary" onclick="showCounterOfferForm()">Make Counter Offer</button>
    <button class="btn btn-primary" onclick="acceptListingNow()">Accept Price & Buy</button>
  `;

  modal.classList.add('active');
}

function closeModal() {
  const modal = document.getElementById('listingDetailModal');
  modal.classList.remove('active');
  selectedListing = null;
}

function acceptListingNow() {
  if (!selectedListing) return;

  const listing = acceptListing(selectedListing.id);

  if (listing) {
    alert(`✅ Purchase confirmed! You've accepted the ${listing.material} listing for ₹${listing.price.toLocaleString()}`);
    closeModal();
    renderBuyerSummaryCards();
    renderMarketplaceListings();
    renderActivePurchases();
  }
}

function showCounterOfferForm() {
  if (!selectedListing) return;

  const modalBody = document.getElementById('modalBody');
  const modalFooter = document.getElementById('modalFooter');

  modalBody.innerHTML = `
    <div class="detail-section">
      <h3 class="detail-section-title">Make Counter Offer</h3>
      <p style="color: var(--color-text-secondary); margin-bottom: 1.5rem;">
        Current asking price: <strong style="color: var(--color-primary);">₹${selectedListing.price.toLocaleString()}</strong>
      </p>
      
      <div class="form-group">
        <label class="form-label" for="counterPrice">Your Offer (₹)</label>
        <input 
          type="number" 
          id="counterPrice" 
          class="form-input" 
          placeholder="Enter your offer"
          min="0"
          step="1"
        >
        <span class="form-helper">Enter a competitive price for this listing</span>
      </div>
      
      <div class="form-group">
        <label class="form-label" for="counterMessage">Message (Optional)</label>
        <textarea 
          id="counterMessage" 
          class="form-textarea" 
          placeholder="Add a message to the seller"
          rows="3"
        ></textarea>
      </div>
    </div>
  `;

  modalFooter.innerHTML = `
    <button class="btn btn-outline" onclick="viewListingDetail(${selectedListing.id})">Back</button>
    <button class="btn btn-primary" onclick="submitCounterOffer()">Submit Counter Offer</button>
  `;
}

function submitCounterOffer() {
  if (!selectedListing) return;

  const priceInput = document.getElementById('counterPrice');
  const messageInput = document.getElementById('counterMessage');

  const newPrice = parseFloat(priceInput.value);
  const message = messageInput.value;

  if (!newPrice || newPrice <= 0) {
    alert('Please enter a valid price');
    return;
  }

  const counterOffer = createCounterOffer(selectedListing.id, newPrice, message);

  if (counterOffer) {
    alert(`✅ Counter offer submitted! The seller will be notified of your offer of ₹${newPrice.toLocaleString()}`);
    closeModal();
    renderMarketplaceListings();
  }
}

// ============================================
// ACTIVE PURCHASES
// ============================================

function renderActivePurchases() {
  const container = document.getElementById('activePurchases');
  const countBadge = document.getElementById('activePurchasesCount');
  if (!container) return;

  const user = getCurrentUser();
  const purchases = getAllListings().filter(l =>
    l.buyerId === user.id && l.status !== 'Paid'
  );

  if (countBadge) {
    countBadge.textContent = `${purchases.length} Active`;
  }

  if (purchases.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📦</div>
        <p class="empty-state-text">No active purchases yet. Browse the marketplace to find materials!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = purchases.map(listing => `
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
              🏭 ${listing.generatorName}
            </span>
          </div>
        </div>
        <span class="badge ${STATUS_BADGES[listing.status]}">${listing.status}</span>
      </div>
      
      <div class="progress-stepper">
        <div class="step-item ${['Buyer Found', 'Pickup Scheduled', 'Completed', 'Paid'].includes(listing.status) ? 'active' : ''}">
          <div class="step-circle">1</div>
          <div class="step-label">Accepted</div>
        </div>
        <div class="step-item ${['Pickup Scheduled', 'Completed', 'Paid'].includes(listing.status) ? 'active' : ''}">
          <div class="step-circle">2</div>
          <div class="step-label">Scheduled</div>
        </div>
        <div class="step-item ${['Completed', 'Paid'].includes(listing.status) ? 'active' : ''}">
          <div class="step-circle">3</div>
          <div class="step-label">In Transit</div>
        </div>
        <div class="step-item ${['Paid'].includes(listing.status) ? 'active' : ''}">
          <div class="step-circle">4</div>
          <div class="step-label">Completed</div>
        </div>
      </div>

      <div class="listing-footer" style="margin-top: 1.5rem;">
        <div class="price-tag">₹${listing.price.toLocaleString()}</div>
        <div style="display: flex; gap: 0.5rem;">
          ${listing.status === 'Buyer Found' ? `
            <button class="btn btn-primary btn-sm" onclick="schedulePickupForListing(${listing.id})">
              📅 Schedule Pickup
            </button>
          ` : ''}
          ${listing.status === 'Pickup Scheduled' ? `
            <button class="btn btn-success btn-sm" onclick="markListingComplete(${listing.id})">
              ✅ Mark Complete
            </button>
          ` : ''}
           ${listing.status === 'Completed' ? `
            <button class="btn btn-outline btn-sm" disabled>
              Processing Payment...
            </button>
          ` : ''}
        </div>
      </div>
    </div>
  `).join('');
}

function schedulePickupForListing(listingId) {
  const pickupDate = prompt('Enter pickup date (YYYY-MM-DD):');
  const pickupTime = prompt('Enter pickup time (HH:MM):');

  if (pickupDate && pickupTime) {
    schedulePickup(listingId, pickupDate, pickupTime);
    alert('✅ Pickup scheduled successfully!');
    renderActivePurchases();
  }
}

function markListingComplete(listingId) {
  if (confirm('Mark this transaction as complete?')) {
    markAsCompleted(listingId);
    alert('✅ Transaction marked as complete!');
    renderActivePurchases();
  }
}

// ============================================
// NOTIFICATIONS
// ============================================

function renderBuyerNotifications() {
  const container = document.getElementById('buyerNotifications');
  if (!container) return;

  const user = getCurrentUser();
  const notifications = getUserNotifications(user.id).slice(0, 5); // Show latest 5

  if (notifications.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🔔</div>
        <p class="empty-state-text">No notifications yet</p>
      </div>
    `;
    return;
  }

  container.innerHTML = notifications.map(notif => `
    <div class="notification fade-in">
      <div class="notification-icon">${notif.icon}</div>
      <div class="notification-content">
        <div class="notification-title">${notif.title}</div>
        <p style="font-size: 0.875rem; color: var(--color-text-secondary); margin: 0;">
          ${notif.message}
        </p>
        <div class="notification-time">${new Date(notif.timestamp).toLocaleString('en-IN')}</div>
      </div>
    </div>
  `).join('');
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function logout() {
  localStorage.removeItem('circularloop_current_user');
  window.location.href = 'index.html';
}

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', initializeBuyerDashboard);

// Close modal when clicking outside
document.addEventListener('click', (e) => {
  const modal = document.getElementById('listingDetailModal');
  if (e.target === modal) {
    closeModal();
  }
});
