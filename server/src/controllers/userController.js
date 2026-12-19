import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { updateProfileSchema } from '../validators/authValidators.js';

export async function updateProfile(req, res, next) {
  try {
    const parsed = updateProfileSchema.parse(req.body);

    const updates = {};
    if (parsed.name !== undefined) updates.name = parsed.name;
    if (parsed.accountType !== undefined) updates.accountType = parsed.accountType;
    if (parsed.location !== undefined) {
      updates.location = {
        country: parsed.location.country ?? req.user.location?.country ?? '',
        region: parsed.location.region ?? req.user.location?.region ?? '',
        city: parsed.location.city ?? req.user.location?.city ?? '',
      };
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return next(new AppError('User not found', 404));
    }

    return res.status(200).json({
      success: true,
      user: updatedUser.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}
