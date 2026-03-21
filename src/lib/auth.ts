import { MINISTRIES } from "@/lib/survey-data";
import { getSupabaseAdminClient } from "@/lib/server/supabase";
import type { Role, UserSession } from "@/lib/types";

type AccountLoginInput = {
  username: string;
  password: string;
  displayName: string;
};

type AccountLoginResult =
  | {
      ok: true;
      stage: "admin-session";
      session: UserSession;
    }
  | {
      ok: true;
      stage: "role-selection";
      preAuth: {
        ministryId: string;
        ministryName: string;
        displayName: string;
      };
    }
  | { ok: false; message: string };

type RoleActivationInput = {
  ministryId: string;
  displayName: string;
  role: Extract<Role, "leader" | "member">;
  leaderPassword?: string;
};

type RoleActivationResult =
  | { ok: true; session: UserSession }
  | { ok: false; message: string };

async function findMinistryByUsername(username: string) {
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const { data } = await supabase
      .from("ministries")
      .select("id,name,username,shared_password,leader_pin")
      .eq("username", username)
      .maybeSingle();

    if (data) {
      return {
        id: data.id,
        name: data.name,
        username: data.username,
        sharedPassword: data.shared_password,
        leaderPin: data.leader_pin,
        leaderDetailedEnabled: false,
      };
    }
  }

  const fallback = MINISTRIES.find((item) => item.username === username);
  return fallback ?? null;
}

async function findMinistryById(ministryId: string) {
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const { data } = await supabase
      .from("ministries")
      .select("id,name,username,shared_password,leader_pin")
      .eq("id", ministryId)
      .maybeSingle();

    if (data) {
      return {
        id: data.id,
        name: data.name,
        username: data.username,
        sharedPassword: data.shared_password,
        leaderPin: data.leader_pin,
        leaderDetailedEnabled: false,
      };
    }
  }

  return MINISTRIES.find((item) => item.id === ministryId) ?? null;
}

export async function loginAccount(
  input: AccountLoginInput,
): Promise<AccountLoginResult> {
  if (!input.displayName.trim()) {
    return { ok: false, message: "Ingresa tu nombre para continuar." };
  }

  const normalizedUsername = input.username.trim().toLowerCase();
  const adminUsername = (process.env.ADMIN_USERNAME ?? "fundacionfe").trim().toLowerCase();
  const adminPassword = (process.env.ADMIN_PASSWORD ?? "admin2026").trim();

  if (normalizedUsername === adminUsername && input.password.trim() === adminPassword) {
    return {
      ok: true,
      stage: "admin-session",
      session: {
        ministryId: "fundacion-fe",
        ministryName: "Fundacion Fe",
        role: "admin",
        displayName: input.displayName.trim(),
      },
    };
  }

  const ministry = await findMinistryByUsername(normalizedUsername);
  if (!ministry) {
    return { ok: false, message: "Usuario de ministerio no encontrado." };
  }

  if (input.password !== ministry.sharedPassword) {
    return { ok: false, message: "Contrasena principal del ministerio invalida." };
  }

  return {
    ok: true,
    stage: "role-selection",
    preAuth: {
      ministryId: ministry.id,
      ministryName: ministry.name,
      displayName: input.displayName.trim(),
    },
  };
}

export async function activateRole(
  input: RoleActivationInput,
): Promise<RoleActivationResult> {
  const ministry = await findMinistryById(input.ministryId);
  if (!ministry) {
    return { ok: false, message: "Ministerio no encontrado." };
  }

  if (input.role === "leader") {
    if (!input.leaderPassword || input.leaderPassword !== ministry.leaderPin) {
      return { ok: false, message: "PIN de lider invalido." };
    }
  }

  return {
    ok: true,
    session: {
      ministryId: ministry.id,
      ministryName: ministry.name,
      role: input.role,
      displayName: input.displayName,
    },
  };
}