#!/usr/bin/env python3
"""LifeReset (66-Day Habit RPG) local web server with SQLite persistence."""

import json
import os
import random
import sqlite3
import string
from datetime import datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
DB_PATH = Path(os.environ.get("LIFERESET_DB_PATH", str(BASE_DIR / "lifereset.db")))

TRAITS = ("discipline", "focus", "strength", "wisdom", "confidence")

MUSCLES = (
    "chest",
    "shoulders",
    "back",
    "biceps",
    "triceps",
    "core",
    "quads",
    "hamstrings",
    "glutes",
    "calves",
)

ANIME_CHARACTERS = [
    {
        "id": "shadow_hunter",
        "name": "Jinwoo Voss",
        "title": "Shadow Monarch",
        "archetype": "Solo Discipline Specialist",
        "aura": "#2ea866",
        "affinity": "discipline",
        "image": "/avatars/shadow_hunter.jpg",
    },
    {
        "id": "crimson_valkyrie",
        "name": "Akira Vance",
        "title": "Crimson Valkyrie",
        "archetype": "Unbreakable Strength & Will",
        "aura": "#f43f5e",
        "affinity": "strength",
        "image": "/avatars/crimson_valkyrie.jpg",
    },
    {
        "id": "cyber_striker",
        "name": "Ren Kurosawa",
        "title": "Cyber Striker",
        "archetype": "Laser Deep-Work Tactician",
        "aura": "#8b5cf6",
        "affinity": "focus",
        "image": "/avatars/cyber_striker.jpg",
    },
    {
        "id": "titan_monk",
        "name": "Sora Kenji",
        "title": "Awakened Monk",
        "archetype": "Stoic Mind & Vitality Master",
        "aura": "#38bdf8",
        "affinity": "wisdom",
        "image": "/avatars/titan_monk.jpg",
    },
    {
        "id": "forest_ronin",
        "name": "Kuro Hayashi",
        "title": "Forest Ronin",
        "archetype": "Emerald Endurance Stalker",
        "aura": "#34d399",
        "affinity": "discipline",
        "image": "/avatars/forest_ronin.jpg",
    },
    {
        "id": "jade_kunoichi",
        "name": "Yuki Midori",
        "title": "Jade Kunoichi",
        "archetype": "Silent Focus Assassin",
        "aura": "#10b981",
        "affinity": "focus",
        "image": "/avatars/jade_kunoichi.jpg",
    },
    {
        "id": "bald_hero",
        "name": "Caped Hero",
        "title": "One-Punch Legend",
        "archetype": "100-Rep Limit Breaker",
        "aura": "#eab308",
        "affinity": "strength",
        "image": "/avatars/bald_hero.jpg",
    },
    {
        "id": "saiyan_striker",
        "name": "Kakarot Flare",
        "title": "Gravity Striker",
        "archetype": "Limitless Combat Warrior",
        "aura": "#34d399",
        "affinity": "strength",
        "image": "/avatars/saiyan_striker.jpg",
    },
    {
        "id": "taijutsu_leaf",
        "name": "Gai Senpuu",
        "title": "Eight Gates Runner",
        "archetype": "Pure Hard-Work Taijutsu",
        "aura": "#2ea866",
        "affinity": "discipline",
        "image": "/avatars/taijutsu_leaf.jpg",
    },
]

