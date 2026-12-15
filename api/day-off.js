import { getDb } from "./_db.js";
import { ObjectId } from "mongodb";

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

export async function DELETE(request) {
  const db = await getDb();

  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!id || !ObjectId.isValid(id)) {
    return Response.json({ error: "Invalid employee ID" }, { status: 400 });
  }

  const result = await db.collection("dayOff").deleteOne({
    _id: new ObjectId(id),
  });

  if (result.deletedCount === 0) {
    return Response.json({ error: "Employee not found" }, { status: 404 });
  }

  return new Response(null, { status: 204 });
}
