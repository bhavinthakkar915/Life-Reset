import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import server  # noqa: E402


def invoke_handler(method: str, path: str, body: dict = None) -> tuple[int, dict, str]:
    """Invoke LifeResetHandler in-memory without opening a network socket."""
    raw_body = json.dumps(body).encode("utf-8") if body is not None else b""

    class InMemoryHandler(server.LifeResetHandler):
        def __init__(self):
            self.path = path
            self.headers = {"Content-Length": str(len(raw_body))}
            self.rfile = io.BytesIO(raw_body)
            self.wfile = io.BytesIO()
            self._status = 200
            self._headers = {}

        def send_response(self, code, message=None):
            self._status = code

        def send_header(self, keyword, value):
            self._headers[keyword] = value

        def end_headers(self):
            pass

        def send_error(self, code, message=None, explain=None):
            self._status = code

    handler = InMemoryHandler()
    if method == "GET":
        handler.do_GET()
    else:
        handler.do_POST()
    text = handler.wfile.getvalue().decode("utf-8")
    parsed = json.loads(text) if handler._headers.get("Content-Type", "").startswith("application/json") else {}
    return handler._status, parsed, text


class LifeResetTestSuite(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp.name) / "test_lifereset.db"
        server.DB_PATH = self.db_path
        server.init_db(self.db_path)

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_onboarding_anime_avatar_and_six_pillars(self) -> None:
        state = server.load_state(self.db_path)
        self.assertFalse(state["onboarded"])
        pillars = {q.get("pillar") for q in state["quests"]}
        self.assertEqual(pillars, {"Water", "Exercise", "Mind", "Screen Time", "Hygiene", "Sleep"})

        updated = server.apply_onboarding(
            state,
            {
                "name": "Alex",
                "avatar_id": "crimson_valkyrie",
                "goal": "Discipline & Focus",
                "hard_mode": True,
                "answers": {
                    "sleep": 4,
                    "water": 5,
                    "exercise": 1,
                    "focus": 5,
                    "screen": 4,
                    "hygiene": 4,
                    "reading": 2,
                },
            },
        )
        self.assertTrue(updated["onboarded"])
        self.assertEqual(updated["profile"]["avatar_id"], "crimson_valkyrie")
        self.assertGreater(updated["stats"]["discipline"], updated["stats"]["strength"])

    def test_workout_sets_memory_bodymap_and_recovery(self) -> None:
        _, data, _ = invoke_handler(
            "POST",
            "/api/onboarding",
            {"name": "Hero", "avatar_id": "shadow_hunter", "goal": "Peak Fitness"},
        )
        self.assertEqual(data["state"]["computed"]["avatar"]["id"], "shadow_hunter")

        # Complete a Push workout with custom logged sets/weights
        status, data, _ = invoke_handler(
            "POST",
            "/api/workouts/complete",
            {
                "template_id": "w_push",
                "name": "Push Power Protocol",
                "duration_minutes": 42,
                "primary_muscles": ["chest", "shoulders", "triceps"],
                "exercises": [
                    {
                        "id": "ex_bench",
                        "name": "Barbell / DB Bench Press",
                        "muscles": ["chest", "triceps", "shoulders"],
                        "sets": [
                            {"weight": 75, "reps": 8, "completed": True},
                            {"weight": 75, "reps": 8, "completed": True},
                            {"weight": 75, "reps": 8, "completed": True},
                        ],
                    }
                ],
            },
        )
        self.assertEqual(status, 200)
        # Chest should now be fatigued (>0 exhaustion, <100 recovery)
        chest_map = data["state"]["computed"]["muscle_map"]["chest"]
        self.assertGreater(chest_map["exhaustion"], 0)
        self.assertLess(chest_map["recovery"], 100)
        self.assertEqual(chest_map["total_sets"], 3)

        # System remembered 75kg x 8 for ex_bench in recommendations
        push_rec = next(r for r in data["state"]["computed"]["workout_recommendations"] if r["id"] == "w_push")
        bench_ex = next(e for e in push_rec["exercises"] if e["id"] == "ex_bench")
        self.assertEqual(bench_ex["last_weight"], 75)
        self.assertEqual(bench_ex["last_reps"], 8)
        # Exercise quest should be auto-ticked & achievement unlocked
        self.assertIn("q_exercise", data["state"]["day_completions"]["1"])
        self.assertIn("a_workout_1", data["state"]["unlocked_achievements"])

        # Advancing a day recovers muscles naturally
        _, adv, _ = invoke_handler("POST", "/api/day/advance", {})
        chest_after = adv["state"]["computed"]["muscle_map"]["chest"]
        self.assertGreater(chest_after["recovery"], chest_map["recovery"])

    def test_google_health_fitbit_sync_auto_ticks_quests(self) -> None:
        invoke_handler("POST", "/api/onboarding", {"name": "Hero", "goal": "Total Overhaul"})

        status, data, _ = invoke_handler(
            "POST",
            "/api/health/sync",
            {
                "provider": "Google Health / Fitbit Watch",
                "steps": 9200,
                "heart_rate_bpm": 76,
                "resting_hr_bpm": 58,
                "sleep_hours": 7.8,
                "water_ml": 2500,
            },
        )
        self.assertEqual(status, 200)
        self.assertTrue(data["state"]["wellness"]["health_sync"]["connected"])
        self.assertEqual(data["state"]["wellness"]["resting_hr_bpm"], 58)
        self.assertEqual(data["state"]["wellness"]["steps"], 9200)
        completed = data["state"]["day_completions"]["1"]
        self.assertIn("q_exercise", completed)
        self.assertIn("q_sleep", completed)
        self.assertIn("q_water", completed)
        self.assertIn("a_health_sync", data["state"]["unlocked_achievements"])

    def test_avatar_switch_and_hard_mode_penalty(self) -> None:
        invoke_handler("POST", "/api/onboarding", {"name": "Hero", "hard_mode": True})
        status, data, _ = invoke_handler("POST", "/api/avatar/select", {"avatar_id": "cyber_striker"})
        self.assertEqual(status, 200)
        self.assertEqual(data["state"]["profile"]["avatar_id"], "cyber_striker")

        # Fail Day 1 under Hard Mode -> penalty applied
        _, adv, _ = invoke_handler("POST", "/api/day/advance", {})
        self.assertTrue(adv["meta"]["penalty"])
        self.assertEqual(adv["state"]["progress"]["hard_mode_penalties"], 1)

    def test_legacy_db_workout_completion(self) -> None:
        # Simulate an older lifereset.db created with `q_workout` before rename to `q_exercise`
        legacy = server.default_state()
        legacy["quests"] = [q for q in legacy["quests"] if q["id"] != "q_hygiene"]
        for q in legacy["quests"]:
            if q["id"] == "q_exercise":
                q["id"] = "q_workout"
                q.pop("pillar", None)
        server.save_state(legacy, self.db_path)

        status, data, _ = invoke_handler(
            "POST",
            "/api/workouts/complete",
            {
                "template_id": "w_push",
                "name": "Push Power Protocol",
                "duration_minutes": 35,
                "primary_muscles": ["chest", "shoulders", "triceps"],
                "exercises": [
                    {
                        "id": "ex_bench",
                        "name": "Bench Press",
                        "muscles": ["chest"],
                        "sets": [{"weight": 65, "reps": 8, "completed": True}],
                    }
                ],
            },
        )
        self.assertEqual(status, 200)
        self.assertTrue(data["ok"])
        self.assertIn("q_exercise", data["state"]["day_completions"]["1"])
        self.assertGreater(data["state"]["computed"]["muscle_map"]["chest"]["exhaustion"], 0)

    def test_skip_quest_day_select_and_rating_fields(self) -> None:
        _, data, _ = invoke_handler("POST", "/api/onboarding", {"name": "Kaito", "goal": "Total Overhaul"})
        self.assertIn("day1_stats", data["state"])
        self.assertIn("daily_xp_bars", data["state"]["computed"])

        # Skip a quest and verify it moves out of active todos into skipped
        status, skipped_res, _ = invoke_handler("POST", "/api/quests/skip", {"quest_id": "q_read"})
        self.assertEqual(status, 200)
        read_q = next(q for q in skipped_res["state"]["computed"]["today_quests"] if q["id"] == "q_read")
        self.assertTrue(read_q["skipped"])
        self.assertEqual(read_q["scene"], "/scenes/read.jpg")

        # Day selector < > works
        status, day_res, _ = invoke_handler("POST", "/api/day/select", {"day": 14})
        self.assertEqual(status, 200)
        self.assertEqual(day_res["state"]["progress"]["current_day"], 14)

        # Custom quests automatically receive matching anime scene artwork
        _, custom_res, _ = invoke_handler(
            "POST",
            "/api/quests/add",
            {"title": "Drink 3L Water", "trait": "discipline", "xp": 30},
        )
        added_q = custom_res["state"]["computed"]["today_quests"][-1]
        self.assertEqual(added_q["scene"], "/scenes/water.jpg")

    def test_66_day_unique_progressive_challenges_and_health_rewards_autosync(self) -> None:
        # Verify all 66 days have unique progressive challenges scaling up across phases
        titles = set()
        for d in range(1, 67):
            c = server.get_daily_challenge(d)
            titles.add(c["title"])
        self.assertEqual(len(titles), 66)
        c1 = server.get_daily_challenge(2)
        c24 = server.get_daily_challenge(24)
        c46 = server.get_daily_challenge(46)
        self.assertGreater(c24["scaled_target"], c1["scaled_target"])
        self.assertGreater(c46["scaled_target"], c24["scaled_target"])
        self.assertGreater(c46["xp"], c1["xp"])

        invoke_handler("POST", "/api/onboarding", {"name": "Kaito", "goal": "Total Overhaul"})

        # Complete Day 1 challenge quest via /api/quests/toggle
        status, toggled, _ = invoke_handler("POST", "/api/quests/toggle", {"quest_id": "q_challenge_d1"})
        self.assertEqual(status, 200)
        self.assertIn("q_challenge_d1", toggled["state"]["day_completions"]["1"])

        # Auto-sync inbox drop unlocks Fitbit / Google Health rewards without double claiming
        inbox_dir = Path(self.tmp.name) / "inbox"
        inbox_dir.mkdir(parents=True, exist_ok=True)
        (inbox_dir / "fitbit_sync.json").write_text(
            json.dumps({
                "provider": "Google Health / Fitbit Watch",
                "steps": 10500,
                "resting_hr_bpm": 58,
                "sleep_hours": 8.0,
                "water_ml": 2500,
            }),
            encoding="utf-8",
        )
        orig_inbox = server.HEALTH_INBOX_DIR
        server.HEALTH_INBOX_DIR = inbox_dir
        try:
            status, auto_res, _ = invoke_handler("POST", "/api/health/autosync", {})
            self.assertEqual(status, 200)
            self.assertEqual(auto_res["meta"]["files_processed"], 1)
            rewards = auto_res["state"]["computed"]["health_rewards_today"]
            self.assertIn("hr_steps_7k", rewards)
            self.assertIn("hr_steps_10k", rewards)
            self.assertIn("hr_sleep_7h", rewards)
            self.assertIn("hr_rhr_60", rewards)
            self.assertIn("hr_kcal_300", rewards)
            self.assertTrue((inbox_dir / "processed").exists())

            # Re-syncing same values same day should NOT double-claim rewards
            _, second_sync, _ = invoke_handler("POST", "/api/health/sync", {"steps": 10500, "resting_hr_bpm": 58})
            self.assertEqual(second_sync["meta"]["rewards_unlocked"], [])
        finally:
            server.HEALTH_INBOX_DIR = orig_inbox

    def test_one_punch_character_anime_and_kettlebell_workouts(self) -> None:
        _, data, _ = invoke_handler("POST", "/api/onboarding", {"name": "Saitama", "avatar_id": "bald_hero"})
        self.assertEqual(data["state"]["computed"]["avatar"]["id"], "bald_hero")
        self.assertEqual(len(data["state"]["computed"]["anime_characters"]), 9)

        rec_ids = {r["id"] for r in data["state"]["computed"]["workout_recommendations"]}
        for expected in (
            "w_opm",
            "w_saiyan",
            "w_eight_gates",
            "w_solo_shadow",
            "w_kb_rop",
            "w_kb_upper_armor",
            "w_kb_lower_power",
            "w_kb_10k_swing",
            "w_kb_ss",
            "w_kb_abc",
            "w_kb_dfw",
            "w_kb_iron_cardio",
            "w_cali_upper",
        ):
            self.assertIn(expected, rec_ids)

        kb_only = [r for r in data["state"]["computed"]["workout_recommendations"] if r["category"] == "Kettlebell"]
        self.assertGreaterEqual(len(kb_only), 11)
        splits = {r["body_split"] for r in kb_only}
        self.assertEqual(splits, {"Upper Body", "Lower Body", "Full Body"})
        for r in kb_only:
            self.assertTrue(len(r.get("variants", [])) >= 2)

        # Verify kettlebell workout saves and updates shoulder/glute/hamstring fatigue
        status, wo_res, _ = invoke_handler(
            "POST",
            "/api/workouts/complete",
            {
                "template_id": "w_kb_ss",
                "name": "Simple & Sinister (S&S)",
                "duration_minutes": 25,
                "primary_muscles": ["glutes", "hamstrings", "shoulders", "core"],
                "exercises": [
                    {
                        "id": "ex_kb_ss_swing",
                        "name": "Kettlebell Swings (1-Arm)",
                        "muscles": ["glutes", "hamstrings", "core"],
                        "sets": [{"weight": 20, "reps": 20, "completed": True}],
                    }
                ],
            },
        )
        self.assertEqual(status, 200)
        self.assertGreater(wo_res["state"]["computed"]["muscle_map"]["glutes"]["exhaustion"], 0)

    def test_aura_tiers_health_penalties_calories_and_meal_delete(self) -> None:
        stats = {"wisdom": 10, "confidence": 10, "strength": 10, "discipline": 10, "focus": 10}
        t1 = server.compute_aura_tier(0, 1, stats)
        t2 = server.compute_aura_tier(300, 2, stats)
        t3 = server.compute_aura_tier(900, 4, stats)
        t4 = server.compute_aura_tier(2000, 6, stats)
        t5 = server.compute_aura_tier(3600, 10, stats)
        self.assertEqual([t1["tier"], t2["tier"], t3["tier"], t4["tier"], t5["tier"]], [1, 2, 3, 4, 5])
        self.assertGreater(t5["power_level"], t1["power_level"])

        invoke_handler("POST", "/api/onboarding", {"name": "Kaito", "avatar_id": "bald_hero"})

        # Low Fitbit Air sync should assign penalty and recovery directives
        status, low_res, _ = invoke_handler(
            "POST",
            "/api/health/sync",
            {
                "provider": "Fitbit Air Fitness Tracker",
                "steps": 2150,
                "calories_burned": 1920,
                "heart_rate_bpm": 84,
                "resting_hr_bpm": 76,
                "sleep_hours": 5.2,
                "sleep_quality": 2,
                "meals": [{"name": "Morning Oats", "slot": "Breakfast", "calories": 450}],
            },
        )
        self.assertEqual(status, 200)
        directives = low_res["state"]["computed"]["health_directives"]
        directive_ids = {d["id"] for d in directives}
        self.assertIn("hd_low_steps_d1", directive_ids)
        self.assertIn("hd_sleep_debt_d1", directive_ids)
        self.assertIn("hd_high_rhr_d1", directive_ids)
        self.assertEqual(low_res["meta"]["penalties_count"], 2)

        # Directives should be prepended into today_quests
        today_ids = {q["id"] for q in low_res["state"]["computed"]["today_quests"]}
        self.assertIn("hd_low_steps_d1", today_ids)
        self.assertIn("hd_sleep_debt_d1", today_ids)
        self.assertIn("hd_high_rhr_d1", today_ids)

        # Toggling a penalty directive marks it completed
        status, toggle_res, _ = invoke_handler("POST", "/api/quests/toggle", {"quest_id": "hd_low_steps_d1"})
        self.assertEqual(status, 200)
        self.assertIn("hd_low_steps_d1", toggle_res["state"]["day_completions"]["1"])

        # Add a huge meal to trigger surplus calorie penalty and verify calorie balance
        _, meal_res, _ = invoke_handler(
            "POST",
            "/api/wellness/meal",
            {"name": "Feast Platter", "slot": "Dinner", "calories": 2400},
        )
        comp = meal_res["state"]["computed"]
        self.assertEqual(comp["calories_today"], 2850)
        self.assertEqual(comp["calories_burned_total"], 1800 + comp["active_kcal"])
        self.assertEqual(comp["net_calories"], comp["calories_today"] - comp["calories_burned_total"])
        self.assertIn("hd_cal_surplus_d1", {d["id"] for d in comp["health_directives"]})

        # Delete meal removes it and clears surplus penalty
        added_meal = next(m for m in meal_res["state"]["wellness"]["meals"] if m["name"] == "Feast Platter")
        status, del_res, _ = invoke_handler("POST", "/api/wellness/meal/delete", {"meal_id": added_meal["id"]})
        self.assertEqual(status, 200)
        self.assertEqual(del_res["state"]["computed"]["calories_today"], 450)
        self.assertNotIn("hd_cal_surplus_d1", {d["id"] for d in del_res["state"]["computed"]["health_directives"]})

        # Cloud health check endpoint responds cleanly
        status, hz, _ = invoke_handler("GET", "/healthz")
        self.assertEqual(status, 200)
        self.assertTrue(hz["ok"])
        self.assertEqual(hz["status"], "healthy")


if __name__ == "__main__":
    unittest.main(verbosity=2)
