import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { db, initDb, logAudit, createNotification, UPLOADS_DIR } from './db.js';
import { authenticate, requireRoles, signToken } from './auth.js';
import { isGeminiConfigured, recommendVenuesWithAI, assistReviewWithAI } from './ai.js';

initDb();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Serve uploaded proposal PDFs
app.use('/uploads', express.static(UPLOADS_DIR));

// Multer config for Proposal PDF (max 10 MB)
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.pdf' || (file.mimetype !== 'application/pdf' && file.mimetype !== 'application/octet-stream')) {
      return cb(new Error('Only valid .pdf proposal files (up to 10 MB) are accepted.'));
    }
    cb(null, true);
  },
});

function cleanupFile(filePath?: string) {
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore
    }
  }
}

function isPdfMagicValid(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(5);
    fs.readSync(fd, buf, 0, 5, 0);
    fs.closeSync(fd);
    return buf.toString('utf8') === '%PDF-';
  } catch {
    return false;
  }
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

function daysBetweenToday(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.floor((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function workingDaysBetweenToday(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  if (target <= today) return daysBetweenToday(dateStr);
  let count = 0;
  const cursor = new Date(today);
  while (cursor < target) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count++;
  }
  return count;
}

function generateBookingRef(): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  return `SH-${year}-${rand}`;
}

function getVenuesWithEquipment() {
  const venues = db.prepare('SELECT * FROM venues ORDER BY block ASC, venue_id ASC').all() as any[];
  const equipment = db.prepare('SELECT * FROM equipment ORDER BY equipment_id ASC').all() as any[];
  const byVenue = new Map<number, any[]>();
  for (const eq of equipment) {
    if (!byVenue.has(eq.venue_id)) byVenue.set(eq.venue_id, []);
    byVenue.get(eq.venue_id)!.push(eq);
  }
  return venues.map((v) => ({ ...v, equipment: byVenue.get(v.venue_id) || [] }));
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'FCSIT SpaceHub API',
    geminiConfigured: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

// ==================== 1.0 AUTHENTICATION & USER ACCESS ====================
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    return res.status(400).json({ error: 'UM email and password are required.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE lower(um_email) = lower(?)').get(email.trim()) as any;
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid UM email or password.' });
  }
  if (user.account_status !== 'active') {
    return res.status(403).json({ error: 'Your account is suspended. Please contact the System Administrator.' });
  }
  const token = signToken(user.user_id, user.role);
  const { password_hash: _, ...safeUser } = user;
  logAudit(user.user_id, 'USER_LOGIN', 'user', user.user_id, `${user.um_email} logged in (${user.role})`);
  res.json({ token, user: safeUser });
});

