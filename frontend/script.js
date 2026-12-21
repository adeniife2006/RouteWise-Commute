const API_URL = 'https://routewise-commute-kgn2.onrender.com';

// Retrieve the login token when the page loads.
let token = localStorage.getItem('routewiseToken');

// Update navigation buttons depending on login status.
function updateAuthUI() {
    document.getElementById('loginNav').style.display =
        token ? 'none' : 'inline-block';
    document.getElementById('registerNav').style.display =
        token ? 'none' : 'inline-block';
    document.getElementById('logoutBtn').style.display =
        token ? 'inline-block' : 'none';
}

// Reusable function for communicating with the backend.
async function apiRequest(endpoint, method = 'GET', body = null) {
    const headers = {
        'Content-Type': 'application/json'
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    const options = {
        method,
        headers
    };
    if (body) {
        options.body = JSON.stringify(body);
    }
    const response = await fetch(`${API_URL}${endpoint}`, options);
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || data.message || 'Something went wrong');
    }
    return data;
}

// Display messages.
function showMessage(elementId, message, success = true) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.style.color = success ? 'green' : 'red';
}

// Prevent HTML injection when displaying database content.
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);
}

// Get an array from common API response formats.
function getItems(data, key) {
    if (Array.isArray(data)) return data;
    return data[key] || data.rows || [];
}

// Registration form submission handler.
document.getElementById('registerForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
        const body = {
            full_name: document.getElementById('regName').value.trim(),
            email: document.getElementById('regEmail').value.trim(),
            password: document.getElementById('regPassword').value,
            home_area: document.getElementById('homeArea').value.trim(),
            work_area: document.getElementById('workArea').value.trim()
        };
        const result = await apiRequest('/api/register', 'POST', body);
        showMessage('authMessage', result.message || 'Registration successful!');
        event.target.reset();
    } catch (error) {
        showMessage('authMessage', error.message, false);
    }
});

// Login form submission handler.
document.getElementById('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
        const body = {
            email: document.getElementById('loginEmail').value.trim(),
            password: document.getElementById('loginPassword').value
        };
        const result = await apiRequest('/api/login', 'POST', body);
        token = result.token;
        localStorage.setItem('routewiseToken', token);
        updateAuthUI();
        if (result.user) {
            localStorage.setItem('routewiseUser', JSON.stringify(result.user));
        }
        showMessage('authMessage', 'Login successful! Welcome to RouteWise.');
        event.target.reset();
        await loadFavorites();
    } catch (error) {
        showMessage('authMessage', error.message, false);
    }
});

// Navigate to the login, registration and Logout form when the corresponding nav link is clicked.
document.getElementById('loginNav').addEventListener('click', () => {
    document.getElementById('loginForm').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('registerNav').addEventListener('click', () => {
    document.getElementById('registerForm').scrollIntoView({ behavior: 'smooth' });
});
document.getElementById('logoutBtn').addEventListener('click', () => {
    token = null;
    localStorage.removeItem('routewiseToken');
    localStorage.removeItem('routewiseUser');
    document.getElementById('favoritesContainer').innerHTML = '';
    updateAuthUI();
    showMessage('authMessage', 'You have successfully logged out!');
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Search for approved routes based on user input.
document.getElementById('searchForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
        const params = new URLSearchParams();
        const origin = document.getElementById('origin').value.trim();
        const destination = document.getElementById('destination').value.trim();
        const mode = document.getElementById('transportMode').value;
        if (origin) params.append('origin', origin);
        if (destination) params.append('destination', destination);
        if (mode) params.append('mode', mode);
        const result = await apiRequest(`/api/routes?${params.toString()}`);
        const routes = getItems(result, 'routes');
        const container = document.getElementById('routesContainer');
        if (routes.length === 0) {
            container.innerHTML = '<p>No approved routes found.</p>';
            return;
        }
        container.innerHTML = routes.map(route => `
            <div class="route-card">
                <h3>${escapeHTML(route.origin)} to ${escapeHTML(route.destination)}</h3>
                <p>Route ID: ${escapeHTML(route.route_id)}</p>
                <p>Transport: ${escapeHTML(route.transport_mode)}</p>
                <p>Typical Fare: GHS ${escapeHTML(route.typical_fare)}</p>
                <p>Travel Time: ${escapeHTML(route.travel_time)} minutes</p>
                <p>${escapeHTML(route.peak_hour_note || 'No peak-hour information available.')}</p>
                <button onclick="saveFavorite(${Number(route.route_id)})">Save Favourite</button>
            </div>
        `).join('');
    } catch (error) {
        document.getElementById('routesContainer').textContent = error.message;
    }
});

// Submit a new route for approval.
document.getElementById('routeForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
        const body = {
            origin: document.getElementById('routeOrigin').value.trim(),
            destination: document.getElementById('routeDestination').value.trim(),
            transport_mode: document.getElementById('routeMode').value.trim(),
            typical_fare: Number(document.getElementById('routeFare').value),
            travel_time: Number(document.getElementById('travelTime').value),
            peak_hour_note: document.getElementById('peakNote').value.trim()
        };
        const result = await apiRequest('/api/routes', 'POST', body);
        alert(result.message || 'Route submitted successfully! It is awaiting approval.');
        event.target.reset();
    } catch (error) {
        alert(error.message);
    }
});

