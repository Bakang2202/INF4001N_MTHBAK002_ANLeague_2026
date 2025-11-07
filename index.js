require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const { generateMatchResultAndScorers, generateAICommentary } = require('./utils/matchEngine');
const { sendResultEmail } = require('./utils/email');
const Match = require('./models/Match');
const Team = require('./models/Team');
const Tournament = require('./models/Tournament');

const app = express();
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

app.get('/', (req, res) => {
  res.send('African Nations League API running ✅');
});

app.get('/api/bracket', async (req, res) => {
  const matches = await Match.find().populate('homeTeam awayTeam');
  res.json({ matches });
});

// Simulate match (admin route example)
app.post('/api/admin/simulate-match/:id', async (req, res) => {
  const match = await Match.findById(req.params.id).populate('homeTeam awayTeam');
  if (!match) return res.status(404).send({ error: 'Match not found' });

  const result = generateMatchResultAndScorers(match.homeTeam, match.awayTeam);
  match.homeScore = result.homeScore;
  match.awayScore = result.awayScore;
  match.goalScorers = result.goalScorers;
  match.isSimulated = true;
  match.playedAt = new Date();

  const commentary = await generateAICommentary(match.homeTeam, match.awayTeam, result);
  match.commentary = commentary;
  await match.save();

  await sendResultEmail(match.homeTeam.federationId, match.awayTeam.federationId, match);

  res.json({ message: 'Match simulated successfully', match });
});

// Admin: start tournament (creates matches when 8 teams exist)
app.post('/api/admin/start', async (req, res) => {
  const tour = await Tournament.findOne();
  if (!tour) return res.status(404).send({ error: 'Tournament not found' });
  if (tour.teams.length < 8) return res.status(400).send({ error: 'Need 8 teams to start' });
  // naive bracket generation: pair teams sequentially into matches collection
  const MatchModel = require('./models/Match');
  // clear existing matches for this tournament
  await MatchModel.deleteMany({ tournamentId: tour._id });
  const pairs = [];
  for (let i = 0; i < 8; i += 2) pairs.push([tour.teams[i], tour.teams[i+1]]);
  const created = [];
  for (const p of pairs) {
    const m = await MatchModel.create({
      tournamentId: tour._id,
      stage: 'QF',
      homeTeam: p[0],
      awayTeam: p[1]
    });
    created.push(m);
  }
  tour.status = 'started';
  await tour.save();
  res.json({ message: 'Tournament started', matchesCreated: created.length });
});

// Admin: reset tournament to pending and remove matches
app.post('/api/admin/reset', async (req, res) => {
  const tour = await Tournament.findOne();
  if (!tour) return res.status(404).send({ error: 'Tournament not found' });
  const MatchModel = require('./models/Match');
  await MatchModel.deleteMany({ tournamentId: tour._id });
  tour.status = 'pending';
  await tour.save();
  res.json({ message: 'Tournament reset' });
});

// Register team endpoint (representative)
app.post('/api/register-team', async (req, res) => {
  try {
    const { country, federationName, representativeName, representativeContact, managerName } = req.body;
    // create federation, team (auto-generate squad) and user
    const Federation = require('./models/Federation');
    const Team = require('./models/Team');
    const User = require('./models/User');
    const federation = await Federation.create({ country, federationName, representativeName, representativeContact });
    // generate squad automatically if not provided
    const { v4: uuidv4 } = require('uuid');
    function randBetween(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }
    function genPlayer(nat){
      const pos = ['GK','DF','MD','AT'];
      const ratings = {};
      pos.forEach(p => { ratings[p] = p===nat ? randBetween(50,100) : randBetween(0,50); });
      return { playerId: uuidv4(), fullName: `Player_${Math.random().toString(36).substr(2,5)}`, naturalPosition: nat, ratings };
    }
    const squad = [genPlayer('GK')];
    const pool = ['DF','DF','MD','MD','AT','AT'];
    while (squad.length<23) { squad.push(genPlayer(pool[Math.floor(Math.random()*pool.length)])); }
    const avg = squad.reduce((s,p)=>s+p.ratings[p.naturalPosition],0)/squad.length;
    const team = await Team.create({ federationId: federation._id, managerName, squad, captainPlayerId: squad[0].playerId, countryRating: Math.round(avg*100)/100 });
    // add to tournament teams
    const tour = await Tournament.findOne();
    if (tour) {
      tour.teams.push(team._id);
      await tour.save();
    } else {
      await Tournament.create({ name: 'African Nations League 2026', status: 'pending', stage: 'quarterfinals', teams: [team._id] });
    }
    // create representative user
    const bcrypt = require('bcrypt');
    const pw = await bcrypt.hash('Password123!', 10);
    await User.create({ email: representativeContact, passwordHash: pw, role: 'representative', federationId: federation._id });
    res.json({ message: 'Team registered', teamId: team._id });
  } catch (err) {
    console.error(err);
    res.status(500).send({ error: 'Server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