app.post('/api/auth/register', (req, res) => {
  const { full_name, um_email, matric_staff_id, password, contact_number, department, organization } = req.body as any;
  if (!full_name || !um_email || !matric_staff_id || !password) {
    return res.status(400).json({ error: 'Full name, UM email, Matric ID, and password are required.' });
  }
  if (!um_email.toLowerCase().endsWith('@siswa.um.edu.my') && !um_email.toLowerCase().endsWith('@um.edu.my')) {
    return res.status(400).json({ error: 'Please register using an official Universiti Malaya email (@siswa.um.edu.my or @um.edu.my).' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  try {
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare(`
      INSERT INTO users (full_name, um_email, matric_staff_id, password_hash, contact_number, department, organization, role, account_permission, account_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'student', 'book_venues,reserve_cubes', 'active')
    `).run(
      full_name.trim(),
      um_email.trim().toLowerCase(),
      matric_staff_id.trim(),
      hash,
      contact_number || '',
      department || 'Computer Science',
      organization || ''
    );
    const user = db.prepare(`
      SELECT user_id, full_name, um_email, matric_staff_id, contact_number, department, organization, role, account_permission, account_status, created_at
      FROM users WHERE user_id = ?
    `).get(result.lastInsertRowid) as any;
    const token = signToken(user.user_id, user.role);
    logAudit(user.user_id, 'USER_REGISTERED', 'user', user.user_id, `New student account registered: ${user.um_email}`);
    res.status(201).json({ token, user });
  } catch (err: any) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'An account with this UM email or Matric ID already exists.' });
    }
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

app.get('/api/users', authenticate, requireRoles('sys_admin'), (_req, res) => {
  const users = db.prepare(`
    SELECT user_id, full_name, um_email, matric_staff_id, contact_number, department, organization, role, account_permission, account_status, created_at
    FROM users ORDER BY user_id ASC
  `).all();
  res.json({ users });
});

app.post('/api/users', authenticate, requireRoles('sys_admin'), (req, res) => {
  const { full_name, um_email, matric_staff_id, password, contact_number, department, organization, role } = req.body as any;
  if (!full_name || !um_email || !matric_staff_id || !role) {
    return res.status(400).json({ error: 'Full name, UM email, Matric/Staff ID, and role are required.' });
  }
  const perm = role === 'sys_admin' ? 'full_admin' : role === 'venue_pic' ? 'review_bookings,manage_blackouts' : 'book_venues,reserve_cubes';
  try {
    const hash = bcrypt.hashSync(password || 'password123', 10);
    const result = db.prepare(`
      INSERT INTO users (full_name, um_email, matric_staff_id, password_hash, contact_number, department, organization, role, account_permission, account_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `).run(full_name.trim(), um_email.trim().toLowerCase(), matric_staff_id.trim(), hash, contact_number || '', department || 'FCSIT', organization || '', role, perm);
    logAudit(req.user!.user_id, 'USER_CREATED', 'user', Number(result.lastInsertRowid), `Created ${role} account for ${um_email}`);
    res.status(201).json({ user_id: Number(result.lastInsertRowid) });
  } catch (err: any) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'UM email or Matric/Staff ID already exists.' });
    }
    res.status(400).json({ error: err.message || 'Could not create user.' });
  }
});

app.patch('/api/users/:id', authenticate, requireRoles('sys_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { role, account_status, department, organization, contact_number } = req.body as any;
  const existing = db.prepare('SELECT * FROM users WHERE user_id = ?').get(id) as any;
  if (!existing) return res.status(404).json({ error: 'User not found.' });

  const newRole = role || existing.role;
  const newStatus = account_status || existing.account_status;
  const perm = newRole === 'sys_admin' ? 'full_admin' : newRole === 'venue_pic' ? 'review_bookings,manage_blackouts' : 'book_venues,reserve_cubes';

  db.prepare(`
    UPDATE users SET role = ?, account_permission = ?, account_status = ?, department = ?, organization = ?, contact_number = ?
    WHERE user_id = ?
  `).run(newRole, perm, newStatus, department ?? existing.department, organization ?? existing.organization, contact_number ?? existing.contact_number, id);

  logAudit(req.user!.user_id, 'USER_UPDATED', 'user', id, `Updated ${existing.um_email}: role=${newRole}, status=${newStatus}`);
  res.json({ ok: true });
});

// ==================== 2.0 ROOM DIRECTORY & LIVE AVAILABILITY ====================
app.get('/api/venues', (req, res) => {
  let venues = getVenuesWithEquipment();
  const { block, venue_type, min_capacity, search, status } = req.query as Record<string, string | undefined>;
  if (block && block !== 'All') venues = venues.filter((v) => v.block === block);
  if (venue_type && venue_type !== 'All') venues = venues.filter((v) => v.venue_type === venue_type);
  if (status && status !== 'All') venues = venues.filter((v) => v.status === status);
  if (min_capacity) venues = venues.filter((v) => v.seating_capacity >= Number(min_capacity));
  if (search) {
    const q = search.toLowerCase();
    venues = venues.filter(
      (v) =>
        v.venue_name.toLowerCase().includes(q) ||
        v.venue_type.toLowerCase().includes(q) ||
        v.block.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q) ||
        v.equipment.some((e: any) => e.item_name.toLowerCase().includes(q))
    );
  }
  res.json({ venues });
});

