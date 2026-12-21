const express = require('express'); // Import the express.js framework.
const pool = require('./db') // connect to the database using the pool object from db.js.
const app = express(); // Create an instance of the express application.
const cors = require('cors'); // Allows communication between the frontend and backend.
const bcrypt = require('bcrypt'); // Import the bcrypt library for password hashing.
const jwt = require('jsonwebtoken'); // Import the jsonwebtoken library for authentication token generation.
const port = process.env.PORT || 3003;

// Middleware
app.use(cors());
app.use(express.json()); // Allows the reception of JSON(Semi-Structured) data from our frontend.

function authenticateToken(req, res, next) {

    const authHeader = req.headers['authorization'];
    if (!authHeader) {
        return res.status(401).json({
            error: 'Access denied. Please log in.'
        });
    }
    const token = authHeader.split(' ')[1];
    jwt.verify(token, process.env.JWT_SECRET, (error, user) => {
        if (error) {
            return res.status(403).json({
                error: 'Invalid or expired token'
            });
        }
        req.user = user;
        next();
    });
}

// Authorization middleware for administrators
function authorizeAdmin(req, res, next) {
    // Check if the logged-in user is an administrator
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            error: 'Access denied. Admin privileges required.'
        });
    }
    // Allow administrators to continue
    next();
}
// The HTTP POST route is used to submit data to the server to create anew resource.
app.post('/api/register', async (req, res) => {
    try {
        const { full_name, email, password } = req.body;
        if (!full_name || !email || !password) {
            return res.status(400).json({
                error: 'All fields are required'
            });
        }
        if (password.length < 8) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters'
            });
        }
        const existingUser = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email.trim().toLowerCase()]
        );
        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                error: 'Email is already registered'
            });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (full_name, email, password)
            VALUES ($1, $2, $3)
            RETURNING user_id, full_name, email, role`,
            [
                full_name.trim(),
                email.trim().toLowerCase(),
                hashedPassword
            ]
        );
        res.status(201).json({
            message: 'Commuter registered successfully!',
            user: result.rows[0]
        });
    } catch (error) {
        console.error('Registration error:', error.message);
        res.status(500).json({
            error: 'Registration failed'
        });
    }
});

app.post('/api/login', async (req, res) => {

    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                error: 'Email and password are required'
            });
        }
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email.trim().toLowerCase()]
        );
        if (result.rows.length === 0) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }
        const user = result.rows[0];
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );
        if (!passwordMatch) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }
        // Create an authentication token
        // An Authentication token is like a digital identity card that proves a user has successfully logged into an application.
        const token = jwt.sign(
            {
                user_id: user.user_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        res.status(200).json({
            message: 'Login successful!',
            token: token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error.message);
        res.status(500).json({
            error: 'Login failed'
        });
    }
});

app.put('/api/profile', authenticateToken, async (req, res) => {
    try {
        const { full_name, home_area, work_area } = req.body;
        if (!full_name || !home_area || !work_area) {
            return res.status(400).json({
                error: 'All profile fields are required'
            });
        }
        const result = await pool.query(
            `UPDATE users
             SET full_name = $1,
                 home_area = $2,
                 work_area = $3
             WHERE user_id = $4
             RETURNING user_id, full_name, email, home_area, work_area, role`,
            [
                full_name.trim(),
                home_area.trim(),
                work_area.trim(),
                req.user.user_id
            ]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'User not found'
            });
        }

        res.status(200).json({
            message: 'Profile updated successfully!',
            user: result.rows[0]
        });
    } catch (error) {
        console.error('Profile update error:', error.message);
        res.status(500).json({
            error: 'Failed to update profile'
        });
    }
});

// Route Management Endpoints
app.get('/api/routes', async (req, res) => {

    try {
        const { origin, destination, mode, minFare, maxFare } = req.query;
        let query = `
            SELECT route_id, origin, destination,
                transport_mode, typical_fare,
                travel_time, peak_hour_note
            FROM routes
            WHERE status = $1
        `;
        const values = ['Approved'];
        if (origin) {
            values.push(`%${origin}%`);
            query += ` AND origin ILIKE $${values.length}`;
        }
        if (destination) {
            values.push(`%${destination}%`);
            query += ` AND destination ILIKE $${values.length}`;
        }
        if (mode) {
            values.push(mode);
            query += ` AND transport_mode ILIKE $${values.length}`;
        }
        if (minFare !== undefined) {
            const minimum = Number(minFare);
            if (!Number.isFinite(minimum) || minimum < 0) {
                return res.status(400).json({
                    error: 'Invalid minimum fare'
                });
            }
            values.push(minimum);
            query += ` AND typical_fare >= $${values.length}`;
        }
        if (maxFare !== undefined) {
            const maximum = Number(maxFare);
            if (!Number.isFinite(maximum) || maximum < 0) {
                return res.status(400).json({
                    error: 'Invalid maximum fare'
                });
            }
            values.push(maximum);
            query += ` AND typical_fare <= $${values.length}`;
        }
        query += ' ORDER BY route_id ASC';
        const result = await pool.query(query, values);
        res.status(200).json({
            message: 'Routes retrieved successfully!',
            routes: result.rows
        });
    } catch (error) {
        console.error('Error retrieving routes:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve routes'
        });
    }
});

app.post('/api/routes', authenticateToken, async (req, res) => {
    try {
        const {
            origin,
            destination,
            transport_mode,
            typical_fare,
            travel_time,
            peak_hour_note
        } = req.body;
        if (!origin || !destination || !transport_mode ||
            typical_fare === undefined || travel_time === undefined) {
            return res.status(400).json({
                error: 'Please provide all required route details'
            });
        }
        const fare = Number(typical_fare);
        const time = Number(travel_time);
        if (!Number.isFinite(fare) || fare < 0 ||
            !Number.isInteger(time) || time <= 0) {
            return res.status(400).json({
                error: 'Invalid fare or travel time'
            });
        }
        const result = await pool.query(
            `INSERT INTO routes
            (origin, destination, transport_mode, typical_fare,
            travel_time, peak_hour_note, status, submitted_by)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *`,
            [
                origin.trim(),
                destination.trim(),
                transport_mode.trim(),
                fare,
                time,
                peak_hour_note || null,
                'Pending',
                req.user.user_id
            ]
        );
        res.status(201).json({
            message: 'Route submitted successfully! Awaiting admin approval.',
            route: result.rows[0]
        });
    } catch (error) {
        console.error('Route submission error:', error.message);
        res.status(500).json({
            error: 'Failed to submit route'
        });
    }
});

app.get('/api/admin/routes', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM routes
            WHERE status = $1
            ORDER BY created_at DESC`,
            ['Pending']
        );
        res.status(200).json({
            message: 'Pending routes retrieved successfully!',
            routes: result.rows
        });
    } catch (error) {
        console.error('Error retrieving pending routes:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve pending routes'
        });
    }
});