WORKOUT_TEMPLATES = [
    # ===== KETTLEBELL — UPPER BODY =====
    {
        "id": "w_kb_rop",
        "name": "Rite of Passage (RoP)",
        "category": "Kettlebell",
        "body_split": "Upper Body",
        "coach": "Pavel Tsatsouline",
        "focus": "Clean & Press Ladders • Pull-Ups • Snatch",
        "duration": "40 min",
        "difficulty": "A-Rank",
        "primary_muscles": ["shoulders", "back", "triceps", "biceps"],
        "secondary_muscles": ["core", "glutes"],
        "variants": ["Light (1-2-3)", "Medium (1-2-3-4)", "Heavy (1-2-3-4-5)"],
        "exercises": [
            {"id": "ex_kb_cp_rop", "name": "Kettlebell Clean & Press", "default_sets": 5, "default_reps": 5, "default_weight": 16, "muscles": ["shoulders", "triceps", "back"]},
            {"id": "ex_kb_pullup_rop", "name": "Pull-Ups (Ladder Pair)", "default_sets": 5, "default_reps": 5, "default_weight": 0, "muscles": ["back", "biceps"]},
            {"id": "ex_kb_snatch_rop", "name": "Kettlebell Snatch", "default_sets": 4, "default_reps": 10, "default_weight": 16, "muscles": ["shoulders", "back", "glutes"]},
        ],
    },
    {
        "id": "w_kb_upper_armor",
        "name": "KB Upper Body Armor",
        "category": "Kettlebell",
        "body_split": "Upper Body",
        "coach": "StrongFirst Style",
        "focus": "Floor Press • Row • Halo • Bottoms-Up",
        "duration": "36 min",
        "difficulty": "B-Rank",
        "primary_muscles": ["chest", "back", "shoulders", "biceps", "triceps"],
        "secondary_muscles": ["core"],
        "variants": ["Single Bell", "Double Bell", "Tempo 3-1-1"],
        "exercises": [
            {"id": "ex_kb_floorpress", "name": "KB Floor Bench Press", "default_sets": 4, "default_reps": 10, "default_weight": 16, "muscles": ["chest", "triceps", "shoulders"]},
            {"id": "ex_kb_row_single", "name": "KB Single-Arm Bent Row", "default_sets": 4, "default_reps": 12, "default_weight": 20, "muscles": ["back", "biceps"]},
            {"id": "ex_kb_halo", "name": "KB Overhead Halo Press", "default_sets": 3, "default_reps": 10, "default_weight": 12, "muscles": ["shoulders", "core"]},
            {"id": "ex_kb_curl", "name": "KB Crush-Grip Curl", "default_sets": 3, "default_reps": 12, "default_weight": 12, "muscles": ["biceps", "chest"]},
        ],
    },
    {
        "id": "w_kb_gorilla",
        "name": "KB Gorilla & Seesaw Press",
        "category": "Kettlebell",
        "body_split": "Upper Body",
        "coach": "Double KB Split",
        "focus": "Gorilla Row • Seesaw Press • Renegade Row",
        "duration": "34 min",
        "difficulty": "B-Rank",
        "primary_muscles": ["back", "shoulders", "triceps", "biceps"],
        "secondary_muscles": ["core", "chest"],
        "variants": ["Standard", "EMOM Density", "Heavy Doubles"],
        "exercises": [
            {"id": "ex_kb_gorilla", "name": "KB Gorilla Row", "default_sets": 4, "default_reps": 10, "default_weight": 16, "muscles": ["back", "biceps", "core"]},
            {"id": "ex_kb_seesaw", "name": "KB Seesaw Overhead Press", "default_sets": 4, "default_reps": 8, "default_weight": 14, "muscles": ["shoulders", "triceps"]},
            {"id": "ex_kb_renegade", "name": "KB Renegade Row", "default_sets": 3, "default_reps": 10, "default_weight": 12, "muscles": ["back", "core", "chest"]},
            {"id": "ex_kb_tricep_ext", "name": "KB Overhead Tricep Press", "default_sets": 3, "default_reps": 12, "default_weight": 12, "muscles": ["triceps"]},
        ],
    },
    {
        "id": "w_kb_snatch_test",
        "name": "100-Snatch Test Prep",
        "category": "Kettlebell",
        "body_split": "Upper Body",
        "coach": "RKC / StrongFirst",
        "focus": "KB Snatch • High Pull • Waiter Carry",
        "duration": "24 min",
        "difficulty": "S-Rank",
        "primary_muscles": ["shoulders", "back", "core"],
        "secondary_muscles": ["glutes", "hamstrings"],
        "variants": ["10/min (100 total)", "15/min Power", "Technique Light"],
        "exercises": [
            {"id": "ex_kb_snatch_prep", "name": "Kettlebell Snatch", "default_sets": 5, "default_reps": 10, "default_weight": 16, "muscles": ["shoulders", "back", "glutes"]},
            {"id": "ex_kb_highpull", "name": "KB High Pull Row", "default_sets": 3, "default_reps": 12, "default_weight": 16, "muscles": ["shoulders", "back"]},
            {"id": "ex_kb_oh_carry", "name": "KB Overhead Waiter Carry", "default_sets": 3, "default_reps": 30, "default_weight": 16, "muscles": ["shoulders", "core"]},
        ],
    },
    # ===== KETTLEBELL — LOWER BODY =====
    {
        "id": "w_kb_lower_power",
        "name": "KB Lower Body Powerhouse",
        "category": "Kettlebell",
        "body_split": "Lower Body",
        "coach": "Iron Legs Protocol",
        "focus": "Goblet Squat • Front Squat • RDL • Split Squat",
        "duration": "40 min",
        "difficulty": "A-Rank",
        "primary_muscles": ["quads", "hamstrings", "glutes", "calves"],
        "secondary_muscles": ["core"],
        "variants": ["Single Bell", "Double Bell", "Paused Reps"],
        "exercises": [
            {"id": "ex_kb_goblet_l", "name": "KB Goblet Squat", "default_sets": 4, "default_reps": 12, "default_weight": 20, "muscles": ["quads", "glutes", "core"]},
            {"id": "ex_kb_rdl_l", "name": "KB Single-Leg RDL", "default_sets": 4, "default_reps": 10, "default_weight": 16, "muscles": ["hamstrings", "glutes"]},
            {"id": "ex_kb_lunge_l", "name": "KB Bulgarian Split Squat", "default_sets": 3, "default_reps": 10, "default_weight": 16, "muscles": ["quads", "glutes"]},
            {"id": "ex_kb_calf_l", "name": "KB Standing Calf Raise", "default_sets": 4, "default_reps": 18, "default_weight": 20, "muscles": ["calves"]},
        ],
    },
    {
        "id": "w_kb_10k_swing",
        "name": "10,000 Swing Challenge Day",
        "category": "Kettlebell",
        "body_split": "Lower Body",
        "coach": "Dan John",
        "focus": "Heavy Posterior Hinge • 10-15-25-50 Swings",
        "duration": "35 min",
        "difficulty": "S-Rank",
        "primary_muscles": ["glutes", "hamstrings", "core"],
        "secondary_muscles": ["back", "quads"],
        "variants": ["250 Swings (Half)", "500 Swings (Full)", "Heavy 24-32kg"],
        "exercises": [
            {"id": "ex_kb_sw_cluster", "name": "Kettlebell Swings (Cluster)", "default_sets": 5, "default_reps": 25, "default_weight": 20, "muscles": ["glutes", "hamstrings", "core"]},
            {"id": "ex_kb_sq_pair", "name": "KB Goblet Squat (Interleaved)", "default_sets": 4, "default_reps": 5, "default_weight": 20, "muscles": ["quads", "glutes"]},
            {"id": "ex_kb_swing_fin", "name": "KB One-Arm Swing Finish", "default_sets": 4, "default_reps": 15, "default_weight": 16, "muscles": ["glutes", "hamstrings", "back"]},
        ],
    },
    {
        "id": "w_kb_hinge_builder",
        "name": "KB Posterior & Hinge Lab",
        "category": "Kettlebell",
        "body_split": "Lower Body",
        "coach": "Athletic Hinge Split",
        "focus": "Heavy Deadlift • Reverse Lunge • Swing",
        "duration": "36 min",
        "difficulty": "B-Rank",
        "primary_muscles": ["hamstrings", "glutes", "quads", "calves"],
        "secondary_muscles": ["back", "core"],
        "variants": ["Hypertrophy 12s", "Strength 6s", "Explosive"],
        "exercises": [
            {"id": "ex_kb_dl", "name": "KB Sumo Deadlift (RDL)", "default_sets": 4, "default_reps": 10, "default_weight": 24, "muscles": ["hamstrings", "glutes", "back"]},
            {"id": "ex_kb_rev_lunge", "name": "KB Reverse Lunge", "default_sets": 3, "default_reps": 12, "default_weight": 16, "muscles": ["quads", "glutes", "hamstrings"]},
            {"id": "ex_kb_sw_post", "name": "Kettlebell Swings", "default_sets": 4, "default_reps": 20, "default_weight": 20, "muscles": ["glutes", "hamstrings", "core"]},
            {"id": "ex_kb_calf_post", "name": "KB Calf Raise", "default_sets": 3, "default_reps": 20, "default_weight": 16, "muscles": ["calves"]},
        ],
    },
    # ===== KETTLEBELL — FAMOUS FULL BODY PROGRAMS =====
    {
        "id": "w_kb_ss",
        "name": "Simple & Sinister (S&S)",
        "category": "Kettlebell",
        "body_split": "Full Body",
        "coach": "Pavel Tsatsouline",
        "focus": "100 One-Arm Swings • 10 Turkish Get-Ups",
        "duration": "25 min",
        "difficulty": "A-Rank",
        "primary_muscles": ["glutes", "hamstrings", "shoulders", "core"],
        "secondary_muscles": ["back", "quads"],
        "variants": ["Simple (16-24kg)", "Sinister (32kg)", "2-Hand Starter"],
        "exercises": [
            {"id": "ex_kb_ss_swing", "name": "Kettlebell Swings (1-Arm)", "default_sets": 5, "default_reps": 20, "default_weight": 20, "muscles": ["glutes", "hamstrings", "core"]},
            {"id": "ex_kb_ss_tgu", "name": "Turkish Get-Up (per side)", "default_sets": 5, "default_reps": 2, "default_weight": 16, "muscles": ["shoulders", "core", "glutes"]},
        ],
    },
    {
        "id": "w_kb_abc",
        "name": "Armor Building Complex (ABC)",
        "category": "Kettlebell",
        "body_split": "Full Body",
        "coach": "Dan John",
        "focus": "2 Cleans • 1 Press • 3 Front Squats EMOM",
        "duration": "25 min",
        "difficulty": "S-Rank",
        "primary_muscles": ["quads", "shoulders", "back", "core"],
        "secondary_muscles": ["glutes", "triceps", "biceps"],
        "variants": ["15 Rounds EMOM", "20 Rounds EMOM", "30 Rounds Beast"],
        "exercises": [
            {"id": "ex_kb_abc_clean", "name": "KB Double Clean & Press", "default_sets": 5, "default_reps": 3, "default_weight": 16, "muscles": ["shoulders", "back", "triceps"]},
            {"id": "ex_kb_abc_sq", "name": "KB Double Front Squat", "default_sets": 5, "default_reps": 3, "default_weight": 16, "muscles": ["quads", "glutes", "core"]},
        ],
    },
    {
        "id": "w_kb_dfw",
        "name": "Dry Fighting Weight (DFW)",
        "category": "Kettlebell",
        "body_split": "Full Body",
        "coach": "Geoff Neupert",
        "focus": "Double KB Clean & Press + Front Squat Ladders",
        "duration": "30 min",
        "difficulty": "A-Rank",
        "primary_muscles": ["shoulders", "quads", "core", "back"],
        "secondary_muscles": ["triceps", "glutes"],
        "variants": ["Ladders (1-2-3)", "Sets of 3", "Sets of 5"],
        "exercises": [
            {"id": "ex_kb_dfw_cp", "name": "KB Clean & Press (Heavy)", "default_sets": 5, "default_reps": 3, "default_weight": 20, "muscles": ["shoulders", "triceps", "back"]},
            {"id": "ex_kb_dfw_sq", "name": "KB Front Squat (Goblet)", "default_sets": 5, "default_reps": 3, "default_weight": 20, "muscles": ["quads", "glutes", "core"]},
        ],
    },
    {
        "id": "w_kb_iron_cardio",
        "name": "Iron Cardio (Traveling 2s)",
        "category": "Kettlebell",
        "body_split": "Full Body",
        "coach": "Brett Jones",
        "focus": "Clean • Press • Squat Anti-Glycolytic Flow",
        "duration": "30 min",
        "difficulty": "B-Rank",
        "primary_muscles": ["quads", "shoulders", "core", "glutes"],
        "secondary_muscles": ["back", "hamstrings"],
        "variants": ["Classic 1-1-1", "Double Bell", "Traveling 2s"],
        "exercises": [
            {"id": "ex_kb_ic_clean", "name": "KB Clean & Press Flow", "default_sets": 4, "default_reps": 4, "default_weight": 16, "muscles": ["shoulders", "back", "core"]},
            {"id": "ex_kb_ic_sq", "name": "KB Goblet Squat", "default_sets": 4, "default_reps": 4, "default_weight": 16, "muscles": ["quads", "glutes", "core"]},
            {"id": "ex_kb_ic_snatch", "name": "KB Snatch Finisher", "default_sets": 3, "default_reps": 6, "default_weight": 16, "muscles": ["shoulders", "glutes", "hamstrings"]},
        ],
    },
    # ===== ANIME WORKOUTS =====
    {
        "id": "w_opm",
        "name": "One-Punch 100-Rep Protocol",
        "category": "Anime",
        "body_split": "Full Body",
        "coach": "Caped Hero",
        "focus": "100 Push-Ups • 100 Sit-Ups • 100 Squats • Run",
        "duration": "45 min",
        "difficulty": "S-Rank",
        "primary_muscles": ["chest", "core", "quads", "calves"],
        "secondary_muscles": ["shoulders", "triceps", "glutes"],
        "variants": ["50-Rep Starter", "100-Rep Standard", "Weighted Hero"],
        "exercises": [
            {"id": "ex_opm_push", "name": "Push-Ups (4×25 Hero Sets)", "default_sets": 4, "default_reps": 25, "default_weight": 0, "muscles": ["chest", "triceps", "shoulders"]},
            {"id": "ex_opm_sit", "name": "Sit-Ups (4×25 Core Sets)", "default_sets": 4, "default_reps": 25, "default_weight": 0, "muscles": ["core"]},
            {"id": "ex_opm_sq", "name": "Bodyweight Squats (4×25)", "default_sets": 4, "default_reps": 25, "default_weight": 0, "muscles": ["quads", "glutes", "hamstrings"]},
            {"id": "ex_opm_run", "name": "5km–10km Run Finish", "default_sets": 1, "default_reps": 10, "default_weight": 0, "muscles": ["calves", "quads", "hamstrings"]},
        ],
    },
    {
        "id": "w_saiyan",
        "name": "Gravity Chamber Saiyan Split",
        "category": "Anime",
        "body_split": "Full Body",
        "coach": "Gravity Striker",
        "focus": "Explosive Upper • Legs • Iron Core",
        "duration": "50 min",
        "difficulty": "A-Rank",
        "primary_muscles": ["chest", "back", "quads", "core"],
        "secondary_muscles": ["shoulders", "biceps", "triceps", "glutes"],
        "variants": ["10x Gravity", "50x Weighted", "100x Max"],
        "exercises": [
            {"id": "ex_s_push", "name": "Explosive Push-Ups", "default_sets": 4, "default_reps": 15, "default_weight": 0, "muscles": ["chest", "triceps", "shoulders"]},
            {"id": "ex_s_pull", "name": "Pull-Ups / Lat Pulldown", "default_sets": 4, "default_reps": 10, "default_weight": 60, "muscles": ["back", "biceps"]},
            {"id": "ex_s_sq", "name": "Back Squat / Goblet Squat", "default_sets": 4, "default_reps": 10, "default_weight": 80, "muscles": ["quads", "glutes", "core"]},
            {"id": "ex_s_leg", "name": "Hanging Leg Raises", "default_sets": 3, "default_reps": 15, "default_weight": 0, "muscles": ["core"]},
        ],
    },
    {
        "id": "w_eight_gates",
        "name": "Eight Gates Endurance Trial",
        "category": "Anime",
        "body_split": "Lower Body",
        "coach": "Taijutsu Master",
        "focus": "Stamina • Legs • Speed & Grit",
        "duration": "35 min",
        "difficulty": "A-Rank",
        "primary_muscles": ["quads", "calves", "glutes", "core"],
        "secondary_muscles": ["shoulders", "chest", "hamstrings"],
        "variants": ["Gate 1 (No Weights)", "Gate 4 (Weighted)", "Gate 8 (Max Reps)"],
        "exercises": [
            {"id": "ex_eg_lunge", "name": "Walking Lunges", "default_sets": 4, "default_reps": 20, "default_weight": 10, "muscles": ["quads", "glutes"]},
            {"id": "ex_eg_push", "name": "Tempo Push-Ups", "default_sets": 4, "default_reps": 20, "default_weight": 0, "muscles": ["chest", "triceps"]},
            {"id": "ex_eg_calf", "name": "Standing Calf Raises", "default_sets": 4, "default_reps": 25, "default_weight": 20, "muscles": ["calves"]},
            {"id": "ex_eg_plank", "name": "Core Plank Hold (sec)", "default_sets": 3, "default_reps": 60, "default_weight": 0, "muscles": ["core", "shoulders"]},
        ],
    },
    {
        "id": "w_solo_shadow",
        "name": "Shadow Monarch Daily Dungeon",
        "category": "Anime",
        "body_split": "Upper Body",
        "coach": "System Quest",
        "focus": "Push-Ups • Pull-Ups • Dips • Core",
        "duration": "40 min",
        "difficulty": "S-Rank",
        "primary_muscles": ["chest", "back", "triceps", "core"],
        "secondary_muscles": ["shoulders", "biceps"],
        "variants": ["E-Rank Starter", "B-Rank Striker", "S-Rank Sovereign"],
        "exercises": [
            {"id": "ex_sm_push", "name": "Push-Ups", "default_sets": 4, "default_reps": 25, "default_weight": 0, "muscles": ["chest", "triceps"]},
            {"id": "ex_sm_pull", "name": "Pull-Ups", "default_sets": 4, "default_reps": 10, "default_weight": 0, "muscles": ["back", "biceps"]},
            {"id": "ex_sm_dip", "name": "Tricep Dips", "default_sets": 3, "default_reps": 15, "default_weight": 0, "muscles": ["triceps", "chest"]},
            {"id": "ex_sm_sit", "name": "Sit-Ups", "default_sets": 4, "default_reps": 25, "default_weight": 0, "muscles": ["core"]},
        ],
    },
    # ===== GYM (BARBELL / DUMBBELL) =====
    {
        "id": "w_push",
        "name": "Push Power Protocol",
        "category": "Gym",
        "body_split": "Upper Body",
        "focus": "Chest • Shoulders • Triceps",
        "duration": "40 min",
        "difficulty": "B-Rank",
        "primary_muscles": ["chest", "shoulders", "triceps"],
        "secondary_muscles": ["core"],
        "variants": ["Strength (5×5)", "Hypertrophy (4×10)", "Dumbbell Only"],
        "exercises": [
            {"id": "ex_bench", "name": "Barbell / DB Bench Press", "default_sets": 4, "default_reps": 8, "default_weight": 60, "muscles": ["chest", "triceps", "shoulders"]},
            {"id": "ex_ohp", "name": "Overhead Shoulder Press", "default_sets": 3, "default_reps": 10, "default_weight": 35, "muscles": ["shoulders", "triceps"]},
            {"id": "ex_incline", "name": "Incline Dumbbell Fly / Press", "default_sets": 3, "default_reps": 12, "default_weight": 22, "muscles": ["chest", "shoulders"]},
            {"id": "ex_dips", "name": "Weighted Tricep Dips", "default_sets": 3, "default_reps": 12, "default_weight": 10, "muscles": ["triceps", "chest"]},
        ],
    },
    {
        "id": "w_pull",
        "name": "Pull & Back Armor",
        "category": "Gym",
        "body_split": "Upper Body",
        "focus": "Back • Biceps • Rear Delts",
        "duration": "42 min",
        "difficulty": "B-Rank",
        "primary_muscles": ["back", "biceps"],
        "secondary_muscles": ["shoulders", "core"],
        "variants": ["Heavy Rows", "Hypertrophy", "Cable Focus"],
        "exercises": [
            {"id": "ex_pullup", "name": "Pull-Ups / Lat Pulldown", "default_sets": 4, "default_reps": 8, "default_weight": 55, "muscles": ["back", "biceps"]},
            {"id": "ex_row", "name": "Barbell / Cable Row", "default_sets": 4, "default_reps": 10, "default_weight": 60, "muscles": ["back", "biceps", "shoulders"]},
            {"id": "ex_facepull", "name": "Rear Delt Face Pulls", "default_sets": 3, "default_reps": 15, "default_weight": 20, "muscles": ["shoulders", "back"]},
            {"id": "ex_curl", "name": "Incline Dumbbell Curls", "default_sets": 3, "default_reps": 12, "default_weight": 14, "muscles": ["biceps"]},
        ],
    },
    {
        "id": "w_legs",
        "name": "Titan Lower Body",
        "category": "Gym",
        "body_split": "Lower Body",
        "focus": "Quads • Hamstrings • Glutes • Calves",
        "duration": "45 min",
        "difficulty": "A-Rank",
        "primary_muscles": ["quads", "hamstrings", "glutes", "calves"],
        "secondary_muscles": ["core"],
        "variants": ["Quad Bias", "Glute / Hinge Bias", "Strength 5×5"],
        "exercises": [
            {"id": "ex_squat", "name": "Back Squat / Goblet Squat", "default_sets": 4, "default_reps": 8, "default_weight": 80, "muscles": ["quads", "glutes", "core"]},
            {"id": "ex_rdl", "name": "Romanian Deadlift", "default_sets": 3, "default_reps": 10, "default_weight": 70, "muscles": ["hamstrings", "glutes", "back"]},
            {"id": "ex_lunge", "name": "Walking Lunges", "default_sets": 3, "default_reps": 12, "default_weight": 20, "muscles": ["quads", "glutes"]},
            {"id": "ex_calf", "name": "Standing Calf Raises", "default_sets": 4, "default_reps": 15, "default_weight": 40, "muscles": ["calves"]},
        ],
    },
    # ===== CALISTHENICS =====
    {
        "id": "w_cali_upper",
        "name": "Calisthenics Upper Mastery",
        "category": "Calisthenics",
        "body_split": "Upper Body",
        "focus": "Push-Ups • Pull-Ups • Dips • Pike Press",
        "duration": "35 min",
        "difficulty": "B-Rank",
        "primary_muscles": ["chest", "back", "shoulders", "triceps"],
        "secondary_muscles": ["biceps", "core"],
        "variants": ["Beginner", "Intermediate", "Weighted Vest"],
        "exercises": [
            {"id": "ex_cu_push", "name": "Tempo Push-Ups", "default_sets": 4, "default_reps": 15, "default_weight": 0, "muscles": ["chest", "triceps"]},
            {"id": "ex_cu_pull", "name": "Pull-Ups", "default_sets": 4, "default_reps": 8, "default_weight": 0, "muscles": ["back", "biceps"]},
            {"id": "ex_cu_dip", "name": "Tricep Dips", "default_sets": 3, "default_reps": 12, "default_weight": 0, "muscles": ["triceps", "chest"]},
            {"id": "ex_cu_ohp", "name": "Overhead Shoulder Press (Pike)", "default_sets": 3, "default_reps": 10, "default_weight": 0, "muscles": ["shoulders", "triceps"]},
        ],
    },
    {
        "id": "w_core",
        "name": "Core & Athletic Engine",
        "category": "Calisthenics",
        "body_split": "Core",
        "focus": "Abs • Obliques • Mobility",
        "duration": "25 min",
        "difficulty": "C-Rank",
        "primary_muscles": ["core"],
        "secondary_muscles": ["shoulders", "quads"],
        "variants": ["15-Min Quick", "Iron Abs", "Weighted Core"],
        "exercises": [
            {"id": "ex_hangleg", "name": "Hanging Leg Raises", "default_sets": 4, "default_reps": 12, "default_weight": 0, "muscles": ["core"]},
            {"id": "ex_plank", "name": "Weighted Plank Hold (sec)", "default_sets": 3, "default_reps": 45, "default_weight": 10, "muscles": ["core", "shoulders"]},
            {"id": "ex_c_sit", "name": "Sit-Ups", "default_sets": 4, "default_reps": 20, "default_weight": 0, "muscles": ["core"]},
        ],
    },
]

