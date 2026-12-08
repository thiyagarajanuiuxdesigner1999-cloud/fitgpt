import unittest

from app.passwords import hash_password, verify_password


class PasswordTests(unittest.TestCase):
    def test_roundtrip(self):
        stored = hash_password("s3cret-pass")
        self.assertTrue(stored.startswith("pbkdf2_sha256$"))
        self.assertTrue(verify_password("s3cret-pass", stored))
        self.assertFalse(verify_password("wrong-pass", stored))

    def test_salted(self):
        self.assertNotEqual(hash_password("same"), hash_password("same"))

    def test_garbage_hash(self):
        self.assertFalse(verify_password("x", "not-a-hash"))
        self.assertFalse(verify_password("x", "md5$1$zz$abc"))


if __name__ == "__main__":
    unittest.main()
