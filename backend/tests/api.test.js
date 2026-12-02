const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET = "taskflow-test-secret-that-is-long-enough";
const app = require("../app");

let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test("TaskFlow auth and task endpoints enforce validation and ownership", async () => {
  const health = await request(app).get("/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.body.status, "ok");
  assert.equal((await request(app).get("/")).body.message, "TaskFlow API running");
  const allowedOrigin = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
  assert.equal(allowedOrigin.headers["access-control-allow-origin"], "http://localhost:5173");
  const blockedOrigin = await request(app).get("/api/health").set("Origin", "https://not-taskflow.example");
  assert.equal(blockedOrigin.status, 403);

  const missingAuth = await request(app).get("/api/tasks");
  assert.equal(missingAuth.status, 401);

  const badRegister = await request(app).post("/api/auth/register").send({
    name: "A", email: "not-an-email", password: "123"
  });
  assert.equal(badRegister.status, 400);

  const firstSignup = await request(app).post("/api/auth/register").send({
    name: "Alex Student", email: "ALEX@example.com", password: "secret123"
  });
  assert.equal(firstSignup.status, 201);
  assert.equal(firstSignup.body.user.email, "alex@example.com");
  assert.equal("password" in firstSignup.body.user, false);
  const firstToken = firstSignup.body.token;

  const duplicate = await request(app).post("/api/auth/register").send({
    name: "Alex Student", email: "alex@example.com", password: "secret123"
  });
  assert.equal(duplicate.status, 409);

  const login = await request(app).post("/api/auth/login").send({
    email: "alex@example.com", password: "secret123"
  });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  const badLogin = await request(app).post("/api/auth/login").send({
    email: "alex@example.com", password: "wrongpass"
  });
  assert.equal(badLogin.status, 401);

  const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${firstToken}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.name, "Alex Student");

  const invalidTask = await request(app).post("/api/tasks").set("Authorization", `Bearer ${firstToken}`).send({
    title: "", priority: "urgent"
  });
  assert.equal(invalidTask.status, 400);

  const created = await request(app).post("/api/tasks").set("Authorization", `Bearer ${firstToken}`).send({
    title: "Prepare project demo",
    description: "Finish the short walkthrough",
    priority: "high",
    category: "School",
    dueDate: "2027-01-15T00:00:00.000Z"
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.task.status, "todo");
  assert.equal(created.body.task.dueDate.slice(0, 10), "2027-01-15");
  const taskId = created.body.task._id;

  await request(app).post("/api/tasks").set("Authorization", `Bearer ${firstToken}`).send({
    title: "Medium task", priority: "medium"
  });
  await request(app).post("/api/tasks").set("Authorization", `Bearer ${firstToken}`).send({
    title: "Low task", priority: "low"
  });

  const priorityOrder = await request(app).get("/api/tasks?sort=priority").set("Authorization", `Bearer ${firstToken}`);
  assert.deepEqual(priorityOrder.body.tasks.map((task) => task.priority), ["high", "medium", "low"]);
  const dueDateOrder = await request(app).get("/api/tasks?sort=dueDate").set("Authorization", `Bearer ${firstToken}`);
  assert.equal(dueDateOrder.body.tasks[0].title, "Prepare project demo");

  const listed = await request(app).get("/api/tasks?priority=high&search=walkthrough")
    .set("Authorization", `Bearer ${firstToken}`);
  assert.equal(listed.status, 200);
  assert.equal(listed.body.tasks.length, 1);
  const stats = await request(app).get("/api/tasks/stats").set("Authorization", `Bearer ${firstToken}`);
  assert.deepEqual(stats.body.stats, { total: 3, todo: 3, inProgress: 0, done: 0 });

  const fetched = await request(app).get(`/api/tasks/${taskId}`).set("Authorization", `Bearer ${firstToken}`);
  assert.equal(fetched.status, 200);
  const invalidId = await request(app).get("/api/tasks/not-an-id").set("Authorization", `Bearer ${firstToken}`);
  assert.equal(invalidId.status, 400);

  const updated = await request(app).put(`/api/tasks/${taskId}`).set("Authorization", `Bearer ${firstToken}`).send({
    status: "done", title: "Prepare project demo"
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.task.status, "done");
  const statsAfterUpdate = await request(app).get("/api/tasks/stats").set("Authorization", `Bearer ${firstToken}`);
  assert.deepEqual(statsAfterUpdate.body.stats, { total: 3, todo: 2, inProgress: 0, done: 1 });

  const secondSignup = await request(app).post("/api/auth/register").send({
    name: "Taylor Student", email: "taylor@example.com", password: "secret123"
  });
  const secondToken = secondSignup.body.token;
  const secondList = await request(app).get("/api/tasks").set("Authorization", `Bearer ${secondToken}`);
  assert.equal(secondList.body.tasks.length, 0);
  const forbiddenRead = await request(app).get(`/api/tasks/${taskId}`).set("Authorization", `Bearer ${secondToken}`);
  assert.equal(forbiddenRead.status, 404);
  const forbiddenUpdate = await request(app).put(`/api/tasks/${taskId}`).set("Authorization", `Bearer ${secondToken}`).send({ status: "todo" });
  assert.equal(forbiddenUpdate.status, 404);
  const forbiddenDelete = await request(app).delete(`/api/tasks/${taskId}`).set("Authorization", `Bearer ${secondToken}`);
  assert.equal(forbiddenDelete.status, 404);

  const deleted = await request(app).delete(`/api/tasks/${taskId}`).set("Authorization", `Bearer ${firstToken}`);
  assert.equal(deleted.status, 200);
  const missingTask = await request(app).get(`/api/tasks/${taskId}`).set("Authorization", `Bearer ${firstToken}`);
  assert.equal(missingTask.status, 404);
});
