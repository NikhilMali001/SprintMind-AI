const cron = require('node-cron');
const Sprint = require('../models/Sprint.model');
const Task = require('../models/Task.model');
const Meeting = require('../models/Meeting.model');
const { sendEmail } = require('./email.service');

const initCronJobs = () => {
  console.log('⏰ Cron jobs initialized');

  // ── 1. Burndown snapshot — every day at midnight ──────────────────────────
  cron.schedule('0 0 * * *', async () => {
    console.log('📊 Running daily burndown snapshot...');
    try {
      const activeSprints = await Sprint.find({ status: 'active' });
      for (const sprint of activeSprints) {
        const doneTasks = await Task.find({ sprint: sprint._id, status: 'done' });
        const completedPts = doneTasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
        const remainingPts = (sprint.plannedPoints || 0) - completedPts;

        sprint.burndownData.push({ date: new Date(), remainingPoints: remainingPts, completedPoints: completedPts });
        sprint.completedPoints = completedPts;
        await sprint.save();
      }
      console.log(`✅ Burndown recorded for ${activeSprints.length} sprints`);
    } catch (err) {
      console.error('❌ Burndown cron error:', err.message);
    }
  });

  // ── 2. Meeting reminders — every 15 minutes ───────────────────────────────
  cron.schedule('*/15 * * * *', async () => {
    try {
      const now = new Date();
      const in30min = new Date(now.getTime() + 30 * 60 * 1000);

      const upcomingMeetings = await Meeting.find({
        startTime: { $gte: now, $lte: in30min },
        status: 'scheduled',
        reminderSent: false,
      }).populate('attendees.user', 'name email');

      for (const meeting of upcomingMeetings) {
        for (const att of meeting.attendees) {
          if (att.user?.email) {
            await sendEmail({
              to: att.user.email,
              subject: `Reminder: ${meeting.title} in 30 minutes`,
              html: `<p>Hi ${att.user.name},</p><p>Your meeting <strong>${meeting.title}</strong> starts at ${new Date(meeting.startTime).toLocaleTimeString()}.</p>${meeting.meetingLink ? `<p><a href="${meeting.meetingLink}">Join Meeting</a></p>` : ''}`,
            });
          }
        }
        meeting.reminderSent = true;
        await meeting.save();
        console.log(`📧 Reminder sent for: ${meeting.title}`);
      }
    } catch (err) {
      console.error('❌ Meeting reminder cron error:', err.message);
    }
  });

  // ── 3. Auto-update meeting status (in-progress / completed) ──────────────
  cron.schedule('*/5 * * * *', async () => {
    try {
      const now = new Date();
      await Meeting.updateMany({ startTime: { $lte: now }, endTime: { $gte: now }, status: 'scheduled' }, { status: 'in-progress' });
      await Meeting.updateMany({ endTime: { $lt: now }, status: { $in: ['scheduled', 'in-progress'] } }, { status: 'completed' });
    } catch (err) {
      console.error('❌ Meeting status cron error:', err.message);
    }
  });

  // ── 4. Sprint end warning — 11 AM daily ───────────────────────────────────
  cron.schedule('0 11 * * *', async () => {
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      const endingSoon = await Sprint.find({
        status: 'active',
        endDate: { $lte: tomorrow },
      }).populate({ path: 'project', populate: { path: 'members.user', select: 'email name' } });

      for (const sprint of endingSoon) {
        const members = sprint.project?.members || [];
        for (const m of members) {
          if (m.user?.email) {
            await sendEmail({
              to: m.user.email,
              subject: `⚠️ Sprint "${sprint.name}" ends tomorrow!`,
              html: `<p>Hi ${m.user.name},</p><p>Sprint <strong>${sprint.name}</strong> ends tomorrow. Please make sure all tasks are updated.</p>`,
            });
          }
        }
      }
    } catch (err) {
      console.error('❌ Sprint warning cron error:', err.message);
    }
  });
};

module.exports = { initCronJobs };
