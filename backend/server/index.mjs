import express from "express";
import cors from "cors";
import "dotenv/config";
import { GET as getDayOff, POST as postDayOff } from "./api/day-off.js";
import {
  GET as getDayOff,
  POST as postDayOff,
  DELETE as deleteDayOff,
} from "./api/day-off.js";
import { MongoClient } from "mongodb";

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

const client = new MongoClient(process.env.MONGODB_URI);

async function start() {
  await client.connect();

  const holidays = client.db("companyScheduler").collection("holidays");
  const cleaning = client.db("companyScheduler").collection("cleaning");

  console.log("Cleaning route loaded");
  const defaultCleaning = {
    peopleList: [
      "Yok",
      "Ethan",
      "Noey",
      "Mook",
      "Rose",
      "Moss",
      "Fah",
      "Lucus",
      "Sky",
      "Hut",
      "Christian",
      "Min",
    ],
    duties: {
      foodAndShelfCleaning: {
        task: "ตู้เย็นและที่วางจาน",
        requiredPersons: 3,
        assignedPersons: ["Lucus", "Hut", "Fah"],
      },
      dusting: {
        task: "ปัดฝุ่น",
        requiredPersons: 1,
        assignedPersons: ["Christian"],
      },
      sweepFloor: {
        task: "กวาดพื้น",
        requiredPersons: 3,
        assignedPersons: ["Sky", "Ethan", "Rose"],
      },
      mopFloor: {
        task: "ถูพื้น",
        requiredPersons: 4,
        assignedPersons: ["Noey", "Yok", "Min", "Mook"],
      },
      meetingRoom: {
        task: "ห้องประชุม",
        requiredPersons: 1,
        assignedPersons: ["Moss"],
      },
    },
  };

  //MonthlyCleaning route
  app.get("/api/cleaning", async (req, res) => {
    const saved = await cleaning.findOne({ _id: "office" });
    res.json(
      saved
        ? { peopleList: saved.peopleList, duties: saved.duties }
        : defaultCleaning,
    );
  });

  app.put("/api/cleaning", async (req, res) => {
    const { peopleList, duties } = req.body;

    if (!Array.isArray(peopleList) || !duties || typeof duties !== "object") {
      return res.status(400).json({ error: "Invalid cleaning data" });
    }

    await cleaning.updateOne(
      { _id: "office" },
      { $set: { peopleList, duties } },
      { upsert: true },
    );

    res.json({ peopleList, duties });
  });

  app.get("/api/holidays", async (req, res) => {
    const records = await holidays.find().sort({ date: 1 }).toArray();
    res.json(records);
  });

  app.post("/api/holidays", async (req, res) => {
    const { date } = req.body;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) {
      return res.status(400).json({ error: "Invalid date" });
    }

    const result = await holidays.insertOne({ date });
    res.status(201).json({ _id: result.insertedId, date });
  });

  app.delete("/api/holidays", async (req, res) => {
    const result = await holidays.deleteOne({ date: req.query.date });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Holiday not found" });
    }

    res.sendStatus(204);
  });

  app.get("/api/day-off", async (req, res) => {
    try {
      const response = await getDayOff();
      const data = await response.json();

      res.status(response.status).json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/day-off", async (req, res) => {
    try {
      const response = await postDayOff({
        json: async () => req.body,
      });

      const data = await response.json();

      res.status(response.status).json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/day-off", async (req, res) => {
    try {
      const response = await deleteDayOff({
        url: `http://localhost${req.originalUrl}`,
      });

      if (response.status === 204) {
        return res.sendStatus(204);
      }

      const data = await response.json();
      res.status(response.status).json(data);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.listen(process.env.PORT || 3001, () => {
    console.log("API running on port 3001");
  });
}

start().catch(console.error);
