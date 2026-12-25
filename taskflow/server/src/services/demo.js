import { randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/user.js';
import { Task } from '../models/task.js';

const examples = [
  ['Review project proposal', 'Confirm the scope and share feedback with the team.', 4, 'High', 'In Progress'],
  ['Prepare weekly report', 'Summarize this week’s milestones and open questions.', 26, 'Medium', 'Pending'],
  ['Update design system', 'Refresh the input components and color tokens.', 53, 'Medium', 'In Progress'],
  ['Send client feedback', 'Send the consolidated comments after the review.', -20, 'High', 'Pending'],
  ['Organize project files', 'Archive earlier drafts and label the shared folders.', 92, 'Low', 'Completed'],
  ['Schedule team sync', 'Find a time that works for the entire project team.', 73, 'Low', 'Pending'],
  ['Draft launch checklist', 'Write down the steps required before launch.', 140, 'High', 'In Progress'],
  ['Review accessibility notes', 'Check keyboard navigation and contrast feedback.', 175, 'Medium', 'Pending'],
  ['Create project timeline', 'Map the project phases and identify dependencies.', -120, 'Medium', 'Completed'],
  ['Document kickoff decisions', 'Summarize the deliverables agreed during kickoff.', -160, 'Low', 'Completed'],
  ['Collect stakeholder inputs', 'Gather requests in the planning document.', -200, 'High', 'Completed'],
  ['Set up shared workspace', 'Create a project folder and invite the team.', -230, 'Low', 'Completed'],
];

export async function createDemo({ email = randomUUID() + '@demo.taskflow.invalid', password = randomBytes(24).toString('base64url') } = {}) {
  const user = await User.create({
    name: 'Alex Morgan',
    email,
    passwordHash: await bcrypt.hash(password, 12),
    isDemo: true,
  });
  const now = Date.now();
  try {
    await Task.insertMany(examples.map(([title, description, hours, priority, status], index) => ({
      user: user._id,
      title,
      description,
      priority,
      status,
      dueAt: new Date(now + hours * 3_600_000),
      createdAt: new Date(now - (index + 1) * 1_800_000),
    })));
  } catch (error) {
    await Promise.allSettled([Task.deleteMany({ user: user._id }), User.deleteOne({ _id: user._id })]);
    throw error;
  }
  return user;
}