DEFAULT_QUESTS = [
    {
        "id": "q_exercise",
        "title": "Run 5km / Steps Goal",
        "description": "Hit daily distance or step target",
        "pillar": "Exercise",
        "trait": "strength",
        "xp": 55,
        "difficulty": "Hard",
        "frequency": "3x/week",
        "scene": "/scenes/run.jpg",
        "scale_unit": "steps",
        "base_target": 7000,
        "step_per_week": 500,
    },
    {
        "id": "q_pushups",
        "title": "20 push-ups",
        "description": "Daily bodyweight conditioning",
        "pillar": "Exercise",
        "trait": "strength",
        "xp": 40,
        "difficulty": "Medium",
        "frequency": "Daily",
        "scene": "/scenes/pushups.jpg",
        "scale_unit": "reps",
        "base_target": 20,
        "step_per_week": 5,
    },
    {
        "id": "q_read",
        "title": "Read 20 pages",
        "description": "Read non-fiction pages or book summary",
        "pillar": "Mind",
        "trait": "wisdom",
        "xp": 35,
        "difficulty": "Easy",
        "frequency": "Daily",
        "scene": "/scenes/read.jpg",
        "scale_unit": "pages",
        "base_target": 20,
        "step_per_week": 2,
    },
    {
        "id": "q_meditate",
        "title": "Meditate 5 min",
        "description": "Guided breathing or stillness session",
        "pillar": "Mind",
        "trait": "confidence",
        "xp": 30,
        "difficulty": "Easy",
        "frequency": "Daily",
        "scene": "/scenes/meditate.jpg",
        "scale_unit": "min",
        "base_target": 5,
        "step_per_week": 1,
    },
    {
        "id": "q_focus",
        "title": "Deep Work 25 min",
        "description": "Phone-free focus sprint",
        "pillar": "Mind",
        "trait": "focus",
        "xp": 45,
        "difficulty": "Medium",
        "frequency": "Daily",
        "scene": "/scenes/focus_desk.jpg",
        "scale_unit": "min",
        "base_target": 25,
        "step_per_week": 5,
    },
    {
        "id": "q_water",
        "title": "Hydration 2.5L",
        "description": "Drink 2.5L of water today",
        "pillar": "Water",
        "trait": "discipline",
        "xp": 25,
        "difficulty": "Easy",
        "frequency": "Daily",
        "scene": "/scenes/water.jpg",
        "scale_unit": "L",
        "base_target": 2.0,
        "step_per_week": 0.2,
    },
    {
        "id": "q_detox",
        "title": "Screen Time Detox",
        "description": "Keep social media under cap",
        "pillar": "Screen Time",
        "trait": "confidence",
        "xp": 35,
        "difficulty": "Medium",
        "frequency": "Daily",
        "scene": "/scenes/rogue_hero.jpg",
        "scale_unit": "hrs max",
        "base_target": 2.5,
        "step_per_week": -0.15,
    },
    {
        "id": "q_hygiene",
        "title": "Morning Cold Shower",
        "description": "Morning hygiene & space reset",
        "pillar": "Hygiene",
        "trait": "discipline",
        "xp": 25,
        "difficulty": "Easy",
        "frequency": "Daily",
        "scene": "/scenes/cold_shower.jpg",
        "scale_unit": "min",
        "base_target": 10,
        "step_per_week": 1,
    },
    {
        "id": "q_sleep",
        "title": "Lights Out Sleep",
        "description": "Log sleep & wake on schedule",
        "pillar": "Sleep",
        "trait": "discipline",
        "xp": 30,
        "difficulty": "Medium",
        "frequency": "Daily",
        "scene": "/scenes/sleep.jpg",
        "scale_unit": "hrs",
        "base_target": 7.5,
        "step_per_week": 0.0,
    },
]

ACHIEVEMENTS = [
    {"id": "a_first_quest", "title": "First Blood", "desc": "Complete your very first daily quest", "scene": "/scenes/run.jpg"},
    {"id": "a_day1", "title": "Day 1 Awakened", "desc": "Complete Day 1 of the 66-Day Reset", "scene": "/scenes/rogue_hero.jpg"},
    {"id": "a_streak_7", "title": "7-Day Flame", "desc": "Reach a 7-day consistency streak", "scene": "/scenes/pushups.jpg"},
    {"id": "a_steps_8k", "title": "5K Strider", "desc": "Log 8,000+ steps in a single day", "scene": "/scenes/run.jpg"},
    {"id": "a_workout_1", "title": "Iron Awakened", "desc": "Finish a live tracked workout session", "scene": "/scenes/pull_workout.jpg"},
    {"id": "a_nutrition", "title": "Clean Fuel", "desc": "Log a meal in the AI Calorie Tracker", "scene": "/scenes/nutrition.jpg"},
    {"id": "a_scholar", "title": "Window Scholar", "desc": "Read a curated book summary", "scene": "/scenes/read.jpg"},
    {"id": "a_health_sync", "title": "Bio-Linked", "desc": "Sync data from Google Health / Fitbit", "scene": "/scenes/meditate.jpg"},
    {"id": "a_focus_monk", "title": "Zen Monk", "desc": "Complete a meditation or deep work session", "scene": "/scenes/meditate.jpg"},
    {"id": "a_hard_day", "title": "Hard Mode Clear", "desc": "Clear a day with Hard Mode enabled", "scene": "/scenes/rogue_hero.jpg"},
    {"id": "a_week_1", "title": "Week 1 Complete", "desc": "Reach Day 7 of your 66-day protocol", "scene": "/scenes/read.jpg"},
    {"id": "a_level_5", "title": "Level 5 Hunter", "desc": "Reach Profile Level 5", "scene": "/scenes/focus_desk.jpg"},
]

RIVAL_TEMPLATES = [
    {"id": "r1", "name": "Dmitri", "flag": "🇮🇹", "goal": "Save $800", "avatar_id": "cyber_striker", "avatar": "DM", "base_xp": 1820, "delta_xp": 110, "streak": 8, "hard_mode": True},
    {"id": "r2", "name": "Priya", "flag": "🇨🇦", "goal": "Meditate 15 min daily", "avatar_id": "shadow_hunter", "avatar": "PR", "base_xp": 1760, "delta_xp": 60, "streak": 15, "hard_mode": False},
    {"id": "r3", "name": "Asa", "flag": "🇹🇷", "goal": "Beat my deadlift PR", "avatar_id": "titan_monk", "avatar": "AS", "base_xp": 1640, "delta_xp": 80, "streak": 4, "hard_mode": True},
    {"id": "r4", "name": "Nils", "flag": "🇺🇸", "goal": "Read 20 pages daily", "avatar_id": "crimson_valkyrie", "avatar": "NL", "base_xp": 1410, "delta_xp": 40, "streak": 11, "hard_mode": True},
    {"id": "r5", "name": "Mina", "flag": "🇹🇷", "goal": "No alcohol all 66 days", "avatar_id": "crimson_valkyrie", "avatar": "MN", "base_xp": 1120, "delta_xp": 110, "streak": 18, "hard_mode": False},
    {"id": "r6", "name": "Kael", "flag": "🇯🇵", "goal": "Run a sub-25 5K", "avatar_id": "shadow_hunter", "avatar": "KL", "base_xp": 680, "delta_xp": 55, "streak": 6, "hard_mode": True},
]


def xp_for_level(level: int) -> int:
    return 100 + (level - 1) * 50


def compute_level_info(total_xp: int) -> dict:
    remaining = max(0, int(total_xp))
    level = 1
    while remaining >= xp_for_level(level):
        remaining -= xp_for_level(level)
        level += 1
    needed = xp_for_level(level)
    titles = [
        (1, "E-Rank Initiate"),
        (3, "D-Rank Awakened"),
        (6, "C-Rank Striker"),
        (10, "B-Rank Vanguard"),
        (15, "A-Rank Titan"),
        (22, "S-Rank Sovereign"),
        (30, "Monarch"),
    ]
    rank_title = titles[0][1]
    for min_lv, title in titles:
        if level >= min_lv:
            rank_title = title
    return {
        "level": level,
        "level_xp": remaining,
        "next_level_xp": needed,
        "rank_title": rank_title,
    }


