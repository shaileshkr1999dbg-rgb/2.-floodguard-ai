
import pandas as pd
from pathlib import Path

data_folder = Path(__file__).parent / "data"

events = pd.read_csv(data_folder / "floodevents_indofloods.csv")
rain = pd.read_csv(data_folder / "precipitation_variables_indofloods.csv")

print("FLOOD TYPE DISTRIBUTION:")
print(events["Flood Type"].value_counts())

print("\nEVENT DATA:")
print(events[["EventID", "Flood Type"]].head())

print("\nRAINFALL DATA:")
print(rain[["EventID", "T1d", "T3d", "T5d", "T10d"]].head())

print("\nEVENT IDs MATCH:", 
      set(events["EventID"]) == set(rain["EventID"]))