app.put('/api/admin/routes/:id/approve', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `UPDATE routes
            SET status = $1
            WHERE route_id = $2 AND status = $3
            RETURNING *`,
            ['Approved', id, 'Pending']
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Pending route not found'
            });
        }
        res.status(200).json({
            message: 'Route approved successfully!',
            route: result.rows[0]
        });
    } catch (error) {
        console.error('Route approval error:', error.message);
        res.status(500).json({
            error: 'Failed to approve route'
        });
    }
});

app.put('/api/admin/routes/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            origin,
            destination,
            transport_mode,
            typical_fare,
            travel_time,
            peak_hour_note
        } = req.body;
        if (!origin || !destination || !transport_mode ||
            typical_fare === undefined || travel_time === undefined) {
            return res.status(400).json({
                error: 'All required route fields must be provided'
            });
        }
        const fare = Number(typical_fare);
        const time = Number(travel_time);
        if (!Number.isFinite(fare) || fare < 0 ||
            !Number.isInteger(time) || time <= 0) {
            return res.status(400).json({
                error: 'Invalid fare or travel time'
            });
        }
        const result = await pool.query(
            `UPDATE routes
            SET origin = $1,
                destination = $2,
                transport_mode = $3,
                typical_fare = $4,
                travel_time = $5,
                peak_hour_note = $6
            WHERE route_id = $7
            RETURNING *`,
            [
                origin.trim(),
                destination.trim(),
                transport_mode.trim(),
                fare,
                time,
                peak_hour_note || null,
                id
            ]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Route not found'
            });
        }
        res.status(200).json({
            message: 'Route updated successfully!',
            route: result.rows[0]
        });
    } catch (error) {
        console.error('Route update error:', error.message);
        res.status(500).json({
            error: 'Failed to update route'
        });
    }
});

