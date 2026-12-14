
import pandas as pd
from pathlib import Path

folder = Path(__file__).parent / "data"

events = pd.read_csv(folder / "floodevents_indofloods.csv")
metadata = pd.read_csv(folder / "metadata_indofloods.csv")
catchments = pd.read_csv(folder / "catchment_characteristics_indofloods.csv")

events["GaugeID"] = events["EventID"].str.rsplit("-", n=1).str[0]

event_ids = set(events["GaugeID"])
metadata_ids = set(metadata["GaugeID"])
catchment_ids = set(catchments["GaugeID"])

print("Unique event stations:", len(event_ids))
print("Metadata stations:", len(metadata_ids))
print("Catchment stations:", len(catchment_ids))

print("\nMatching event and metadata stations:",
      len(event_ids & metadata_ids))

print("Matching event and catchment stations:",
      len(event_ids & catchment_ids))

print("\nStations missing from metadata:",
      len(event_ids - metadata_ids))

print("Stations missing from catchments:",
      len(event_ids - catchment_ids))
