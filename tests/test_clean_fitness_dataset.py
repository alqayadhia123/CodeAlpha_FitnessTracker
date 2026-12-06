import unittest
import pandas as pd
from scripts.clean_fitness_dataset import clean_frame

class CleaningTests(unittest.TestCase):
    def test_keeps_rows_and_flags_duplicate_keys(self):
        source=pd.DataFrame({
          " user_id ":[1,1,2],"date":["2024-01-01","2024-01-01","bad"],
          "steps":[10,20,30],"workout_type":[" Walk ",None,"None"]
        })
        result=clean_frame(source)
        self.assertEqual(len(result),3)
        self.assertEqual(result.duplicate_user_date.tolist(),[True,True,False])
        self.assertEqual(result.date_valid.tolist(),[True,True,False])
        self.assertEqual(result.loc[0,"workout_type"],"Walk")
        self.assertTrue(pd.isna(result.loc[1,"workout_type"]))
        self.assertTrue(pd.isna(result.loc[2,"workout_type"]))

if __name__=="__main__": unittest.main()