app.delete('/api/admin/routes/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `DELETE FROM routes
            WHERE route_id = $1
            RETURNING *`,
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Route not found'
            });
        }
        res.status(200).json({
            message: 'Route deleted successfully!',
            route: result.rows[0]
        });
    } catch (error) {
        console.error('Route deletion error:', error.message);
        res.status(500).json({
            error: 'Failed to delete route'
        });
    }
});

// Route Favorites Endpoints
app.post('/api/favorites', authenticateToken, async (req, res) => {
    try {
        const { route_id } = req.body;
        if (!route_id) {
            return res.status(400).json({
                error: 'Route ID is required'
            });
        }
        const result = await pool.query(
            `INSERT INTO favorites (user_id, route_id)
            VALUES ($1, $2)
            RETURNING *`,
            [req.user.user_id, route_id]
        );
        res.status(201).json({
            message: 'Route saved to favorites!',
            favorite: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Route already saved'
            });
        }
        res.status(500).json({
            error: 'Failed to save favorite'
        });
    }
});

app.get('/api/favorites', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT favorites.favorite_id,
                    routes.route_id,
                    routes.origin,
                    routes.destination,
                    routes.transport_mode,
                    routes.typical_fare
            FROM favorites
            JOIN routes ON favorites.route_id = routes.route_id
            WHERE favorites.user_id = $1`,
            [req.user.user_id]
        );
        res.status(200).json({
            message: 'Favorites retrieved successfully!',
            favorites: result.rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Failed to retrieve favorites'
        });
    }
});

app.delete('/api/favorites/:routeId', authenticateToken, async (req, res) => {
    try {
        const { routeId } = req.params;
        const result = await pool.query(
            `DELETE FROM favorites
            WHERE route_id = $1 AND user_id = $2
            RETURNING *`,
            [routeId, req.user.user_id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Favorite not found'
            });
        }
        res.status(200).json({
            message: 'Favorite removed successfully!'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Failed to remove favorite'
        });
    }
});

// Delay Reports Endpoints
app.post('/api/delay-reports', authenticateToken, async (req, res) => {
    try {
        const { route_id, condition, description } = req.body;
        if (!route_id || !condition) {
            return res.status(400).json({
                error: 'Route ID and condition are required'
            });
        }
        const result = await pool.query(
            `INSERT INTO delay_reports
            (user_id, route_id, condition, description)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [req.user.user_id, route_id, condition, description]
        );
        res.status(201).json({
            message: 'Delay report submitted successfully!',
            report: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Failed to submit delay report'
        });
    }
});

app.get('/api/delay-reports', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT delay_reports.report_id,
                    routes.origin,
                    routes.destination,
                    delay_reports.condition,
                    delay_reports.description,
                    delay_reports.status,
                    delay_reports.reported_at
            FROM delay_reports
            JOIN routes
            ON delay_reports.route_id = routes.route_id
            ORDER BY delay_reports.reported_at DESC`
        );
        res.status(200).json({
            message: 'Delay reports retrieved successfully!',
            reports: result.rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Failed to retrieve delay reports'
        });
    }
});

app.put('/api/admin/delay-reports/:id/flag', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `UPDATE delay_reports
            SET status = 'Flagged'
            WHERE report_id = $1
            RETURNING *`,
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Delay report not found'
            });
        }
        res.status(200).json({
            message: 'Delay report flagged successfully!',
            report: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Failed to flag delay report'
        });
    }
});

