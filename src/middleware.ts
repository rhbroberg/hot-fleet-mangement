import { Request, Response, NextFunction } from 'express';

export function ensureAuth(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  return res.status(401).json({ error: 'unauthenticated' });
}

export function ensureAdmin(req: Request, res: Response, next: NextFunction) {
  const user: any = req.user;
  if (user && user.role === 'admin') return next();
  return res.status(403).json({ error: 'forbidden' });
}
