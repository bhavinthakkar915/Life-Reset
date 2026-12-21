Drop any Google Health / Fitbit / Health Connect JSON export files into this folder.
While LifeReset is running with Auto-Sync enabled, new .json files here are automatically ingested into your profile, unlock Fitbit/Google Health Rewards, auto-tick matching Daily Quests, and move to ./processed/.

Example JSON format:
{
  "provider": "Google Health / Fitbit Watch",
  "steps": 10250,
  "heart_rate_bpm": 72,
  "resting_hr_bpm": 58,
  "sleep_hours": 7.9,
  "water_ml": 2500
}
