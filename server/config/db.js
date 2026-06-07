import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const mode = process.env.DB_MODE || 'local';
    let uri = process.env.MONGO_URI;

    if (mode === 'cloud') {
      uri = process.env.MONGO_URI_CLOUD || uri;
    } else {
      uri = process.env.MONGO_URI_LOCAL || uri;
    }

    const conn = await mongoose.connect(uri);
    console.log(`\x1b[36m%s\x1b[0m`, `🟢 MongoDB Database Connected (${mode.toUpperCase()}): ${conn.connection.host}`);
  } catch (error) {
    console.error(`\x1b[31m%s\x1b[0m`, `🔴 MongoDB Connection Error: ${error.message}`);
    process.exit(1); // Exit process with failure
  }
};
