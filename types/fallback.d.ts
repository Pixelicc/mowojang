import type { InternalAxiosRequestConfig } from "axios";

export type MowojangProvider = "PlayerDB" | "Mojang" | "MC-API";

export interface MowojangFallbackState {
  player: string;
  session: boolean;
  search: string;
  providers: MowojangProvider[];
  index: number;
  URLs: string[];
  URLIndex: number;
}

export type MowojangFallbackConfig = InternalAxiosRequestConfig & {
  fallbackState?: MowojangFallbackState;
  internalId?: string;
};

export interface MowojangFallbackProfile {
  id: string;
  name: string;
  properties?: { name: string; value: string }[];
  profileActions?: string[];
}