// Save a route as a favorite.
async function saveFavorite(routeId) {
    try {
        const result = await apiRequest('/api/favorites', 'POST', {
            route_id: routeId
        });
        alert(result.message || 'Route saved to favourites!');
        await loadFavorites();
    } catch (error) {
        alert(error.message);
    }
}

// Load the user's favorite routes from the backend and display them.
async function loadFavorites() {
    if (!token) return;
    try {
        const result = await apiRequest('/api/favorites');
        const favorites = getItems(result, 'favorites');
        const container = document.getElementById('favoritesContainer');
        if (favorites.length === 0) {
            container.innerHTML = '<p>You have no saved routes yet.</p>';
            return;
        }
        container.innerHTML = favorites.map(favorite => {
            const route = favorite.route_id ? favorite : favorite;
            return `
                <div class="route-card">
                    <h3>${escapeHTML(route.origin)} to ${escapeHTML(route.destination)}</h3>
                    <p>Transport: ${escapeHTML(route.transport_mode)}</p>
                    <p>Fare: GHS ${escapeHTML(route.typical_fare)}</p>
                    <button onclick="removeFavorite(${Number(route.route_id)})">
                        Remove Favourite
                    </button>
                </div>
            `;
        }).join('');
    } catch (error) {
        document.getElementById('favoritesContainer').textContent = error.message;
    }
}

// Remove a favorite route.
async function removeFavorite(routeId) {
    try {
        const result = await apiRequest(`/api/favorites/${routeId}`, 'DELETE');
        alert(result.message || 'Favourite removed.');
        await loadFavorites();
    } catch (error) {
        alert(error.message);
    }
}

// Submit a delay report for a route.
document.getElementById('delayForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
        const body = {
            route_id: Number(document.getElementById('delayRouteId').value),
            condition: document.getElementById('delayCondition').value,
            description: document.getElementById('delayDescription').value.trim()
        };
        const result = await apiRequest('/api/delay-reports', 'POST', body);
        alert(result.message || 'Delay report submitted successfully!');
        event.target.reset();
    } catch (error) {
        alert(error.message);
    }
});

// Load safety guides from the backend and display them.
async function loadSafetyGuides() {
    try {
        const result = await apiRequest('/api/safety-guides');
        const guides = getItems(result, 'guides');
        const container = document.getElementById('safetyContainer');
        if (guides.length === 0) {
            container.innerHTML = '<p>No safety guides available.</p>';
            return;
        }
        container.innerHTML = guides.map(guide => `
            <div class="safety-card">
                <h3>${escapeHTML(guide.title)}</h3>
                <p><strong>Category:</strong> ${escapeHTML(guide.category)}</p>
                <p>${escapeHTML(guide.content)}</p>
                <button onclick="saveSafetyFavorite(${Number(guide.guide_id)})">
                    Save Guide
                </button>
            </div>
        `).join('');
    } catch (error) {
        document.getElementById('safetyContainer').textContent = error.message;
    }
}

// Save a safety guide as a favorite.
async function saveSafetyFavorite(guideId) {
    try {
        const result = await apiRequest('/api/safety-guides/favorites', 'POST', {
            guide_id: guideId
        });
        alert(result.message || 'Safety guide saved!');
    } catch (error) {
        alert(error.message);
    }
}

// Load admin dashboard data when the admin button is clicked.
document.getElementById('loadAdmin').addEventListener('click', async () => {
    const container = document.getElementById('adminContainer');
    try {
        const [analytics, pending] = await Promise.all([
            apiRequest('/api/admin/analytics'),
            apiRequest('/api/admin/routes')
        ]);
        const routes = getItems(pending, 'routes');
        container.innerHTML = `
            <div class="result-card">
                <h3>RouteWise Analytics</h3>
                <pre>${escapeHTML(JSON.stringify(analytics, null, 2))}</pre>
            </div>
            <div class="result-card">
                <h3>Pending Routes (${routes.length})</h3>
                ${routes.map(route => `
                    <div class="route-card">
                        <p>${escapeHTML(route.origin)} to ${escapeHTML(route.destination)}</p>
                        <p>${escapeHTML(route.transport_mode)}</p>
                        <button onclick="approveRoute(${Number(route.route_id)})">
                            Approve Route
                        </button>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (error) {
        container.textContent = error.message;
    }
});

// The Admin approve a route
async function approveRoute(routeId) {
    try {
        const result = await apiRequest(
            `/api/admin/routes/${routeId}/approve`,
            'PUT'
        );
        alert(result.message || 'Route approved successfully!');
        document.getElementById('loadAdmin').click();
    } catch (error) {
        alert(error.message);
    }
}

// Initial load of safety guides and favorites if logged in.
loadSafetyGuides();
updateAuthUI();
if (token) {
    loadFavorites();
}