app.get('/api/calendar', (req, res) => {
  const { start_date, end_date, venue_id } = req.query as Record<string, string | undefined>;
  let sql = `
    SELECT b.booking_id, b.booking_ref, b.venue_id, b.booking_type, b.booking_date,
           b.start_time, b.end_time, b.booking_status,
           v.venue_name, v.block, v.venue_type,
           e.event_title, e.organization_name, e.expected_attendees
    FROM bookings b
    JOIN venues v ON b.venue_id = v.venue_id
    LEFT JOIN events e ON b.event_id = e.event_id
    WHERE b.booking_status IN ('Pending', 'Approved')
  `;
  const params: any[] = [];
  if (start_date) {
    sql += ' AND b.booking_date >= ?';
    params.push(start_date);
  }
  if (end_date) {
    sql += ' AND b.booking_date <= ?';
    params.push(end_date);
  }
  if (venue_id && venue_id !== 'all') {
    sql += ' AND b.venue_id = ?';
    params.push(Number(venue_id));
  }
  sql += ' ORDER BY b.booking_date ASC, b.start_time ASC';
  const bookings = db.prepare(sql).all(...params);

  let bSql = `
    SELECT bd.*, v.venue_name, v.block
    FROM blackout_dates bd
    LEFT JOIN venues v ON bd.venue_id = v.venue_id
    WHERE 1=1
  `;
  const bParams: any[] = [];
  if (venue_id && venue_id !== 'all') {
    bSql += ' AND (bd.venue_id = ? OR bd.venue_id IS NULL)';
    bParams.push(Number(venue_id));
  }
  bSql += ' ORDER BY bd.start_datetime ASC';
  const blackouts = db.prepare(bSql).all(...bParams);

  res.json({ bookings, blackouts });
});

