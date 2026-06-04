import authService from '../services/authService.js';

export const authenticateUser = async (req, res, next) => {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({ error: 'Unauthorized - Please login' });
    }

    const user = await authService.getUserById(req.session.userId);
    if (!user) {
      req.session.destroy();
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('❌ Authentication error:', error.message);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

export const notAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    return res.status(400).json({ error: 'Already logged in' });
  }
  next();
};

export default { authenticateUser, notAuthenticated };
