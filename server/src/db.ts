import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'spacehub.db'));
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

function createSamplePdf(filepath: string, title: string, lines: string[]) {
  if (fs.existsSync(filepath)) return fs.statSync(filepath).size;
  const escapedLines = [title, '', ...lines].map((l) =>
    l.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  );
  let textOps = 'BT\n/F1 16 Tf\n50 750 Td\n';
  escapedLines.forEach((line, idx) => {
    if (idx === 1) textOps += '/F1 11 Tf\n';
    textOps += `(${line}) Tj\n0 -20 Td\n`;
  });
  textOps += 'ET\n';

  const objects: string[] = [];
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  objects.push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n'
  );
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(textOps, 'utf8')} >>\nstream\n${textOps}endstream\nendobj\n`
  );
  objects.push(
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n'
  );

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  fs.writeFileSync(filepath, pdf, 'utf8');
  return fs.statSync(filepath).size;
}

function formatDateOffset(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      um_email TEXT NOT NULL UNIQUE,
      matric_staff_id TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      contact_number TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL DEFAULT 'Computer Science',
      organization TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('student', 'venue_pic', 'sys_admin')),
      account_permission TEXT NOT NULL DEFAULT 'standard',
      account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS venues (
      venue_id INTEGER PRIMARY KEY AUTOINCREMENT,
      venue_name TEXT NOT NULL UNIQUE,
      block TEXT NOT NULL CHECK (block IN ('Block A', 'Block B')),
      venue_type TEXT NOT NULL CHECK (venue_type IN ('Auditorium', 'Lecture Hall', 'Computer Lab', 'Discussion Cube')),
      seating_capacity INTEGER NOT NULL CHECK (seating_capacity > 0),
      room_photo_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'maintenance', 'inactive')),
      operating_hour TEXT NOT NULL DEFAULT '08:00-22:00',
      lead_time_rule INTEGER NOT NULL DEFAULT 3,
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS equipment (
      equipment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      venue_id INTEGER NOT NULL REFERENCES venues(venue_id) ON DELETE CASCADE,
      item_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 0),
      condition_status TEXT NOT NULL DEFAULT 'Good' CHECK (condition_status IN ('Good', 'Fair', 'Needs Repair'))
    );

    CREATE TABLE IF NOT EXISTS events (
      event_id INTEGER PRIMARY KEY AUTOINCREMENT,
      organizer_id INTEGER NOT NULL REFERENCES users(user_id),
      event_title TEXT NOT NULL,
      organization_name TEXT NOT NULL DEFAULT '',
      purpose TEXT NOT NULL DEFAULT '',
      expected_attendees INTEGER NOT NULL DEFAULT 1,
      equipment_requested TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS proposals (
      proposal_id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL REFERENCES events(event_id) ON DELETE CASCADE,
      proposal_filename TEXT NOT NULL,
      proposal_filepath TEXT NOT NULL,
      proposal_filesize INTEGER NOT NULL,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bookings (
      booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_ref TEXT NOT NULL UNIQUE,
      applicant_id INTEGER NOT NULL REFERENCES users(user_id),
      venue_id INTEGER NOT NULL REFERENCES venues(venue_id),
      event_id INTEGER REFERENCES events(event_id),
      reviewer_id INTEGER REFERENCES users(user_id),
      booking_type TEXT NOT NULL CHECK (booking_type IN ('event', 'discussion_cube')),
      booking_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      booking_status TEXT NOT NULL DEFAULT 'Pending' CHECK (booking_status IN ('Pending', 'Approved', 'Rejected', 'Cancelled')),
      review_remarks TEXT NOT NULL DEFAULT '',
      reviewed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS blackout_dates (
      blackout_id INTEGER PRIMARY KEY AUTOINCREMENT,
      venue_id INTEGER REFERENCES venues(venue_id) ON DELETE CASCADE,
      created_by INTEGER NOT NULL REFERENCES users(user_id),
      reason TEXT NOT NULL,
      start_datetime TEXT NOT NULL,
      end_datetime TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      recipient_id INTEGER NOT NULL REFERENCES users(user_id),
      booking_id INTEGER REFERENCES bookings(booking_id) ON DELETE CASCADE,
      subject TEXT NOT NULL DEFAULT 'FCSIT SpaceHub Update',
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      email_dispatch_timestamp TEXT NOT NULL DEFAULT (datetime('now')),
      delivery_status TEXT NOT NULL DEFAULT 'Dispatched' CHECK (delivery_status IN ('Dispatched', 'Queued', 'Failed'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      audit_id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id INTEGER REFERENCES users(user_id),
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (countRow.cnt > 0) {
    // Idempotent sync for existing databases: ensure Lab 4 exists and local FSKTM photos are wired
    const lab4 = db.prepare("SELECT venue_id FROM venues WHERE venue_name = 'Software Engineering Lab (Lab 4)'").get() as { venue_id: number } | undefined;
    if (!lab4) {
      const res = db.prepare(`
        INSERT INTO venues (venue_name, block, venue_type, seating_capacity, room_photo_url, status, operating_hour, lead_time_rule, description)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'Software Engineering Lab (Lab 4)',
        'Block B',
        'Computer Lab',
        40,
        'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
        'available',
        '08:00-22:00',
        3,
        'Dedicated Block B computer laboratory for software engineering workshops, agile sprints, and technical assessments.'
      );
      const lab4Id = Number(res.lastInsertRowid);
      const insEq = db.prepare('INSERT INTO equipment (venue_id, item_name, quantity, condition_status) VALUES (?, ?, ?, ?)');
      insEq.run(lab4Id, 'Desktop Workstation (i7 / 32GB)', 40, 'Good');
      insEq.run(lab4Id, 'Ceiling HD Projector', 1, 'Good');
    }

    const localPhotoMap: Array<[string, string]> = [
      ['Main Auditorium', '/images/fsktm-block-a.jpg'],
      ['Dewan Kuliah 1 (DK1)', '/images/fsktm-dk1.jpg'],
      ['Dewan Kuliah 2 (DK2)', '/images/fsktm-dk2.jpg'],
      ['Micro Lab 1 (MM1)', '/images/fsktm-mm1.jpg'],
      ['Discussion Cube A1', '/images/fsktm-cube.jpg'],
      ['Dewan Kuliah 3 (DK3)', '/images/fsktm-block-b.jpg'],
      ['Discussion Cube B1', '/images/fsktm-foyerb.jpg'],
    ];
    const updPhoto = db.prepare("UPDATE venues SET room_photo_url = ? WHERE venue_name = ? AND room_photo_url LIKE 'https://images.unsplash.com/%'");
    for (const [name, localUrl] of localPhotoMap) {
      updPhoto.run(localUrl, name);
    }
    return;
  }

  const pwHash = bcrypt.hashSync('password123', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (full_name, um_email, matric_staff_id, password_hash, contact_number, department, organization, role, account_permission, account_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run('Lee Ming Dao', 'student@siswa.um.edu.my', '25006825/1', pwHash, '012-3456789', 'Software Engineering', 'PEKOM UM', 'student', 'book_venues,reserve_cubes', 'active');
  insertUser.run('Choong Zhuo Lin', '25006675@siswa.um.edu.my', '25006675/1', pwHash, '013-9876543', 'Computer Systems & Network', 'Technothon UM', 'student', 'book_venues,reserve_cubes', 'active');
  insertUser.run('Puan Nurul Huda binti Azman', 'pic@um.edu.my', 'STF-FCSIT-014', pwHash, '03-79676300', 'FCSIT General Office', 'Venue Administration', 'venue_pic', 'review_bookings,manage_blackouts', 'active');
  insertUser.run('Encik Mohd Faizal bin Rashid', 'admin@um.edu.my', 'STF-FCSIT-001', pwHash, '03-79676301', 'FCSIT IT & Infrastructure', 'System Administration', 'sys_admin', 'full_admin', 'active');

  const insertVenue = db.prepare(`
    INSERT INTO venues (venue_name, block, venue_type, seating_capacity, room_photo_url, status, operating_hour, lead_time_rule, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const venuesData = [
    ['Main Auditorium', 'Block A', 'Auditorium', 300, '/images/fsktm-block-a.jpg', 'available', '08:00-22:00', 3, 'Flagship tiered auditorium in FSKTM Block A equipped with dual laser projection, stage lighting, and surround PA system for faculty assemblies and flagship hackathons.'],
    ['Dewan Kuliah 1 (DK1)', 'Block A', 'Lecture Hall', 150, '/images/fsktm-dk1.jpg', 'available', '08:00-22:00', 3, 'Primary Block A lecture hall with tiered seating, ceiling-mounted projector, lectern mic, and full air-conditioning.'],
    ['Dewan Kuliah 2 (DK2)', 'Block A', 'Lecture Hall', 150, '/images/fsktm-dk2.jpg', 'available', '08:00-22:00', 3, 'Spacious lecture hall suitable for tech talks, guest industry seminars, and society workshops.'],
    ['Micro Lab 1 (MM1)', 'Block A', 'Computer Lab', 45, '/images/fsktm-mm1.jpg', 'available', '08:00-22:00', 3, 'Undergraduate programming lab featuring 45 high-spec workstations, dual-display instructor console, and Gigabit LAN.'],
    ['Micro Lab 2 (MM2)', 'Block A', 'Computer Lab', 45, 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=900&q=80', 'available', '08:00-22:00', 3, 'Software engineering & systems lab with collaborative island benches and ceiling HDMI projector.'],
    ['Discussion Cube A1', 'Block A', 'Discussion Cube', 6, '/images/fsktm-cube.jpg', 'available', '08:00-22:00', 0, 'Glass-walled study pod on Block A Ground Floor for instant small-group project discussions and FYP standups.'],
    ['Discussion Cube A2', 'Block A', 'Discussion Cube', 6, 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80', 'available', '08:00-22:00', 0, 'Quiet study pod with writable glass whiteboard, power strip, and 43-inch HDMI display.'],
    ['Dewan Kuliah 3 (DK3)', 'Block B', 'Lecture Hall', 120, '/images/fsktm-block-b.jpg', 'available', '08:00-22:00', 3, 'Block B lecture theatre ideal for departmental briefings, workshops, and coding competitions.'],
    ['Dewan Kuliah 4 (DK4)', 'Block B', 'Lecture Hall', 100, 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80', 'available', '08:00-22:00', 3, 'Modern flat-floor seminar hall in Block B with modular tables for collaborative hackathons.'],
    ['AI & Data Science Lab (Lab 3)', 'Block B', 'Computer Lab', 40, 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80', 'available', '08:00-22:00', 3, 'GPU-accelerated computing lab tailored for machine learning workshops and data science bootcamps.'],
    ['Software Engineering Lab (Lab 4)', 'Block B', 'Computer Lab', 40, 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80', 'available', '08:00-22:00', 3, 'Dedicated Block B computer laboratory for software engineering workshops, agile sprints, and technical assessments.'],
    ['Postgraduate Research Lab', 'Block B', 'Computer Lab', 30, 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80', 'available', '08:00-22:00', 3, 'Quiet research laboratory for postgraduate colloquiums, thesis defenses, and technical demos.'],
    ['Discussion Cube B1', 'Block B', 'Discussion Cube', 8, '/images/fsktm-foyerb.jpg', 'available', '08:00-22:00', 0, 'Block B collaborative pod seating up to 8 students with mobile whiteboard and USB-C monitor.'],
    ['Discussion Cube B2', 'Block B', 'Discussion Cube', 8, 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=900&q=80', 'available', '08:00-22:00', 0, 'Sound-dampened study cube near Block B foyer for group assignments and mock interviews.'],
  ];

  for (const v of venuesData) {
    insertVenue.run(...v);
  }

  const insertEquip = db.prepare('INSERT INTO equipment (venue_id, item_name, quantity, condition_status) VALUES (?, ?, ?, ?)');
  const equipData: [number, string, number, string][] = [
    [1, '4K Laser Projector', 2, 'Good'],
    [1, 'Wireless Handheld Microphone', 4, 'Good'],
    [1, 'Stage PA Audio Mixer', 1, 'Good'],
    [1, 'Podium & HDMI Switcher', 1, 'Good'],
    [2, 'Ceiling HD Projector', 1, 'Good'],
    [2, 'Clip-on Lapel Microphone', 2, 'Good'],
    [2, 'Whiteboard (Wide)', 2, 'Good'],
    [3, 'Ceiling HD Projector', 1, 'Good'],
    [3, 'Wireless Handheld Microphone', 2, 'Fair'],
    [4, 'Desktop Workstation (i7 / 32GB)', 45, 'Good'],
    [4, 'Ceiling HD Projector', 1, 'Good'],
    [5, 'Desktop Workstation (i7 / 32GB)', 45, 'Good'],
    [5, 'Interactive Smartboard', 1, 'Good'],
    [6, 'Glass Whiteboard & Markers', 1, 'Good'],
    [6, 'Power Extension Hub', 2, 'Good'],
    [7, '43-inch HDMI Monitor', 1, 'Good'],
    [7, 'Glass Whiteboard', 1, 'Good'],
    [8, 'Ceiling HD Projector', 1, 'Good'],
    [8, 'PA Speaker System', 2, 'Good'],
    [9, 'Short-Throw Projector', 1, 'Good'],
    [9, 'Modular Folding Tables', 20, 'Good'],
    [10, 'RTX GPU Workstation', 40, 'Good'],
    [10, 'Dual Projection Screen', 1, 'Good'],
    [11, 'Desktop Workstation (i7 / 32GB)', 40, 'Good'],
    [11, 'Ceiling HD Projector', 1, 'Good'],
    [12, 'Research Workstation', 30, 'Good'],
    [12, 'Conference Webcam & Mic', 1, 'Good'],
    [13, 'USB-C 4K Display', 1, 'Good'],
    [13, 'Mobile Whiteboard', 1, 'Good'],
    [14, 'Glass Whiteboard', 1, 'Fair'],
  ];
  for (const e of equipData) insertEquip.run(...e);

  // Create real sample PDF proposals
  const pdf1Name = 'PEKOM_UMHackathon_2026_Proposal.pdf';
  const pdf1Size = createSamplePdf(
    path.join(UPLOADS_DIR, pdf1Name),
    'FCSIT EVENT PROPOSAL - PEKOM UM HACKATHON 2026',
    [
      'Organizer: Persatuan Komputer Universiti Malaya (PEKOM)',
      'Applicant: Lee Ming Dao (25006825/1)',
      'Requested Venue: Main Auditorium, FSKTM Block A',
      'Expected Attendees: 240 Students & Industry Judges',
      'Objectives:',
      '1. Foster practical software engineering and AI prototyping across FCSIT.',
      '2. Connect undergraduates with Malaysian tech industry mentors.',
      'Equipment Needed: Dual laser projectors, 4 wireless microphones, PA system.',
      'Fee Waiver: Internal FCSIT Student Society Request (Attached).'
    ]
  );

  const pdf2Name = 'Technothon_CloudWorkshop_Proposal.pdf';
  const pdf2Size = createSamplePdf(
    path.join(UPLOADS_DIR, pdf2Name),
    'FCSIT EVENT PROPOSAL - TECHNOTHON CLOUD & DEVOPS WORKSHOP',
    [
      'Organizer: Technothon UM Committee',
      'Applicant: Choong Zhuo Lin (25006675/1)',
      'Requested Venue: Dewan Kuliah 1 (DK1), FSKTM Block A',
      'Expected Attendees: 110 Participants',
      'Objectives:',
      '1. Hands-on containerization, CI/CD, and cloud deployment workshop.',
      '2. Prepare Year 2 students for WIA2006 & FYP production deployments.',
      'Equipment Needed: Ceiling HD Projector, 2 Lapel Mics.'
    ]
  );

  const pdf3Name = 'DeveloperCircle_AI_Talk_Proposal.pdf';
  const pdf3Size = createSamplePdf(
    path.join(UPLOADS_DIR, pdf3Name),
    'FCSIT EVENT PROPOSAL - DEVELOPER CIRCLE GENERATIVE AI TALK',
    [
      'Organizer: UM Developer Circle',
      'Applicant: Lee Ming Dao (25006825/1)',
      'Requested Venue: AI & Data Science Lab (Lab 3), Block B',
      'Expected Attendees: 36 Participants',
      'Objectives:',
      '1. Practical lab session on building Gemini-powered web applications.',
      'Equipment Needed: RTX GPU Workstations, Dual Projection Screen.'
    ]
  );

  const insertEvent = db.prepare(`
    INSERT INTO events (organizer_id, event_title, organization_name, purpose, expected_attendees, equipment_requested)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const insertProposal = db.prepare(`
    INSERT INTO proposals (event_id, proposal_filename, proposal_filepath, proposal_filesize)
    VALUES (?, ?, ?, ?)
  `);
  const insertBooking = db.prepare(`
    INSERT INTO bookings (booking_ref, applicant_id, venue_id, event_id, reviewer_id, booking_type, booking_date, start_time, end_time, booking_status, review_remarks, reviewed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Event 1: Approved (shows Red on calendar)
  const ev1 = insertEvent.run(1, 'PEKOM UM Hackathon Opening Ceremony', 'PEKOM UM', 'Annual 24-hour faculty hackathon opening & keynote.', 240, '4K Laser Projector, 4 Wireless Mics, PA System');
  insertProposal.run(ev1.lastInsertRowid, pdf1Name, `/uploads/${pdf1Name}`, pdf1Size);
  const b1 = insertBooking.run('SH-2026-1001', 1, 1, ev1.lastInsertRowid, 3, 'event', formatDateOffset(2), '09:00', '13:00', 'Approved', 'Proposal complete. AV technician assigned for stage mic setup.', new Date().toISOString());

  // Event 2: Pending (shows Yellow on calendar & in PIC Queue!)
  const ev2 = insertEvent.run(2, 'Technothon Cloud & DevOps Workshop', 'Technothon UM', 'Hands-on cloud architecture and CI/CD seminar for undergraduates.', 110, 'Ceiling HD Projector, 2 Lapel Mics');
  insertProposal.run(ev2.lastInsertRowid, pdf2Name, `/uploads/${pdf2Name}`, pdf2Size);
  const b2 = insertBooking.run('SH-2026-1002', 2, 2, ev2.lastInsertRowid, null, 'event', formatDateOffset(4), '14:00', '17:00', 'Pending', '', null);

  // Event 3: Pending (shows Yellow on calendar & in PIC Queue!)
  const ev3 = insertEvent.run(1, 'Developer Circle Generative AI Hands-On Lab', 'UM Developer Circle', 'Building full-stack AI apps using Gemini API.', 36, 'RTX GPU Workstations, Dual Projection Screen');
  insertProposal.run(ev3.lastInsertRowid, pdf3Name, `/uploads/${pdf3Name}`, pdf3Size);
  const b3 = insertBooking.run('SH-2026-1003', 1, 10, ev3.lastInsertRowid, null, 'event', formatDateOffset(5), '10:00', '13:00', 'Pending', '', null);

  // Event 4: Rejected example (shows in status tracking with remarks)
  const ev4 = insertEvent.run(1, 'Late Night E-Sports Viewing Party', 'FCSIT Gaming Club', 'Community tournament livestream.', 90, 'Ceiling HD Projector');
  insertProposal.run(ev4.lastInsertRowid, pdf1Name, `/uploads/${pdf1Name}`, pdf1Size);
  const b4 = insertBooking.run('SH-2026-1004', 1, 3, ev4.lastInsertRowid, 3, 'event', formatDateOffset(6), '19:00', '22:00', 'Rejected', 'Please attach faculty advisor endorsement letter and confirm security clearance for evening event.', new Date().toISOString());

  // Discussion Cube 1: Approved instant reservation
  insertBooking.run('SH-2026-1005', 1, 6, null, 3, 'discussion_cube', formatDateOffset(1), '10:00', '12:00', 'Approved', 'Auto-confirmed Discussion Cube reservation.', new Date().toISOString());

  // Discussion Cube 2: Pending/Approved today
  insertBooking.run('SH-2026-1006', 2, 13, null, 3, 'discussion_cube', formatDateOffset(0), '14:00', '16:00', 'Approved', 'Auto-confirmed Discussion Cube reservation.', new Date().toISOString());

  // Blackout Dates
  const insertBlackout = db.prepare(`
    INSERT INTO blackout_dates (venue_id, created_by, reason, start_datetime, end_datetime)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertBlackout.run(1, 3, 'Auditorium AV & Stage Lighting Maintenance', `${formatDateOffset(3)}T08:00`, `${formatDateOffset(3)}T14:00`);
  insertBlackout.run(null, 4, 'FCSIT Final Examination Period (Faculty-Wide Blackout)', `${formatDateOffset(14)}T08:00`, `${formatDateOffset(21)}T22:00`);

  // Notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (recipient_id, booking_id, subject, message, is_read, delivery_status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertNotif.run(1, b1.lastInsertRowid, 'Booking Approved: SH-2026-1001', 'Your booking for Main Auditorium (PEKOM UM Hackathon Opening Ceremony) has been APPROVED. Remarks: Proposal complete. AV technician assigned for stage mic setup.', 0, 'Dispatched');
  insertNotif.run(1, b4.lastInsertRowid, 'Booking Rejected: SH-2026-1004', 'Your booking for Dewan Kuliah 2 (DK2) was REJECTED. Remarks: Please attach faculty advisor endorsement letter and confirm security clearance for evening event.', 0, 'Dispatched');
  insertNotif.run(3, b2.lastInsertRowid, 'New Pending Request: SH-2026-1002', 'Choong Zhuo Lin submitted a booking request for Dewan Kuliah 1 (DK1) — Technothon Cloud & DevOps Workshop.', 0, 'Dispatched');
  insertNotif.run(3, b3.lastInsertRowid, 'New Pending Request: SH-2026-1003', 'Lee Ming Dao submitted a booking request for AI & Data Science Lab (Lab 3) — Developer Circle Generative AI Hands-On Lab.', 0, 'Dispatched');

  // Audit Logs
  const insertAudit = db.prepare(`
    INSERT INTO audit_logs (actor_id, action, target_type, target_id, details)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertAudit.run(3, 'BOOKING_APPROVED', 'booking', 'SH-2026-1001', 'Approved Main Auditorium for PEKOM UM Hackathon Opening Ceremony');
  insertAudit.run(3, 'BOOKING_REJECTED', 'booking', 'SH-2026-1004', 'Rejected DK2 booking — missing advisor endorsement');
  insertAudit.run(3, 'BLACKOUT_DECLARED', 'blackout', '1', 'Declared Auditorium AV & Stage Lighting Maintenance');
  insertAudit.run(4, 'BLACKOUT_DECLARED', 'blackout', '2', 'Declared FCSIT Final Examination Period (Faculty-Wide)');
}

export function logAudit(actorId: number | null, action: string, targetType: string, targetId: string | number, details: string) {
  db.prepare(`
    INSERT INTO audit_logs (actor_id, action, target_type, target_id, details)
    VALUES (?, ?, ?, ?, ?)
  `).run(actorId, action, targetType, String(targetId), details);
}

export function createNotification(recipientId: number, bookingId: number | null, subject: string, message: string) {
  db.prepare(`
    INSERT INTO notifications (recipient_id, booking_id, subject, message, is_read, email_dispatch_timestamp, delivery_status)
    VALUES (?, ?, ?, ?, 0, datetime('now'), 'Dispatched')
  `).run(recipientId, bookingId, subject, message);
}
