import { createHash, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import Group from '../models/Group.js';
import GroupInvite from '../models/GroupInvite.js';

const lifetime = 24 * 60 * 60 * 1000;
const unavailable = { error: 'This invitation is invalid or has expired.' };

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export async function createInvite(req, res) {
  const { groupId } = req.params;
  if (!mongoose.isObjectIdOrHexString(groupId) ||
      !await Group.exists({ _id: groupId, createdBy: req.userId, members: req.userId })) {
    return res.status(404).json({ error: 'Group not found.' });
  }

  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + lifetime);
  await GroupInvite.create({ groupId, tokenHash: hashToken(token), expiresAt });
  res.status(201).json({ token, expiresAt });
}

export async function requireInvite(req, res, next) {
  const token = req.body?.token;
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(404).json(unavailable);
  }

  // Enforce the deadline even while MongoDB is still cleaning up expired records.
  const invite = await GroupInvite.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!invite) return res.status(404).json(unavailable);
  req.invite = invite;
  next();
}

export async function previewInvite(req, res) {
  const group = await Group.findById(req.invite.groupId).select('name members');
  if (!group) return res.status(404).json(unavailable);
  res.json({
    id: group.id,
    name: group.name,
    alreadyMember: group.members.some(id => id.equals(req.userId)),
  });
}

export async function joinGroup(req, res) {
  // One database update prevents duplicate memberships, even for simultaneous joins.
  const group = await Group.findByIdAndUpdate(req.invite.groupId, {
    $addToSet: { members: req.userId },
  }).select('_id');
  if (!group) return res.status(404).json(unavailable);
  res.json({ id: group.id });
}
