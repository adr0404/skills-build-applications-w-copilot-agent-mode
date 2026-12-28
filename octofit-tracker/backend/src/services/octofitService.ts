import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Activity input is required'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string'
    || !User.db.base.isValidObjectId(userId)
    || typeof teamId !== 'string'
    || !Team.db.base.isValidObjectId(teamId)
    || typeof type !== 'string'
    || !type.trim()
    || typeof minutes !== 'number'
    || !Number.isFinite(minutes)
    || minutes <= 0
  ) {
    throw Object.assign(new Error('Activity input is invalid'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id').lean(),
    Team.findById(teamId).select('_id').lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 404 });
  }

  return Activity.create({ user: userId, team: teamId, type: type.trim(), minutes, points: minutes, occurredAt: new Date() });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw Object.assign(new Error('Team input is required'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (
    typeof name !== 'string'
    || !name.trim()
    || typeof mascot !== 'string'
    || !mascot.trim()
    || !Array.isArray(members)
    || !members.every((member) => typeof member === 'string' && User.db.base.isValidObjectId(member))
  ) {
    throw Object.assign(new Error('Team input is invalid'), { status: 400 });
  }

  const uniqueMembers = [...new Set(members as string[])];
  if (uniqueMembers.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: uniqueMembers } });
    if (existingMembers !== uniqueMembers.length) {
      throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
    }
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: uniqueMembers });
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(pointTotals.map(({ _id, totalPoints }) => [String(_id), totalPoints]));
  const leaderboard = teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(String(team._id)) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints);

  return leaderboard.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User was not found'), { status: 404 });
  }

  const [workouts, recentActivity] = await Promise.all([
    Workout.find().lean(),
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean(),
  ]);
  const goal = user.fitnessGoal.toLowerCase();
  const goalMatches = workouts.filter((workout) => workout.focus.toLowerCase() === goal);
  const activityFocus = recentActivity
    ? ['run', 'cycle'].includes(recentActivity.type.toLowerCase())
      ? 'endurance'
      : recentActivity.type.toLowerCase()
    : '';
  const activityMatches = activityFocus
    ? workouts.filter((workout) => workout.focus.toLowerCase() === activityFocus)
    : [];
  const matches = goalMatches.length > 0 ? goalMatches : activityMatches;
  const reason = goalMatches.length > 0
    ? `This workout matches your ${user.fitnessGoal} fitness goal.`
    : recentActivity
      ? `This workout matches your recent ${recentActivity.type} activity.`
      : `This workout supports your ${user.fitnessGoal} fitness goal.`;

  return matches.map((workout) => ({ ...workout, reason }));
}

export { User };