// Safety Guides Endpoints
app.post('/api/admin/safety-guides', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const { title, category, content } = req.body;
        if (!title || !category || !content) {
            return res.status(400).json({
                error: 'All safety guide fields are required'
            });
        }
        const result = await pool.query(
            `INSERT INTO safety_guides
            (title, category, content, created_by)
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [
                title.trim(),
                category.trim(),
                content.trim(),
                req.user.user_id
            ]
        );
        res.status(201).json({
            message: 'Safety guide created successfully!',
            guide: result.rows[0]
        });
    } catch (error) {
        console.error('Safety guide creation error:', error.message);

        res.status(500).json({
            error: 'Failed to create safety guide'
        });
    }
});

app.put('/api/admin/safety-guides/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { title, category, content } = req.body;
        if (!title || !category || !content) {
            return res.status(400).json({
                error: 'All safety guide fields are required'
            });
        }
        const result = await pool.query(
            `UPDATE safety_guides
             SET title = $1,
                 category = $2,
                 content = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE guide_id = $4
             RETURNING *`,
            [
                title.trim(),
                category.trim(),
                content.trim(),
                id
            ]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Safety guide not found'
            });
        }
        res.status(200).json({
            message: 'Safety guide updated successfully!',
            guide: result.rows[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            error: 'Failed to update safety guide'
        });
    }
});

app.delete('/api/admin/safety-guides/:id', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `DELETE FROM safety_guides
             WHERE guide_id = $1
             RETURNING *`,
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Safety guide not found'
            });
        }
        res.status(200).json({
            message: 'Safety guide deleted successfully!',
            guide: result.rows[0]
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            error: 'Failed to delete safety guide'
        });
    }
});

app.get('/api/safety-guides', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM safety_guides
            ORDER BY created_at DESC`
        );
        res.status(200).json({
            message: 'Safety guides retrieved successfully!',
            guides: result.rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Failed to retrieve safety guides'
        });
    }
});

// Safety Guide Favorites Endpoints
app.post('/api/safety-guides/favorites', authenticateToken, async (req, res) => {
    try {
        const { guide_id } = req.body;
        if (!guide_id) {
            return res.status(400).json({
                error: 'Safety guide ID is required'
            });
        }
        const result = await pool.query(
            `INSERT INTO safety_guide_favorites (user_id, guide_id)
             VALUES ($1, $2)
             RETURNING *`,
            [req.user.user_id, guide_id]
        );
        res.status(201).json({
            message: 'Safety guide saved successfully!',
            favorite: result.rows[0]
        });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                error: 'Safety guide already saved'
            });
        }
        if (error.code === '23503') {
            return res.status(404).json({
                error: 'Safety guide not found'
            });
        }
        console.error(error.message);
        res.status(500).json({
            error: 'Failed to save safety guide'
        });
    }
});

app.get('/api/safety-guides/favorites', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT safety_guide_favorites.favorite_id,
                    safety_guide_favorites.saved_at,
                    safety_guides.*
             FROM safety_guide_favorites
             JOIN safety_guides
             ON safety_guide_favorites.guide_id = safety_guides.guide_id
             WHERE safety_guide_favorites.user_id = $1
             ORDER BY safety_guide_favorites.saved_at DESC`,
            [req.user.user_id]
        );
        res.status(200).json({
            message: 'Saved safety guides retrieved successfully!',
            favorites: result.rows
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            error: 'Failed to retrieve saved safety guides'
        });
    }
});

app.delete('/api/safety-guides/favorites/:guideId', authenticateToken, async (req, res) => {
    try {
        const { guideId } = req.params;
        const result = await pool.query(
            `DELETE FROM safety_guide_favorites
             WHERE guide_id = $1 AND user_id = $2
             RETURNING *`,
            [guideId, req.user.user_id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Saved safety guide not found'
            });
        }
        res.status(200).json({
            message: 'Safety guide removed from favourites successfully!'
        });
    } catch (error) {
        console.error(error.message);
        res.status(500).json({
            error: 'Failed to remove saved safety guide'
        });
    }
});

// Admin Analytics Endpoint
app.get('/api/admin/analytics', authenticateToken, authorizeAdmin, async (req, res) => {
    try {
        const routes = await pool.query(
            `SELECT COUNT(*) AS total_routes
            FROM routes
            WHERE status = 'Approved'`
        );
        const reports = await pool.query(
            `SELECT COUNT(*) AS total_delay_reports
            FROM delay_reports`
        );
        const commuters = await pool.query(
            `SELECT COUNT(*) AS total_commuters
            FROM users
            WHERE role = 'user'`
        );
        res.status(200).json({
            message: 'Analytics retrieved successfully!',
            analytics: {
                total_routes: Number(routes.rows[0].total_routes),
                total_delay_reports: Number(reports.rows[0].total_delay_reports),
                total_commuters: Number(commuters.rows[0].total_commuters)
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: 'Failed to retrieve analytics'
        });
    }
});

// Start the server and listen on the specified port
app.listen(port, () => {
    console.log(`RouteWise server is running on port ${port}`);
});