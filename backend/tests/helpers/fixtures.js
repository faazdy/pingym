// Un superadmin, dos gyms (A y B) con admin, trainer y cliente, y dos usuarios independientes.
const uuid = (number) => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;

const NAMES = [
  "gymA", "gymB",
  "adminA", "trainerA", "clientA", "adminB", "trainerB", "clientB", "soloOne", "soloTwo",
  "profileA", "profileB", "profileSoloOne", "profileSoloTwo",
  "membershipA", "membershipB", "membershipNoGym",
  "expiredMembershipA", "expiredMembershipSolo",
  "lockerA", "lockerB", "lockerNoGym",
  "exercise",
  "routineA", "routineOfClientA", "routineB", "routineSolo",
  "entryA", "entryOfClientA", "entryB", "entrySolo",
  "assignmentA", "assignmentB", "progressA", "progressSolo",
  "adminNoGym", "trainerNoGym", "superadmin",
];

export const ids = Object.fromEntries(NAMES.map((name, index) => [name, uuid(index + 1)]));

// Contenido del token JWT de cada usuario
const tokenUser = (name, role, gym, profile) => ({
  id: ids[name],
  role,
  gym_id: gym ? ids[gym] : null,
  client_profile_id: profile ? ids[profile] : null,
});

export const users = {
  adminA: tokenUser("adminA", "admin", "gymA"),
  trainerA: tokenUser("trainerA", "trainer", "gymA"),
  clientA: tokenUser("clientA", "client", "gymA", "profileA"),
  adminB: tokenUser("adminB", "admin", "gymB"),
  trainerB: tokenUser("trainerB", "trainer", "gymB"),
  clientB: tokenUser("clientB", "client", "gymB", "profileB"),
  soloOne: tokenUser("soloOne", "client", null, "profileSoloOne"),
  soloTwo: tokenUser("soloTwo", "client", null, "profileSoloTwo"),
  // Staff sin gym
  adminNoGym: tokenUser("adminNoGym", "admin"),
  trainerNoGym: tokenUser("trainerNoGym", "trainer"),
  superadmin: tokenUser("superadmin", "superadmin"),
};

export const seed = async (sql) => {
  const insert = (table, list) => sql`INSERT INTO ${sql(table)} ${sql(list)}`;

  await insert("gyms", [
    { id: ids.gymA, name: "Gym A" },
    { id: ids.gymB, name: "Gym B" },
  ]);

  await insert("users", Object.keys(users).map((name) => ({
    id: ids[name],
    gym_id: users[name].gym_id,
    name,
    email: `${name}@test.local`,
    password: "unused",
    role: users[name].role,
  })));

  await insert("clients_profile", ["clientA", "clientB", "soloOne", "soloTwo"].map((name) => ({
    id: users[name].client_profile_id,
    gym_id: users[name].gym_id,
    user_id: ids[name],
  })));

  await insert("memberships", [
    { id: ids.membershipA, gym_id: ids.gymA, name: "Monthly A", duration_days: 30 },
    { id: ids.membershipB, gym_id: ids.gymB, name: "Monthly B", duration_days: 30 },
    { id: ids.membershipNoGym, gym_id: null, name: "No gym", duration_days: 30 },
  ]);

  // Vencidas pero todavía marcadas como activas
  const expired = { start_date: "2020-01-01", end_date: "2020-01-31", status: "active" };
  await insert("client_memberships", [
    { id: ids.expiredMembershipA, client_id: ids.profileA, membership_id: ids.membershipA, ...expired },
    { id: ids.expiredMembershipSolo, client_id: ids.profileSoloOne, membership_id: ids.membershipNoGym, ...expired },
  ]);

  await insert("lockers", [
    { id: ids.lockerA, gym_id: ids.gymA, locker_number: 1 },
    { id: ids.lockerB, gym_id: ids.gymB, locker_number: 1 },
    { id: ids.lockerNoGym, gym_id: null, locker_number: 1 },
  ]);

  await insert("exercises", [{ id: ids.exercise, name: "Squat", muscle_group: "legs" }]);

  await insert("routines", [
    { id: ids.routineA, gym_id: ids.gymA, name: "A", trainer_id: ids.trainerA },
    { id: ids.routineOfClientA, gym_id: ids.gymA, name: "Own A", trainer_id: ids.clientA },
    { id: ids.routineB, gym_id: ids.gymB, name: "B", trainer_id: ids.trainerB },
    { id: ids.routineSolo, gym_id: null, name: "Solo", trainer_id: ids.soloOne },
  ]);

  await insert("routine_exercises", [
    ["entryA", "routineA"],
    ["entryOfClientA", "routineOfClientA"],
    ["entryB", "routineB"],
    ["entrySolo", "routineSolo"],
  ].map(([entry, routine]) => ({
    id: ids[entry], routine_id: ids[routine], exercise_id: ids.exercise, sets: 3,
  })));

  await insert("client_routines", [
    { id: ids.assignmentA, client_id: ids.profileA, routine_id: ids.routineA },
    { id: ids.assignmentB, client_id: ids.profileB, routine_id: ids.routineB },
  ]);

  await insert("exercise_progress", [
    { id: ids.progressA, client_id: ids.profileA, exercise_id: ids.exercise, weight: 50, reps: 8 },
    { id: ids.progressSolo, client_id: ids.profileSoloOne, exercise_id: ids.exercise, weight: 40, reps: 10 },
  ]);
};
