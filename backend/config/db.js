import mongoose from "mongoose";

export default async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("\nMONGO_URI is missing. Add it to backend/.env (copy .env.example and fill it in).\n");
    throw new Error("MONGO_URI missing");
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
  } catch (err) {
    console.error("\nCould not connect to MongoDB Atlas:", err.message);
    console.error("Checklist:");
    console.error(" 1. Atlas > Network Access: is your current IP address allowed (or 0.0.0.0/0 while developing)?");
    console.error(" 2. Atlas > Database Access: do the username and password in MONGO_URI match? (special characters in the password must be URL-encoded)");
    console.error(" 3. Does the URI include a database name, e.g. ...mongodb.net/khabar-dabar?retryWrites=true&w=majority ?");
    console.error(" 4. 'querySrv' errors: your network blocks SRV DNS. Use Atlas's non-SRV (mongodb://...) connection string or try a phone hotspot.\n");
    throw err;
  }
}
