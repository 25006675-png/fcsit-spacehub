import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db.js';

export interface AuthUser {
  user_id: number;
  full_name: string;
  um_email: string;
  matric_staff_id: string;
  role: 'student' | 'venue_pic' | 'sys_admin';
  department: string;
  organization: string;
  contact_number: string;
  account_status: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'fcsit-spacehub-um-secret-2026';

export function signToken(userId: number, role: string): string {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: '24h' });
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in with your UM account.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number; role: string };
    const user = db.prepare(`
      SELECT user_id, full_name, um_email, matric_staff_id, role, department, organization, contact_number, account_status
      FROM users WHERE user_id = ?
    `).get(payload.userId) as AuthUser | undefined;

    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }
    if (user.account_status !== 'active') {
      return res.status(403).json({ error: 'Account is suspended. Contact FCSIT System Administrator.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireRoles(...roles: Array<'student' | 'venue_pic' | 'sys_admin'>) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. This action requires one of the following roles: ${roles.join(', ')}.`,
      });
    }
    next();
  };
}
