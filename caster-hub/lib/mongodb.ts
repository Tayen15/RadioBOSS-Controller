import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const options = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
};

const globalWithMongo = global as typeof globalThis & {
  _mongoClientPromise?: Promise<MongoClient | null>;
};

export async function getDb() {
  if (!uri) {
    return null;
  }
  try {
    if (!globalWithMongo._mongoClientPromise) {
      const client = new MongoClient(uri, options);
      // Attach .catch inside the cached promise so Node never crashes with UnhandledRejection
      globalWithMongo._mongoClientPromise = client.connect().catch((err) => {
        console.error("MongoDB connection error:", err);
        globalWithMongo._mongoClientPromise = undefined;
        return null;
      });
    }
    const connectedClient = await globalWithMongo._mongoClientPromise;
    if (!connectedClient) {
      globalWithMongo._mongoClientPromise = undefined;
      return null;
    }
    return connectedClient.db("casterhub");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    globalWithMongo._mongoClientPromise = undefined;
    return null;
  }
}

export default null;
