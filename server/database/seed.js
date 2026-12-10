const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true,
};

const DB_NAME = process.env.DB_NAME || 'lost_and_found_db';

async function seed() {
  const connection = await mysql.createConnection(DB_CONFIG);

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${DB_NAME}\``);

    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await connection.query(schemaSql);

    // Clear existing data in dependency-safe order for deterministic IDs
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    await connection.query('TRUNCATE TABLE claims');
    await connection.query('TRUNCATE TABLE items');
    await connection.query('TRUNCATE TABLE users');
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');

    const defaultPasswordHash = await bcrypt.hash('Password123!', 10);

    // 6 sample users: 1 admin + 5 normal users for team testing
    const users = [
      ['Campus Admin', 'admin@diu.edu.bd', defaultPasswordHash, 'admin'],
      ['Mahmudul Hridoy', 'mahmudul@diu.edu.bd', defaultPasswordHash, 'user'],
      ['Ayesha Rahman', 'ayesha@diu.edu.bd', defaultPasswordHash, 'user'],
      ['Tanvir Ahmed', 'tanvir@diu.edu.bd', defaultPasswordHash, 'user'],
      ['Nusrat Jahan', 'nusrat@diu.edu.bd', defaultPasswordHash, 'user'],
      ['Rafiqul Islam', 'rafiq@diu.edu.bd', defaultPasswordHash, 'user'],
    ];

    await connection.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ?',
      [users]
    );

    // 6 sample campus items (Lost & Found)
    const items = [
      [
        'found',
        'Black Leather Wallet',
        'Found a slim black leather wallet near the Knowledge Tower elevator.',
        'Bags & Wallets',
        'Knowledge Tower, Ground Floor',
        '2026-12-08',
        'Contains a student metro pass ending in 4821 and two library receipts.',
        'open',
        2,
      ],
      [
        'lost',
        'Software Engineering Textbook (Sommerville)',
        'Hardcover 10th edition with blue sticky notes on chapters 4 and 7.',
        'Books & Notes',
        'AB-04, Room 302',
        '2026-12-07',
        null,
        'open',
        3,
      ],
      [
        'found',
        'Silver Dell USB-C Hub & Flash Drive',
        'Left plugged into a workstation at the central engineering lab.',
        'Electronics',
        'Software Engineering Lab 2',
        '2026-12-09',
        'SanDisk 64GB drive has a small green sticker with initials S.K.',
        'open',
        4,
      ],
      [
        'lost',
        'DIU Student ID Card & Lanyard',
        'Dark green DIU lanyard with student ID card holder.',
        'ID & Cards',
        'Food Court Walkway',
        '2026-12-06',
        null,
        'open',
        5,
      ],
      [
        'found',
        'Navy Blue Backpack',
        'Unattended medium-sized navy backpack found on the library reading bench.',
        'Bags & Wallets',
        'Central Library, 2nd Floor',
        '2026-12-05',
        'Front pocket holds a silver Casio scientific calculator and two black pens.',
        'returned',
        2,
      ],
      [
        'lost',
        'Stainless Steel Insulated Bottle',
        'Matte olive bottle with a minor dent near the base.',
        'Accessories',
        'Bonamaya Auditorium',
        '2026-12-04',
        null,
        'resolved',
        6,
      ],
      [
        'found',
        'Casio fx-991EX Scientific Calculator',
        'Found on desk 12 in AB-1 after the afternoon exam.',
        'Electronics',
        'AB-01, Room 302',
        '2026-12-09',
        'Initials T.H. lightly scratched on the sliding cover.',
        'open',
        2,
      ],
      [
        'lost',
        'Silver Hostel Keychain with Blue Lanyard',
        'Set of three brass keys attached to a DIU lanyard.',
        'Keys',
        'Innovation Lab Corridor',
        '2026-12-09',
        null,
        'open',
        4,
      ],
      [
        'found',
        'Wireless Earbuds Charging Case',
        'White charging case found on a study table in the common lounge.',
        'Electronics',
        'AB-04 Student Lounge',
        '2026-12-10',
        'Tiny scratch on the hinge and serial number ends in 48K.',
        'open',
        3,
      ],
      [
        'lost',
        'Black Windbreaker Jacket (Size L)',
        'Left on the bleachers after evening sports practice.',
        'Clothing',
        'DSC Sports Complex',
        '2026-12-10',
        null,
        'open',
        5,
      ],
    ];

    await connection.query(
      `INSERT INTO items
        (type, title, description, category, location, item_date, hidden_detail, status, posted_by)
       VALUES ?`,
      [items]
    );

    // Sample claims matching the seeded Found items
    const claims = [
      [
        1,
        3,
        'It is my wallet; inside there is a student metro pass ending with 4821 and two DIU library receipts from last Tuesday.',
        'pending',
      ],
      [
        3,
        5,
        'The USB-C hub belongs to me. My 64GB SanDisk flash drive attached to it has a small green sticker labeled S.K.',
        'pending',
      ],
      [
        5,
        4,
        'That is my navy backpack. Inside the front zipper pocket I kept a silver Casio scientific calculator and two black pens.',
        'approved',
      ],
      [
        5,
        6,
        'I think this might be my navy bag that I left near the library study tables earlier this week around noon.',
        'rejected',
      ],
    ];

    await connection.query(
      'INSERT INTO claims (item_id, claimant_id, proof_text, status) VALUES ?',
      [claims]
    );

    console.log(`Database "${DB_NAME}" initialized and seeded successfully.`);
    console.log('Seeded: 6 users (1 admin, 5 users), 10 items (8 open), 4 claims.');
    console.log('Default password for all seeded accounts: Password123!');
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
