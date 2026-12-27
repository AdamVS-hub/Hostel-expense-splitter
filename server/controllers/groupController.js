import mongoose from 'mongoose';
import Group from '../models/Group.js';

function summary(group, userId) {
  return {
    id: group.id,
    name: group.name,
    memberCount: group.members.length,
    role: group.createdBy.equals(userId) ? 'admin' : 'member',
  };
}

export async function createGroup(req, res) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name || name.length > 80) {
    return res.status(400).json({ error: 'Enter a group name between 1 and 80 characters.' });
  }

  // The authenticated user is the admin and the only initial member.
  const group = await Group.create({ name, createdBy: req.userId, members: [req.userId] });
  res.status(201).json(summary(group, req.userId));
}

export async function listGroups(req, res) {
  const groups = await Group.find({ members: req.userId }).sort({ createdAt: -1, _id: -1 });
  res.json(groups.map(group => summary(group, req.userId)));
}

export async function getGroup(req, res) {
  const { groupId } = req.params;
  const missing = { error: 'Group not found.' };
  if (!mongoose.isObjectIdOrHexString(groupId)) return res.status(404).json(missing);

  // Check membership in the same query so a private URL alone grants no access.
  const group = await Group.findOne({ _id: groupId, members: req.userId }).populate('members', 'name');
  if (!group) return res.status(404).json(missing);

  res.json({
    ...summary(group, req.userId),
    members: group.members.map(member => ({
      id: member.id,
      name: member.name,
      role: group.createdBy.equals(member._id) ? 'admin' : 'member',
    })),
  });
}