def compute_season_tier(total_xp: int) -> dict:
    tiers = [
        (0, "Bronze", "#cd7f32"),
        (300, "Silver", "#cbd5e1"),
        (800, "Gold", "#4ca875"),
        (1500, "Emerald", "#10b981"),
        (2500, "Diamond", "#38bdf8"),
        (4000, "Apex", "#2ea866"),
    ]
    tier_name, color = tiers[0][1], tiers[0][2]
    next_threshold = tiers[1][0]
    for idx, (threshold, name, hex_color) in enumerate(tiers):
        if total_xp >= threshold:
            tier_name = name
            color = hex_color
            next_threshold = tiers[idx + 1][0] if idx + 1 < len(tiers) else None
    return {"name": tier_name, "color": color, "next_xp": next_threshold}


HEALTH_INBOX_DIR = BASE_DIR / "health_inbox"

HEALTH_REWARDS = [
    {"id": "hr_steps_7k", "title": "Stride Bonus", "desc": "7,500+ Steps Synced", "xp": 30, "trait": "strength", "stat": 2, "icon": "👟"},
    {"id": "hr_steps_10k", "title": "10K Hunter Milestone", "desc": "10,000+ Steps Synced", "xp": 60, "trait": "strength", "stat": 3, "icon": "⚡"},
    {"id": "hr_sleep_7h", "title": "Deep Recovery Bonus", "desc": "7.5h+ Quality Sleep", "xp": 35, "trait": "confidence", "stat": 2, "icon": "🌙"},
    {"id": "hr_rhr_60", "title": "Iron Heart Efficiency", "desc": "Resting HR ≤ 60 bpm", "xp": 40, "trait": "discipline", "stat": 2, "icon": "🫀"},
    {"id": "hr_kcal_300", "title": "Furnace Burn Bonus", "desc": "300+ Active kcal Burned", "xp": 35, "trait": "strength", "stat": 2, "icon": "🔥"},
]

# 22 distinct challenge archetypes cycled and progressively scaled across all 66 days
CHALLENGE_ARCHETYPES = [
    ("Zero-Scroll Morning", "Stay off social feeds after waking", "Screen Time", "discipline", "/scenes/rogue_hero.jpg", 30, 15, "min"),
    ("Bodyweight Squat Ladder", "Complete controlled bodyweight squats", "Exercise", "strength", "/scenes/pushups.jpg", 25, 15, "reps"),
    ("Cold Shower Finisher", "End shower with cold water exposure", "Hygiene", "confidence", "/scenes/water.jpg", 30, 20, "sec"),
    ("Sunlight Walk Protocol", "Outdoor brisk walk without headphones", "Exercise", "wisdom", "/scenes/run.jpg", 12, 8, "min"),
    ("Clutter & Desk Reset", "Clear workspace and organize tomorrow", "Hygiene", "discipline", "/scenes/focus_desk.jpg", 10, 5, "min"),
    ("Deep Reading Sprint", "Uninterrupted non-fiction study block", "Mind", "wisdom", "/scenes/read.jpg", 15, 10, "pages"),
    ("Core Plank Endurance", "Accumulate strict plank hold time", "Exercise", "strength", "/scenes/pushups.jpg", 60, 30, "sec"),
    ("Zero Added Sugar Day", "Clean whole-food fuel all day", "Exercise", "discipline", "/scenes/water.jpg", 1, 0, "day"),
    ("Box Breathing Reset", "Calm nervous system breathwork", "Mind", "confidence", "/scenes/meditate.jpg", 5, 3, "min"),
    ("No-Phone Deep Focus", "Phone in another room during work", "Mind", "focus", "/scenes/focus_desk.jpg", 30, 20, "min"),
    ("Evening Digital Sunset", "Screens off before bedtime", "Sleep", "discipline", "/scenes/sleep.jpg", 30, 15, "min"),
    ("Push-Up AMRAP Burst", "Complete crisp push-up reps today", "Exercise", "strength", "/scenes/pushups.jpg", 25, 15, "reps"),
    ("Hydration Front-Load", "Drink morning water within 20m of waking", "Water", "discipline", "/scenes/water.jpg", 500, 250, "ml"),
    ("Mobility & Stretch Flow", "Full-body joint mobility routine", "Exercise", "confidence", "/scenes/meditate.jpg", 10, 5, "min"),
    ("Journal 3 Wins & Lessons", "Write evening reflection notes", "Mind", "wisdom", "/scenes/read.jpg", 3, 2, "entries"),
    ("Stair / Hill Climb", "Extra vertical steps or brisk stairs", "Exercise", "strength", "/scenes/run.jpg", 8, 6, "floors"),
    ("Single-Task Sprint", "Zero tab-switching work interval", "Mind", "focus", "/scenes/focus_desk.jpg", 35, 20, "min"),
    ("Posture & Walk Break", "Hourly standing & walk reset", "Exercise", "discipline", "/scenes/run.jpg", 4, 2, "breaks"),
    ("Gratitude & Composure", "Mindful breathing + zero complaining", "Mind", "confidence", "/scenes/meditate.jpg", 1, 0, "day"),
    ("High-Protein Target", "Hit clean protein fuel milestone", "Exercise", "strength", "/scenes/water.jpg", 100, 20, "g"),
    ("Early Lights-Out Lock", "In bed on time with dark room", "Sleep", "discipline", "/scenes/sleep.jpg", 7.5, 0.5, "hrs"),
    ("Phase Boss Gauntlet", "Complete full daily stack + extra steps", "Exercise", "confidence", "/scenes/rogue_hero.jpg", 8000, 2000, "steps"),
]


