import unittest
from datetime import date

from app.workouts import streak


class StreakTests(unittest.TestCase):
    def test_streak(self):
        t = date(2026, 12, 8)
        self.assertEqual(streak({date(2026, 12, 8), date(2026, 12, 7), date(2026, 12, 5)}, t), 2)
        self.assertEqual(streak({date(2026, 12, 7), date(2026, 12, 6)}, t), 2)  # yesterday still counts
        self.assertEqual(streak({date(2026, 12, 5)}, t), 0)
