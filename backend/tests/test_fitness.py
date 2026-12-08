import unittest

from app.fitness import bmi, bmi_category, bmr, compute_metrics, target_calories, tdee


class FitnessTests(unittest.TestCase):
    def test_bmi(self):
        self.assertEqual(bmi(70, 175), 22.9)
        self.assertEqual(bmi_category(22.9), "Normal")
        self.assertEqual(bmi_category(31), "Obese")

    def test_bmr_mifflin(self):
        self.assertEqual(bmr(70, 175, 25, "male"), 1674)
        self.assertEqual(bmr(60, 165, 30, "female"), 1320)

    def test_tdee_and_target(self):
        self.assertEqual(tdee(1674, "moderate"), 2595)
        self.assertEqual(target_calories(2595, "lose", "male"), 2095)
        # never below the safety floor
        self.assertEqual(target_calories(1500, "lose", "female"), 1200)

    def test_compute_metrics(self):
        m = compute_metrics({"age": 25, "sex": "male", "height_cm": 175,
                             "weight_kg": 70, "activity": "moderate", "goal": "gain"})
        self.assertEqual(m["target_calories"], 2895)
        self.assertEqual(m["protein_g"], 112)


if __name__ == "__main__":
    unittest.main()
