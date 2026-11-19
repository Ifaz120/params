// The user fields the client may see, in one place so /auth/me, the
// profile update and the sign-in response cannot drift apart. Never
// includes googleId, password or tokenVersion.
const profileFields = (user) => ({
  _id: user._id,
  id: user._id,
  name: user.name,
  email: user.email,
  picture: user.picture,
  avatar: user.avatar ?? "photo",
  country: user.country ?? "",
  currency: user.currency ?? "",
  timezone: user.timezone ?? "",
  needsOnboarding: user.needsOnboarding ?? false,
  profileCompletedAt: user.profileCompletedAt ?? null,
  toursSeen: user.toursSeen ?? [],
  toursOptOut: user.toursOptOut ?? false,
});

module.exports = { profileFields };
