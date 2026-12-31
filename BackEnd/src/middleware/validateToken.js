import { verifyToken, createClerkClient } from '@clerk/express';
import { User } from '../models/user.js';

let clerkClient = null;
function getClerkClient() {
  if (!clerkClient && process.env.CLERK_SECRET_KEY) {
    clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  }
  return clerkClient;
}

export async function findOrProvisionClerkUser(clerkId, client = getClerkClient()) {
  let user = await User.findOne({ clerkId });
  if (user) return user;

  if (!client) {
    throw new Error('CLERK_SECRET_KEY is not configured on the server');
  }

  const clerkUser = await client.users.getUser(clerkId);
  const primaryEmail =
    clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
    clerkUser.emailAddresses?.[0]?.emailAddress;

  if (!primaryEmail) {
    throw new Error('No email address associated with Clerk account');
  }

  const normalizedEmail = primaryEmail.toLowerCase().trim();

  // Link existing deployed MongoDB account by email so XP/solved problems are preserved
  user = await User.findOne({ emailId: normalizedEmail });
  if (user) {
    user.clerkId = clerkId;
    user.isVerified = true;
    if (!user.avatar && clerkUser.imageUrl) {
      user.avatar = clerkUser.imageUrl;
    }
    await user.save();
    return user;
  }

  const rawName = (clerkUser.firstName || normalizedEmail.split('@')[0] || 'Coder').trim();
  const firstName = rawName.length >= 2 ? rawName.slice(0, 30) : 'Coder';
  const lastName = (clerkUser.lastName || '').trim().slice(0, 30);

  return User.create({
    clerkId,
    firstName,
    lastName,
    emailId: normalizedEmail,
    avatar: clerkUser.imageUrl || '',
    role: 'user',
    isVerified: true,
    xp: 100,
  });
}

export default async function VarifyTokenMW(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = bearer || req.cookies?.__session;

    if (!token) {
      return res.status(401).json({ message: 'Token is Not Present' });
    }

    const payload = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
    });

    const clerkId = payload?.sub;
    if (!clerkId) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const user = await findOrProvisionClerkUser(clerkId);
    req.result = user;
    next();
  } catch (e) {
    res.status(401).json({ message: e.message || 'Unauthorized' });
  }
}
