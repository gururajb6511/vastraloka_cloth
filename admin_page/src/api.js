const BACKEND_URL = 'https://vastraloka-backend.onrender.com';

async function parseJsonResponse(res) {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `Cannot reach store backend server (HTTP ${res.status}). Make sure the backend server and Cloudflare tunnel are running.`
    );
  }
  return await res.json();
}

export function getBackendOrigin() {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return BACKEND_URL;
  }
  return '';
}

export function resolveImageUrl(url) {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  const cfMatch = url.match(/^https?:\/\/[^/]+\.trycloudflare\.com(\/uploads\/.*)$/);
  const normalizedPath = cfMatch ? cfMatch[1] : (url.startsWith('uploads/') ? `/${url}` : url);
  if (normalizedPath.startsWith('/uploads/')) {
    const origin = getBackendOrigin();
    return origin ? `${origin}${normalizedPath}` : normalizedPath;
  }
  return url;
}

const API_BASE = (() => {
  const origin = getBackendOrigin();
  return origin ? `${origin}/api` : '/api';
})();

// --- Token Management ---
export function getAdminToken() {
  return localStorage.getItem('vasthralok_admin_token') || sessionStorage.getItem('vasthralok_admin_token') || '';
}

export function setAdminToken(token) {
  if (token) {
    localStorage.setItem('vasthralok_admin_token', token);
    sessionStorage.setItem('vasthralok_admin_token', token);
  } else {
    localStorage.removeItem('vasthralok_admin_token');
    sessionStorage.removeItem('vasthralok_admin_token');
  }
}

function adminHeaders(customHeaders = {}) {
  const token = getAdminToken();
  return {
    ...customHeaders,
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
}

// --- Public Product APIs ---
export async function fetchProducts(params = {}) {
  const query = new URLSearchParams();
  if (params.category && params.category !== 'All') query.append('category', params.category);
  if (params.q) query.append('q', params.q);
  if (params.sort_by) query.append('sort_by', params.sort_by);
  if (params.in_stock_only) query.append('in_stock_only', 'true');

  try {
    const res = await fetch(`${API_BASE}/products?${query.toString()}`);
    if (!res.ok) throw new Error('Failed to load products');
    return await res.json();
  } catch (err) {
    console.error('fetchProducts error:', err);
    throw err;
  }
}

// --- Customer Auth APIs ---
export async function getOTPStatus() {
  try {
    const res = await fetch(`${API_BASE}/auth/otp-status`);
    if (!res.ok) return { sms_otp_enabled: false };
    return await res.json();
  } catch (e) {
    return { sms_otp_enabled: false };
  }
}

export async function registerCustomer(mobileNumber, password, name, bookingCode = '') {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mobile_number: mobileNumber,
      password,
      name,
      booking_code: bookingCode || undefined
    })
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(data.detail || 'Could not create account');
  return data;
}

export async function loginCustomer(mobileNumber, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile_number: mobileNumber, password })
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(data.detail || 'Login failed');
  return data;
}

export async function trackBookingByCode(mobileNumber, bookingCode) {
  const res = await fetch(`${API_BASE}/bookings/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile_number: mobileNumber, booking_code: bookingCode })
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(data.detail || 'Booking not found');
  return data;
}

export async function sendOTP(mobileNumber) {
  const res = await fetch(`${API_BASE}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile_number: mobileNumber })
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(data.detail || 'Failed to send OTP');
  return data;
}

export async function verifyOTP(mobileNumber, otp, name = '') {
  const res = await fetch(`${API_BASE}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile_number: mobileNumber, otp, name })
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(data.detail || 'Invalid OTP');
  return data;
}

// --- Admin Auth ---
export async function adminLogin(username, password) {
  const res = await fetch(`${API_BASE}/auth/admin-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) throw new Error(data.detail || 'Invalid admin credentials');
  if (data.token) {
    setAdminToken(data.token);
  }
  return data;
}

