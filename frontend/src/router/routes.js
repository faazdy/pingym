import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth.store";
import { viewByRole } from "./viewByRole";

const routes = [
  { path: "/", redirect: "/dashboard" },
  { path: "/login", component: () => import("../pages/Login.vue"), meta: { guest: true } },
  { path: "/register", component: () => import("../pages/Register.vue"), meta: { guest: true } },
  {
    path: "/superadmin",
    meta: { requiresAuth: true, superadminOnly: true },
    children: [
      { path: "", component: () => import("../pages/superadmin/OverviewView.vue") },
      { path: "gyms", component: () => import("../pages/superadmin/GymsView.vue") },
      { path: "users", component: () => import("../pages/superadmin/UsersView.vue") },
      { path: "superadmins", component: () => import("../pages/superadmin/SuperadminsView.vue") },
    ],
  },
  {
    path: "/dashboard",
    component: viewByRole({
      client: () => import("../pages/client/HomeView.vue"),
      staff: () => import("../pages/dashboard/Dashboard.vue"),
    }),
    meta: { requiresAuth: true },
  },
  {
    path: "/clients",
    component: () => import("../pages/dashboard/ClientPage.vue"),
    meta: { requiresAuth: true, requiresGym: true, roles: ["admin", "trainer"] },
  },
  {
    path: "/trainers",
    component: () => import("../pages/dashboard/TrainersView.vue"),
    meta: { requiresAuth: true, requiresGym: true, roles: ["admin"] },
  },
  {
    path: "/memberships",
    component: () => import("../pages/dashboard/MembershipsView.vue"),
    meta: { requiresAuth: true, requiresGym: true, roles: ["admin"] },
  },
  {
    path: "/routines",
    component: viewByRole({
      client: () => import("../pages/client/RoutinesView.vue"),
      staff: () => import("../pages/dashboard/RoutinesView.vue"),
    }),
    meta: { requiresAuth: true },
  },
  {
    path: "/routines/:routine_id",
    component: viewByRole({
      client: () => import("../pages/client/RoutineDetailView.vue"),
      staff: () => import("../pages/dashboard/RoutineDetailView.vue"),
    }),
    props: true,
    meta: { requiresAuth: true },
  },
  {
    path: "/exercises",
    component: () => import("../pages/client/ExercisesView.vue"),
    meta: { requiresAuth: true, roles: ["client"] },
  },
  {
    path: "/my-gym",
    component: () => import("../pages/client/MyGymView.vue"),
    meta: { requiresAuth: true, requiresGym: true, roles: ["client"] },
  },
  {
    path: "/attendance",
    component: () => import("../pages/dashboard/AttendanceView.vue"),
    meta: { requiresAuth: true, requiresGym: true, clientPath: "/my-gym" },
  },
  {
    path: "/lockers",
    component: () => import("../pages/dashboard/LockersView.vue"),
    meta: { requiresAuth: true, requiresGym: true, clientPath: "/my-gym", roles: ["admin"] },
  },
  {
    path: "/progress",
    component: viewByRole({
      client: () => import("../pages/client/ProgressView.vue"),
      staff: () => import("../pages/dashboard/ProgressView.vue"),
    }),
    meta: { requiresAuth: true },
  },
  {
    path: "/progress/:exercise_id",
    component: () => import("../pages/client/ExerciseProgressView.vue"),
    props: true,
    meta: { requiresAuth: true, roles: ["client"] },
  },
  {
    path: "/posts",
    component: () => import("../pages/dashboard/PostsView.vue"),
    meta: { requiresAuth: true, requiresGym: true, clientPath: "/my-gym" },
  },
  {
    path: "/qr",
    component: () => import("../pages/dashboard/QrView.vue"),
    meta: { requiresAuth: true, requiresGym: true, roles: ["admin"] },
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/"
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: (to, from, savedPosition) => savedPosition ?? { top: 0 },
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) return "/login";
  if (to.meta.guest && auth.isAuthenticated) {
    return auth.user?.role === "superadmin" ? "/superadmin" : "/dashboard";
  }
  if (to.meta.superadminOnly && auth.user?.role !== "superadmin") return "/dashboard";
  if (to.meta.requiresAuth && to.path === "/dashboard" && auth.user?.role === "superadmin") {
    return "/superadmin";
  }
  if (to.meta.requiresGym && !auth.hasGym) return "/dashboard";
  // El cliente ve asistencia, casillero y novedades juntos en su propia pantalla
  if (to.meta.clientPath && auth.isClient) return to.meta.clientPath;
  if (to.meta.roles?.length && !to.meta.roles.includes(auth.user?.role)) return "/dashboard";
});

export default router;