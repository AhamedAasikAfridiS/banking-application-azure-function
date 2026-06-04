import authService from '../services/authService.js';

export const register = async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    const user = await authService.createUser(email, password, firstName, lastName);

    req.session.userId = user.id;

    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
      },
    });
  } catch (error) {
    console.error('❌ Registration error:', error.message);
    res.status(400).json({ error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await authService.validatePassword(email, password);

    req.session.userId = user.id;

    res.json({
      message: 'Login successful',
      user,
    });
  } catch (error) {
    console.error('❌ Login error:', error.message);
    res.status(401).json({ error: 'Invalid email or password' });
  }
};

export const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ message: 'Logout successful' });
  });
};

export const getProfile = async (req, res) => {
  try {
    const user = await authService.getUserById(req.user.id);
    res.json(user);
  } catch (error) {
    console.error('❌ Get profile error:', error.message);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { firstName, lastName } = req.body;
    const user = await authService.updateUserProfile(req.user.id, firstName, lastName);
    res.json({ message: 'Profile updated', user });
  } catch (error) {
    console.error('❌ Update profile error:', error.message);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

export default {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
};
