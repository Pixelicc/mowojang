import axios, { AxiosError } from "axios";
import type { AxiosCacheInstance, CacheRequestConfig } from "axios-cache-interceptor";
import type {
  AxiosOptions,
  MowojangProvider,
  MowojangFallbackState,
  MowojangFallbackConfig,
  MowojangFallbackProfile,
} from "../types/index.d.ts";
import type { Logger } from "@pixelic/logger";
import { utils, validate } from "./index.js";

const PRIMARY_HOST = "mowojang.racon.rip";
const FALLBACK_PROVIDERS: MowojangProvider[] = ["PlayerDB", "MC-API", "Mojang"];
const RETRYABLE_ERROR_CODES = new Set([
  "ECONNRESET",
  "ECONNABORTED",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ERR_NETWORK",
]);

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object";

const isRetryableError = (error: AxiosError): boolean => {
  if (error.code && RETRYABLE_ERROR_CODES.has(error.code)) return true;

  const status = error.response?.status;
  return status === 408 || status === 429 || (status !== undefined && status >= 500);
};

const formatErrorMessage = (error: AxiosError, url: URL): string => {
  const status = error.response?.status;
  if (error.code === "ERR_BAD_RESPONSE" && status === 200) return error.message;
  if (status === undefined) return `Failed to establish connection to ${url.host}: ${error.message}`;
  return `Request to ${url.host}${url.pathname} failed with HTTP ${status}`;
};

const extractPlayerFromPath = (pathname: string): { player: string; session: boolean } | null => {
  const path = pathname.replace(/\/+$/, "");
  if (path.startsWith("/session/minecraft/profile/")) {
    const player = path.slice("/session/minecraft/profile/".length);
    return player && !player.includes("/") ? { player, session: true } : null;
  }
  if (path.startsWith("/users/profiles/minecraft/")) {
    const player = path.slice("/users/profiles/minecraft/".length);
    return player && !player.includes("/") ? { player, session: false } : null;
  }
  const player = path.slice(1);
  return player && !player.includes("/") ? { player, session: false } : null;
};

const createFallbackState = (fullURL: string, method?: string): MowojangFallbackState | null => {
  if ((method ?? "get").toLowerCase() !== "get") return null;

  const url = new URL(fullURL);
  if (url.host !== PRIMARY_HOST) return null;

  const target = extractPlayerFromPath(url.pathname);
  if (!target) return null;
  if (target.session && !validate.UUID(target.player)) return null;

  return {
    player: target.player,
    session: target.session,
    search: url.search,
    providers: [...FALLBACK_PROVIDERS],
    index: 0,
    URLs: [],
    URLIndex: 0,
  };
};

const getProviderURLs = (provider: MowojangProvider, state: MowojangFallbackState): string[] => {
  const player = encodeURIComponent(state.player);
  switch (provider) {
    case "PlayerDB":
      return [`https://playerdb.co/api/player/minecraft/${player}`];
    case "Mojang":
      if (validate.UUID(state.player)) {
        const query = state.session ? state.search : "";
        return [`https://sessionserver.mojang.com/session/minecraft/profile/${player}${query}`];
      }
      return [
        `https://api.mojang.com/minecraft/profile/lookup/name/${player}`,
        `https://api.mojang.com/users/profiles/minecraft/${player}`,
      ];
    case "MC-API":
      return [
        validate.UUID(state.player)
          ? `https://mc-api.io/profile/${player}`
          : `https://mc-api.io/profile/${player}/JAVA`,
      ];
  }
};

const normalizeProfile = (
  id: string,
  name: string,
  properties?: unknown,
  actions?: unknown,
): MowojangFallbackProfile | null => {
  if (!validate.UUID(id)) return null;
  if (!validate.username(name, 1)) return null;

  const profile: MowojangFallbackProfile = {
    id: utils.undashUUID(id),
    name,
    profileActions: Array.isArray(actions) ? actions : [],
  };

  if (Array.isArray(properties)) {
    profile.properties = properties.filter(
      (property): property is { name: string; value: string } =>
        isRecord(property) && typeof property.name === "string" && typeof property.value === "string",
    );
  }

  return profile;
};

const isPlayerDBNotFound = (provider: MowojangProvider, body: unknown): boolean =>
  provider === "PlayerDB" && isRecord(body) && body.success === false && body.error === false;

