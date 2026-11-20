#!/usr/bin/env python3
"""python3 tools/test_report_card.py  - report card shows Workbook / Flashcards / Times tables from snap["practice"], and a snapshot
without "practice" (every save made before 2026-11-20) gives exactly the card it always did. Never sends anything (no Nicky copy)."""
import importlib.util, os, copy, sys
from datetime import date
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("learning_report_card", os.path.join(here, "learning_report_card.py"))
new = importlib.util.module_from_spec(spec); spec.loader.exec_module(new)
today = date.today().isoformat(); iso = today + "T10:00:00Z"
base = {"name": "Prince", "sessions": [{"date": today, "subject": "math", "correct": 7, "total": 8, "durMs": 60000}], "levels": {"math": 3}}
full = copy.deepcopy(base); full["practice"] = {
    "workbook": {"best": {"3-1": 7}, "lessons": {"3-1": {"title": "Understand Equal Groups", "answered": 3, "right": 2, "last": iso}},
                 "recent": [{"lesson": "3-1", "ok": True, "at": iso}, {"lesson": "3-1", "ok": False, "at": iso}, {"lesson": "3-1", "ok": True, "at": iso}]},
    "flash": {"d": {"title": "Spelling week 5", "cards": 10, "plays": 2, "last": 8, "best": 9, "at": iso}},
    "tt": {"factsSeen": 4, "mastered": 2, "stillLearning": ["6x7"], "sessions": [{"date": today, "correct": 13, "total": 15, "durMs": 240000}]}}
fails = 0
def ok(c, m):
    global fails; print(("PASS " if c else "FAIL ") + m); fails += (not c)
t = new.card(full, 1)
ok("*Workbook*" in t and "Understand Equal Groups: 2 of 3" in t and "best round score 7" in t, "workbook line with title, score and best")
ok("*Homework flashcards*" in t and "Spelling week 5: knew 8 of 10" in t and "best 9" in t, "flashcard line")
ok("*Times tables*" in t and "13 of 15" in t and "2 of 4 facts" in t and "6 × 7" in t, "times-table line, mastered count and tricky fact")
nopr = new.card(base, 1)
ok("*Workbook*" not in nopr and "Extra practice" not in nopr and "7 of 8 answers right" in nopr, "old snapshot without practice: card unchanged")
empty = copy.deepcopy(base); empty["practice"] = {"workbook": {"best": {}, "lessons": {}, "recent": []}, "flash": {}, "tt": {}}
ok(new.card(empty, 1) == nopr, "empty practice block gives the same card as no block")
only = {"name": "Prince", "sessions": [], "practice": full["practice"]}
ok("*Workbook*" in new.card(only, 1), "practice-only day (no normal sessions) still produces a card")
oldday = copy.deepcopy(full); oldday["practice"]["flash"]["d"]["at"] = "2020-01-01T00:00:00Z"
ok("Spelling week 5" not in new.card(oldday, 1), "flashcards from long ago are not shown on a daily card")
junk = copy.deepcopy(base); junk["practice"] = {"workbook": "x", "flash": [1], "tt": 5}
try: new.card(junk, 1); ok(True, "junk practice values do not crash the card")
except Exception as e: ok(False, "junk practice crashed: %r" % e)
print("ALL PASS" if not fails else "FAILED %d" % fails); sys.exit(1 if fails else 0)