// ==================== 3.0 SUBMIT BOOKING & CLASH VALIDATION ====================
app.post(
  '/api/bookings',
  authenticate,
  (req, res, next) => {
    upload.single('proposal')(req, res, (err: any) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Proposal PDF exceeds the 10 MB maximum file size limit.' });
        }
        return res.status(400).json({ error: err.message || 'Invalid file upload.' });
      }
      next();
    });
  },
  (req, res) => {
    const file = req.file;
    const {
      venue_id,
      booking_type,
      booking_date,
      start_time,
      end_time,
      event_title,
      organization_name,
      purpose,
      expected_attendees,
      equipment_requested,
    } = req.body as Record<string, string>;

    const fail = (status: number, error: string) => {
      cleanupFile(file?.path);
      return res.status(status).json({ error });
    };

    if (!venue_id || !booking_date || !start_time || !end_time) {
      return fail(400, 'Venue, booking date, start time, and end time are required.');
    }

    const venue = db.prepare('SELECT * FROM venues WHERE venue_id = ?').get(Number(venue_id)) as any;
    if (!venue) return fail(404, 'Selected FCSIT venue does not exist.');
    if (venue.status !== 'available') {
      return fail(400, `${venue.venue_name} is currently marked as "${venue.status}" and cannot be booked.`);
    }

    const type: 'event' | 'discussion_cube' =
      booking_type === 'discussion_cube' || venue.venue_type === 'Discussion Cube' ? 'discussion_cube' : 'event';

    // Operating hours validation (08:00 - 22:00)
    const startMin = timeToMinutes(start_time);
    const endMin = timeToMinutes(end_time);
    const [opStart, opEnd] = String(venue.operating_hour || '08:00-22:00').split('-');
    if (isNaN(startMin) || isNaN(endMin) || startMin >= endMin) {
      return fail(400, 'End time must be later than start time.');
    }
    if (startMin < timeToMinutes(opStart) || endMin > timeToMinutes(opEnd)) {
      return fail(400, `Bookings must be within FCSIT operating hours (${opStart} to ${opEnd}).`);
    }

    // Lead-time validation (working days for event venues)
    const daysAhead = daysBetweenToday(booking_date);
    if (daysAhead < 0) {
      return fail(400, 'Cannot book a date in the past.');
    }
    const workingDaysAhead = workingDaysBetweenToday(booking_date);
    if (type === 'event' && workingDaysAhead < venue.lead_time_rule) {
      return fail(
        400,
        `${venue.venue_name} requires at least ${venue.lead_time_rule} working days advance notice for event bookings.`
      );
    }
    if (type === 'discussion_cube' && endMin - startMin > 240) {
      return fail(400, 'Discussion Cube reservations are limited to a maximum of 4 hours per session.');
    }

    // Capacity validation
    const attendees = Number(expected_attendees || (type === 'discussion_cube' ? 4 : 0));
    if (attendees <= 0) {
      return fail(400, 'Expected number of attendees must be at least 1.');
    }
    if (attendees > venue.seating_capacity) {
      return fail(
        400,
        `Capacity exceeded: ${attendees} attendees exceeds ${venue.venue_name}'s maximum capacity of ${venue.seating_capacity} seats.`
      );
    }

    // Event-specific validation (title + PDF proposal)
    if (type === 'event') {
      if (!event_title || !event_title.trim()) {
        return fail(400, 'Event title is required for event venue bookings.');
      }
      if (!file) {
        return fail(400, 'A Proposal PDF file (max 10 MB) is required for event venue bookings.');
      }
      if (!isPdfMagicValid(file.path)) {
        return fail(400, 'Uploaded file is not a valid PDF document (invalid %PDF header).');
      }
    }

    // Atomic transaction for Blackout + Clash detection
    const reqStartDt = `${booking_date}T${start_time}`;
    const reqEndDt = `${booking_date}T${end_time}`;

    try {
      db.exec('BEGIN IMMEDIATE');

      const blackout = db.prepare(`
        SELECT * FROM blackout_dates
        WHERE (venue_id = ? OR venue_id IS NULL)
          AND start_datetime < ? AND end_datetime > ?
        LIMIT 1
      `).get(venue.venue_id, reqEndDt, reqStartDt) as any;

      if (blackout) {
        db.exec('ROLLBACK');
        return fail(
          409,
          `Blackout conflict: ${venue.venue_name} is blocked during this period (${blackout.reason}: ${blackout.start_datetime.replace('T', ' ')} to ${blackout.end_datetime.replace('T', ' ')}).`
        );
      }

      const clash = db.prepare(`
        SELECT booking_ref, start_time, end_time, booking_status FROM bookings
        WHERE venue_id = ? AND booking_date = ?
          AND booking_status IN ('Pending', 'Approved')
          AND start_time < ? AND end_time > ?
        LIMIT 1
      `).get(venue.venue_id, booking_date, end_time, start_time) as any;

      if (clash) {
        db.exec('ROLLBACK');
        return fail(
          409,
          `Scheduling clash detected: ${venue.venue_name} already has a ${clash.booking_status.toLowerCase()} booking (${clash.booking_ref}) from ${clash.start_time} to ${clash.end_time} on ${booking_date}.`
        );
      }

      let eventId: number | null = null;
      if (type === 'event') {
        const evRes = db.prepare(`
          INSERT INTO events (organizer_id, event_title, organization_name, purpose, expected_attendees, equipment_requested)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          req.user!.user_id,
          event_title.trim(),
          (organization_name || req.user!.organization || 'FCSIT Student Society').trim(),
          (purpose || '').trim(),
          attendees,
          (equipment_requested || '').trim()
        );
        eventId = Number(evRes.lastInsertRowid);

        if (file) {
          db.prepare(`
            INSERT INTO proposals (event_id, proposal_filename, proposal_filepath, proposal_filesize)
            VALUES (?, ?, ?, ?)
          `).run(eventId, file.originalname, `/uploads/${file.filename}`, file.size);
        }
      } else {
        // Store lightweight event record for study cube purpose/group size
        const evRes = db.prepare(`
          INSERT INTO events (organizer_id, event_title, organization_name, purpose, expected_attendees, equipment_requested)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(
          req.user!.user_id,
          (event_title || 'Group Study Session').trim(),
          (organization_name || req.user!.department || 'FCSIT Student').trim(),
          (purpose || 'Academic group discussion').trim(),
          attendees,
          ''
        );
        eventId = Number(evRes.lastInsertRowid);
      }

      const ref = generateBookingRef();
      const initialStatus = type === 'discussion_cube' ? 'Approved' : 'Pending';
      const initialRemarks =
        type === 'discussion_cube' ? 'Instant Discussion Cube confirmation (no PIC approval required).' : '';
      const reviewedAt = type === 'discussion_cube' ? new Date().toISOString() : null;

      const bRes = db.prepare(`
        INSERT INTO bookings (booking_ref, applicant_id, venue_id, event_id, booking_type, booking_date, start_time, end_time, booking_status, review_remarks, reviewed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(ref, req.user!.user_id, venue.venue_id, eventId, type, booking_date, start_time, end_time, initialStatus, initialRemarks, reviewedAt);

      const bookingId = Number(bRes.lastInsertRowid);

      // Notifications
      if (type === 'discussion_cube') {
        createNotification(
          req.user!.user_id,
          bookingId,
          `Discussion Cube Confirmed: ${ref}`,
          `Your instant reservation for ${venue.venue_name} on ${booking_date} (${start_time}–${end_time}) is CONFIRMED.`
        );
      } else {
        createNotification(
          req.user!.user_id,
          bookingId,
          `Booking Submitted: ${ref}`,
          `Your event booking for ${venue.venue_name} on ${booking_date} (${start_time}–${end_time}) has been submitted and is Pending Faculty Venue PIC review.`
        );
        // Notify all Venue PICs
        const pics = db.prepare("SELECT user_id FROM users WHERE role = 'venue_pic' AND account_status = 'active'").all() as any[];
        for (const pic of pics) {
          createNotification(
            pic.user_id,
            bookingId,
            `New Pending Request: ${ref}`,
            `${req.user!.full_name} requested ${venue.venue_name} on ${booking_date} (${start_time}–${end_time}) for "${event_title}".`
          );
        }
      }

      logAudit(
        req.user!.user_id,
        'BOOKING_SUBMITTED',
        'booking',
        ref,
        `${type} booking for ${venue.venue_name} on ${booking_date} ${start_time}-${end_time} (${initialStatus})`
      );

      db.exec('COMMIT');
      res.status(201).json({
        booking_id: bookingId,
        booking_ref: ref,
        booking_status: initialStatus,
        message:
          initialStatus === 'Approved'
            ? `Discussion Cube ${venue.venue_name} reserved instantly (${ref}).`
            : `Event booking ${ref} submitted for Faculty Venue PIC review.`,
      });
    } catch (err: any) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      return fail(500, err.message || 'Failed to save booking.');
    }
  }
);

// ==================== 4.0 REVIEW & TRACK BOOKINGS ====================
app.get('/api/bookings', authenticate, (req, res) => {
  const { status, mine } = req.query as Record<string, string | undefined>;
  let sql = `
    SELECT b.*,
           v.venue_name, v.block, v.venue_type, v.seating_capacity, v.room_photo_url,
           u.full_name as applicant_name, u.um_email as applicant_email, u.matric_staff_id as applicant_matric, u.contact_number as applicant_phone,
           r.full_name as reviewer_name,
           e.event_title, e.organization_name, e.purpose, e.expected_attendees, e.equipment_requested,
           p.proposal_id, p.proposal_filename, p.proposal_filepath, p.proposal_filesize, p.uploaded_at
    FROM bookings b
    JOIN venues v ON b.venue_id = v.venue_id
    JOIN users u ON b.applicant_id = u.user_id
    LEFT JOIN users r ON b.reviewer_id = r.user_id
    LEFT JOIN events e ON b.event_id = e.event_id
    LEFT JOIN proposals p ON p.event_id = e.event_id
    WHERE 1=1
  `;
  const params: any[] = [];
  if (req.user!.role === 'student' || mine === 'true') {
    sql += ' AND b.applicant_id = ?';
    params.push(req.user!.user_id);
  }
  if (status && status !== 'All') {
    sql += ' AND b.booking_status = ?';
    params.push(status);
  }
  sql += ' ORDER BY b.created_at DESC, b.booking_id DESC';
  const bookings = db.prepare(sql).all(...params);
  res.json({ bookings });
});

app.patch('/api/bookings/:id/review', authenticate, requireRoles('venue_pic', 'sys_admin'), (req, res) => {
  const id = Number(req.params.id);
  const { decision, review_remarks } = req.body as { decision?: 'Approved' | 'Rejected'; review_remarks?: string };

  if (decision !== 'Approved' && decision !== 'Rejected') {
    return res.status(400).json({ error: 'Decision must be either Approved or Rejected.' });
  }
  if (decision === 'Rejected' && (!review_remarks || !review_remarks.trim())) {
    return res.status(400).json({ error: 'Written feedback remarks are required when rejecting a booking.' });
  }

  const booking = db.prepare(`
    SELECT b.*, v.venue_name, e.event_title
    FROM bookings b
    JOIN venues v ON b.venue_id = v.venue_id
    LEFT JOIN events e ON b.event_id = e.event_id
    WHERE b.booking_id = ?
  `).get(id) as any;

  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.booking_status !== 'Pending') {
    return res.status(400).json({ error: `Booking ${booking.booking_ref} has already been ${booking.booking_status}.` });
  }

  if (decision === 'Approved') {
    const clash = db.prepare(`
      SELECT booking_ref FROM bookings
      WHERE venue_id = ? AND booking_date = ? AND booking_id != ?
        AND booking_status = 'Approved'
        AND start_time < ? AND end_time > ?
      LIMIT 1
    `).get(booking.venue_id, booking.booking_date, id, booking.end_time, booking.start_time) as any;
    if (clash) {
      return res.status(409).json({ error: `Cannot approve: overlaps with already approved booking ${clash.booking_ref}.` });
    }
  }

  const remarks = (review_remarks || 'Approved by Faculty Venue PIC.').trim();
  db.prepare(`
    UPDATE bookings
    SET booking_status = ?, reviewer_id = ?, review_remarks = ?, reviewed_at = datetime('now')
    WHERE booking_id = ?
  `).run(decision, req.user!.user_id, remarks, id);

  createNotification(
    booking.applicant_id,
    id,
    `Booking ${decision}: ${booking.booking_ref}`,
    `Your booking for ${booking.venue_name} (${booking.event_title || 'Reservation'}) on ${booking.booking_date} (${booking.start_time}–${booking.end_time}) has been ${decision.toUpperCase()}. Reviewer remarks: ${remarks}`
  );

  logAudit(
    req.user!.user_id,
    decision === 'Approved' ? 'BOOKING_APPROVED' : 'BOOKING_REJECTED',
    'booking',
    booking.booking_ref,
    `${decision} ${booking.venue_name} (${booking.booking_date} ${booking.start_time}-${booking.end_time}). Remarks: ${remarks}`
  );

  res.json({ ok: true, booking_status: decision });
});

app.patch('/api/bookings/:id/cancel', authenticate, (req, res) => {
  const id = Number(req.params.id);
  const booking = db.prepare('SELECT * FROM bookings WHERE booking_id = ?').get(id) as any;
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  if (booking.applicant_id !== req.user!.user_id && req.user!.role === 'student') {
    return res.status(403).json({ error: 'You can only cancel your own bookings.' });
  }
  if (booking.booking_status === 'Cancelled' || booking.booking_status === 'Rejected') {
    return res.status(400).json({ error: 'Booking is already closed.' });
  }
  db.prepare("UPDATE bookings SET booking_status = 'Cancelled' WHERE booking_id = ?").run(id);
  logAudit(req.user!.user_id, 'BOOKING_CANCELLED', 'booking', booking.booking_ref, `Cancelled booking ${booking.booking_ref}`);
  res.json({ ok: true });
});

// ==================== 5.0 NOTIFICATIONS & EMAIL DISPATCH LOG ====================
app.get('/api/notifications', authenticate, (req, res) => {
  const notifications = db.prepare(`
    SELECT n.*, u.um_email as recipient_email, b.booking_ref
    FROM notifications n
    JOIN users u ON n.recipient_id = u.user_id
    LEFT JOIN bookings b ON n.booking_id = b.booking_id
    WHERE n.recipient_id = ?
    ORDER BY n.notification_id DESC
    LIMIT 50
  `).all(req.user!.user_id);
  res.json({ notifications });
});

app.patch('/api/notifications/:id/read', authenticate, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE notification_id = ? AND recipient_id = ?').run(
    Number(req.params.id),
    req.user!.user_id
  );
  res.json({ ok: true });
});

app.patch('/api/notifications/read-all', authenticate, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE recipient_id = ?').run(req.user!.user_id);
  res.json({ ok: true });
});

// ==================== 6.0 VENUES, EQUIPMENT, BLACKOUTS & AUDIT TRAIL ====================
app.post('/api/venues', authenticate, requireRoles('sys_admin'), (req, res) => {
  const { venue_name, block, venue_type, seating_capacity, room_photo_url, status, operating_hour, lead_time_rule, description } = req.body as any;
  if (!venue_name || !block || !venue_type || !seating_capacity) {
    return res.status(400).json({ error: 'Venue name, block, type, and seating capacity are required.' });
  }
  try {
    const result = db.prepare(`
      INSERT INTO venues (venue_name, block, venue_type, seating_capacity, room_photo_url, status, operating_hour, lead_time_rule, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      venue_name.trim(),
      block,
      venue_type,
      Number(seating_capacity),
      room_photo_url || 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=900&q=80',
      status || 'available',
      operating_hour || '08:00-22:00',
      Number(lead_time_rule ?? (venue_type === 'Discussion Cube' ? 0 : 3)),
      description || ''
    );
    logAudit(req.user!.user_id, 'VENUE_CREATED', 'venue', Number(result.lastInsertRowid), `Added venue ${venue_name} (${block})`);
    res.status(201).json({ venue_id: Number(result.lastInsertRowid) });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Could not add venue.' });
  }
});

app.patch('/api/venues/:id', authenticate, requireRoles('sys_admin'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM venues WHERE venue_id = ?').get(id) as any;
  if (!existing) return res.status(404).json({ error: 'Venue not found.' });
  const b = req.body as any;
  db.prepare(`
    UPDATE venues SET venue_name = ?, block = ?, venue_type = ?, seating_capacity = ?, room_photo_url = ?, status = ?, operating_hour = ?, lead_time_rule = ?, description = ?
    WHERE venue_id = ?
  `).run(
    b.venue_name ?? existing.venue_name,
    b.block ?? existing.block,
    b.venue_type ?? existing.venue_type,
    Number(b.seating_capacity ?? existing.seating_capacity),
    b.room_photo_url ?? existing.room_photo_url,
    b.status ?? existing.status,
    b.operating_hour ?? existing.operating_hour,
    Number(b.lead_time_rule ?? existing.lead_time_rule),
    b.description ?? existing.description,
    id
  );
  logAudit(req.user!.user_id, 'VENUE_UPDATED', 'venue', id, `Updated venue ${b.venue_name ?? existing.venue_name}`);
  res.json({ ok: true });
});

app.post('/api/venues/:id/equipment', authenticate, requireRoles('sys_admin'), (req, res) => {
  const venueId = Number(req.params.id);
  const { item_name, quantity, condition_status } = req.body as any;
  if (!item_name) return res.status(400).json({ error: 'Equipment item name is required.' });
  const result = db.prepare('INSERT INTO equipment (venue_id, item_name, quantity, condition_status) VALUES (?, ?, ?, ?)').run(
    venueId,
    item_name.trim(),
    Number(quantity || 1),
    condition_status || 'Good'
  );
  logAudit(req.user!.user_id, 'EQUIPMENT_ADDED', 'equipment', Number(result.lastInsertRowid), `Added ${item_name} x${quantity || 1} to venue #${venueId}`);
  res.status(201).json({ equipment_id: Number(result.lastInsertRowid) });
});

app.patch('/api/equipment/:id', authenticate, requireRoles('sys_admin'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM equipment WHERE equipment_id = ?').get(id) as any;
  if (!existing) return res.status(404).json({ error: 'Equipment item not found.' });
  const { item_name, quantity, condition_status } = req.body as any;
  db.prepare('UPDATE equipment SET item_name = ?, quantity = ?, condition_status = ? WHERE equipment_id = ?').run(
    item_name ?? existing.item_name,
    Number(quantity ?? existing.quantity),
    condition_status ?? existing.condition_status,
    id
  );
  logAudit(req.user!.user_id, 'EQUIPMENT_UPDATED', 'equipment', id, `Updated ${item_name ?? existing.item_name} (${condition_status ?? existing.condition_status})`);
  res.json({ ok: true });
});

app.delete('/api/equipment/:id', authenticate, requireRoles('sys_admin'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM equipment WHERE equipment_id = ?').run(id);
  logAudit(req.user!.user_id, 'EQUIPMENT_DELETED', 'equipment', id, `Removed equipment #${id}`);
  res.json({ ok: true });
});

app.get('/api/blackouts', authenticate, (_req, res) => {
  const blackouts = db.prepare(`
    SELECT bd.*, v.venue_name, v.block, u.full_name as created_by_name
    FROM blackout_dates bd
    LEFT JOIN venues v ON bd.venue_id = v.venue_id
    JOIN users u ON bd.created_by = u.user_id
    ORDER BY bd.start_datetime DESC
  `).all();
  res.json({ blackouts });
});

app.post('/api/blackouts', authenticate, requireRoles('venue_pic', 'sys_admin'), (req, res) => {
  const { venue_id, reason, start_datetime, end_datetime } = req.body as any;
  if (!reason || !start_datetime || !end_datetime) {
    return res.status(400).json({ error: 'Reason, start date/time, and end date/time are required.' });
  }
  if (start_datetime >= end_datetime) {
    return res.status(400).json({ error: 'End date/time must be after start date/time.' });
  }
  const vId = venue_id ? Number(venue_id) : null;

  // Check overlapping existing bookings for warning
  const overlapping = db.prepare(`
    SELECT b.booking_ref, b.booking_date, b.start_time, b.end_time, v.venue_name
    FROM bookings b
    JOIN venues v ON b.venue_id = v.venue_id
    WHERE b.booking_status IN ('Pending', 'Approved')
      AND (? IS NULL OR b.venue_id = ?)
      AND (b.booking_date || 'T' || b.start_time) < ?
      AND (b.booking_date || 'T' || b.end_time) > ?
  `).all(vId, vId, end_datetime, start_datetime);

  const result = db.prepare(`
    INSERT INTO blackout_dates (venue_id, created_by, reason, start_datetime, end_datetime)
    VALUES (?, ?, ?, ?, ?)
  `).run(vId, req.user!.user_id, reason.trim(), start_datetime, end_datetime);

  logAudit(
    req.user!.user_id,
    'BLACKOUT_DECLARED',
    'blackout',
    Number(result.lastInsertRowid),
    `${reason} (${start_datetime} to ${end_datetime}) for ${vId ? `venue #${vId}` : 'All FCSIT Venues'}`
  );

  res.status(201).json({
    blackout_id: Number(result.lastInsertRowid),
    overlapping_bookings: overlapping,
  });
});

app.delete('/api/blackouts/:id', authenticate, requireRoles('venue_pic', 'sys_admin'), (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM blackout_dates WHERE blackout_id = ?').run(id);
  logAudit(req.user!.user_id, 'BLACKOUT_REMOVED', 'blackout', id, `Removed blackout period #${id}`);
  res.json({ ok: true });
});

app.get('/api/audit-logs', authenticate, requireRoles('venue_pic', 'sys_admin'), (_req, res) => {
  const logs = db.prepare(`
    SELECT a.*, u.full_name as actor_name, u.role as actor_role
    FROM audit_logs a
    LEFT JOIN users u ON a.actor_id = u.user_id
    ORDER BY a.audit_id DESC
    LIMIT 150
  `).all();
  res.json({ logs });
});

// ==================== GOOGLE AI STUDIO (GEMINI) ENDPOINTS ====================
app.get('/api/ai/status', (_req, res) => {
  res.json({ configured: isGeminiConfigured() });
});

app.post('/api/ai/recommend', authenticate, async (req, res) => {
  const { query } = req.body as { query?: string };
  if (!query || !query.trim()) {
    return res.status(400).json({ error: 'Please describe your event or study needs.' });
  }
  const venues = getVenuesWithEquipment();
  const result = await recommendVenuesWithAI(query.trim(), venues);
  res.json(result);
});

app.post('/api/ai/review-assist', authenticate, requireRoles('venue_pic', 'sys_admin'), async (req, res) => {
  const { booking_id } = req.body as { booking_id?: number };
  if (!booking_id) return res.status(400).json({ error: 'booking_id is required.' });
  const booking = db.prepare(`
    SELECT b.*, v.venue_name, v.block, v.seating_capacity,
           e.event_title, e.organization_name, e.purpose, e.expected_attendees, e.equipment_requested,
           p.proposal_filename
    FROM bookings b
    JOIN venues v ON b.venue_id = v.venue_id
    LEFT JOIN events e ON b.event_id = e.event_id
    LEFT JOIN proposals p ON p.event_id = e.event_id
    WHERE b.booking_id = ?
  `).get(Number(booking_id)) as any;
  if (!booking) return res.status(404).json({ error: 'Booking not found.' });
  const result = await assistReviewWithAI(booking);
  res.json(result);
});

// ==================== SERVE BUILT FRONTEND IN PRODUCTION ====================
const clientDist = path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`FCSIT SpaceHub server running on http://localhost:${PORT} (Gemini: ${isGeminiConfigured() ? 'enabled' : 'fallback mode'})`);
});
