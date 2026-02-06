const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Review = require('../models/Review');
const { getReviews } = require('../controllers/reviewController');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

let mongoServer;

const connectDB = async () => {
  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();

    mongoose.set('strictQuery', true);
    await mongoose.connect(uri);
    console.log(`MongoDB Connected: ${uri}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const seedReviews = async (count = 10000) => {
  console.log(`Seeding ${count} reviews...`);

  const reviews = [];
  for (let i = 0; i < count; i++) {
    reviews.push({
      name: `User ${i}`,
      rating: Math.floor(Math.random() * 5) + 1,
      title: `Review Title ${i}`,
      comment: `This is a comment for review ${i}. It creates some payload size.`,
    });
  }

  const chunkSize = 1000;
  for (let i = 0; i < reviews.length; i += chunkSize) {
    await Review.insertMany(reviews.slice(i, i + chunkSize));
    process.stdout.write('.');
  }
  console.log('\nSeeding complete.');
};

const verifyController = async () => {
  console.log('\n--- Verification: Controller Logic ---');

  const req = { query: { page: 2, limit: 5 } };

  let resolveJson;
  let rejectNext;
  const completionPromise = new Promise((resolve, reject) => {
      resolveJson = resolve;
      rejectNext = reject;
  });

  const res = {
    json: function(data) {
      this.data = data;
      resolveJson();
      return this;
    },
    status: function(code) {
      this.statusCode = code;
      return this;
    }
  };

  const next = (err) => {
      rejectNext(err);
  };

  try {
    getReviews(req, res, next);
    await completionPromise;

    console.log('Requested Page 2, Limit 5');

    if (!res.data) {
       console.error('FAILED: No data returned');
       return;
    }

    if (!res.data.reviews) {
        console.error('FAILED: reviews array missing in response');
        return;
    }

    if (res.data.reviews.length !== 5) {
       console.error(`FAILED: Expected 5 reviews, got ${res.data.reviews.length}`);
    } else {
       console.log(`PASS: Returned 5 reviews`);
    }

    if (res.data.page !== 2) {
        console.error(`FAILED: Expected page 2, got ${res.data.page}`);
    } else {
        console.log(`PASS: Page is 2`);
    }

    if (typeof res.data.total !== 'number') {
        console.error('FAILED: Total count missing');
    } else {
        console.log(`PASS: Total count present (${res.data.total})`);
    }
  } catch (err) {
    console.error('FAILED: Controller threw error', err);
  }
};

const runBenchmark = async () => {
  await connectDB();
  await seedReviews(10000);

  // 1. Unbounded
  console.log('--- Benchmark: Unbounded Query ---');
  const startUnbounded = process.hrtime();
  const allReviews = await Review.find({}).sort({ createdAt: -1 });
  const endUnbounded = process.hrtime(startUnbounded);
  const timeUnbounded = (endUnbounded[0] * 1000 + endUnbounded[1] / 1e6).toFixed(2);
  console.log(`Fetched ${allReviews.length} reviews.`);
  console.log(`Time: ${timeUnbounded} ms`);

  // 2. Paginated
  console.log('\n--- Benchmark: Paginated Query (Limit 10) ---');
  const startPaginated = process.hrtime();
  const pagedReviews = await Review.find({}).sort({ createdAt: -1 }).limit(10).skip(0);
  const endPaginated = process.hrtime(startPaginated);
  const timePaginated = (endPaginated[0] * 1000 + endPaginated[1] / 1e6).toFixed(2);
  console.log(`Fetched ${pagedReviews.length} reviews.`);
  console.log(`Time: ${timePaginated} ms`);

  await verifyController();

  await mongoose.disconnect();
  await mongoServer.stop();
  process.exit(0);
};

runBenchmark();
