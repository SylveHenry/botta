import { MongoClient, Db } from 'mongodb';

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

function getMongoClientPromise(): Promise<MongoClient> {
  if (!process.env.MONGODB_URI) {
    throw new Error('Invalid/Missing environment variable: "MONGODB_URI"');
  }

  if (clientPromise) {
    return clientPromise;
  }

  const uri = process.env.MONGODB_URI;
  const options = {};

  if (process.env.NODE_ENV === 'development') {
    // In development mode, use a global variable so that the value
    // is preserved across module reloads caused by HMR (Hot Module Replacement).
    const globalWithMongo = global as typeof globalThis & {
      _mongoClientPromise?: Promise<MongoClient>
    };

    if (!globalWithMongo._mongoClientPromise) {
      client = new MongoClient(uri, options);
      globalWithMongo._mongoClientPromise = client.connect();
    }
    clientPromise = globalWithMongo._mongoClientPromise;
  } else {
    // In production mode, it's best to not use a global variable.
    client = new MongoClient(uri, options);
    clientPromise = client.connect();
  }

  return clientPromise;
}

// Export a function that returns the MongoClient promise
export default function getMongoClient(): Promise<MongoClient> {
  return getMongoClientPromise();
}

export async function getDatabase(): Promise<Db> {
  if (!process.env.DATABASE_NAME) {
    throw new Error('Invalid/Missing environment variable: "DATABASE_NAME"');
  }
  
  const client = await getMongoClientPromise();
  const dbName = process.env.DATABASE_NAME;
  return client.db(dbName);
}

export interface UserProfile {
  _id?: string;
  twitterId: string;
  username: string;
  profilePicture: string;
  profileLink: string;
  createdAt: Date;
  updatedAt: Date;
}

export async function saveUserProfile(profileData: Omit<UserProfile, '_id' | 'createdAt' | 'updatedAt'>): Promise<UserProfile> {
  const db = await getDatabase();
  const collection = db.collection<UserProfile>('userProfiles');
  
  const now = new Date();
  const existingProfile = await collection.findOne({ twitterId: profileData.twitterId });
  
  if (existingProfile) {
    // Update existing profile
    const updatedProfile = {
      ...profileData,
      updatedAt: now
    };
    
    await collection.updateOne(
      { twitterId: profileData.twitterId },
      { $set: updatedProfile }
    );
    
    return {
      ...existingProfile,
      ...updatedProfile
    };
  } else {
    // Create new profile
    const newProfile: UserProfile = {
      ...profileData,
      createdAt: now,
      updatedAt: now
    };
    
    const result = await collection.insertOne(newProfile);
    return {
      ...newProfile,
      _id: result.insertedId.toString()
    };
  }
}

export async function getRandomUserProfiles(count: number = 50): Promise<UserProfile[]> {
  const db = await getDatabase();
  const collection = db.collection<UserProfile>('userProfiles');
  
  const profiles = await collection.aggregate([
    { $sample: { size: count } }
  ]).toArray() as UserProfile[];
  
  return profiles;
}

export async function getAllUserProfiles(): Promise<UserProfile[]> {
  const db = await getDatabase();
  const collection = db.collection<UserProfile>('userProfiles');
  
  const profiles = await collection.find({}).toArray() as UserProfile[];
  return profiles;
}

export async function getUserProfilesCount(): Promise<number> {
  const db = await getDatabase();
  const collection = db.collection<UserProfile>('userProfiles');
  
  return await collection.countDocuments();
}