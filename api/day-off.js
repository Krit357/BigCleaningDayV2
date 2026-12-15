import { getDb } from "./_db.js";

export async function GET() {
  const db = await getDb();
  const records = await db
    .collection("dayOff")
    .find()
    .sort({ name: 1 })
    .toArray();

  return Response.json(records);
}

export async function POST(request) {
  const db = await getDb();
  const data = await request.json();

  const newEmployee = {
    name: data.name,
    startDate: data.startDate,
    daysOff: Number(data.daysOff),
    vacation: Number(data.vacation),
    vacationUsage: null,
  };

  const result = await db.collection("dayOff").insertOne(newEmployee);
  return Response.json(
    { ...newEmployee, _id: result.insertedId },
    { status: 201 },
  );
}
