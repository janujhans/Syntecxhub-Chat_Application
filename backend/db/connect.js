import mongoose from "mongoose";

const connectDB = async () => {
  const mongoUri = process.env.MONGO_DB_URI;
  console.log("MONGO_DB_URI loaded:", Boolean(mongoUri));

  if (!mongoUri) {
    throw new Error("MONGO_DB_URI is missing. Check backend/.env and dotenv path.");
  }

  try {
    await mongoose.connect(mongoUri);
    console.log("Database connected");
  } catch (error) {
    console.error(`Error: ${error.message}`);
  }
};

export default connectDB;
