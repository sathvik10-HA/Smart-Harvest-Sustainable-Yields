const assert = require("node:assert/strict");

// Run with Firebase Auth, Firestore, and Storage emulators.
const projectId = "demo-smart-harvest";
const firestorePath = `projects/${projectId}/databases/(default)/documents`;
const firestoreBase = `http://127.0.0.1:8080/v1/${firestorePath}`;
const authBase = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1";
const storageBase = "http://127.0.0.1:9199/v0/b/smart-harvest-4cba4.firebasestorage.app/o";

async function createAuthUser(label) {
  const response = await fetch(
    `${authBase}/accounts:signUp?key=fake-api-key`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `${label}-${Date.now()}@example.test`,
        password: "test-password-123",
        returnSecureToken: true,
      }),
    }
  );
  const body = await response.json();
  assert.equal(response.status, 200, JSON.stringify(body));
  return body;
}

async function writeProfile(user, {
  role = "FARMER",
  displayName = "Test Farmer",
  exists = false,
  documentId = user.localId,
  createdAt,
  extraFields = {},
} = {}) {
  const fields = {
    userId: { stringValue: user.localId },
    email: { stringValue: user.email },
    displayName: { stringValue: displayName },
    phone: { stringValue: "" },
    role: { stringValue: role },
    preferredLanguage: { stringValue: "en" },
    photoURL: { stringValue: "" },
    ...extraFields,
  };
  if (createdAt) fields.createdAt = createdAt;

  const updateTransforms = [
    { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
  ];
  if (!createdAt) {
    updateTransforms.push({
      fieldPath: "createdAt",
      setToServerValue: "REQUEST_TIME",
    });
  }

  const response = await fetch(`${firestoreBase}:commit`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${user.idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      writes: [{
        update: {
          name: `${firestorePath}/users/${documentId}`,
          fields,
        },
        updateTransforms,
        currentDocument: { exists },
      }],
    }),
  });
  return response;
}

async function commitFarmer(user) {
  const response = await fetch(`${firestoreBase}:commit`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${user.idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      writes: [{
        update: {
          name: `${firestorePath}/farmers/${user.localId}`,
          fields: {
            farmerId: { stringValue: user.localId },
            userId: { stringValue: user.localId },
            fullName: { stringValue: "Test Farmer" },
            phone: { stringValue: "" },
            address: { stringValue: "" },
            state: { stringValue: "" },
            district: { stringValue: "" },
            village: { stringValue: "" },
            totalFarms: { integerValue: "0" },
            totalAreaHa: { doubleValue: 0 },
            primaryCrop: { stringValue: "" },
            experienceYears: { integerValue: "0" },
          },
        },
        updateTransforms: [
          { fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" },
          { fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" },
        ],
        currentDocument: { exists: false },
      }],
    }),
  });
  return response;
}

async function readProfile(uid, token) {
  return fetch(`${firestoreBase}/users/${uid}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

async function uploadStorageObject(token, path, contentType, size = 10) {
  return fetch(
    `${storageBase}?uploadType=media&name=${encodeURIComponent(path)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": contentType,
      },
      body: Buffer.alloc(size, 0x61),
    }
  );
}

async function runQuery(collectionId, token, userIdFilter) {
  const where = userIdFilter
    ? {
        fieldFilter: {
          field: { fieldPath: "userId" },
          op: "EQUAL",
          value: { stringValue: userIdFilter },
        },
      }
    : undefined;
  return fetch(`${firestoreBase}:runQuery`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        ...(where ? { where } : {}),
        orderBy: [{
          field: { fieldPath: "createdAt" },
          direction: "DESCENDING",
        }],
        limit: 1,
      },
    }),
  });
}

