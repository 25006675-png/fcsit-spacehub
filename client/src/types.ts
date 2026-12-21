export type UserRole = 'student' | 'venue_pic' | 'sys_admin';

export interface User {
  user_id: number;
  full_name: string;
  um_email: string;
  matric_staff_id: string;
  contact_number: string;
  department: string;
  organization: string;
  role: UserRole;
  account_permission: string;
  account_status: 'active' | 'suspended';
  created_at?: string;
}

export interface Equipment {
  equipment_id: number;
  venue_id: number;
  item_name: string;
  quantity: number;
  condition_status: 'Good' | 'Fair' | 'Needs Repair';
}

export interface Venue {
  venue_id: number;
  venue_name: string;
  block: 'Block A' | 'Block B';
  venue_type: 'Auditorium' | 'Lecture Hall' | 'Computer Lab' | 'Discussion Cube';
  seating_capacity: number;
  room_photo_url: string;
  status: 'available' | 'maintenance' | 'inactive';
  operating_hour: string;
  lead_time_rule: number;
  description: string;
  equipment: Equipment[];
}

export interface Booking {
  booking_id: number;
  booking_ref: string;
  applicant_id: number;
  venue_id: number;
  event_id: number | null;
  reviewer_id: number | null;
  booking_type: 'event' | 'discussion_cube';
  booking_date: string;
  start_time: string;
  end_time: string;
  booking_status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  review_remarks: string;
  reviewed_at: string | null;
  created_at: string;
  venue_name: string;
  block: string;
  venue_type: string;
  seating_capacity: number;
  room_photo_url?: string;
  applicant_name?: string;
  applicant_email?: string;
  applicant_matric?: string;
  applicant_phone?: string;
  reviewer_name?: string;
  event_title?: string;
  organization_name?: string;
  purpose?: string;
  expected_attendees?: number;
  equipment_requested?: string;
  proposal_id?: number;
  proposal_filename?: string;
  proposal_filepath?: string;
  proposal_filesize?: number;
  uploaded_at?: string;
}

export interface BlackoutDate {
  blackout_id: number;
  venue_id: number | null;
  venue_name?: string | null;
  block?: string | null;
  created_by: number;
  created_by_name?: string;
  reason: string;
  start_datetime: string;
  end_datetime: string;
  created_at: string;
}

export interface NotificationItem {
  notification_id: number;
  recipient_id: number;
  recipient_email: string;
  booking_id: number | null;
  booking_ref?: string;
  subject: string;
  message: string;
  is_read: number;
  email_dispatch_timestamp: string;
  delivery_status: 'Dispatched' | 'Queued' | 'Failed';
}

export interface AuditLog {
  audit_id: number;
  actor_id: number | null;
  actor_name: string | null;
  actor_role: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
}
