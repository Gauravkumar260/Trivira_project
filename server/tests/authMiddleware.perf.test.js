const jwt = require('jsonwebtoken');
const { protect } = require('../middlewares/authMiddleware');

// Jest mocking
jest.mock('jsonwebtoken');
jest.mock('../models/User', () => {
  return {
    findById: jest.fn(),
    hydrate: jest.fn((data) => {
        // Return object with data + a fake method to simulate a Document
        return {
            ...data,
            save: jest.fn(),
            isModified: jest.fn()
        };
    }),
  };
});

const User = require('../models/User');

describe('Auth Middleware Performance', () => {
  let req, res;

  beforeEach(() => {
    req = {
      headers: {
        authorization: 'Bearer fake_token',
      },
    };
    res = {};

    // Mock JWT verify
    jwt.verify.mockReturnValue({ id: 'user_123' });

    // Reset mocks
    User.findById.mockClear();
    User.hydrate.mockClear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('Performance: Measure DB hits vs Cache hits', async () => {
    // Setup User.findById to simulate DB latency
    User.findById.mockImplementation((id) => {
      const query = {};
      query.select = jest.fn().mockReturnValue(query);
      query.lean = jest.fn().mockReturnValue(query);
      query.then = (resolve, reject) => {
        // Simulate DB delay
        setTimeout(() => {
          resolve({ _id: id, name: 'Test User', isAdmin: false });
        }, 50);
      };
      return query;
    });

    const iterations = 20; // 20 iterations

    const start = Date.now();

    for (let i = 0; i < iterations; i++) {
        await new Promise((resolve, reject) => {
            const next = (err) => {
                if (err) reject(err);
                else resolve();
            };
            protect(req, res, next);
        });
    }

    const end = Date.now();
    const duration = end - start;

    console.log(`\n\nPerformance Result:\nTotal time for ${iterations} requests: ${duration}ms`);
    console.log(`Average time per request: ${duration / iterations}ms\n`);
    console.log(`User.findById called: ${User.findById.mock.calls.length} times`);
  }, 10000);

  test('Functionality: req.user is a Document (Hydrated) and populated', async () => {
      // Mock DB return
      User.findById.mockImplementation((id) => {
         const query = {};
         query.select = jest.fn().mockReturnValue(query);
         query.lean = jest.fn().mockReturnValue(query);
         query.then = (resolve) => resolve({ _id: 'user_doc_test', name: 'Doc Test' });
         return query;
      });

      jwt.verify.mockReturnValue({ id: 'user_doc_test' });

      await new Promise((resolve, reject) => {
          const next = (err) => { if (err) reject(err); else resolve(); };
          protect(req, res, next);
      });

      expect(req.user).toBeDefined();
      expect(req.user._id).toBe('user_doc_test');
      expect(req.user.save).toBeDefined(); // Verify it has the mock method
      expect(User.hydrate).toHaveBeenCalled();
  });

  test('Security: Cache Penetration (Null User)', async () => {
      // Mock DB return NULL
      User.findById.mockImplementation((id) => {
         const query = {};
         query.select = jest.fn().mockReturnValue(query);
         query.lean = jest.fn().mockReturnValue(query);
         query.then = (resolve) => resolve(null); // User not found
         return query;
      });

      jwt.verify.mockReturnValue({ id: 'user_null_test' });

      // First call: Should hit DB, get null, cache null
      await new Promise((resolve, reject) => {
          const next = (err) => { resolve(); }; // Should proceed even if user is null (next called)
          protect(req, res, next);
      });

      expect(req.user).toBeNull();
      expect(User.findById).toHaveBeenCalledTimes(1);

      // Second call: Should hit Cache, get null, NO DB HIT
      User.findById.mockClear();

      await new Promise((resolve, reject) => {
          const next = (err) => { resolve(); };
          protect(req, res, next);
      });

      expect(req.user).toBeNull();
      expect(User.findById).not.toHaveBeenCalled(); // Important!
  });
});