async function main() {
  const userA = await createAuthUser("owner");
  const userB = await createAuthUser("other");

  const createA = await writeProfile(userA);
  assert.equal(createA.status, 200, `Owner profile create failed: ${await createA.text()}`);
  console.log("PASS owner can create own validated profile");

  const ownRead = await readProfile(userA.localId, userA.idToken);
  assert.equal(ownRead.status, 200, "Owner could not read own profile");
  console.log("PASS owner can read own profile");

  const otherRead = await readProfile(userA.localId, userB.idToken);
  assert.equal(otherRead.status, 403, `Other user read profile: ${otherRead.status}`);
  console.log("PASS another user cannot read that profile");

  const anonymousRead = await readProfile(userA.localId);
  assert.equal(anonymousRead.status, 403, `Anonymous read profile: ${anonymousRead.status}`);
  console.log("PASS unauthenticated profile reads are denied");

  const forgedCreate = await writeProfile(userB, {
    exists: false,
    documentId: `forged-${userB.localId}`,
  });
  assert.equal(forgedCreate.status, 403, `Forged profile create: ${forgedCreate.status}`);
  console.log("PASS user cannot create a profile at another UID's path");

  const stored = await ownRead.json();
  const profileUpdate = await writeProfile(userA, {
    exists: true,
    createdAt: stored.fields.createdAt,
    displayName: "Updated Farmer",
  });
  assert.equal(profileUpdate.status, 200, `Valid owner profile update failed: ${await profileUpdate.text()}`);
  console.log("PASS owner can update profile without changing createdAt");

  const roleEscalation = await writeProfile(userA, {
    exists: true,
    createdAt: stored.fields.createdAt,
    role: "ADMIN",
  });
  assert.equal(roleEscalation.status, 403, `Role escalation accepted: ${roleEscalation.status}`);
  console.log("PASS user cannot self-assign an elevated role");

  const ownershipChange = await writeProfile(userA, {
    exists: true,
    createdAt: stored.fields.createdAt,
    extraFields: { userId: { stringValue: userB.localId } },
  });
  assert.equal(ownershipChange.status, 403, "Profile ownership change was accepted");
  console.log("PASS user cannot change profile ownership");

  const createdAtChange = await writeProfile(userA, {
    exists: true,
    createdAt: { timestampValue: "2000-01-01T00:00:00Z" },
  });
  assert.equal(createdAtChange.status, 403, "createdAt modification was accepted");
  console.log("PASS createdAt is immutable");

  const invalidProfile = await writeProfile(userA, {
    exists: true,
    createdAt: stored.fields.createdAt,
    displayName: "x".repeat(101),
  });
  assert.equal(invalidProfile.status, 403, "Oversized display name was accepted");
  console.log("PASS profile field size limits apply on updates");

  const unexpectedField = await writeProfile(userA, {
    exists: true,
    createdAt: stored.fields.createdAt,
    extraFields: { isAdmin: { booleanValue: true } },
  });
  assert.equal(unexpectedField.status, 403, "Unexpected profile field was accepted");
  console.log("PASS profile schema rejects unexpected fields");

  const profileDelete = await fetch(`${firestoreBase}/users/${userA.localId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${userA.idToken}` },
  });
  assert.equal(profileDelete.status, 403, "Client profile delete was accepted");
  console.log("PASS client profile deletion is denied");

  const unfilteredUserList = await runQuery("users", userA.idToken);
  assert.equal(unfilteredUserList.status, 403, "Unfiltered user list was accepted");
  console.log("PASS profile collection listing is denied");

  const farmerCreate = await commitFarmer(userA);
  assert.equal(farmerCreate.status, 200, `Owner farmer profile create failed: ${await farmerCreate.text()}`);
  const farmerRead = await fetch(`${firestoreBase}/farmers/${userA.localId}`, {
    headers: { Authorization: `Bearer ${userA.idToken}` },
  });
  assert.equal(farmerRead.status, 200, "Owner could not read own farmer profile");
  const otherFarmerRead = await fetch(`${firestoreBase}/farmers/${userA.localId}`, {
    headers: { Authorization: `Bearer ${userB.idToken}` },
  });
  assert.equal(otherFarmerRead.status, 403, "Other user could read farmer profile");
  console.log("PASS farmer profiles are private to their owner");

  const ownerFarmerQuery = await runQuery("farmers", userA.idToken, userA.localId);
  assert.equal(ownerFarmerQuery.status, 200, "Owner farmer query failed");
  console.log("PASS userId-filtered farmer query is allowed");

  const directDomainWrite = await fetch(`${firestoreBase}:commit`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${userA.idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      writes: [{
        update: {
          name: `${firestorePath}/farms/test-farm`,
          fields: {
            userId: { stringValue: userA.localId },
            farmName: { stringValue: "Test Farm" },
          },
        },
        currentDocument: { exists: false },
      }],
    }),
  });
  assert.equal(directDomainWrite.status, 403, "Direct client farm write was accepted");
  console.log("PASS domain writes remain behind the trusted backend");

  const ownUpload = await uploadStorageObject(
    userA.idToken,
    `users/${userA.localId}/farms/test-farm/crop-images/test.png`,
    "image/png"
  );
  assert.equal(ownUpload.status, 200, `Owner upload failed: ${await ownUpload.text()}`);
  console.log("PASS owner can upload an allowed image to own path");

  const maxSizeUpload = await uploadStorageObject(
    userA.idToken,
    `users/${userA.localId}/farms/test-farm/crop-images/max-size.png`,
    "image/png",
    10 * 1024 * 1024
  );
  assert.equal(maxSizeUpload.status, 200, "Maximum-size image upload was rejected");
  console.log("PASS Storage accepts an image at the 10 MiB limit");

  const oversizedUpload = await uploadStorageObject(
    userA.idToken,
    `users/${userA.localId}/farms/test-farm/crop-images/too-large.png`,
    "image/png",
    10 * 1024 * 1024 + 1
  );
  assert.equal(oversizedUpload.status, 403, "Oversized Storage upload was accepted");
  console.log("PASS Storage rejects uploads larger than 10 MiB");

  const foreignUpload = await uploadStorageObject(
    userB.idToken,
    `users/${userA.localId}/farms/test-farm/crop-images/foreign.png`,
    "image/png"
  );
  assert.equal(foreignUpload.status, 403, `Foreign upload accepted: ${foreignUpload.status}`);
  console.log("PASS another user cannot upload to owner's path");

  const invalidUpload = await uploadStorageObject(
    userA.idToken,
    `users/${userA.localId}/farms/test-farm/soil-reports/bad.txt`,
    "text/plain"
  );
  assert.equal(invalidUpload.status, 403, "Unsupported Storage content type was accepted");
  console.log("PASS Storage rejects unsupported content types");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
