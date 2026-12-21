const bcrypt = require('bcrypt');
const pool = require('./db');

require('dotenv').config();

async function createAdmin() {

    try {
        const full_name = process.env.ADMIN_FULL_NAME;
        const email = process.env.ADMIN_EMAIL;
        const password = process.env.ADMIN_PASSWORD;
        if (!full_name || !email || !password) {
            throw new Error('Administrator details are missing from .env');
        }
        if (password.length < 12) {
            throw new Error('Admin password must be at least 12 characters');
        }
        const existingAdmin = await pool.query(
            'SELECT user_id, role FROM users WHERE email = $1',
            [email.trim().toLowerCase()]
        );
        if (existingAdmin.rows.length > 0) {
            console.log('An account with this email already exists.');
            console.log('No changes were made to its role.');
            return;
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (full_name, email, password, role)
             VALUES ($1, $2, $3, $4)
             RETURNING user_id, full_name, email, role`,
            [
                full_name.trim(),
                email.trim().toLowerCase(),
                hashedPassword,
                'admin'
            ]
        );
        console.log('Administrator account created successfully!');
        console.log(result.rows[0]);
    } catch (error) {
        console.error('Error creating administrator:', error.message);
    } finally {
        await pool.end();
    }
}
createAdmin();