// --- Customer Booking APIs ---
export async function submitBooking(bookingData) {
  const res = await fetch(`${API_BASE}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bookingData)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to submit booking');
  return data;
}

export async function confirmOnlinePayment(bookingId, paymentData) {
  const res = await fetch(`${API_BASE}/bookings/${bookingId}/pay-online`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(paymentData)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to verify online payment');
  return data;
}

export async function fetchUserBookings(phone, token) {
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  } else {
    try {
      const stored = JSON.parse(localStorage.getItem('vasthralok_user') || '{}');
      if (stored.token) {
        headers['Authorization'] = `Bearer ${stored.token}`;
      } else {
        const adminTok = getAdminToken();
        if (adminTok) headers['Authorization'] = `Bearer ${adminTok}`;
      }
    } catch (e) {}
  }

  const res = await fetch(`${API_BASE}/bookings?phone=${encodeURIComponent(phone)}`, { headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to load bookings');
  return data;
}

// --- Protected Admin Endpoints ---
export async function fetchAdminBookings(status = 'ALL') {
  const res = await fetch(`${API_BASE}/admin/bookings?status=${encodeURIComponent(status)}`, {
    headers: adminHeaders()
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) {
    const err = new Error(data.detail || 'Failed to load admin bookings');
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function updateBookingStatus(bookingId, newStatus) {
  const res = await fetch(`${API_BASE}/bookings/${bookingId}/status`, {
    method: 'PATCH',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ status: newStatus })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to update status');
  return data;
}

export async function fetchAdminMetrics() {
  const res = await fetch(`${API_BASE}/admin/metrics`, {
    headers: adminHeaders()
  });
  const data = await parseJsonResponse(res);
  if (!res.ok) {
    const err = new Error(data.detail || 'Failed to load metrics');
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function createProduct(productData) {
  const res = await fetch(`${API_BASE}/products`, {
    method: 'POST',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(productData)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to create product');
  return data;
}

export async function updateProduct(productId, productData) {
  const res = await fetch(`${API_BASE}/products/${productId}`, {
    method: 'PUT',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(productData)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to update product');
  return data;
}

export async function adjustProductStock(productId, sizeId, delta, newQuantity = null) {
  const res = await fetch(`${API_BASE}/products/${productId}/sizes/${sizeId}/stock`, {
    method: 'PATCH',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ delta, new_quantity: newQuantity })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to adjust stock');
  return data;
}

export async function deleteProduct(productId) {
  const res = await fetch(`${API_BASE}/products/${productId}`, {
    method: 'DELETE',
    headers: adminHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to delete product');
  return data;
}

export async function fetchPublicStoreInfo() {
  try {
    const res = await fetch(`${API_BASE}/store-info`);
    if (!res.ok) throw new Error('Failed to load store info');
    return await res.json();
  } catch (err) {
    return {
      owner_phone: "919876543210",
      business_name: "VASTRALOKA",
      contact_email: "contact@vastraloka.in",
      store_address: "Main Bazaar Road, Near City Bus Stand",
      store_landmark: "Koppal District, Karnataka 583231",
      store_timings: "Mon - Sun: 9:00 AM - 9:30 PM",
      maps_url: "https://maps.google.com/?q=Koppal+Karnataka",
      delivery_areas: "Koppal, Gangavathi, Kushtagi, Yelburga & surrounding taluks"
    };
  }
}

export async function fetchSettings() {
  const res = await fetch(`${API_BASE}/settings`, {
    headers: adminHeaders()
  });
  if (!res.ok) throw new Error('Failed to load settings');
  return await res.json();
}

export async function updateSettings(settings) {
  const res = await fetch(`${API_BASE}/settings`, {
    method: 'POST',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(settings)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to update settings');
  return data;
}

export async function changeAdminCredentials(payload) {
  const res = await fetch(`${API_BASE}/admin/change-credentials`, {
    method: 'POST',
    headers: adminHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to update admin credentials');
  return data;
}

// Admin-only upload for product catalog
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    headers: adminHeaders(),
    body: formData
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Image upload failed');
  return data;
}

// Customer upload for review photos (strictly validated images only)
export async function uploadReviewPhoto(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/reviews/upload-photo`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Photo upload failed');
  return data;
}

// --- Reviews APIs ---
export async function fetchReviews() {
  try {
    const res = await fetch(`${API_BASE}/reviews`);
    if (!res.ok) throw new Error('Failed to load reviews');
    return await res.json();
  } catch (err) {
    return [];
  }
}

export async function submitReview(reviewData) {
  const res = await fetch(`${API_BASE}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reviewData)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to submit review');
  return data;
}

export async function fetchAdminReviews() {
  try {
    const res = await fetch(`${API_BASE}/admin/reviews`, {
      headers: adminHeaders()
    });
    if (!res.ok) throw new Error('Failed to load admin reviews');
    return await res.json();
  } catch (err) {
    console.error('fetchAdminReviews error:', err);
    return [];
  }
}

export async function toggleReviewVisibility(reviewId) {
  const res = await fetch(`${API_BASE}/admin/reviews/${reviewId}/toggle-hide`, {
    method: 'PATCH',
    headers: adminHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to toggle review visibility');
  return data;
}

export async function deleteReview(reviewId) {
  const res = await fetch(`${API_BASE}/admin/reviews/${reviewId}`, {
    method: 'DELETE',
    headers: adminHeaders()
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || 'Failed to delete review');
  return data;
}
