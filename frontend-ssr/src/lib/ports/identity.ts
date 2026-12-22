export type Role = "user" | "admin";

export interface AuthUser {
  username: string;
  displayName: string;
  role: Role;
  banned?: boolean;
}

export interface CreateUserInput {
  username: string;
  displayName?: string;
  password: string;
  role?: Role;
}

export interface UpdateUserPatch {
  role?: Role;
  banned?: boolean;
}

export interface Session {
  /** В static всегда null. В server — JWT. */
  token: string | null;
  user: AuthUser;
}

export interface IdentityPort {
  login(username: string, password: string): Promise<Session>;
  restore(): Promise<Session | null>;
  logout(): void;
  listUsers(): Promise<AuthUser[]>;
  // Write-методы опциональны: в static их нет в объекте.
  createUser?(input: CreateUserInput): Promise<AuthUser>;
  updateUser?(username: string, patch: UpdateUserPatch): Promise<AuthUser>;
  removeUser?(username: string): Promise<AuthUser>;
}
