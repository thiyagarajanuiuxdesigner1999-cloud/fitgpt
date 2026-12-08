import unittest

from app.ratelimit import RateLimiter


class RateLimiterTests(unittest.TestCase):
    def test_limits_within_window(self):
        rl = RateLimiter(limit=3, window_seconds=60)
        self.assertEqual([rl.allow("ip", now=t) for t in (0, 1, 2, 3)], [True, True, True, False])

    def test_window_slides(self):
        rl = RateLimiter(limit=2, window_seconds=10)
        rl.allow("ip", now=0)
        rl.allow("ip", now=1)
        self.assertFalse(rl.allow("ip", now=5))
        self.assertTrue(rl.allow("ip", now=10.5))

    def test_keys_are_separate(self):
        rl = RateLimiter(limit=1, window_seconds=60)
        self.assertTrue(rl.allow("a", now=0))
        self.assertTrue(rl.allow("b", now=0))
        self.assertFalse(rl.allow("a", now=1))


if __name__ == "__main__":
    unittest.main()
