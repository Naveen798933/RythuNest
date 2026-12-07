import { NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { mongoose } from "@/models";

export async function GET() {
  const start = Date.now();
  try {
    if (process.env.MONGODB_URI) {
      await connectMongoDB();
      await mongoose.connection.db?.admin().ping();
      return NextResponse.json({
        status: "ok",
        database: "mongodb-atlas-connected",
        latencyMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      });
    }
    return NextResponse.json({
      status: "ok",
      database: "mongodb-uri-not-configured",
      latencyMs: Date.now() - start,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { status: "degraded", database: "disconnected" },
      { status: 503 }
    );
  }
}