const hasValidSessionTextures = (profile: MowojangFallbackProfile): boolean => {
  const textures = profile.properties?.find(
    (property) => property.name === "textures" && typeof property.value === "string",
  );
  if (!textures) return false;

  try {
    const decoded: unknown = JSON.parse(Buffer.from(textures.value, "base64").toString());
    return isRecord(decoded) && isRecord(decoded.textures);
  } catch {
    return false;
  }
};

const matchesRequestedPlayer = (requested: string, profile: MowojangFallbackProfile): boolean => {
  if (validate.UUID(requested)) {
    return utils.undashUUID(requested).toLowerCase() === profile.id.toLowerCase();
  }
  return requested.toLowerCase() === profile.name.toLowerCase();
};

const parseProviderResponse = (provider: MowojangProvider, body: unknown): MowojangFallbackProfile | null => {
  if (!isRecord(body)) return null;

  switch (provider) {
    case "PlayerDB": {
      if (!isRecord(body.data) || !isRecord(body.data.player)) return null;
      const player = body.data.player;
      return normalizeProfile(
        (player.raw_id ?? player.id) as string,
        player.username as string,
        player.properties,
      );
    }
    case "MC-API": {
      const properties = isRecord(body.textures) ? [{ name: "textures", value: body.textures.value }] : undefined;
      return normalizeProfile(body.uuid as string, body.name as string, properties);
    }
    case "Mojang":
      return normalizeProfile(body.id as string, body.name as string, body.properties, body.profileActions);
  }
};

const updateCachedResponse = async (
  instance: AxiosCacheInstance,
  res: { id?: string; data: unknown; status: number; config: CacheRequestConfig },
): Promise<void> => {
  if (res.config.cache === false || !res.id) return;

  const stored = await instance.storage.get(res.id, res.config);
  if (stored.state !== "cached") return;

  await instance.storage.set(
    res.id,
    { ...stored, data: { ...stored.data, data: res.data, status: res.status } },
    res.config,
  );
};

export default (instance: AxiosCacheInstance, options: AxiosOptions, logger: Logger): void => {
  const retryWithNextFallback = (error: AxiosError, config: MowojangFallbackConfig) => {
    const failedURL = new URL(axios.getUri(error.config ?? config));
    logger.critical("Mowojang", formatErrorMessage(error, failedURL), config.internalId);

    const state =
      config.fallbackState ?? (options.fallback ? createFallbackState(axios.getUri(config), config.method) : null);
    if (!state) return Promise.reject(error);

    if (state.URLIndex >= state.URLs.length) {
      if (state.index >= state.providers.length) return Promise.reject(error);
      state.URLs = getProviderURLs(state.providers[state.index++], state);
      state.URLIndex = 0;
    }

    const provider = state.providers[state.index - 1];
    config.fallbackState = state;
    config.url = state.URLs[state.URLIndex++];
    delete config.baseURL;
    delete config.params;

    logger.info("Mowojang", `Retrying request with fallback ${provider} ...`, config.internalId);
    return instance(config);
  };

  instance.interceptors.response.use(
    async (res) => {
      const config = res.config as MowojangFallbackConfig;
      const state = config.fallbackState;
      const provider = state?.providers[state.index - 1];

      if (!state || !provider || res.status === 404) return res;

      const retryBadResponse = async (error: AxiosError) => {
        if (res.config.cache !== false && res.id) {
          await instance.storage.remove(res.id, res.config);
        }
        return retryWithNextFallback(error, config);
      };

      const badResponseError = () =>
        new AxiosError(`Invalid response from ${provider}`, "ERR_BAD_RESPONSE", config, res.request, res);

      if (isPlayerDBNotFound(provider, res.data)) {
        res.status = 404;
        res.data = "";
        await updateCachedResponse(instance, res);
        return res;
      }

      if (res.status !== 200) {
        return retryBadResponse(badResponseError());
      }

      const profile = parseProviderResponse(provider, res.data);

      const isValid =
        profile !== null &&
        matchesRequestedPlayer(state.player, profile) &&
        (!state.session || hasValidSessionTextures(profile));

      if (!isValid) {
        return retryBadResponse(badResponseError());
      }

      res.data = profile;
      await updateCachedResponse(instance, res);
      return res;
    },
    (error: unknown) => {
      if (!axios.isAxiosError(error) || !error.config || !isRetryableError(error)) {
        return Promise.reject(error);
      }
      return retryWithNextFallback(error, error.config as MowojangFallbackConfig);
    },
  );
};
