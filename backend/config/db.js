const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Fail fast (8s) with a clear message instead of hanging for 30s
    const conn = await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    if (conn.connection.name === 'test') {
      console.warn('Note: MONGO_URI has no database name, so MongoDB is using the default "test" database.');
      console.warn('      Add one, e.g. ...mongodb.net/solevanta?retryWrites=true&w=majority  (then run: npm run seed)');
    }
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    if (/bad auth|authentication failed/i.test(err.message)) {
      console.error('HINT: Wrong username/password in MONGO_URI. Special characters in the password must be URL-encoded (@ -> %40).');
    } else if (/ENOTFOUND|querySrv|ETIMEDOUT|ECONNREFUSED|Server selection timed out|whitelist|ReplicaSetNoPrimary/i.test(err.message)) {
      console.error('HINT: Most common cause = your current IP is not allowed in MongoDB Atlas.');
      console.error('      Atlas -> Network Access -> Add IP Address -> "Add Current IP Address" (or 0.0.0.0/0 for development).');
      console.error('      Also check your internet connection and that the cluster is not paused.');
    }
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));

module.exports = connectDB;