def get_daily_challenge(day: int) -> dict:
    """Return a unique, progressively harder daily challenge for each of Days 1..66."""
    d = max(1, min(66, int(day)))
    phase = 1 if d <= 22 else (2 if d <= 44 else 3)
    idx = (d - 1) % len(CHALLENGE_ARCHETYPES)
    base_title, desc, pillar, trait, scene, base_val, step_per_phase, unit = CHALLENGE_ARCHETYPES[idx]
    target = base_val + (phase - 1) * step_per_phase
    if isinstance(base_val, float):
        target = round(target, 1)
    else:
        target = int(round(target))

    phase_tag = ["Phase I", "Phase II", "Phase III"][phase - 1]
    if d == 66:
        base_title = "Sovereign Ascension Finale"
        desc = "Complete full 66-day stack + peak steps"
        target = 12000
        unit = "steps"

    return {
        "id": f"q_challenge_d{d}",
        "title": f"Day {d} Challenge: {base_title}",
        "description": f"{phase_tag} • {desc}",
        "pillar": pillar,
        "trait": trait,
        "xp": 55 + phase * 20 + (d // 7) * 5,
        "difficulty": f"Phase {phase}",
        "frequency": f"Day {d} Exclusive",
        "scene": scene,
        "scaled_target": target,
        "scale_unit": unit,
        "is_daily_challenge": True,
        "custom": False,
    }


def make_friend_code() -> str:
    suffix = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"LR-{suffix}"


def default_muscle_state() -> dict:
    return {
        m: {"exhaustion": 0, "last_trained_day": None, "total_sets": 0}
        for m in MUSCLES
    }


def default_state() -> dict:
    return {
        "onboarded": False,
        "profile": {
            "name": "Challenger",
            "avatar_id": "shadow_hunter",
            "goal": "Total Overhaul",
            "friend_code": make_friend_code(),
            "hard_mode": False,
            "character_mode": True,
            "daily_water_target_ml": 2500,
            "daily_steps_target": 8000,
            "daily_calorie_target": 2200,
            "daily_screen_limit_hrs": 2.5,
            "baseline_answers": {},
            "strengths": [],
            "blind_spots": [],
        },
        "progress": {
            "current_day": 1,
            "total_xp": 0,
            "streak": 0,
            "best_streak": 0,
            "hard_mode_penalties": 0,
            "completed_days": [],
            "missed_days": [],
            "last_card_claimed_day": 0,
        },
        "stats": {trait: 20 for trait in TRAITS},
        "day1_stats": {trait: 20 for trait in TRAITS},
        "quests": [dict(q, custom=False) for q in DEFAULT_QUESTS],
        "day_completions": {},
        "day_skipped": {},
        "wellness": {
            "water_ml": 0,
            "steps": 0,
            "distance_km": 0.0,
            "active_kcal": 0,
            "heart_rate_bpm": 68,
            "resting_hr_bpm": 60,
            "sleep_logs": [],
            "workouts": [],
            "workout_sessions": [],
            "exercise_memory": {},
            "muscle_fatigue": default_muscle_state(),
            "meals": [],
            "focus_minutes": 0,
            "focus_sessions": 0,
            "meditation_minutes": 0,
            "health_sync": {
                "connected": False,
                "auto_sync_enabled": True,
                "provider": "Google Health / Fitbit",
                "webhook_url": "",
                "last_synced_at": None,
                "auto_ticked_quests": [],
                "sync_history": [],
            },
            "health_rewards_claimed": {},
        },
        "blocked_apps": ["Instagram", "TikTok", "YouTube Shorts", "X / Twitter", "Reddit"],
        "unlocked_cards": ["c_disc_1"],
        "unlocked_achievements": [],
        "read_books": [],
        "friends": [
            {"id": "f_demo", "name": "Alex Mercer", "code": "LR-9A2F", "xp": 540, "streak": 11, "nudged": False}
        ],
        "activity_log": [],
        "updated_at": datetime.utcnow().isoformat() + "Z",
    }


def get_conn(db_path: Path = None) -> sqlite3.Connection:
    target = db_path or DB_PATH
    conn = sqlite3.connect(str(target))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path = None) -> None:
    target = db_path or DB_PATH
    conn = get_conn(target)
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS app_state (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                state_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        row = conn.execute("SELECT state_json FROM app_state WHERE id = 1").fetchone()
        if row is None:
            initial = default_state()
            conn.execute(
                "INSERT INTO app_state (id, state_json, updated_at) VALUES (1, ?, ?)",
                (json.dumps(initial), initial["updated_at"]),
            )
        conn.commit()
    finally:
        conn.close()


def infer_quest_scene(quest: dict) -> str:
    """Match a quest to its most fitting anime scene by ID, title, or pillar."""
    qid = quest.get("id", "")
    default_by_id = {q["id"]: q["scene"] for q in DEFAULT_QUESTS}
    if qid in default_by_id:
        return default_by_id[qid]
    text = f"{quest.get('title', '')} {quest.get('description', '')} {quest.get('pillar', '')}".lower()
    if any(k in text for k in ("shower", "cold")):
        return "/scenes/cold_shower.jpg"
    if any(k in text for k in ("water", "hydrat", "drink")):
        return "/scenes/water.jpg"
    if any(k in text for k in ("protein", "meal", "food", "calorie", "nutrition", "sugar")):
        return "/scenes/nutrition.jpg"
    if any(k in text for k in ("pull", "back", "row")):
        return "/scenes/pull_workout.jpg"
    if any(k in text for k in ("push", "bench", "lift", "strength", "gym", "workout", "condition")):
        return "/scenes/pushups.jpg"
    if any(k in text for k in ("run", "step", "walk", "km", "cardio", "jog")):
        return "/scenes/run.jpg"
    if any(k in text for k in ("read", "book", "page", "knowledge", "learn")):
        return "/scenes/read.jpg"
    if any(k in text for k in ("meditat", "breath", "zen", "calm")):
        return "/scenes/meditate.jpg"
    if any(k in text for k in ("sleep", "bed", "lights out", "wake")):
        return "/scenes/sleep.jpg"
    if any(k in text for k in ("detox", "screen", "phone", "dopamine", "scroll")):
        return "/scenes/rogue_hero.jpg"
    return "/scenes/focus_desk.jpg"


def _migrate_state(state: dict) -> dict:
    base = default_state()
    for k, v in base["profile"].items():
        state.setdefault("profile", {}).setdefault(k, v)
    for k, v in base["wellness"].items():
        state.setdefault("wellness", {}).setdefault(k, v)
    for m, mv in default_muscle_state().items():
        state["wellness"]["muscle_fatigue"].setdefault(m, mv)
    state.setdefault("unlocked_achievements", [])
    state.setdefault("day_skipped", {})
    state.setdefault("day1_stats", dict(state.get("stats", {t: 20 for t in TRAITS})))
    state["wellness"].setdefault("health_rewards_claimed", {})
    state["wellness"]["health_sync"].setdefault("auto_sync_enabled", True)
    state["wellness"]["health_sync"].setdefault("webhook_url", "")

    # Migrate legacy v1 quest IDs (`q_workout` -> `q_exercise`) and backfill scenes/frequency
    default_by_id = {q["id"]: q for q in DEFAULT_QUESTS}
    existing_ids = set()
    for q in state.get("quests", []):
        if q.get("id") == "q_workout":
            q["id"] = "q_exercise"
        qid = q.get("id")
        existing_ids.add(qid)
        if qid in default_by_id:
            for field in ("pillar", "frequency", "difficulty", "scale_unit", "base_target", "step_per_week"):
                q.setdefault(field, default_by_id[qid][field])
            q["scene"] = default_by_id[qid]["scene"]
            if qid == "q_exercise" and q.get("title") == "Daily Steps & Workout":
                q["title"] = default_by_id[qid]["title"]
    for req_id in ("q_hygiene", "q_pushups", "q_meditate"):
        if req_id not in existing_ids and state.get("quests") is not None:
            state["quests"].append(dict(default_by_id[req_id], custom=False))
    for day_key, ids in state.get("day_completions", {}).items():
        if "q_workout" in ids:
            state["day_completions"][day_key] = [
                "q_exercise" if qid == "q_workout" else qid for qid in ids
            ]
    return state


def load_state(db_path: Path = None) -> dict:
    target = db_path or DB_PATH
    init_db(target)
    conn = get_conn(target)
    try:
        row = conn.execute("SELECT state_json FROM app_state WHERE id = 1").fetchone()
        return _migrate_state(json.loads(row["state_json"]))
    finally:
        conn.close()


def save_state(state: dict, db_path: Path = None) -> dict:
    target = db_path or DB_PATH
    state["updated_at"] = datetime.utcnow().isoformat() + "Z"
    conn = get_conn(target)
    try:
        conn.execute(
            "INSERT OR REPLACE INTO app_state (id, state_json, updated_at) VALUES (1, ?, ?)",
            (json.dumps(state), state["updated_at"]),
        )
        conn.commit()
    finally:
        conn.close()
    return enrich_state(state)


def log_event(state: dict, text: str, kind: str = "info") -> None:
    entry = {
        "day": state["progress"]["current_day"],
        "text": text,
        "kind": kind,
        "ts": datetime.utcnow().isoformat() + "Z",
    }
    state["activity_log"] = [entry] + state.get("activity_log", [])[:29]


def unlock_achievement(state: dict, ach_id: str) -> None:
    unlocked = state.setdefault("unlocked_achievements", [])
    if ach_id not in unlocked:
        unlocked.append(ach_id)
        ach = next((a for a in ACHIEVEMENTS if a["id"] == ach_id), None)
        if ach:
            log_event(state, f"Achievement Unlocked: {ach['title']}", "milestone")


def add_xp_and_stat(state: dict, xp: int, trait: str = None, stat_gain: int = 0) -> dict:
    before_level = compute_level_info(state["progress"]["total_xp"])["level"]
    state["progress"]["total_xp"] = max(0, state["progress"]["total_xp"] + xp)
    if trait in state["stats"] and stat_gain != 0:
        state["stats"][trait] = max(5, min(100, state["stats"][trait] + stat_gain))
    after_level = compute_level_info(state["progress"]["total_xp"])["level"]
    return {"leveled_up": after_level > before_level, "new_level": after_level}


def recover_muscles(state: dict, recovery_amount: int) -> None:
    fatigue = state["wellness"]["muscle_fatigue"]
    for m in MUSCLES:
        cur = fatigue[m]["exhaustion"]
        fatigue[m]["exhaustion"] = max(0, cur - recovery_amount)


def apply_muscle_load(state: dict, primary: list, secondary: list = None, sets_count: int = 3) -> None:
    fatigue = state["wellness"]["muscle_fatigue"]
    cur_day = state["progress"]["current_day"]
    for m in primary:
        if m in fatigue:
            gain = min(45, max(12, sets_count * 7))
            fatigue[m]["exhaustion"] = min(100, fatigue[m]["exhaustion"] + gain)
            fatigue[m]["last_trained_day"] = cur_day
            fatigue[m]["total_sets"] = fatigue[m].get("total_sets", 0) + sets_count
    for m in (secondary or []):
        if m in fatigue:
            gain = min(25, max(6, sets_count * 3))
            fatigue[m]["exhaustion"] = min(100, fatigue[m]["exhaustion"] + gain)
            fatigue[m]["last_trained_day"] = cur_day


def compute_workout_recommendations(state: dict) -> list:
    fatigue = state["wellness"]["muscle_fatigue"]
    recs = []
    for tpl in WORKOUT_TEMPLATES:
        targets = tpl["primary_muscles"]
        avg_recovery = sum(100 - fatigue[m]["exhaustion"] for m in targets) / max(1, len(targets))
        readiness = int(round(avg_recovery))
        if readiness >= 85:
            status = "Optimal — Fresh Muscles"
        elif readiness >= 60:
            status = "Ready — Light Fatigue"
        else:
            status = "Recovering — High Fatigue"
        # Pre-fill exercises with remembered weight/reps from previous workouts
        memory = state["wellness"].get("exercise_memory", {})
        exercises = []
        for ex in tpl["exercises"]:
            prev = memory.get(ex["id"])
            exercises.append(
                {
                    **ex,
                    "last_weight": prev["weight"] if prev else ex["default_weight"],
                    "last_reps": prev["reps"] if prev else ex["default_reps"],
                    "last_day": prev["day"] if prev else None,
                }
            )
        recs.append(
            {
                **tpl,
                "readiness": readiness,
                "status": status,
                "exercises": exercises,
            }
        )
    recs.sort(key=lambda r: r["readiness"], reverse=True)
    return recs


def compute_aura_tier(total_xp: int, level: int, stats: dict) -> dict:
    """Compute anime avatar power level and evolving aura tier from XP & RPG stats."""
    xp = max(0, int(total_xp))
    stat_sum = sum(int(v) for v in (stats or {}).values())
    power_level = xp + stat_sum * 15 + level * 120
    tiers = [
        (0, 1, "Dormant Spark", "#2ea866"),
        (250, 2, "Awakened Flame", "#34d399"),
        (800, 3, "Surge Aura", "#10b981"),
        (1800, 4, "Sovereign Power", "#4ade80"),
        (3500, 5, "Monarch Transcendent", "#86efac"),
    ]
    current = tiers[0]
    next_xp = tiers[1][0]
    for idx, t in enumerate(tiers):
        if xp >= t[0]:
            current = t
            next_xp = tiers[idx + 1][0] if idx + 1 < len(tiers) else None
    base_xp = current[0]
    pct = 100 if next_xp is None else min(100, int(round(((xp - base_xp) / max(1, next_xp - base_xp)) * 100)))
    return {
        "tier": current[1],
        "name": current[2],
        "color": current[3],
        "power_level": power_level,
        "next_xp": next_xp,
        "progress_pct": pct,
    }


def evaluate_health_directives(state: dict) -> dict:
    """Generate adaptive daily tasks or penalties based on Fitbit Air / Google Health data."""
    cur_day = state["progress"]["current_day"]
    day_key = str(cur_day)
    w = state["wellness"]
    target_cal = state["profile"].get("daily_calorie_target", 2200)
    today_meals = [m for m in w.get("meals", []) if m.get("day") == cur_day]
    cal_in = sum(m.get("calories", 0) for m in today_meals)
    steps = w.get("steps", 0)
    rhr = w.get("resting_hr_bpm", 60)
    today_sleep = next((s["hours"] for s in w.get("sleep_logs", []) if s.get("day") == cur_day), None)
    synced = bool(w.get("health_sync", {}).get("connected"))

    directives = []
    penalty_xp_total = 0
    if synced and steps < 4000:
        directives.append({
            "id": f"hd_low_steps_d{cur_day}",
            "kind": "penalty",
            "title": "Penalty Walk: +3,000 Extra Steps",
            "description": f"Low activity detected ({steps:,} steps). Clear penalty to recover discipline.",
            "reason": f"Steps below 4,000 ({steps:,})",
            "trait": "discipline",
            "pillar": "Exercise",
            "xp": 45,
            "xp_penalty": -20,
            "difficulty": "Penalty",
            "frequency": "Today Only",
            "scene": "/scenes/run.jpg",
            "scaled_target": 3000,
            "scale_unit": "extra steps",
        })
        penalty_xp_total += 20

    if today_sleep is not None and today_sleep < 6.0:
        directives.append({
            "id": f"hd_sleep_debt_d{cur_day}",
            "kind": "penalty",
            "title": "Sleep Debt Recovery: 15m Breathwork / Nap",
            "description": f"Only {today_sleep}h sleep logged. Reset recovery before heavy training.",
            "reason": f"Sleep below 6.0h ({today_sleep}h)",
            "trait": "confidence",
            "pillar": "Sleep",
            "xp": 35,
            "xp_penalty": -15,
            "difficulty": "Penalty",
            "frequency": "Today Only",
            "scene": "/scenes/sleep.jpg",
            "scaled_target": 15,
            "scale_unit": "min reset",
        })
        penalty_xp_total += 15

    if cal_in > target_cal + 400:
        surplus = cal_in - target_cal
        directives.append({
            "id": f"hd_cal_surplus_d{cur_day}",
            "kind": "penalty",
            "title": "Surplus Burn: 20m Walk / 200 Active kcal",
            "description": f"Calorie intake +{surplus} kcal above target ({cal_in}/{target_cal}).",
            "reason": f"Surplus +{surplus} kcal",
            "trait": "strength",
            "pillar": "Exercise",
            "xp": 50,
            "xp_penalty": -25,
            "difficulty": "Penalty",
            "frequency": "Today Only",
            "scene": "/scenes/pushups.jpg",
            "scaled_target": 200,
            "scale_unit": "kcal burn",
        })
        penalty_xp_total += 25

    if synced and rhr > 72:
        directives.append({
            "id": f"hd_high_rhr_d{cur_day}",
            "kind": "recovery",
            "title": "Cardiac Reset: 5m Breathing + 500ml Water",
            "description": f"Elevated Resting HR ({rhr} bpm). Prioritize parasympathetic recovery.",
            "reason": f"Resting HR {rhr} bpm > 72",
            "trait": "wisdom",
            "pillar": "Mind",
            "xp": 30,
            "xp_penalty": 0,
            "difficulty": "Recovery",
            "frequency": "Today Only",
            "scene": "/scenes/meditate.jpg",
            "scaled_target": 5,
            "scale_unit": "min calm",
        })

    w.setdefault("health_directives", {})[day_key] = directives
    return {"directives": directives, "penalty_xp_total": penalty_xp_total}


def enrich_state(state: dict) -> dict:
    enriched = json.loads(json.dumps(state))
    day = enriched["progress"]["current_day"]
    week = (day - 1) // 7
    total_xp = enriched["progress"]["total_xp"]
    today_meals = [m for m in enriched["wellness"].get("meals", []) if m.get("day") == day]
    calories_today = sum(m.get("calories", 0) for m in today_meals)
    protein_today = sum(m.get("protein", 0) for m in today_meals)
    carbs_today = sum(m.get("carbs", 0) for m in today_meals)
    fat_today = sum(m.get("fat", 0) for m in today_meals)
    base_bmr = 1800
    active_kcal = int(enriched["wellness"].get("active_kcal", 0))
    calories_burned_total = base_bmr + active_kcal
    net_calories = calories_today - calories_burned_total
    lv_info = compute_level_info(total_xp)
    aura_info = compute_aura_tier(total_xp, lv_info["level"], enriched["stats"])
    directives_info = evaluate_health_directives(enriched)

    avatar_id = enriched["profile"].get("avatar_id", "shadow_hunter")
    avatar = next((a for a in ANIME_CHARACTERS if a["id"] == avatar_id), ANIME_CHARACTERS[0])

    # Build muscle recovery map (exhaustion vs recovery %)
    fatigue = enriched["wellness"]["muscle_fatigue"]
    muscle_map = {}
    for m, info in fatigue.items():
        exh = info["exhaustion"]
        rec = 100 - exh
        muscle_map[m] = {
            "exhaustion": exh,
            "recovery": rec,
            "last_trained_day": info.get("last_trained_day"),
            "total_sets": info.get("total_sets", 0),
        }

    total_tasks_done = sum(len(v) for v in enriched.get("day_completions", {}).values())
    daily_xp_bars = []
    for d in range(1, min(21, day + 1)):
        cnt = len(enriched.get("day_completions", {}).get(str(d), []))
        daily_xp_bars.append({"day": d, "xp": cnt * 35 + (40 if d in enriched["progress"]["completed_days"] else 0)})

    enriched["computed"] = {
        "api_version": 2,
        "level_info": lv_info,
        "aura": aura_info,
        "season_tier": compute_season_tier(total_xp),
        "week": week + 1,
        "phase": 1 if day <= 22 else (2 if day <= 44 else 3),
        "program_pct": min(100, round((len(enriched["progress"]["completed_days"]) / 66) * 100)),
        "calories_today": calories_today,
        "calories_burned_total": calories_burned_total,
        "active_kcal": active_kcal,
        "base_bmr": base_bmr,
        "net_calories": net_calories,
        "protein_today": protein_today,
        "carbs_today": carbs_today,
        "fat_today": fat_today,
        "health_directives": directives_info["directives"],
        "health_penalty_xp": directives_info["penalty_xp_total"],
        "total_tasks_done": total_tasks_done,
        "daily_xp_bars": daily_xp_bars,
        "achievements_catalog": ACHIEVEMENTS,
        "health_rewards_catalog": HEALTH_REWARDS,
        "health_rewards_today": enriched["wellness"].get("health_rewards_claimed", {}).get(str(day), []),
        "daily_challenge": get_daily_challenge(day),
        "avatar": avatar,
        "anime_characters": ANIME_CHARACTERS,
        "muscle_map": muscle_map,
        "workout_recommendations": compute_workout_recommendations(enriched),
    }

    completed_today = set(enriched["day_completions"].get(str(day), []))
    skipped_today = set(enriched.get("day_skipped", {}).get(str(day), []))
    scaled_quests = []

    # Prepend any adaptive Fitbit / Google Health penalty or recovery tasks
    for hd in directives_info["directives"]:
        item = dict(hd)
        item["scaled_xp"] = item["xp"]
        item["completed"] = item["id"] in completed_today
        item["skipped"] = item["id"] in skipped_today
        item["is_health_directive"] = True
        item["quest_streak"] = 0
        scaled_quests.append(item)

    # Prepend today's unique 66-day progressive challenge
    dc = get_daily_challenge(day)
    dc["scaled_xp"] = dc["xp"]
    dc["completed"] = dc["id"] in completed_today
    dc["skipped"] = dc["id"] in skipped_today
    dc["quest_streak"] = enriched["progress"]["streak"] + (1 if dc["completed"] else 0)
    scaled_quests.append(dc)

    for q in enriched["quests"]:
        item = dict(q)
        if "base_target" in item and "step_per_week" in item:
            raw_target = item["base_target"] + week * item["step_per_week"]
            if item["id"] == "q_detox":
                raw_target = max(1.0, round(raw_target, 1))
            elif isinstance(item["base_target"], float):
                raw_target = round(raw_target, 1)
            else:
                raw_target = int(round(raw_target))
            item["scaled_target"] = raw_target
        item["scaled_xp"] = int(item["xp"] + week * 5)
        item["completed"] = item["id"] in completed_today
        item["skipped"] = item["id"] in skipped_today
        item["scene"] = infer_quest_scene(item)
        item.setdefault("frequency", "Daily")
        item["quest_streak"] = enriched["progress"]["streak"] + (2 if item["completed"] else 0)
        scaled_quests.append(item)
    enriched["computed"]["today_quests"] = scaled_quests

    player_row = {
        "id": "player",
        "name": f"{enriched['profile']['name']}",
        "flag": "⚡",
        "goal": enriched["profile"]["goal"],
        "avatar": (enriched["profile"]["name"][:2] or "YO").upper(),
        "avatar_image": avatar["image"],
        "xp": total_xp,
        "delta_xp": len(completed_today) * 35,
        "streak": enriched["progress"]["streak"],
        "hard_mode": enriched["profile"]["hard_mode"],
        "is_player": True,
        "tier": compute_season_tier(total_xp),
    }
    board = [player_row]
    for r in RIVAL_TEMPLATES:
        xp_val = r["base_xp"] + (day - 1) * 18
        r_avatar = next((a for a in ANIME_CHARACTERS if a["id"] == r["avatar_id"]), ANIME_CHARACTERS[0])
        board.append(
            {
                "id": r["id"],
                "name": r["name"],
                "flag": r.get("flag", "🌍"),
                "goal": r.get("goal", "66-Day Reset"),
                "avatar": r["avatar"],
                "avatar_image": r_avatar["image"],
                "xp": xp_val,
                "delta_xp": r.get("delta_xp", 40),
                "streak": r["streak"] + (day // 3),
                "hard_mode": r["hard_mode"],
                "is_player": False,
                "tier": compute_season_tier(xp_val),
            }
        )
    board.sort(key=lambda x: x["xp"], reverse=True)
    for idx, row in enumerate(board, start=1):
        row["rank"] = idx
    enriched["computed"]["leaderboard"] = board
    return enriched


def apply_onboarding(state: dict, payload: dict) -> dict:
    name = (payload.get("name") or "Challenger").strip()[:28] or "Challenger"
    goal = payload.get("goal") or "Total Overhaul"
    hard_mode = bool(payload.get("hard_mode", False))
    avatar_id = payload.get("avatar_id") or "shadow_hunter"
    if not any(a["id"] == avatar_id for a in ANIME_CHARACTERS):
        avatar_id = "shadow_hunter"
    answers = payload.get("answers") or {}

    sleep_score = int(answers.get("sleep", 3))
    water_score = int(answers.get("water", 3))
    exercise_score = int(answers.get("exercise", 2))
    focus_score = int(answers.get("focus", 2))
    screen_score = int(answers.get("screen", 2))
    hygiene_score = int(answers.get("hygiene", 3))
    reading_score = int(answers.get("reading", 2))

    stats = {
        "discipline": max(12, min(75, 15 + (water_score + screen_score) * 5)),
        "focus": max(12, min(75, 15 + (focus_score + screen_score) * 5)),
        "strength": max(12, min(75, 15 + exercise_score * 10)),
        "wisdom": max(12, min(75, 15 + reading_score * 10)),
        "confidence": max(12, min(75, 15 + (sleep_score + hygiene_score) * 5)),
    }

    sorted_traits = sorted(stats.items(), key=lambda kv: kv[1], reverse=True)
    strengths = [sorted_traits[0][0].title(), sorted_traits[1][0].title()]
    blind_spots = [sorted_traits[-1][0].title(), sorted_traits[-2][0].title()]

    state["onboarded"] = True
    state["profile"]["name"] = name
    state["profile"]["avatar_id"] = avatar_id
    state["profile"]["goal"] = goal
    state["profile"]["hard_mode"] = hard_mode
    state["profile"]["baseline_answers"] = answers
    state["profile"]["strengths"] = strengths
    state["profile"]["blind_spots"] = blind_spots
    state["stats"] = stats
    state["day1_stats"] = dict(stats)

    if goal == "Peak Fitness":
        for q in state["quests"]:
            if q["id"] == "q_exercise":
                q["xp"] = 60
                q["base_target"] = 9000
    elif goal == "Dopamine Detox":
        for q in state["quests"]:
            if q["id"] == "q_detox":
                q["xp"] = 55
                q["base_target"] = 1.5
    elif goal == "Discipline & Focus":
        for q in state["quests"]:
            if q["id"] == "q_focus":
                q["xp"] = 55
                q["base_target"] = 35

    log_event(state, f"Initialized 66-Day Reset Plan ({goal}).", "milestone")
    return state


def toggle_quest(state: dict, quest_id: str) -> tuple[dict, dict]:
    cur_day = state["progress"]["current_day"]
    day_key = str(cur_day)
    completed = state["day_completions"].setdefault(day_key, [])
    week = (cur_day - 1) // 7
    dc = get_daily_challenge(cur_day)
    directives = state["wellness"].get("health_directives", {}).get(day_key, [])
    if quest_id == dc["id"]:
        quest = dc
        xp_val = int(dc["xp"])
    elif any(hd["id"] == quest_id for hd in directives):
        quest = next(hd for hd in directives if hd["id"] == quest_id)
        xp_val = int(quest["xp"])
    else:
        quest = next((q for q in state["quests"] if q["id"] == quest_id), None)
        if quest is None:
            raise ValueError("Quest not found")
        xp_val = int(quest["xp"] + week * 5)

    if quest_id in completed:
        completed.remove(quest_id)
        meta = add_xp_and_stat(state, -xp_val, quest["trait"], -2)
        meta["xp_delta"] = -xp_val
    else:
        completed.append(quest_id)
        meta = add_xp_and_stat(state, xp_val, quest["trait"], 2)
        meta["xp_delta"] = xp_val
        unlock_achievement(state, "a_first_quest")
        log_event(state, f"Completed '{quest['title']}' (+{xp_val} XP)", "quest")
    return state, meta


def ensure_quest_completed(state: dict, quest_id: str, auto_ticked: list) -> None:
    if not any(q.get("id") == quest_id for q in state.get("quests", [])):
        return
    day_key = str(state["progress"]["current_day"])
    if quest_id not in state["day_completions"].get(day_key, []):
        toggle_quest(state, quest_id)
        auto_ticked.append(quest_id)


def complete_workout_session(state: dict, payload: dict) -> tuple[dict, dict]:
    """Save a live tracked workout session with sets/reps/weights and update muscle exhaustion."""
    cur_day = state["progress"]["current_day"]
    template_id = payload.get("template_id") or "custom"
    name = (payload.get("name") or "Custom Workout").strip()[:48]
    duration_min = max(1, min(240, int(payload.get("duration_minutes", 30))))
    exercises = payload.get("exercises") or []

    total_sets = 0
    total_volume = 0
    targeted_muscles = set()
    memory = state["wellness"].setdefault("exercise_memory", {})

    for ex in exercises:
        ex_id = ex.get("id") or ex.get("name", "ex").lower().replace(" ", "_")
        sets_list = ex.get("sets") or []
        done_sets = [s for s in sets_list if s.get("completed", True)]
        if not done_sets:
            continue
        ex_muscles = ex.get("muscles") or payload.get("primary_muscles") or ["chest", "core"]
        for m in ex_muscles:
            if m in MUSCLES:
                targeted_muscles.add(m)
        for s in done_sets:
            reps = max(1, int(s.get("reps", 10)))
            weight = max(0, float(s.get("weight", 0)))
            total_sets += 1
            total_volume += int(round(reps * max(1, weight)))
        last_s = done_sets[-1]
        memory[ex_id] = {
            "weight": float(last_s.get("weight", 0)),
            "reps": int(last_s.get("reps", 10)),
            "day": cur_day,
        }
        apply_muscle_load(state, ex_muscles[:1], ex_muscles[1:], sets_count=len(done_sets))

    if not exercises:
        primary = payload.get("primary_muscles") or ["chest", "back", "quads"]
        for m in primary:
            if m in MUSCLES:
                targeted_muscles.add(m)
        total_sets = max(3, int(payload.get("sets", 9)))
        apply_muscle_load(state, list(targeted_muscles), [], sets_count=3)

    session_entry = {
        "id": f"ws_{int(datetime.utcnow().timestamp() * 1000)}",
        "day": cur_day,
        "template_id": template_id,
        "name": name,
        "duration_minutes": duration_min,
        "total_sets": total_sets,
        "total_volume_kg": total_volume,
        "muscles": sorted(targeted_muscles),
        "exercises": exercises,
        "ts": datetime.utcnow().isoformat() + "Z",
    }
    state["wellness"]["workout_sessions"] = [session_entry] + state["wellness"].get("workout_sessions", [])[:29]
    state["wellness"]["workouts"] = [{"day": cur_day, "type": name, "minutes": duration_min}] + state["wellness"].get("workouts", [])[:13]

    xp_gain = max(30, min(110, 25 + total_sets * 5))
    meta = add_xp_and_stat(state, xp_gain, "strength", 3)
    unlock_achievement(state, "a_workout_1")
    auto_ticked = []
    ensure_quest_completed(state, "q_exercise", auto_ticked)
    meta["xp_gain"] = xp_gain
    meta["auto_ticked"] = auto_ticked
    log_event(state, f"Workout '{name}': {total_sets} sets, {total_volume}kg vol (+{xp_gain} XP)", "wellness")
    return state, meta


def evaluate_health_rewards(state: dict) -> list:
    """Award daily Fitbit / Google Health milestone rewards without double-claiming."""
    cur_day = state["progress"]["current_day"]
    day_key = str(cur_day)
    claimed_map = state["wellness"].setdefault("health_rewards_claimed", {})
    claimed = claimed_map.setdefault(day_key, [])
    steps = state["wellness"].get("steps", 0)
    active_kcal = state["wellness"].get("active_kcal", 0)
    rhr = state["wellness"].get("resting_hr_bpm", 99)
    today_sleep = next((s["hours"] for s in state["wellness"].get("sleep_logs", []) if s.get("day") == cur_day), 0)

    conditions = {
        "hr_steps_7k": steps >= 7500,
        "hr_steps_10k": steps >= 10000,
        "hr_sleep_7h": today_sleep >= 7.5,
        "hr_rhr_60": rhr <= 60,
        "hr_kcal_300": active_kcal >= 300,
    }
    newly_unlocked = []
    for rw in HEALTH_REWARDS:
        rid = rw["id"]
        if conditions.get(rid) and rid not in claimed:
            claimed.append(rid)
            add_xp_and_stat(state, rw["xp"], rw["trait"], rw["stat"])
            newly_unlocked.append(rw)
            log_event(state, f"Health Reward '{rw['title']}' unlocked (+{rw['xp']} XP)", "milestone")
    return newly_unlocked


def apply_health_sync(state: dict, payload: dict) -> tuple[dict, dict]:
    """Ingest Google Health / Fitbit / Health Connect payload and auto-tick matching quests."""
    cur_day = state["progress"]["current_day"]
    provider = (payload.get("provider") or "Google Health / Fitbit").strip()[:40]
    auto_ticked = []

    # Support raw Google Takeout / Fitbit style nested keys as well as direct metrics
    steps = payload.get("steps")
    if steps is None and isinstance(payload.get("activities-steps"), list) and payload["activities-steps"]:
        steps = int(float(payload["activities-steps"][-1].get("value", 0)))

    if steps is not None:
        steps_int = max(0, int(steps))
        state["wellness"]["steps"] = steps_int
        state["wellness"]["distance_km"] = round(float(payload.get("distance_km") or (steps_int * 0.00076)), 2)
        state["wellness"]["active_kcal"] = int(payload.get("active_kcal") or round(steps_int * 0.04))
        if steps_int >= 8000:
            unlock_achievement(state, "a_steps_8k")
        if steps_int >= state["profile"].get("daily_steps_target", 8000):
            ensure_quest_completed(state, "q_exercise", auto_ticked)

    if payload.get("heart_rate_bpm") is not None:
        state["wellness"]["heart_rate_bpm"] = max(35, min(220, int(payload["heart_rate_bpm"])))
    if payload.get("resting_hr_bpm") is not None:
        state["wellness"]["resting_hr_bpm"] = max(35, min(140, int(payload["resting_hr_bpm"])))

    sleep_hours = payload.get("sleep_hours")
    if sleep_hours is None and isinstance(payload.get("sleep"), list) and payload["sleep"]:
        mins = payload["sleep"][-1].get("minutesAsleep", 0)
        sleep_hours = round(mins / 60.0, 1)
    if sleep_hours is not None:
        hrs = round(float(sleep_hours), 1)
        qual = int(payload.get("sleep_quality", 4 if hrs >= 7 else 3))
        entry = {"day": cur_day, "bedtime": "23:00", "wake": "06:30", "hours": hrs, "quality": qual}
        state["wellness"]["sleep_logs"] = [entry] + state["wellness"].get("sleep_logs", [])[:13]
        if hrs >= 7.5:
            recover_muscles(state, 15)
        if hrs >= 7.0:
            ensure_quest_completed(state, "q_sleep", auto_ticked)

    if payload.get("water_ml") is not None:
        state["wellness"]["water_ml"] = max(0, int(payload["water_ml"]))
        if state["wellness"]["water_ml"] >= state["profile"].get("daily_water_target_ml", 2500):
            ensure_quest_completed(state, "q_water", auto_ticked)

    workout = payload.get("workout")
    if isinstance(workout, dict) and workout.get("minutes", 0) >= 15:
        complete_workout_session(
            state,
            {
                "name": workout.get("type", "Fitbit Synced Training"),
                "duration_minutes": workout.get("minutes", 30),
                "primary_muscles": workout.get("muscles", ["quads", "calves", "core"]),
                "sets": workout.get("sets", 6),
            },
        )
        if "q_exercise" not in auto_ticked:
            auto_ticked.append("q_exercise")

    sync_info = state["wellness"]["health_sync"]
    sync_info["connected"] = True
    sync_info["provider"] = provider
    sync_info["last_synced_at"] = datetime.utcnow().isoformat() + "Z"
    sync_info["auto_ticked_quests"] = auto_ticked
    sync_info["sync_history"] = [
        {
            "day": cur_day,
            "provider": provider,
            "steps": state["wellness"]["steps"],
            "resting_hr": state["wellness"]["resting_hr_bpm"],
            "auto_ticked": auto_ticked,
            "ts": sync_info["last_synced_at"],
        }
    ] + sync_info.get("sync_history", [])[:9]

    unlock_achievement(state, "a_health_sync")
    # Support optional synced calories_burned or meals list from Fitbit Air / Google Health
    if payload.get("calories_burned") is not None:
        cb = max(0, int(payload["calories_burned"]))
        state["wellness"]["active_kcal"] = max(state["wellness"].get("active_kcal", 0), max(0, cb - 1800) if cb > 1800 else cb)
    if isinstance(payload.get("meals"), list):
        for m in payload["meals"][:10]:
            if isinstance(m, dict) and m.get("name"):
                macros = estimate_meal_macros(m["name"], int(m["calories"]) if m.get("calories") else None)
                state["wellness"]["meals"].insert(0, {
                    "id": f"m_{int(datetime.utcnow().timestamp() * 1000)}_{random.randint(10,99)}",
                    "day": cur_day,
                    "name": str(m["name"])[:48],
                    "slot": m.get("slot", "Synced"),
                    **macros,
                })
        state["wellness"]["meals"] = state["wellness"]["meals"][:40]

    rewards_unlocked = evaluate_health_rewards(state)
    directives_result = evaluate_health_directives(state)
    penalties = [d for d in directives_result["directives"] if d["kind"] == "penalty"]
    log_event(
        state,
        f"Synced {provider}: {state['wellness']['steps']} steps, {state['wellness']['resting_hr_bpm']} bpm RHR",
        "wellness",
    )
    return state, {
        "auto_ticked": auto_ticked,
        "provider": provider,
        "rewards_unlocked": rewards_unlocked,
        "health_directives": directives_result["directives"],
        "penalties_count": len(penalties),
    }


def process_health_inbox(state: dict, inbox_dir: Path = None) -> tuple[dict, dict]:
    """Automatically ingest any new Google Health / Fitbit JSON exports dropped into health_inbox/."""
    target_dir = inbox_dir or HEALTH_INBOX_DIR
    if not target_dir.exists():
        return state, {"files_processed": 0, "rewards_unlocked": [], "auto_ticked": []}
    processed_dir = target_dir / "processed"
    files = sorted(p for p in target_dir.glob("*.json") if p.is_file())
    if not files:
        return state, {"files_processed": 0, "rewards_unlocked": [], "auto_ticked": []}

    processed_dir.mkdir(parents=True, exist_ok=True)
    all_rewards = []
    all_ticked = []
    count = 0
    for fp in files:
        try:
            payload = json.loads(fp.read_text(encoding="utf-8"))
            payload.setdefault("provider", f"Google Health Auto-Sync ({fp.name})")
            state, meta = apply_health_sync(state, payload)
            all_rewards.extend(meta.get("rewards_unlocked", []))
            all_ticked.extend(meta.get("auto_ticked", []))
            fp.rename(processed_dir / f"{int(datetime.utcnow().timestamp())}_{fp.name}")
            count += 1
        except Exception:
            continue
    return state, {
        "files_processed": count,
        "rewards_unlocked": all_rewards,
        "auto_ticked": sorted(set(all_ticked)),
    }


def advance_day(state: dict) -> tuple[dict, dict]:
    cur_day = state["progress"]["current_day"]
    if cur_day >= 66:
        return state, {"program_completed": True, "penalty": False}

    day_key = str(cur_day)
    done_ids = set(state["day_completions"].get(day_key, []))
    total_quests = max(1, len(state["quests"]))
    completion_ratio = len(done_ids) / total_quests
    hard_mode = state["profile"]["hard_mode"]

    passed = (completion_ratio >= 1.0) if hard_mode else (completion_ratio >= 0.5)
    penalty_applied = False

    if passed:
        if cur_day not in state["progress"]["completed_days"]:
            state["progress"]["completed_days"].append(cur_day)
        state["progress"]["streak"] += 1
        state["progress"]["best_streak"] = max(
            state["progress"]["best_streak"], state["progress"]["streak"]
        )
        if cur_day == 1:
            unlock_achievement(state, "a_day1")
        if state["progress"]["streak"] >= 7:
            unlock_achievement(state, "a_streak_7")
        bonus_xp = 30 + (15 if completion_ratio >= 1.0 else 0)
        add_xp_and_stat(state, bonus_xp, "discipline", 1)
        log_event(
            state,
            f"Day {cur_day} cleared! Streak: {state['progress']['streak']}d (+{bonus_xp} XP)",
            "milestone",
        )
    else:
        if cur_day not in state["progress"]["missed_days"]:
            state["progress"]["missed_days"].append(cur_day)
        state["progress"]["streak"] = 0
        if hard_mode:
            penalty_applied = True
            state["progress"]["hard_mode_penalties"] += 1
            xp_loss = min(state["progress"]["total_xp"], 60)
            add_xp_and_stat(state, -xp_loss, "discipline", -3)
            log_event(
                state,
                f"HARD MODE PENALTY on Day {cur_day}: -{xp_loss} XP & streak reset.",
                "penalty",
            )
        else:
            log_event(state, f"Day {cur_day} missed. Streak reset to 0.", "warning")

    # Overnight muscle recovery (+35% baseline per day)
    recover_muscles(state, 35)
    state["progress"]["current_day"] = cur_day + 1
    state["wellness"]["water_ml"] = 0
    state["wellness"]["steps"] = 0
    state["wellness"]["distance_km"] = 0.0
    state["wellness"]["active_kcal"] = 0
    return state, {"passed": passed, "penalty": penalty_applied, "new_day": cur_day + 1}


def estimate_meal_macros(description: str, calories_override: int = None) -> dict:
    text = (description or "").lower()
    catalog = [
        (["chicken", "turkey", "steak", "beef", "salmon", "fish"], 460, 42, 14, 22),
        (["egg", "omelette", "avocado", "toast"], 380, 22, 28, 20),
        (["salad", "bowl", "quinoa", "greens"], 340, 18, 36, 12),
        (["protein", "shake", "whey", "smoothie"], 260, 32, 18, 5),
        (["oat", "oatmeal", "yogurt", "berries"], 320, 16, 48, 7),
        (["rice", "pasta", "noodle", "burrito"], 560, 24, 72, 16),
        (["pizza", "burger", "fries"], 720, 28, 64, 36),
    ]
    kcal, protein, carbs, fat = 420, 24, 42, 15
    for keywords, c, p, cb, f in catalog:
        if any(kw in text for kw in keywords):
            kcal, protein, carbs, fat = c, p, cb, f
            break
    if calories_override and calories_override > 0:
        ratio = calories_override / max(1, kcal)
        kcal = calories_override
        protein = max(1, int(round(protein * ratio)))
        carbs = max(1, int(round(carbs * ratio)))
        fat = max(1, int(round(fat * ratio)))
    return {"calories": kcal, "protein": protein, "carbs": carbs, "fat": fat}


class LifeResetHandler(SimpleHTTPRequestHandler):
    """Serve static frontend assets and handle LifeReset JSON API endpoints."""

    def translate_path(self, path: str) -> str:
        parsed = urlparse(path).path
        if parsed == "/" or parsed == "":
            return str(STATIC_DIR / "index.html")
        rel = parsed.lstrip("/")
        candidate = (STATIC_DIR / rel).resolve()
        if str(candidate).startswith(str(STATIC_DIR.resolve())) and candidate.is_file():
            return str(candidate)
        return str(STATIC_DIR / "index.html")

    def log_message(self, format: str, *args) -> None:
        if os.environ.get("LIFERESET_VERBOSE") == "1":
            super().log_message(format, *args)

    def _send_json(self, data: dict, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw) if raw else {}

    def do_GET(self) -> None:
        parsed = urlparse(self.path).path
        if parsed == "/healthz":
            self._send_json({"ok": True, "status": "healthy"})
            return
        if parsed == "/api/state":
            state = load_state()
            if state["wellness"].get("health_sync", {}).get("auto_sync_enabled", True):
                state, sync_meta = process_health_inbox(state)
                if sync_meta["files_processed"] > 0:
                    enriched = save_state(state)
                    self._send_json({"ok": True, "state": enriched, "meta": sync_meta})
                    return
            self._send_json({"ok": True, "state": enrich_state(state)})
            return
        super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path).path
        try:
            payload = self._read_json()
            state = load_state()
            meta = {}

            if parsed == "/api/onboarding":
                state = apply_onboarding(state, payload)

            elif parsed == "/api/avatar/select":
                avatar_id = payload.get("avatar_id", "")
                if not any(a["id"] == avatar_id for a in ANIME_CHARACTERS):
                    self._send_json({"ok": False, "error": "Unknown anime character"}, HTTPStatus.BAD_REQUEST)
                    return
                state["profile"]["avatar_id"] = avatar_id
                log_event(state, f"Equipped Anime Avatar: {avatar_id}", "info")

            elif parsed == "/api/quests/toggle":
                state, meta = toggle_quest(state, payload.get("quest_id", ""))

            elif parsed == "/api/quests/skip":
                qid = payload.get("quest_id", "")
                day_key = str(state["progress"]["current_day"])
                skipped = state.setdefault("day_skipped", {}).setdefault(day_key, [])
                done = state.setdefault("day_completions", {}).setdefault(day_key, [])
                if qid in skipped:
                    skipped.remove(qid)
                else:
                    if qid in done:
                        done.remove(qid)
                    skipped.append(qid)

            elif parsed == "/api/day/select":
                target_day = max(1, min(66, int(payload.get("day", state["progress"]["current_day"]))))
                state["progress"]["current_day"] = target_day

            elif parsed == "/api/quests/add":
                title = (payload.get("title") or "").strip()[:48]
                trait = payload.get("trait", "discipline")
                if not title or trait not in TRAITS:
                    self._send_json({"ok": False, "error": "Invalid quest title or trait"}, HTTPStatus.BAD_REQUEST)
                    return
                xp = max(10, min(100, int(payload.get("xp", 30))))
                new_q = {
                    "id": f"q_custom_{int(datetime.utcnow().timestamp() * 1000)}",
                    "title": title,
                    "description": (payload.get("description") or "Custom daily habit").strip()[:80],
                    "pillar": payload.get("pillar", "Mind"),
                    "trait": trait,
                    "xp": xp,
                    "difficulty": "Custom",
                    "frequency": "Daily",
                    "custom": True,
                }
                new_q["scene"] = infer_quest_scene(new_q)
                state["quests"].append(new_q)
                log_event(state, f"Added custom quest: {title}", "info")

            elif parsed == "/api/day/advance":
                state, meta = advance_day(state)

            elif parsed == "/api/workouts/complete":
                state, meta = complete_workout_session(state, payload)

            elif parsed == "/api/health/sync":
                state, meta = apply_health_sync(state, payload)

            elif parsed == "/api/health/autosync":
                state, meta = process_health_inbox(state)
                if meta["files_processed"] == 0:
                    state["wellness"]["health_sync"]["last_checked_at"] = datetime.utcnow().isoformat() + "Z"

            elif parsed == "/api/health/autosync/config":
                sync = state["wellness"]["health_sync"]
                if "auto_sync_enabled" in payload:
                    sync["auto_sync_enabled"] = bool(payload["auto_sync_enabled"])
                if "webhook_url" in payload:
                    sync["webhook_url"] = (payload["webhook_url"] or "").strip()[:160]

            elif parsed == "/api/wellness/water":
                delta = int(payload.get("delta_ml", 250))
                state["wellness"]["water_ml"] = max(0, state["wellness"]["water_ml"] + delta)
                if delta > 0 and state["wellness"]["water_ml"] >= state["profile"]["daily_water_target_ml"]:
                    auto_ticked = []
                    ensure_quest_completed(state, "q_water", auto_ticked)
                    if auto_ticked:
                        meta["xp_delta"] = 25

            elif parsed == "/api/wellness/steps":
                delta = int(payload.get("delta_steps", 2000))
                steps = max(0, state["wellness"].get("steps", 0) + delta)
                state["wellness"]["steps"] = steps
                state["wellness"]["distance_km"] = round(steps * 0.00076, 2)
                state["wellness"]["active_kcal"] = int(round(steps * 0.04))
                if steps >= 8000:
                    unlock_achievement(state, "a_steps_8k")
                target = state["profile"].get("daily_steps_target", 8000)
                if delta > 0 and steps >= target:
                    auto_ticked = []
                    ensure_quest_completed(state, "q_exercise", auto_ticked)
                    if auto_ticked:
                        meta["xp_delta"] = 45
                meta["rewards_unlocked"] = evaluate_health_rewards(state)

            elif parsed == "/api/wellness/meal":
                name = (payload.get("name") or "").strip()[:48]
                if not name:
                    self._send_json({"ok": False, "error": "Meal description required"}, HTTPStatus.BAD_REQUEST)
                    return
                kcal_override = payload.get("calories")
                kcal_override = int(kcal_override) if kcal_override else None
                macros = estimate_meal_macros(name, kcal_override)
                entry = {
                    "id": f"m_{int(datetime.utcnow().timestamp() * 1000)}_{random.randint(10,99)}",
                    "day": state["progress"]["current_day"],
                    "name": name,
                    "slot": payload.get("slot", "Meal"),
                    **macros,
                }
                state["wellness"]["meals"] = [entry] + state["wellness"].get("meals", [])[:39]
                unlock_achievement(state, "a_nutrition")
                meta = add_xp_and_stat(state, 15, "strength", 1)
                evaluate_health_directives(state)
                log_event(state, f"Logged {name} ({macros['calories']} kcal, +15 XP)", "wellness")

            elif parsed == "/api/wellness/meal/delete":
                mid = payload.get("meal_id", "")
                state["wellness"]["meals"] = [
                    m for m in state["wellness"].get("meals", [])
                    if m.get("id") != mid and m.get("name") != mid
                ]
                evaluate_health_directives(state)

            elif parsed == "/api/wellness/sleep":
                hours = float(payload.get("hours", 7.5))
                quality = int(payload.get("quality", 4))
                entry = {
                    "day": state["progress"]["current_day"],
                    "bedtime": payload.get("bedtime", "23:00"),
                    "wake": payload.get("wake", "06:30"),
                    "hours": round(hours, 1),
                    "quality": max(1, min(5, quality)),
                }
                state["wellness"]["sleep_logs"] = [entry] + state["wellness"]["sleep_logs"][:13]
                if hours >= 7.5:
                    recover_muscles(state, 15)
                auto_ticked = []
                if hours >= 7.0:
                    ensure_quest_completed(state, "q_sleep", auto_ticked)
                meta = add_xp_and_stat(state, 20, "confidence", 1)
                meta["rewards_unlocked"] = evaluate_health_rewards(state)
                log_event(state, f"Logged {entry['hours']}h sleep (+20 XP)", "wellness")

            elif parsed == "/api/wellness/workout":
                state, meta = complete_workout_session(
                    state,
                    {
                        "name": payload.get("type", "Strength Training"),
                        "duration_minutes": payload.get("minutes", 30),
                        "primary_muscles": payload.get("muscles", ["chest", "back", "quads"]),
                        "sets": payload.get("sets", 6),
                    },
                )

            elif parsed == "/api/focus/complete":
                mins = max(1, min(180, int(payload.get("minutes", 25))))
                state["wellness"]["focus_minutes"] += mins
                state["wellness"]["focus_sessions"] += 1
                xp_gain = max(20, mins * 2)
                meta = add_xp_and_stat(state, xp_gain, "focus", 2)
                log_event(state, f"Focus session {mins}m completed (+{xp_gain} XP)", "focus")

            elif parsed == "/api/meditation/complete":
                mins = max(1, min(60, int(payload.get("minutes", 5))))
                pattern = payload.get("pattern", "Box Breathing")
                state["wellness"]["meditation_minutes"] += mins
                xp_gain = 15 + mins * 3
                meta = add_xp_and_stat(state, xp_gain, "wisdom", 2)
                log_event(state, f"{pattern} session completed (+{xp_gain} XP)", "focus")

            elif parsed == "/api/books/read":
                book_id = payload.get("book_id", "")
                if book_id and book_id not in state["read_books"]:
                    state["read_books"].append(book_id)
                    unlock_achievement(state, "a_scholar")
                    meta = add_xp_and_stat(state, 35, "wisdom", 2)
                    log_event(state, "Completed book summary (+35 XP)", "wisdom")

            elif parsed == "/api/cards/claim":
                day = state["progress"]["current_day"]
                card_id = payload.get("card_id", "")
                trait = payload.get("trait", "confidence")
                if state["progress"]["last_card_claimed_day"] != day:
                    state["progress"]["last_card_claimed_day"] = day
                    if card_id and card_id not in state["unlocked_cards"]:
                        state["unlocked_cards"].append(card_id)
                    meta = add_xp_and_stat(state, 15, trait if trait in TRAITS else "confidence", 1)
                    log_event(state, "Claimed Daily Mindset Card (+15 XP)", "card")

            elif parsed == "/api/blocker/toggle":
                app_name = (payload.get("app") or "").strip()[:32]
                if app_name:
                    apps = state.get("blocked_apps", [])
                    if app_name in apps:
                        apps.remove(app_name)
                    else:
                        apps.append(app_name)
                    state["blocked_apps"] = apps

            elif parsed == "/api/settings":
                if "hard_mode" in payload:
                    state["profile"]["hard_mode"] = bool(payload["hard_mode"])
                if "character_mode" in payload:
                    state["profile"]["character_mode"] = bool(payload["character_mode"])
                if "name" in payload and payload["name"].strip():
                    state["profile"]["name"] = payload["name"].strip()[:28]

            elif parsed == "/api/friends/add":
                code = (payload.get("code") or "").strip().upper()
                name = (payload.get("name") or f"Ally {code[-4:]}").strip()[:24]
                if not code:
                    self._send_json({"ok": False, "error": "Friend code required"}, HTTPStatus.BAD_REQUEST)
                    return
                if not any(f["code"] == code for f in state["friends"]):
                    state["friends"].append(
                        {
                            "id": f"f_{len(state['friends']) + 1}",
                            "name": name,
                            "code": code,
                            "xp": random.randint(240, 1100),
                            "streak": random.randint(3, 21),
                            "nudged": False,
                        }
                    )
                    log_event(state, f"Added accountability ally {name} ({code})", "social")

            elif parsed == "/api/friends/nudge":
                fid = payload.get("friend_id", "")
                for f in state["friends"]:
                    if f["id"] == fid:
                        f["nudged"] = True
                        log_event(state, f"Sent discipline nudge to {f['name']}", "social")

            elif parsed == "/api/reset":
                state = default_state()

            else:
                self._send_json({"ok": False, "error": f"Unknown endpoint: {parsed}"}, HTTPStatus.NOT_FOUND)
                return

            enriched = save_state(state)
            self._send_json({"ok": True, "state": enriched, "meta": meta})
        except Exception as exc:
            self._send_json({"ok": False, "error": str(exc)}, HTTPStatus.BAD_REQUEST)


def run_server(host: str = "127.0.0.1", port: int = 8765) -> None:
    init_db()
    server = ThreadingHTTPServer((host, port), LifeResetHandler)
    print(f"LifeReset running at http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down LifeReset server.")
        server.server_close()


if __name__ == "__main__":
    host = os.environ.get("HOST", "0.0.0.0" if "PORT" in os.environ else "127.0.0.1")
    port = int(os.environ.get("PORT", "8765"))
    run_server(host=host, port=port)
